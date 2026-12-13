import * as T from 'three'
import { createSky, prepareSky } from './sky.js'
import { createCar } from './car.js'
import { farm } from './farm.js'
import { start, drive } from './drive.js'
import { height } from './world.js'
import { createRain } from './rain.js'
import { lighting, resolution } from './lighting.js'
import { createPortal, portrait } from './portal.js'
import { gallery } from './paintings.js'
import { worlds, nextWorld } from './journey.js'

const $ = id => document.getElementById(id)
const dialog = document.querySelector('dialog')
const skyMap=prepareSky()
await skyMap.ready
const mobile = matchMedia('(pointer:coarse)').matches
const renderer = new T.WebGLRenderer({canvas:document.querySelector('canvas')})
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFShadowMap
const scene = new T.Scene()
scene.fog = new T.FogExp2(0xffe6bc,.013)
const camera = new T.PerspectiveCamera(55,1,.1,500)
const quality=resolution()
function resize() {
  camera.aspect = innerWidth/innerHeight
  camera.fov = camera.aspect < 1 ? 66 : 55
  camera.updateProjectionMatrix()
  const budget = mobile ? 480000 : 3000000
  const ratio=Math.min(mobile ? 1.15 : 1.5,devicePixelRatio,Math.sqrt(budget/(innerWidth*innerHeight)))
  renderer.setPixelRatio(quality.scale*ratio)
  renderer.setSize(innerWidth,innerHeight,false)
}
resize()
addEventListener('resize',()=>{
  resize()
  if(dialog.open) render()
})
const weather = {
  world:{value:0}, panorama:{value:null},
  rain:{value:0}, time:{value:0}, env:{value:null}, capture:{value:0}, contact:{value:1},
  reflection:{value:null}, mirrorVP:{value:new T.Matrix4()}, brakeLight:{value:1}
}
const auto = createCar(weather)
const sun = new T.DirectionalLight(0xffe4ae,3.05)
sun.castShadow = true
sun.shadow.mapSize.setScalar(mobile ? 768 : 2048)
Object.assign(sun.shadow.camera,{left:-22,right:22,top:22,bottom:-22,near:1,far:100})
sun.shadow.camera.updateProjectionMatrix()
sun.shadow.normalBias = .025
sun.shadow.bias = -.00025
sun.shadow.radius = 3
const ambient = new T.HemisphereLight(0xfffaff,0x9987a3,1.45)
scene.add(auto.group,sun,sun.target,ambient)
const lamps = [-1,1].map(side=>{
  const lamp = new T.SpotLight(0xffedc4,0,24,.46,.74,1.7)
  lamp.position.set(side*.71,.72,-1.89)
  lamp.target.position.set(side*1.35,-.4,-10)
  auto.group.add(lamp,lamp.target)
  return lamp
})
const art = gallery(portrait())
const portal = createPortal(scene,art.preview,chime)
const landscape = farm(scene,renderer,weather,mobile,art)
function enterWorld(world) {
  weather.world.value=world
  weather.panorama.value=world>=2 ? art.get(world).panorama : null
  const {name,artist,car,task}=worlds[world]
  $('title').textContent=name
  $('painter').textContent=`${world+1} / ${worlds.length} · ${artist}`
  $('model').textContent=car
  $('challenge').textContent=task+'. Finish all targets in order, then drive through the painting.'
  auto.setWorld(world)
  portal.reset(world)
}
enterWorld(0)
const precipitation = createRain(scene,weather,mobile)
const sky = createSky(weather)
scene.add(sky)
const {render,prepare} = lighting(renderer,scene,camera,weather,sky,auto,sun,mobile)

