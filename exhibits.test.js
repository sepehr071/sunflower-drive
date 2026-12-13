import test from 'node:test'
import assert from 'node:assert/strict'
import { Group, MeshBasicMaterial, Vector3 } from 'three'
import { exhibit } from './exhibits.js'
import { roadDistance } from './world.js'

test('all five landscapes leave a clear route and feature moving landmarks',()=>{
  const paint=new MeshBasicMaterial(), v=new Vector3()
  for(let world=2;world<=6;world++) {
    let moving=0
    for(let i=-1;i<=1;i++) for(let j=-5;j<=8;j++) {
      let seed=Math.imul(i,73856093)^Math.imul(j,19349663)^1135
      const random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
      const group=new Group(), blocks=[]
      exhibit(world,paint,i*32,j*32,group,blocks,random)
      for(const {x,s,w,d} of blocks) {
        for(const a of [-.5,0,.5]) for(const b of [-.5,0,.5]) {
          assert.ok(roadDistance(x+a*w,s+b*d)>=5,`collision in world ${world} near ${x},${s}`)
        }
      }
      for(const mesh of group.children) {
        if(mesh.isInstancedMesh) {
          for(let k=0;k<mesh.count;k++) {
            const m=mesh.instanceMatrix.array
            assert.ok(roadDistance(m[16*k+12],-m[16*k+14])>=6)
          }
          continue
        }
        const animate=mesh.userData.animate
        if(animate) {
          animate(0)
          mesh.updateMatrix()
          const before=mesh.matrix.clone()
          animate(1)
          mesh.updateMatrix()
          assert.ok(!mesh.matrix.equals(before))
          moving++
        }
        for(const t of animate ? [0,2,5,8] : [0]) {
          animate?.(t)
          mesh.updateMatrix()
          const positions=mesh.geometry.attributes.position
          for(let k=0;k<positions.count;k++) {
            v.fromBufferAttribute(positions,k).applyMatrix4(mesh.matrix)
            assert.ok(roadDistance(v.x,-v.z)>=5,`scenery in world ${world} near ${v.x},${-v.z}`)
          }
        }
      }
    }
    assert.ok(moving>=3,`landmarks missing from world ${world}`)
  }
})
