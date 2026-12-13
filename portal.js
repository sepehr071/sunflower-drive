import * as T from 'three'
import { canvas, texture } from './paint.js'
import { height } from './world.js'
import { journey, nextWorld, worlds, shapes } from './journey.js'

const colors = ['#fa5143','#16c4e7','#ffbe22']
const ink = '#201c35', ivory = '#fff2c6'

function stroke(c,path,color,width=6) {
  const shape = new Path2D(path)
  c.fillStyle=color
  c.fill(shape)
  c.strokeStyle=ink
  c.lineWidth=width
  c.stroke(shape)
}

function dropMap(color) {
  const c = canvas(256,256)
  c.shadowColor=ivory
  c.shadowBlur=22
  const path='M129 24 C116 82 48 108 48 160 A80 73 0 0 0 208 160 C208 106 150 88 129 24Z'
  stroke(c,path,color,15)
  c.shadowBlur=0
  c.strokeStyle=ivory
  c.lineWidth=8
  c.stroke(new Path2D(path))
  c.fillStyle=ivory
  c.fill(new Path2D('M115 96 Q47 149 88 184 Q105 182 96 157 Q92 134 115 96'))
  return texture(c)
}

// The portrait previews the village's block sculptures.
export function portrait() {
  const c=canvas(512,512)
  c.fillStyle='#ffbb46'
  c.fillRect(0,0,512,512)
  stroke(c,'M0 0 L265 0 0 387Z','#1d879e')
  stroke(c,'M512 40 L130 512 512 512Z','#c53938')
  stroke(c,'M40 512 L208 368 428 512Z',ink)
  stroke(c,'M164 338 L183 471 329 512 295 304Z','#399791')
  stroke(c,'M91 214 L151 39 320 22 427 118 366 350 267 432 121 351Z','#ef6a49',9)
  stroke(c,'M151 39 L284 84 223 280 269 294 267 432 121 351 91 214Z',ivory)
  stroke(c,'M284 84 L341 266 223 280Z','#ffa829')
  stroke(c,'M81 221 L116 41 328 13 443 109 401 231 364 107 197 82Z',ink)
  stroke(c,'M125 182 Q180 109 244 166 Q203 222 125 182Z','white')
  stroke(c,'M309 170 Q368 127 387 201 Q336 215 309 170Z',ivory)
  for(const [x,y] of [[199,172],[345,178]]) {
    c.beginPath()
    c.arc(x,y,21,0,Math.PI*2)
    c.fillStyle=ink
    c.fill()
  }
  stroke(c,'M181 325 L308 306 266 354Z','#c42530')
  return texture(c)
}

function emblem(kind) {
  const c=canvas(256,256)
  c.lineJoin='round'
  if(kind==='lily') {
    c.translate(128,128)
    for(let i=0;i<8;i++) {
      c.rotate(Math.PI/4)
      stroke(c,'M0 -10 Q-65 -50 0 -115 Q65 -50 0 -10Z',i%2 ? '#ff8cb4' : '#ffe5eb',5)
    }
    stroke(c,'M-29 0 a29 29 0 1 1 58 0 a29 29 0 1 1 -58 0',colors[2])
  } else if(kind==='air' || kind==='land') {
    stroke(c,'M20 111 L128 24 236 111 166 100 166 210 90 210 90 100Z',kind==='air' ? colors[1] : colors[0],14)
  } else if(kind==='gold') {
    stroke(c,'M128 13 L162 92 238 128 162 163 128 243 92 163 18 128 92 92Z',colors[2],10)
    stroke(c,'M128 83 L159 128 128 173 97 128Z',ivory,4)
  } else if(kind==='clock') {
    stroke(c,'M25 128 a103 103 0 1 1 206 0 a103 103 0 1 1 -206 0',colors[2],10)
    stroke(c,'M42 128 a86 86 0 1 1 172 0 a86 86 0 1 1 -172 0',ivory)
    stroke(c,'M128 51 L128 128 177 157',ivory,15)
  } else {
    const shape=['M33 128 a95 95 0 1 1 190 0 a95 95 0 1 1 -190 0','M128 13 L243 128 128 243 13 128Z','M35 35 H221 V221 H35Z'][kind]
    stroke(c,shape,colors[kind],18)
    c.strokeStyle=ivory
    c.lineWidth=7
    c.stroke(new Path2D(shape))
  }
  return texture(c)
}

