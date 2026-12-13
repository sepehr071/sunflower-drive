import * as T from 'three'
import { canvas, texture, dab } from './paint.js'

const ink='#152845', paper='#ffefd2', gold='#ffc343'
const rand=Math.random
function path(c,d,fill,line,width=2) {
  const shape=new Path2D(d)
  if(fill) { c.fillStyle=fill; c.fill(shape) }
  if(line) { c.strokeStyle=line; c.lineWidth=width; c.stroke(shape) }
}

function* willow(c) {
  path(c,'M213 512 Q275 333 152 140 L249 223 280 109 268 250 388 138 Q233 349 283 512Z','#534764')
  for(let i=0;i<380;i++) {
    if(i && i%24===0) yield
    let x=256+(rand()-.5)*450
    const y=43+rand()*80+Math.abs(x-256)*.32
    const length=50+rand()*225
    for(let j=0;j<length;j+=5) {
      x+=rand()*4-2
      dab(c,['#327d68','#679665','#a6ba70','#316967','#7cad85','#ded582'][i%6],x,y+j,2+rand()*5,10,rand()-.5)
    }
  }
}

function wave(c) {
  path(c,'M0 512 Q139 428 165 233 C193 23 426 5 485 188 C299 78 250 343 512 512Z','#164781',ink,6)
  for(let i=0;i<12;i++) {
    path(c,`M${18+i*39} 512 Q${141+i*12} 389 ${173+i*12} 245 Q${210+i*10} ${60+i*6} 401 122`,null,i%2 ? '#6cb4c7' : paper,i%3 ? 5 : 12)
  }
  path(c,'M105 399 Q153 332 152 204 Q166 99 242 77 L208 51 292 57 Q399 19 477 130 L500 192 Q454 144 442 169 Q430 120 400 160 Q343 107 317 191 L305 149 Q254 175 273 228 L231 193 194 299 179 267Z',paper,ink,3)
  for(let i=0;i<120;i++) {
    const x=125+rand()*372
    dab(c,paper,x,rand()*97+Math.abs(x-312)*.52,rand()*6,rand()*7)
  }
}

function spiralTree(c) {
  c.lineCap='round'
  path(c,'M149 512 Q255 484 226 153 L260 71 Q261 493 351 512Z','#643217',gold,7)
  for(let i=0;i<12;i++) {
    const sign=i%2 ? 1 : -1, r=i<2 ? 51 : 66
    const x=256+sign*(i<2 ? 61 : i%4<2 ? 160 : 90), y=59+i*32
    c.beginPath()
    c.moveTo(251,y+102)
    c.quadraticCurveTo(259,y+76,x,y+r)
    for(let a=0;a<15;a+=.1) {
      const size=r*(1-a/15)
      c.lineTo(x+sign*Math.sin(a)*size,y+Math.cos(a)*size)
    }
    for(const [color,width] of [['#4b231c',19],['#ffe68a',12],['#bb7024',6]]) {
      c.strokeStyle=color
      c.lineWidth=width
      c.stroke()
    }
    dab(c,i%3 ? '#21968a' : '#dc4a27',x,y,7,7)
  }
  for(let i=0;i<110;i++) {
    c.fillStyle=[gold,'#fff2bf','#ad3716','#0c4546'][i%4]
    c.fillRect(rand()*500,rand()*438,5+rand()*9,5+rand()*10)
  }
}

function facade(c) {
  c.fillStyle='#10121b'
  c.fillRect(0,0,512,512)
  for(const [x,y,w,h,tint] of [[12,12,126,185,paper],[12,210,126,125,'#0747ad'],[12,348,126,152,paper],
    [151,12,349,323,'#f52819'],[151,348,221,152,paper],[385,348,115,75,gold],[385,436,115,64,paper]]) {
    c.fillStyle=tint
    c.fillRect(x,y,w,h)
  }
}

function clock(c) {
  path(c,'M65 220 C40 -10 441 -36 446 201 C455 490 339 551 301 440 Q289 307 174 334 Q71 343 65 220Z','#c16c22',ink,7)
  path(c,'M70 196 C65 -11 435 -8 434 193 Q412 471 324 436 Q317 289 174 315 Q76 311 70 196Z','#fbe4b7',gold,9)
  c.font='bold 41px Georgia'
  c.textAlign='center'
  c.fillStyle=ink
  for(let i=1;i<=12;i++) {
    const a=i*Math.PI/6, x=Math.sin(a), y=-Math.cos(a)
    c.fillText(i,252+146*x+82*Math.max(y,0)**5,187+115*y+112*Math.max(y,0)**4)
  }
  path(c,'M129 124 L258 175 344 356 247 185Z',ink,ink,5)
  dab(c,ink,253,179,14,14)
}

const palettes=[
  ['#fff0ad','#2e5696'],['#ffb060','#3f719c'],['#ffdaca','#7b94d2'],
  ['#ffeacf','#5e9fb7'],['#edb444','#231630'],['#ffecc7','#a2c9ed'],['#ffb851','#213069']
]

