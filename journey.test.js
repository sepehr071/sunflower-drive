import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, MeshBasicMaterial } from 'three'
import { start, drive } from './drive.js'
import { journey, worlds, nextWorld } from './journey.js'
import { exhibit } from './exhibits.js'
import { village } from './village.js'

function routeObstacles(world) {
  if(!world) return []
  const obstacles=[], paint=new MeshBasicMaterial(), cubes=village()
  for(let i=-1;i<=1;i++) for(let j=0;j<=9;j++) {
    let seed=Math.imul(i,73856093)^Math.imul(j,19349663)^1135
    const random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
    const group=new Group()
    if(world===1) cubes(i*32,j*32,group,obstacles,random)
    else exhibit(world,paint,i*32,j*32,group,obstacles,random)
    for(const mesh of group.children) {
      if(world===1) assert.equal(mesh.geometry.type,'BoxGeometry')
      assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite))
      if(mesh.isInstancedMesh) assert.ok(mesh.count<=mesh.instanceMatrix.count)
    }
  }
  assert.ok(obstacles.length)
  return obstacles
}

test('Cruise alone and holding gas cannot unlock any painting',()=>{
  for(let world=0;world<worlds.length;world++) {
    for(const [cruise,speed,dt] of [[true,0,.08],[true,10,1/60],[false,0,.08]]) {
      const trip=journey(world), car={...start(),speed,cruise}
      for(let i=0;i<26/dt;i++) {
        drive(car,dt,!cruise,false,0)
        assert.equal(trip.update(car,dt),false,worlds[world].name)
      }
      assert.ok(trip.index<trip.drops.length,worlds[world].name)
    }
  }
})

test('all seven challenges are drivable with digital controls, including at low frame rates',()=>{
  const visited=new Set()
  let world=0
  for(let n=0;n<7;n++) {
    const trip=journey(world)
    visited.add(worlds[world].name)
    assert.equal(trip.index,0)
    assert.ok(trip.drops.length>=4)
    const car={...start(),speed:n ? 10 : 0}
    const obstacles=routeObstacles(world)
    let entered=false
    for(let i=0;i<600 && !entered;i++) {
      const {target}=trip
      const dx=target.x-car.x, ds=target.s-car.s
      const distance=Math.hypot(dx,ds)
      const stopping=world===4 && target!==trip.portal
      const hold=stopping && (distance<1.6 || trip.charge>0)
      const speed=stopping ? Math.min(9,Math.sqrt(Math.max(0,distance-.6)*15)) :
        world===2 ? 7.5 : world===6 ? 11 : 10
      const delta=Math.atan2(dx,ds)-car.angle-car.yaw*(car.altitude ? .28 : .13)-car.steer*.15
      const turn=hold || ds<.3 || Math.abs(delta)<.036 ? 0 : Math.sign(delta)
      car.flying=!!target.air
      drive(car,.08,hold || car.speed<speed-.1,hold || car.speed>speed+1,turn,obstacles)
      entered=trip.update(car,.08)
      assert.ok(!trip.missed,`${worlds[world].name} target ${trip.index+1}`)
    }
    assert.ok(entered,worlds[world].name)
    assert.equal(trip.index,trip.drops.length)
    world=nextWorld(world)
  }
  assert.equal(visited.size,7)
  assert.equal(world,0)
  assert.equal(journey().index,0)
})

test('skipping, flying over or missing a target never awards it, and retry keeps progress',()=>{
  const trip=journey()
  const visit=(point,altitude=0)=>trip.update({...start(),...point,altitude},.08)
  visit(trip.drops[2])
  assert.equal(trip.index,0)
  assert.equal(visit(trip.portal),false)
  visit(trip.target,12)
  assert.equal(trip.index,0)
  visit(trip.target)
  visit(trip.drops[0])
  assert.equal(trip.index,1)
  const car={...start(),x:trip.target.x-5,s:trip.target.s+6,distance:157}
  trip.update(car,.08)
  assert.ok(trip.missed)
  trip.retry(car)
  assert.equal(trip.index,1)
  assert.ok(!trip.missed && car.s<trip.target.s)
  assert.equal(car.distance,157)
  assert.equal(car.speed,0)
  visit({...trip.target,s:trip.target.s-1.6})
  visit({...trip.target,s:trip.target.s+1.6})
  assert.equal(trip.index,2)
})

test('only crossing inside an open painting on the ground enters it',()=>{
  const trip=journey()
  for(const drop of trip.drops) trip.update({...start(),...drop},.08)
  const {x,s}=trip.portal
  const visit=(x,s,altitude=0)=>trip.update({...start(),x,s,altitude},.08)
  assert.equal(visit(x+5,s-2),false)
  assert.equal(visit(x+5,s+1),false)
  assert.equal(visit(x,s+1),false)
  assert.equal(visit(x,s-1,4),false)
  assert.equal(visit(x,s+1),true)
})

test('cubes move, lilies require low speed and the tide alternates air and ground',()=>{
  const cubes=journey(1)
  const before=cubes.target.x
  cubes.update(start(),.08)
  assert.notEqual(cubes.target.x,before)
  const pond=journey(2)
  pond.update({...start(),...pond.target,speed:14},.08)
  assert.equal(pond.index,0)
  pond.update({...start(),...pond.target,speed:7},.08)
  assert.equal(pond.index,1)
  const tide=journey(3)
  for(const [i,drop] of tide.drops.entries()) {
    tide.update({...start(),...drop,altitude:drop.air ? 0 : 21},.08)
    assert.equal(tide.index,i)
    tide.update({...start(),...drop,altitude:drop.air ? 21 : 0},.08)
    assert.equal(tide.index,i+1)
  }
})

test('gold requires a continuous stop, and only the requested color scores in the city',()=>{
  const gold=journey(4)
  const car={...start(),...gold.target}
  for(let i=0;i<10;i++) gold.update(car,.08)
  assert.equal(gold.index,0)
  gold.update({...car,speed:5},.08)
  assert.equal(gold.charge,0)
  for(let i=0;i<15;i++) gold.update(car,.08)
  assert.equal(gold.index,1)
  const city=journey(5)
  city.update({...start(),...city.target,x:city.target.otherX},.08)
  assert.equal(city.index,0)
  city.update({...start(),...city.target},.08)
  assert.equal(city.index,1)
})

test('the clock starts after the first pickup and retry only restarts the expired leg',()=>{
  const trip=journey(6)
  const car=start()
  trip.update(car,10)
  assert.equal(trip.remaining,null)
  Object.assign(car,trip.target)
  trip.update(car,.08)
  assert.ok(trip.remaining>0)
  trip.update(car,10)
  assert.equal(trip.remaining,0)
  assert.ok(trip.missed)
  trip.update({...car,...trip.target},.08)
  assert.equal(trip.index,1)
  trip.retry(car)
  assert.equal(trip.remaining,null)
  trip.update({...car,speed:1},.08)
  assert.ok(trip.remaining>0)
  trip.update({...car,...trip.target},.08)
  assert.equal(trip.index,2)
})
