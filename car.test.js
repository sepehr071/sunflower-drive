import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, SpotLight } from 'three'
import { createCar } from './car.js'
import { start } from './drive.js'

test('all seven cars fit the chassis, keep the lamps, and reuse their meshes on return',()=>{
  const model=createCar()
  const light=new SpotLight()
  model.group.add(light,light.target)
  const bodies=[]
  for(let world=0;world<7;world++) {
    const active=[...model.group.children]
    model.prepare(world)
    assert.deepEqual(model.group.children,active)
    model.setWorld(world)
    assert.equal(light.parent,model.group)
    assert.equal(light.target.parent,model.group)
    const [body,front,rear]=model.group.children.filter(child=>child.isGroup)
    bodies.push(body)
    const bounds=new Box3().setFromObject(body,true)
    assert.ok(bounds.min.z>=-1.95 && bounds.max.z<=1.95 && bounds.max.z>=1.55)
    assert.ok(bounds.min.x>=-1.02 && bounds.max.x<=1.02)
    assert.ok(bounds.min.y>0 && bounds.max.y<2.1)
    model.update(.04,{...start(),speed:8,steer:.25,braking:true})
    assert.ok(front.rotation.y<0 && rear.rotation.y===0 && rear.rotation.x<0)
    assert.ok(body.children.some(mesh=>mesh.material.emissiveIntensity===6.5))
    model.group.traverse(o=>{
      if(o.isMesh) {
        assert.ok(o.geometry.index)
        assert.ok(o.castShadow && o.receiveShadow && o.layers.isEnabled(1))
      }
    })
  }
  assert.equal(new Set(bodies).size,7)
  bodies.forEach((body,world)=>{
    model.setWorld(world)
    assert.equal(model.group.children.length,7)
    assert.equal(body.parent,model.group)
  })
})
