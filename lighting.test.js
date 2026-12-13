import test from 'node:test'
import assert from 'node:assert/strict'
import { resolution } from './lighting.js'

function run(view,frames,interval) {
  let changes=0
  for(let i=0;i<frames;i++) if(view.sample(interval(view.scale))) changes++
  return changes
}

test('resolution ignores interruptions and short dips, then adapts to sustained load',()=>{
  const view=resolution()
  assert.equal(run(view,300,()=>1/60),0)
  assert.equal(run(view,4,()=>1),0)
  assert.equal(run(view,10,()=>.04),0)
  assert.equal(view.scale,1)
  // Simulate a device whose frame time is proportional to the number of pixels.
  assert.equal(run(view,320,scale=>.05*scale*scale),2)
  assert.equal(view.scale,.72)
  assert.equal(run(view,180,()=>1/45),0)
  assert.equal(run(view,120,()=>1/60),0)
  assert.equal(run(view,800,()=>1/60),2)
  assert.equal(view.scale,1)
})

test('a fixed frame cap restores full detail without cycling between resolutions',()=>{
  const view=resolution()
  assert.equal(run(view,1800,()=>1/30),2)
  assert.equal(view.scale,1)
  assert.equal(run(view,1800,()=>1/30),0)
  assert.equal(run(view,120,scale=>.08*scale*scale),2)
  assert.equal(view.scale,.72)
})
