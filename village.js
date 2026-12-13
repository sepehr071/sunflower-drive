import * as T from 'three'
import { height, roadDistance, roadX } from './world.js'

const ink=0x211c34, cream=0xffecb5, gold=0xffb52b, red=0xe74632, blue=0x286fa5
const walls=[cream,0xe06a42,0x459995,gold,0xf6ad87]
const colors={K:ink,W:cream,G:gold,R:red,B:blue,T:0x269c93}
const face=[
  '   KKKKKK  ',
  ' KKKKGGKKK ',
  ' KWWWWGRRKK',
  'KKKKWWGRRRK',
  'KWKWWGGKKRK',
  'KWWWWGGWKWW',
  'TWWKGGGRRRK',
  'TWWWKKKRRRK',
  ' WWWRRRRRK ',
  '  WKKKKRR  ',
  '   WWRRR   ',
  '    WWR    '
]

export function village() {
  const geo=new T.BoxGeometry()
  const material=new T.MeshBasicMaterial({vertexColors:true})
  const normal=geo.attributes.normal
  const shade=[]
  for(let i=0;i<normal.count;i++) {
    const light=normal.getY(i)>0 ? 1.24 : normal.getY(i)<0 ? .29 : normal.getX(i) ? .56 : .93
    shade.push(light,light,light)
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(shade,3))
  const dummy=new T.Object3D(), tint=new T.Color()
  return function build(x0,s0,group,blocks,random) {
    const cubes=[]
    function cube(x,y,s,size,color) {
      cubes.push({x,y,s,size,color})
    }
    function mask(x,s) {
      const y=height(x,s)
      for(let j=0;j<3;j++) cube(x,y+j*1.6,s,1.63,[ink,blue,red][j])
      face.forEach((row,j)=>{
        for(let i=0;i<row.length;i++) {
          const key=row[i]
          if(key===' ') continue
          const depth=key==='G' ? .48 : key==='K' ? .23 : 0
          cube(x+(i-5)*.81,y+(15-j)*.81,s-depth,.81,colors[key])
        }
      })
      blocks.push({x,s,w:1.6,d:1.6,h:13})
    }
    function house(x,s) {
      const y=height(x,s), floors=1+Math.floor(random()*4)
      const wall=walls[Math.floor(random()*walls.length)]
      for(let n=0;n<floors;n++) {
        const yy=y+n*3.6
        for(const sign of [-1,1]) {
          const xx=x+sign*1.8
          cube(xx,yy,s,3.6,n%2 ? cream : wall)
          cube(xx,yy,s-1.82,1.18,n===0 ? ink : blue)
          cube(xx+.19,yy+.15,s-2.42,.52,n%2 ? gold : cream)
          if(n>0) cube(x+sign*3.6,yy,s,.92,ink)
        }
      }
      cube(x,y+3.6*floors-.16,s,3.34,random()<.5 ? red : gold)
      blocks.push({x,s,w:7.2,d:4.7,h:3.6*floors+1.51})
    }
    function tree(x,s) {
      const y=height(x,s), size=1.28+random()*.68
      const leaf=random()>.31 ? [0x115e63,0x119485,0x8cbe67] : [0x9b3632,red,gold]
      for(let j=0;j<4;j++) cube(x,y+j*.8,s,.81,ink)
      for(let j=0;j<3;j++) {
        cube(x,y+2.6+size*(j+.5),s,size,leaf[j])
        if(j<2) cube(x+(j ? size : -size),y+2.6+size*(j+.5),s,size,leaf[j+1])
      }
      blocks.push({x,s,w:.85,d:.85,h:2.6+size*3})
    }
    const landmark=roadX(s0)+(s0%128===32 ? 12 : -12)
    const hasMask=Math.abs(s0%64)===32 && Math.round(landmark/32)*32===x0 && roadDistance(landmark,s0)>10
    if(hasMask) mask(landmark,s0)
    for(const dx of [-10,0,10]) for(const ds of [-10,0,10]) {
      const x=x0+dx, s=s0+ds, gap=roadDistance(x,s)
      if(gap<7 || (hasMask && Math.abs(landmark-x)<9 && ds<=0)) continue
      if(x0===0 && s0===0 && dx===10 && ds===10) continue
      if(gap>11 && random()<.45) house(x,s)
      else if(random()<.7) tree(x,s)
    }
    for(let i=0;i<27;i++) {
      const x=x0+Math.floor(random()*32)-16, s=s0+Math.floor(random()*32)-16
      if(roadDistance(x,s)>5) cube(x,height(x,s),s,.4+random()*.6,i%2 ? gold : 0x209985)
    }
    // Floating islands are above the flight ceiling.
    if(random()<.32) {
      const y=42+12*random()
      for(let j=-2;j<=2;j++) cube(x0+j*4,y,s0,4,cream)
      cube(x0,y+4,s0,4,0xfffcde)
      cube(x0-4,y+4,s0,4,0xfffcde)
    }
    const mesh=new T.InstancedMesh(geo,material,cubes.length)
    cubes.forEach(({x,y,s,size,color},i)=>{
      dummy.position.set(x,y,-s)
      dummy.scale.setScalar(size)
      dummy.updateMatrix()
      mesh.setMatrixAt(i,dummy.matrix)
      mesh.setColorAt(i,tint.setHex(color))
    })
    mesh.castShadow=true
    group.add(mesh)
  }
}
