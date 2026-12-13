import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { height, roadDistance, roadX } from './world.js'

const solid=new T.MeshLambertMaterial({vertexColors:true})
const black=0x171420, red=0xff2914, gold=0xffbf22, white=0xfff9dd

function painted(geo,color,x,y,z) {
  geo.translate(x,y,z)
  const tint=new T.Color(color)
  const values=new Float32Array(geo.attributes.position.count*3)
  for(let i=0;i<values.length;i+=3) tint.toArray(values,i)
  geo.setAttribute('color',new T.BufferAttribute(values,3))
  return geo
}

function lily() {
  const pieces=[painted(new T.CylinderGeometry(1,1,.1,10),0x7ab370,0,0,0)]
  for(let j=0;j<6;j++) {
    const a=j*Math.PI/3
    pieces.push(painted(new T.ConeGeometry(.21,.7,5).rotateX(.9).rotateY(a),
      j%2 ? 0xff81ad : 0xffdfdf,Math.sin(a)*.24,.24,Math.cos(a)*.24))
  }
  return mergeGeometries(pieces)
}

let pads
function pond(group,x0,s0,random) {
  pads ??= [lily(),painted(new T.CylinderGeometry(1,1,.1,10),0x3e9484,0,0,0)]
  const meshes=pads.map((geo,i)=>new T.InstancedMesh(geo,solid,i ? 50 : 25))
  const dummy=new T.Object3D()
  for(const mesh of meshes) mesh.count=0
  for(let i=0;i<75;i++) {
    const x=x0+random()*32-16, s=s0+random()*32-16
    if(roadDistance(x,s)<6.2) continue
    const size=.26+random()*.65
    dummy.position.set(x,height(x,s)+.09,-s)
    dummy.scale.set(size,.85,size)
    dummy.updateMatrix()
    const mesh=meshes[i%3 ? 1 : 0]
    mesh.setMatrixAt(mesh.count++,dummy.matrix)
  }
  group.add(...meshes)
}