const car = start()
const keys = new Set()
let sound, engine, wind, shower
function chime(index) {
  if(!sound || $('sound').ariaPressed!=='true') return
  const tone=sound.createOscillator(), gain=sound.createGain()
  tone.frequency.value=[392,494,587,784,988,1175][index-1]
  gain.gain.value=.09
  gain.gain.exponentialRampToValueAtTime(.0001,sound.currentTime+.48)
  tone.connect(gain).connect(sound.destination)
  tone.start()
  tone.stop(sound.currentTime+.5)
}
function toggleRain() {
  $('rain').ariaPressed = String($('rain').ariaPressed!=='true')
}
$('rain').onclick = toggleRain
function toggleSound() {
  if (!sound) {
    sound = new AudioContext()
    const gain = sound.createGain()
    gain.gain.value = .045
    engine = sound.createOscillator()
    engine.type = 'triangle'
    engine.connect(gain).connect(sound.destination)
    engine.start()
    const buffer = sound.createBuffer(1,sound.sampleRate*4,sound.sampleRate)
    const channel = buffer.getChannelData(0)
    for (let i=0;i<channel.length;i++) channel[i] = Math.random()*2-1
    const noise = sound.createBufferSource()
    noise.buffer = buffer
    noise.loop = true
    wind = sound.createBiquadFilter()
    noise.connect(wind).connect(sound.destination)
    shower = sound.createGain()
    shower.gain.value = 0
    const hiss = sound.createBiquadFilter()
    hiss.frequency.value = 5400
    noise.connect(hiss).connect(shower).connect(sound.destination)
    noise.start()
  }
  $('sound').ariaPressed = String($('sound').ariaPressed !== 'true')
  if ($('sound').ariaPressed === 'true') sound.resume()
  else sound.suspend()
}
function pause() {
  keys.clear()
  if (dialog.open) {
    dialog.close()
    if ($('sound').ariaPressed === 'true') sound.resume()
  } else {
    dialog.showModal()
    sound?.suspend()
  }
}
function cruise() {
  car.cruise = !car.cruise
}
$('cruise').onclick = cruise
function toggleFlight() {
  car.flying = !car.flying
}
$('fly').onclick = toggleFlight
$('pause').onclick = $('resume').onclick = pause
function restart(world,distance) {
  enterWorld(world)
  Object.assign(car,start(),{distance})
  yaw = slope = roll = lift = 0
  landscape.update(0,0,0,0,elapsed)
  pause()
}
$('restart').onclick = () => restart(0,0)
$('replay').onclick = () => restart(weather.world.value,car.distance)
$('retry').onclick = () => {
  if(dialog.open || $('retry').hidden) return
  portal.retry(car)
  yaw=car.angle
  slope=roll=lift=0
  landscape.update(car.x,car.s,car.angle,yaw,elapsed)
}
$('sound').onclick = toggleSound
dialog.oncancel = e => { e.preventDefault(); pause() }
addEventListener('keydown', e => {
  if (e.repeat || e.altKey || e.ctrlKey || e.metaKey) return
  if (e.code === 'KeyP' || (e.code === 'Escape' && !dialog.open)) {
    e.preventDefault()
    pause()
  } else if (!dialog.open) {
    if (e.code === 'KeyC') cruise()
    if (e.code === 'KeyF') toggleFlight()
    if (e.code === 'KeyM') toggleSound()
    if (e.code === 'KeyR') toggleRain()
    if (e.code === 'KeyT') $('retry').click()
    keys.add(e.code)
  }
})
addEventListener('keyup', e => keys.delete(e.code))
addEventListener('blur', () => {
  keys.clear()
  if (!dialog.open && (car.speed || car.cruise || car.altitude)) pause()
})
for (const button of document.querySelectorAll('[data-key]')) {
  button.onpointerdown = e => {
    button.setPointerCapture(e.pointerId)
    button.classList.add('held')
    keys.add(button.dataset.key)
  }
  button.onlostpointercapture = () => {
    button.classList.remove('held')
    keys.delete(button.dataset.key)
  }
  button.oncontextmenu = e => e.preventDefault()
}

