import * as T from 'three'
import SkyPainter from './sky-map.js?worker&inline'
import { width, height, paintSky } from './sky-map.js'

// Paint in parallel with WebGL startup, including in the self-contained HTML build.
export function prepareSky() {
  // Yield until the worker starts. Otherwise WebGL creation can delay the worker itself.
  let started
  const ready=new Promise(resolve=>{ started=resolve })
  const pixels=new Promise((resolve,reject)=>{
    const painter=new SkyPainter()
    painter.onmessage=({data})=>{
      if(data==='ready') return started()
      painter.terminate()
      resolve(data)
    }
    painter.onerror=event=>{
      event.preventDefault()
      painter.terminate()
      reject(event)
    }
  }).catch(()=>{
    started()
    return paintSky()
  })
  return {ready,pixels}
}

function stormNoise() {
  const size = 64
  const bytes = new Uint8Array(size ** 3)
  let seed = 937
  for (let i=0;i<bytes.length;i++) {
    seed = Math.imul(seed,1664525)+1013904223
    bytes[i] = seed >>> 24
  }
  const noise = new T.Data3DTexture(bytes,size,size,size)
  noise.format = T.RedFormat
  noise.wrapS = noise.wrapT = noise.wrapR = T.RepeatWrapping
  noise.magFilter = noise.minFilter = T.LinearFilter
  noise.needsUpdate = true
  return noise
}

const storm = `
  varying vec3 skyRay;
  uniform float rain, skyTime;
  uniform highp sampler3D cloudNoise;

  float noiseAt(vec3 p) {
    return textureLod(cloudNoise,p/64.,0.).r;
  }
  float cloudShape(vec3 p) {
    return .53*noiseAt(p) + .27*noiseAt(2.07*p) + .13*noiseAt(4.23*p)
         + .07*noiseAt(8.67*p);
  }

  vec3 shower(vec3 ray) {
    vec3 sun = normalize(vec3(.46,.265,-1.));
    float r = length(ray-sun);
    float forwardGlow = exp(-r*3.4);
    float gap = exp(-r*r*50.);
    vec3 amber = vec3(1.,.49,.14);
    vec3 blue = mix(vec3(.25,.36,.48),vec3(.025,.073,.15),smoothstep(.0,.42,ray.y));
    vec3 sky = blue + amber*(forwardGlow*.83+gap*1.2);
    sky += vec3(1.,.89,.61)*(16.*(1.-smoothstep(.013,.016,r)) + 2.4*exp(-r*35.));

    // Integrate light through a shallow cloud deck with a break around the sun.
    float transmission = 1.;
    vec3 cloud = vec3(0.);
    float path = 1./max(.16,ray.y+.126);
    vec3 drift = vec3(-.032,0.,.011)*skyTime;
    for (int i=0;i<8;i++) {
      float h = float(i)/7.;
      vec3 p = ray*(2.5+.88*h)*path+drift;
      p.y *= 1.5;
      float density = cloudShape(p) + .054*noiseAt(17.*p)+.025*noiseAt(34.*p);
      float cutoff = .444 + .26*gap + .24*(h-.52)*(h-.52);
      float opacity = smoothstep(cutoff,cutoff+.155,density);
      vec3 towardSun = p+sun*.34;
      float shade = .66*noiseAt(towardSun) + .34*noiseAt(2.07*towardSun);
      float lit = smoothstep(-.04,.21,density-shade);
      float thin = 1.-smoothstep(.02,.23,density-cutoff);
      vec3 light = mix(vec3(.013,.025,.042),vec3(.143,.195,.267),.72*thin+.28*h);
      light += (vec3(.14,.15,.17)+amber*forwardGlow*1.95)*lit*thin;
      cloud += transmission*opacity*light;
      transmission *= 1.-opacity;
    }
    vec3 mist = vec3(.22,.29,.35)+amber*forwardGlow*.87;
    float haze = smoothstep(-.01,.205,ray.y);
    return mix(mist,cloud+sky*transmission,haze);
  }
`

export function createSky(weather) {
  // Only the visible band above the horizon needs the full brush detail.
  const map = new T.DataTexture(null, width, height)
  map.colorSpace = T.SRGBColorSpace
  map.magFilter = map.minFilter = T.LinearFilter
  map.repeat.set(-1, width / (2 * height))
  map.offset.set(1, -width / (4 * height))
  map.needsUpdate = true
  const material = new T.MeshBasicMaterial({ map, side: T.BackSide, depthWrite: false, fog: false })
  const noise = stormNoise()
  material.onBeforeCompile = shader => {
    shader.uniforms.rain = weather.rain
    shader.uniforms.world = weather.world
    shader.uniforms.panorama = weather.panorama
    shader.uniforms.skyTime = weather.time
    shader.uniforms.cloudNoise = {value:noise}
    shader.vertexShader = 'varying vec3 skyRay;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nskyRay = position;')
    shader.fragmentShader = 'uniform int world; uniform sampler2D panorama;\n' + storm + shader.fragmentShader.replace(
      '#include <opaque_fragment>', `
        vec3 ray = normalize(skyRay);
        if (ray.y<.09) {
          float a = atan(ray.x,-ray.z);
          float ridge = .024*sin(9.*a)+.014*sin(21.*a)+.005*sin(66.*a);
          float v = ray.y-ridge;
          float stroke = sin(511.*v+sin(93.*a)*2.)*.012;
          vec3 hills = mix(vec3(.045,.14,.33)+stroke,vec3(.168,.347,.54),smoothstep(.0,.18,-v));
          outgoingLight = mix(hills,outgoingLight,smoothstep(.021,.027,v));
        }
        if(world>=2) {
          vec2 uv=vec2(.5+atan(ray.x,-ray.z)*.47746483,.18+ray.y*1.44);
          outgoingLight=texture2D(panorama,uv).rgb;
        } else if(world==1) {
          vec2 p=vec2(atan(ray.x,-ray.z),ray.y);
          float level=floor(max(0.,p.y)*15.)/9.;
          outgoingLight=mix(vec3(1.,.56,.24),vec3(.026,.24,.56),min(1.,level*1.6));
          vec2 q=p-vec2(.08,.209);
          float side=abs(q.x);
          if(side<.106 && abs(q.y)<.13-side*.54) {
            outgoingLight=q.y>.016+side*.54 ? vec3(1.,.97,.71) :
              q.x<0. ? vec3(1.,.69,.06) : vec3(1.,.31,.025);
          }
          float column=floor(p.x*19.);
          float ridge=.037+.032*floor(1.7+1.6*sin(column*.58));
          if(p.y<ridge) outgoingLight=mod(column,2.)<1. ? vec3(.33,.21,.33) : vec3(.55,.28,.18);
        }
        if (rain>.001) outgoingLight = mix(outgoingLight,shower(ray),rain*.78);
        #include <opaque_fragment>
      `)
  }
  const sky = new T.Mesh(new T.SphereGeometry(400,96,48,Math.PI/2),material)
  sky.renderOrder = 10
  return sky
}