// Each landmark has one moving assembly. Bake the other parts into its tile.
function landmark(world,x,s,parts,group,blocks) {
  const y=height(x,s), z=-s
  let pieces=[], pivot, move
  function add(geo,color,u,v,w) {
    pieces.push(painted(geo,color,u,v,w))
  }
  function box(color,u,v,w,width,h,d) {
    add(new T.BoxGeometry(width,h,d),color,u,v,w)
  }
  function animateAt(h,animate) {
    for(const piece of pieces) parts.push(piece.translate(x,y,z))
    pieces=[]
    pivot=h
    move=animate
  }
  function block(w,d,h) {
    blocks.push({x,s,w,d,h})
  }
  if(world===2) {
    animateAt(.55,(mesh,t)=>{
      mesh.position.y=y+.55+.13*Math.sin(t*1.6)
      mesh.rotation.z=.047*Math.sin(t*1.4)
    })
    add(new T.CylinderGeometry(1,.75,1.35,12).scale(5.3,1,1.55),0x236f7f,0,0,0)
    add(new T.CylinderGeometry(1,1,.22,12).scale(5.35,1,1.56),white,0,.62,0)
    box(0x664955,0,5,0,.18,9,.18)
    for(const side of [-1,1]) {
      const sail=new T.BoxGeometry(1,1,.14,6,1)
      const p=sail.attributes.position
      for(let i=0;i<p.count;i++) {
        const u=p.getX(i)+.5, v=p.getY(i)+.5
        p.setXYZ(i,side*(.21+u*4.4*(1-v*.97)),1.12+v*(side>0 ? 8 : 6),p.getZ(i)+Math.sin(u*Math.PI)*.74*(1-v))
      }
      if(side<0) sail.scale(1,1,-1)
      sail.computeVertexNormals()
      add(sail,side>0 ? 0xffecbc : 0xff99a1,0,0,0)
    }
    box(0xd54368,.84,9.25,0,1.6,.65,.08)
    block(9.8,2.9,10)
  } else if(world===3) {
    const levels=s%128===32 ? 3 : 4
    for(let i=0;i<levels;i++) {
      const w=4.8-i*.44, h=i*3.25
      box(red,0,h+1,0,w,3.8,w)
      box(black,0,h+1.4,0,w+.12,1.42,w+.12)
      for(let j=-2;j<=2;j++) box(white,j*w*.18,h+1.4,w*.5+.08,w*.13,1.18,.12)
      add(new T.CylinderGeometry(.7,w*1.28,1.52,4).rotateY(Math.PI/4),0x132c46,0,h+3.06,0)
      box(gold,0,h+2.28,0,w*1.83,.12,w*1.83)
    }
    const top=levels*3.25
    add(new T.ConeGeometry(.64,3,8),gold,0,top+1.5,0)
    block(5,5,top+3)
    animateAt(5.4,(mesh,t)=>mesh.rotation.z=.095*Math.sin(t*1.65))
    for(const side of [-1,1]) {
      box(black,side*3.3,-.56,2.8,.07,1.12,.07)
      add(new T.SphereGeometry(.57,10,7).scale(1,1.45,1),red,side*3.3,-1.7,2.8)
      box(gold,side*3.3,-2.61,2.8,.13,.39,.13)
    }
  } else if(world===4) {
    box(0x0b413f,0,2,0,2.5,6,2.5)
    for(let i=0;i<6;i++) box(gold,0,i*.8,0,2.7,.15,2.7)
    block(2.7,2.7,13)
    animateAt(8,(mesh,t)=>mesh.rotation.z=t*.13)
    for(const [r,color] of [[3.5,gold],[2.5,white],[1.5,gold]]) {
      add(new T.TorusGeometry(r,.19,6,36),color,0,0,0)
    }
    add(new T.SphereGeometry(1.25,12,8),0x00867c,0,0,0)
    for(let i=0;i<24;i++) {
      const a=i*Math.PI/12
      add(new T.ConeGeometry(.43,i%2 ? 1.3 : 2.4,5).rotateZ(-a),gold,4.2*Math.sin(a),4.2*Math.cos(a),0)
      add(new T.SphereGeometry(.38,6,4),i%2 ? 0x078f85 : red,2*Math.sin(a),2*Math.cos(a),0)
    }
  } else if(world===5) {
    box(black,0,4,0,.48,10,.48)
    box(white,0,.75,0,3,3,3)
    block(3,3,13)
    animateAt(9,(mesh,t)=>mesh.rotation.y=t*.42)
    for(const [u,v,w,width,h,color] of [[-2.5,2,0,4,4,red],[2.2,-1.6,0,5,1.8,0x125ce1],
      [2,1,1,2.5,2,gold],[-2,-1,-1,2,2,white]]) {
      box(black,u,v,w,width+.32,h+.32,.53)
      box(color,u,v,w,width,h,.6)
      box(black,u*.5,v,w,Math.abs(u),.14,.24)
      box(black,0,v*.5,w*.5,.16,Math.abs(v)+.16,Math.abs(w)+.16)
    }
  } else {
    for(const side of [-1,1]) {
      box(0x512c37,side*2.7,3,0,.26,8,.35)
      blocks.push({x:x+side*2.7,s,w:.26,d:.35,h:13})
    }
    add(new T.CylinderGeometry(3.9,3.9,.86,36).rotateX(Math.PI/2),0x194765,0,8,0)
    add(new T.TorusGeometry(3.9,.28,8,36),gold,0,8,.33)
    add(new T.TorusGeometry(.92,.17,6,24),gold,0,12.85,0)
    for(let i=0;i<12;i++) {
      const a=Math.PI*i/6
      add(new T.BoxGeometry(.19,i%3 ? .49 : .83,.13).rotateZ(-a),white,3.13*Math.sin(a),8+3.13*Math.cos(a),.52)
    }
    add(new T.BoxGeometry(.28,2.1,.18).rotateZ(.97),gold,-.84,8.57,.66)
    animateAt(8,(mesh,t)=>mesh.rotation.z=-t*.8)
    box(white,0,1.24,.82,.16,3.15,.12)
    add(new T.SphereGeometry(.37,10,6),red,0,0,.82)
  }
  const mesh=new T.Mesh(mergeGeometries(pieces),solid)
  mesh.position.set(x,y+pivot,z)
  mesh.castShadow=true
  mesh.userData.animate=t=>move(mesh,t+s)
  group.add(mesh)
}