let last = performance.now(), elapsed = 0
let yaw = 0, slope = 0, roll = 0, lift = 0, flightGround = 0
function follow(dt) {
  const {x,s,angle} = car
  const sin = Math.sin(angle), cos = Math.cos(angle)
  const air = T.MathUtils.smoothstep(car.altitude,0,12)
  const ground = height(x,s)
  // Follow rolling hills without carrying each bump into the air.
  flightGround = air ? T.MathUtils.damp(flightGround,ground,3,dt) : ground
  const y = ground + car.altitude + air*T.MathUtils.clamp(flightGround-ground,-1,1)
  weather.contact.value = 1-T.MathUtils.smoothstep(car.altitude,0,2)
  const grade = (height(x+sin,s+cos)-height(x-sin,s-cos))*.5
  const bank = (height(x+cos,s-sin)-height(x-cos,s+sin))*.5
  const pitch = car.flying ? .21*(1-car.altitude/21) : -.14*air
  slope = T.MathUtils.damp(slope,grade*weather.contact.value+pitch,12,dt)
  roll = T.MathUtils.damp(roll,bank*(1-air)-air*car.yaw*.45,12,dt)
  auto.group.position.set(x,y,-s)
  auto.group.rotation.set(Math.atan(slope),-angle,Math.atan(roll),'YXZ')
  auto.update(dt,car)
  // Follow the direction of travel so the tail swinging out stays visible.
  const slip = Math.atan2(car.side,Math.max(10,car.speed))
  yaw = T.MathUtils.damp(yaw,angle+slip,7,dt)
  landscape.update(x,s,angle,yaw,elapsed)

  const dx = Math.sin(yaw), ds = Math.cos(yaw)
  const back = (camera.aspect<1 ? 8.5 : 7.3)+air*2
  // Swing up when a building or a cypress comes between the car and camera.
  let blocked = 0
  for (const box of landscape.obstacles) {
    if (car.altitude>box.h) continue
    for(let i=1;i<=back+1;i+=.5) {
      const gap = Math.max(Math.abs(x-dx*i-box.x)-box.w/2,Math.abs(s-ds*i-box.s)-box.d/2)
      blocked = Math.max(blocked,1-T.MathUtils.smoothstep(gap,.35,2.4))
    }
  }
  lift = T.MathUtils.damp(lift,blocked,blocked>lift ? 18 : 4,dt)
  const range = back*(1-.89*lift)
  const rise = 2.48 + car.grass*.8 + lift*5.2 + air*1.95
  const climb = (1-air)*.4*(height(x+dx*4,s+ds*4)-height(x-dx*4,s-ds*4))/8
  camera.position.set(x-dx*range,y+rise-climb*range,-s+ds*range)
  camera.rotation.set(-Math.atan2(rise-climb*range-.85,range)+.115*(1-lift),-yaw,0,'YXZ')
  sky.position.copy(camera.position)
  sun.target.position.set(x+dx*7,y,-s-ds*7)
  sun.position.set(sun.target.position.x+18.4,y+10.6,sun.target.position.z-40)
}
const held = (a,b) => keys.has(a) || keys.has(b)
function frame(now) {
  const interval=(now-last)/1000
  last = now
  if (dialog.open) return
  if(quality.sample(interval)) resize()
  const dt=T.MathUtils.clamp(interval,0,.08)
  elapsed += dt
  weather.time.value=elapsed
  const rain = weather.rain.value = T.MathUtils.clamp(weather.rain.value+dt*($('rain').ariaPressed==='true' ? .85 : -.85),0,1)
  drive(car,dt,held('KeyW','ArrowUp'),held('KeyS','ArrowDown'),held('KeyD','ArrowRight')-held('KeyA','ArrowLeft'),landscape.obstacles)
  if(portal.update(car,elapsed,dt)) {
    enterWorld(nextWorld(weather.world.value))
    Object.assign(car,start(),{distance:car.distance,speed:Math.min(10,Math.abs(car.speed)),cruise:car.cruise})
    yaw = slope = roll = lift = 0
    portal.update(car,elapsed,0)
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
      renderer.domElement.animate([{opacity:.18},{opacity:1}],{duration:480})
  }
  scene.fog.color.setHex(worlds[weather.world.value].fog).lerp(stormFog,rain)
  scene.fog.density=(mobile ? .018 : .013)+.001*rain
  ambient.color.setHex(0x94baff).lerp(stormSky,rain)
  ambient.groundColor.setHex(0x66649d).lerp(stormGround,rain)
  ambient.intensity=weather.world.value===0 ? 1.45 : 2.05
  sun.intensity=2.15+.55*rain
  for(const lamp of lamps) lamp.intensity = 62*rain
  follow(dt)
  precipitation(camera,car,dt)
  weather.brakeLight.value = car.braking ? 3.2 : .95
  const {speed} = car
  if (sound) {
    shower.gain.setTargetAtTime(rain*.085,sound.currentTime,.08)
    engine.frequency.setTargetAtTime(38+Math.abs(speed)*3,sound.currentTime,.12)
    wind.frequency.setTargetAtTime(200+Math.abs(speed)*23+45*Math.sin(elapsed),sound.currentTime,.12)
  }
  const kmh=String(Math.round(Math.abs(speed)*3.6))
  const distance=(car.distance/1000).toFixed(2)+' km'
  if($('speed').textContent!==kmh) $('speed').textContent=kmh
  if($('distance').textContent!==distance) $('distance').textContent=distance
  if($('cruise').ariaPressed!==String(car.cruise)) $('cruise').ariaPressed=String(car.cruise)
  if ($('fly').ariaPressed !== String(car.flying)) {
    $('fly').ariaPressed = String(car.flying)
    $('fly').textContent = car.flying ? 'Land' : 'Fly'
  }
  render()
  if(car.s>24) {
    const next=nextWorld(weather.world.value)
    if(art.prepare(next) && landscape.prepare(next,prepare)) auto.prepare(next)
  }
}
const stormFog = new T.Color(0x81949e), stormSky = new T.Color(0xb4cdee), stormGround = new T.Color(0x695851)
// Let shader compilation overlap the sky painter before presenting the first frame.
landscape.update(0,0,0,0,0)
prepare(scene)
sky.material.map.image.data=new Uint8Array((await skyMap.pixels).buffer)
sky.material.map.needsUpdate=true
renderer.setAnimationLoop(frame)