function pad(square) {
  const c=canvas(256,256)
  c.beginPath()
  if(square) c.rect(8,8,240,240)
  else c.arc(128,128,119,0,Math.PI*2)
  c.fillStyle='#ffffff55'
  c.fill()
  c.lineWidth=13
  c.strokeStyle='white'
  c.stroke()
  return texture(c)
}

export function createPortal(scene,preview,chime) {
  const $=id=>document.getElementById(id)
  const objective=$('objective'), arrow=$('arrow'), timer=$('timer'), range=$('range')
  const strokes=$('strokes'), score=$('score'), retryButton=$('retry')
  const group = new T.Group()
  scene.add(group)
  const plane = new T.PlaneGeometry()
  function panel(parent,map,size) {
    const mesh=new T.Mesh(plane,new T.MeshBasicMaterial({map,side:T.DoubleSide,transparent:true,depthWrite:false}))
    mesh.scale.set(size,size,1)
    mesh.layers.enable(1)
    parent.add(mesh)
    return mesh
  }
  const drops=colors.map(dropMap)
  const maps=new Map()
  function icon(key) {
    if(!maps.has(key)) maps.set(key,emblem(key))
    return maps.get(key)
  }
  const circle=pad(false), square=pad(true)
  const box=new T.BoxGeometry()
  const faces=colors.map(color=>{
    const c=canvas(128,128)
    for(const [inset,tint] of [[0,ink],[3,ivory],[12,color],[48,ivory]]) {
      c.fillStyle=tint
      c.fillRect(inset,inset,128-inset*2,128-inset*2)
    }
    return texture(c)
  })
  const markers=[0,1].map(()=>{
    const sign=panel(group,drops[0],2.1)
    const base=panel(group,circle,3)
    const cube=new T.Mesh(box,new T.MeshLambertMaterial({
      map:faces[0],emissiveMap:faces[0],emissive:0xe9e9e9
    }))
    cube.layers.enable(1)
    cube.scale.setScalar(1.38)
    group.add(cube)
    return {sign,base,cube}
  })
  const sparks=new T.InstancedMesh(box,new T.MeshBasicMaterial({color:0xffe691}),24)
  sparks.frustumCulled=false
  sparks.visible=false
  group.add(sparks)
  const particle=new T.Object3D()
  let burst=-1
  const gate=new T.Group()
  group.add(gate)
  const frame=canvas(768,768)
  for(const [inset,color] of [[14,ink],[21,'#fd9c21'],[34,ivory],[40,'#903c17'],[52,'#ffd262'],[66,ivory]]) {
    frame.fillStyle=color
    frame.fillRect(inset,inset,768-2*inset,768-2*inset)
  }
  frame.clearRect(72,72,624,624)
  for(let i=0;i<4;i++) {
    frame.translate(768,0)
    frame.rotate(Math.PI/2)
    for(let x=40;x<730;x+=86) {
      frame.fillStyle=ivory
      frame.fill(new Path2D(`M${x} 12 l7 22 22 7 -22 7 -7 22 -7 -22 -22 -7 22 -7Z`))
    }
  }
  panel(gate,texture(frame),8)
  const image=panel(gate,preview(1),6.52)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  let trip, opened
  function reset(world) {
    trip=journey(world)
    const {x,s}=trip.portal
    gate.position.set(x,height(x,s)+3,-s)
    strokes.replaceChildren(...trip.drops.map(()=>document.createElement('i')))
    score.textContent=''
    opened=null
    gate.visible=false
    burst=-1
    retryButton.hidden=true
  }
  function display({sign,base,cube},point,index,secondary,car,time) {
    const {world}=trip
    const choice=world===5 && secondary
    const ghost=secondary && !choice
    sign.visible=!!point && world!==1
    cube.visible=!!point && world===1
    base.visible=!!point && !ghost
    if(!point) return
    const x=choice ? point.otherX : point.x, s=point.s, y=height(x,s)
    const shape=choice ? (point.shape+1+index%2)%3 : point.shape
    const color=world===5 ? shape : world===3 ? Number(point.air) : world===4 || world===6 ? 2 : index%3
    const tint=world===2 ? '#ff8cb4' : colors[color]
    const lift=point.air ? 21 : 0
    const bob=reduced ? 0 : .12*Math.sin(time*3+index)
    if(world===1) {
      cube.material.map=cube.material.emissiveMap=faces[color]
      cube.material.emissiveIntensity=ghost ? .28 : 1
      cube.position.set(x,y+1.86+bob,-s)
      cube.rotation.set(.26,reduced ? .55 : time*.85,.15)
    } else {
      const key=[null,null,'lily',point.air ? 'air' : 'land','gold',shape,'clock'][world]
      sign.material.map=world===0 ? drops[color] : icon(key)
      sign.material.opacity=ghost ? .56 : 1
      const arrowHeight=point.air ? Math.max(14,car.altitude) : 0
      sign.position.set(x,y+2.06+arrowHeight+bob,-s)
      sign.rotation.set(0,-car.angle,key==='land' ? Math.PI : 0,'YXZ')
      sign.scale.setScalar(point.air ? 5 : 2.2)
    }
    if(!base.visible) return
    base.material.map=world===1 ? square : circle
    base.material.color.set(tint)
    base.scale.setScalar(point.air ? 9.8 : world===4 ? 4.9 : 3)
    base.position.set(x,y+.09+lift,-s)
    const slopeX=height(x+.5,s)-height(x-.5,s)
    const slopeS=height(x,s+.5)-height(x,s-.5)
    base.lookAt(x-slopeX,base.position.y+1,-s+slopeS)
  }

  function feedback(time) {
    const age=time-burst
    sparks.visible=!reduced && age<.64
    if(!sparks.visible) return
    for(let i=0;i<sparks.count;i++) {
      const a=i*2.4, r=.45+age*(2+i%4)
      particle.position.set(Math.sin(a)*r,age*(4+i%5-11*age),Math.cos(a)*r)
      particle.rotation.set(a+age*7,i,age*10)
      particle.scale.setScalar(.18*(1-age/.64))
      particle.updateMatrix()
      sparks.setMatrixAt(i,particle.matrix)
    }
    sparks.instanceMatrix.needsUpdate=true
  }

  function guide(car) {
    const {world,index,drops,target,portal,charge,remaining,missed}=trip
    const dx=target.x-car.x, ds=target.s-car.s
    const distance=Math.hypot(dx,ds)
    let label=worlds[world].task
    if(remaining===0) label='Time’s up! Retry the clock'
    else if(!target.air && (car.altitude || car.flying)) label='Land on the road'
    else if(target===portal) label='Drive through the painting'
    else if(world===2 && distance<15 && Math.round(Math.abs(car.speed)*3.6)>30) label='Slow to 30 km/h'
    else if(world===3) label=target.air ? 'Fly to the blue arrow' : 'Land at the red arrow'
    else if(world===4 && charge) label='Hold still on gold'
    else if(world===5) label='Take the '+shapes[target.shape]
    else if(world===6 && !index) label='First clock starts the timer'
    if(objective.textContent!==label) objective.textContent=label
    const count=index+'/'+drops.length
    if(score.textContent!==count) {
      score.textContent=count
      for(let i=0;i<drops.length;i++) {
        strokes.children[i].className=i<index ? 'done' : i===index ? 'current' : ''
      }
    }
    if(retryButton.hidden===missed) retryButton.hidden=!missed
    arrow.style.transform='rotate('+(Math.atan2(dx,ds)-car.angle)+'rad)'
    const metres=Math.round(distance)+' m'
    if(range.textContent!==metres) range.textContent=metres
    const status=remaining!==null ? remaining.toFixed(1)+' s' :
      charge ? Math.round(charge*100)+'%' : ''
    if(timer.textContent!==status) timer.textContent=status
  }
  function update(car,time,dt) {
    const previous=trip.target
    if(trip.update(car,dt)) return true
    const {index,world,target,portal,drops}=trip
    if(previous!==target) {
      chime(index)
      burst=time
      sparks.position.set(previous.x,height(previous.x,previous.s)+(previous.air ? 22 : 1.3),-previous.s)
    }
    feedback(time)
    display(markers[0],drops[index],index,false,car,time)
    display(markers[1],world===5 ? drops[index] : drops[index+1],index+1,true,car,time)
    if(target===portal) {
      if(opened===null) {
        opened=time
        image.material.map=preview(nextWorld(world))
      }
      gate.visible=true
      gate.scale.setScalar(reduced ? 1 : T.MathUtils.smoothstep(time-opened,0,.32))
      image.material.opacity=.83+(reduced ? 0 : .12*Math.sin(time*4))
    }
    guide(car)
    return false
  }
  return {update,reset,retry:car=>trip.retry(car)}
}