export function exhibit(world,material,x0,s0,group,blocks,random) {
  const parts=[],panels=[]
  const lane=roadX(s0)+192*Math.round((x0-roadX(s0))/192)
  const feature=lane+(s0%128===32 ? 12.5 : -12.5)
  const scenic=Math.abs(s0%64)===32 && roadDistance(feature,s0)>=12.4
  if(scenic && Math.round(feature/32)*32===x0) landmark(world,feature,s0,parts,group,blocks)
  function shape(geo,color,x,y,z) {
    parts.push(painted(geo,color,x,y,z))
  }
  function box(color,x,y,z,w,h,d) {
    shape(new T.BoxGeometry(w,h,d),color,x,y,z)
  }
  function panel(x,y,z,w,h,angle=0,tilt=0) {
    panels.push(new T.PlaneGeometry(w,h).rotateZ(tilt).rotateY(angle).translate(x,y,z))
  }
  for(const dx of [-10,0,10]) for(const ds of [-10,0,10]) {
    const x=x0+dx+random()*3-1.5, s=s0+ds+random()*3-1.5, z=-s
    const gap=roadDistance(x,s)
    if(gap<8 || (scenic && Math.abs(x-feature)<10 && Math.abs(s-s0)<15)) continue
    // Narrow broad cutouts on the inside of a bend to keep the route visible.
    const y=height(x,s), h=Math.min(7+random()*6,(gap-5)*1.3), angle=(random()-.5)*1.3
    if(world===2) {
      if(random()<.4) {
        panel(x,y+h*.45,z,h,h,angle)
        panel(x,y+h*.46,z,h*.86,h,angle+Math.PI/2)
        blocks.push({x,s,w:1,d:1,h})
      }
    } else if(world===3) {
      if(dx===10 && ds===0 && gap>11) {
        for(const sign of [-1,1]) {
          box(red,x+sign*2.7,y+3.6,z,.6,9,.6)
          box(black,x+sign*2.7,y+.4,z,.75,2,.75)
          blocks.push({x:x+sign*2.7,s,w:.6,d:.6,h:9})
        }
        box(red,x,y+6.6,z,8,.5,.5)
        box(red,x,y+8,z,9,.55,.72)
        box(black,x,y+8.45,z,10,.4,1)
        box(gold,x,y+7.3,z,.72,1.4,.34)
      } else if(random()<.57) {
        panel(x,y+h*.38,z,h*1.1,h,x>0 ? Math.PI+angle : angle)
      }
    } else if(world===4) {
      panel(x,y+h*.46,z,h,h,angle)
      box(0x743c1f,x,y+1,z,.7,3,.7)
      blocks.push({x,s,w:.8,d:.8,h})
      for(let j=0;j<5 && gap>11;j++) {
        const px=x+random()*6-3,pz=z+random()*6-3
        const size=.2+random()*.46
        shape(new T.BoxGeometry(size,size,size).rotateZ(.78).rotateY(.6),[gold,0x098175,red,white][j%4],px,y+random()*4,pz)
      }
    } else if(world===5) {
      if(gap<10 || random()<.2) continue
      const w=Math.min(5+random()*3,(gap-5)*1.11), top=h*(.8+random()*1.3)
      const paint=[red,white,0x195bc2,gold][Math.floor(random()*4)]
      box(black,x,y+top/2-1,z,w,top+2,w)
      for(const sign of [-1,1]) {
        const rotation=Math.floor(random()*4)*Math.PI/2
        panels.push(new T.PlaneGeometry().rotateZ(rotation).scale(w,top,1)
          .translate(x,y+top*.5,z+sign*(w*.5+.02)))
        box(paint,x+sign*w*.5,y+top*.47,z,.12,top*.89,w-.48)
        box(black,x+sign*w*.5,y+top*.67,z,.18,.3,w)
      }
      blocks.push({x,s,w,d:w,h:top})
    } else {
      if(random()<.28) continue
      const size=h*.28
      shape(new T.SphereGeometry(size,10,7).scale(1,.65,1),0xbc5729,x,y+h*.49,z)
      if(random()<.62) {
        panel(x,y+h*.57,z+size,h*.65,h*.73,angle*.35,angle)
        shape(new T.CylinderGeometry(size*.43,size*.67,h*.56,7),0xb55525,x,y+h*.2,z)
        blocks.push({x,s,w:size,d:size,h:h*.81})
      } else {
        for(const sign of [-1,1]) {
          const px=x+sign*size*.53
          box(0x482337,px,y+2,z,.17,h*.63,.17)
          blocks.push({x:px,s,w:.17,d:.17,h:h*.7})
        }
      }
    }
  }
  if(world===2) pond(group,x0,s0,random)
  for(const [list,paint] of [[parts,solid],[panels,material]]) {
    if(!list.length) continue
    const mesh=new T.Mesh(mergeGeometries(list),paint)
    mesh.castShadow=true
    group.add(mesh)
  }
}