function* horizon(world) {
  const c=canvas(1536,512)
  const [low,high]=palettes[world]
  const gradient=c.createLinearGradient(0,420,0,0)
  gradient.addColorStop(0,low)
  gradient.addColorStop(1,high)
  c.fillStyle=gradient
  c.fillRect(0,0,1536,512)
  if(world===2) {
    c.globalAlpha=.35
    for(let i=0;i<9000;i++) {
      if(i && i%750===0) yield
      const x=rand()*1536,y=rand()*420
      dab(c,['#fee5cd','#ffbabc','#e6e1f9','#aba0d3'][i%4],x,y,rand()*25,rand()*4,.08*Math.sin(x/90))
    }
    for(let i=0;i<550;i++) {
      const a=i*2.4,r=35+rand()*74
      dab(c,i%2 ? '#f3a286' : '#fff3ca',904+Math.cos(a)*r,236+Math.sin(a)*r,rand()*20,2+rand()*4)
    }
    c.globalAlpha=1
  }
  if(world===4) {
    for(let i=0;i<2000;i++) dab(c,i%2 ? gold : paper,rand()*1536,rand()*450,rand()*2,rand()*3)
    for(let i=0;i<72;i++) {
      const angle=Math.PI*i/36
      dab(c,i%3 ? gold : paper,904+Math.cos(angle)*111,236+Math.sin(angle)*111,i%3 ? 18 : 51,3.8,angle)
    }
    dab(c,ink,904,236,96,96)
    dab(c,gold,904,236,90,90)
    dab(c,'#135152',904,236,72,72)
  }
  if(world===5) {
    for(let i=0;i<12;i++) {
      const y=70+Math.floor(rand()*5)*46
      c.fillStyle=ink
      c.fillRect(i*128,y,128,40)
      c.fillRect(i*128,0,4,y)
      c.fillStyle=['#fffaf1','#ffbc0a','#e73024','#176abb'][i%4]
      c.fillRect(i*128+4,y+4,120,32)
    }
  } else if(world===6) {
    dab(c,'#ff9947',788,245,88,88)
    dab(c,'#fff2c6',788,245,81,81)
    dab(c,'#32284a',765,226,79,79)
  } else {
    const r=world===2 ? 40 : 64
    dab(c,world===3 ? '#de4133' : '#fff3b7',world===3 ? 609 : 904,236,r,r)
  }
  if(world===3) {
    path(c,'M345 467 Q684 377 826 228 L880 228 Q977 368 1341 467Z',ink)
    path(c,'M712 326 L826 228 880 228 965 325 888 281 897 325 854 270 793 311 810 275Z',paper)
    for(let i=0;i<19;i++) {
      const x=rand()*1536,y=40+rand()*170
      dab(c,paper,x,y,45+rand()*80,2+rand()*4)
    }
    for(const [x,y] of [[679,250],[741,217],[812,182],[896,157],[965,123]]) {
      path(c,`M${x} ${y} q20 -8 35 12 q14 -25 36 -25 q-22 8 -35 34 q-16 -23 -36 -21Z`,ink)
    }
  }
  for(let layer=0;layer<3;layer++) {
    c.fillStyle=world===2 ? '#669789' : world===6 ? '#b95836' : ink
    c.globalAlpha=.16+layer*.15
    c.beginPath()
    c.moveTo(0,512)
    for(let x=0;x<=1536;x+=8) {
      const a=x*Math.PI/768
      c.lineTo(x,393+layer*22+25*Math.sin(a*5+layer)+9*Math.sin(a*14)+rand()*5)
    }
    c.lineTo(1536,512)
    c.fill()
  }
  c.globalAlpha=1
  return c
}

// Keep one set of textures per painting, shared by every road tile and replay.
export function gallery(portrait) {
  const cache=[], painting=[]
  function* paint(world) {
    const sky=yield* horizon(world)
    yield
    const motif=canvas(512,512)
    if(world===0) {
      for(let i=0;i<17;i++) {
        motif.translate(256,256)
        motif.rotate(Math.PI*2/17)
        dab(motif,gold,0,127,29,100)
        motif.translate(-256,-256)
      }
      dab(motif,'#693417',256,256,99,99)
    } else if(world===2) yield* willow(motif)
    else [wave,spiralTree,facade,clock][world-3](motif)
    yield
    const cover=canvas(512,512)
    cover.drawImage(sky.canvas,512,0,512,512,0,0,512,512)
    cover.drawImage(motif.canvas,21,42,470,470)
    const panorama=texture(sky)
    panorama.wrapS=T.RepeatWrapping
    const material=new T.MeshBasicMaterial({map:texture(motif),alphaTest:.4,side:T.DoubleSide})
    cache[world]={panorama,material,cover:texture(cover)}
  }
  // Spread thousands of brush strokes across the approach to the portal.
  function prepare(world) {
    if(world===1 || cache[world]) return true
    const job=painting[world] ??= paint(world)
    if(!job.next().done) return false
    painting[world]=null
    return true
  }
  function get(world) {
    // A fast arrival can still finish the remaining strokes synchronously.
    while(!prepare(world)) {}
    return cache[world]
  }
  return {get,prepare,preview:world=>world===1 ? portrait : get(world).cover}
}
