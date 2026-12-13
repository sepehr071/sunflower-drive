import { roadX } from './world.js'
import { start } from './drive.js'

// Each pair is distance along the road and offset from its centre, in metres.
export const worlds = [
  {name:'Sunflower Drive',artist:'Van Gogh',fog:0x729fc2,car:'Sunset Classic',
    task:'Weave through the drops',route:[[18,-1.7],[46,2],[77,-2],[112,2]]},
  {name:'Cube Village',artist:'Picasso',fog:0xffc991,car:'Cube Pickup',
    task:'Catch the moving cubes',route:[[28,-1],[61,1],[98,-1],[139,1],[177,-1]]},
  {name:'Lily Lagoon',artist:'Monet',fog:0xbcdcd7,car:'Mint Roadster',
    task:'Pass lilies at 30 km/h or less',route:[[28,1.6],[66,-1.8],[113,1.8],[162,-1.6]]},
  {name:'Indigo Tide',artist:'Hokusai',fog:0xffe6bf,car:'Indigo Coupe',
    task:'Alternate flying and landing',route:[[44,0],[100,0],[158,0],[216,0]]},
  {name:'Golden Grove',artist:'Klimt',fog:0xe9b960,car:'Gold Tourer',
    task:'Stop on gold for 1 second',route:[[31,-1.2],[71,1.4],[114,-1.4],[170,1.2]]},
  {name:'Primary City',artist:'Mondrian',fog:0xd9e1eb,car:'Grid Racer',
    task:'Match the named shape',route:[[23,1.85],[54,-1.85],[92,-1.85],[129,1.85],[162,-1.85],[197,1.85]]},
  {name:'Dusk of Time',artist:'Dalí',fog:0xffb76b,car:'Dreamliner',
    task:'Get each clock in 6 seconds',route:[[24,-1.9],[62,1.9],[101,-2],[145,2],[186,-2],[228,1.9]]}
]
export const nextWorld = world => (world+1)%worlds.length
export const shapes = ['red circle','blue diamond','yellow square']

export function journey(world=0) {
  const drops=worlds[world].route.map(([s,offset],i)=>{
    const point={s,x:roadX(s)+offset}
    if(world===3) point.air=i%2===0
    if(world===5) {
      point.otherX=roadX(s)-offset
      point.shape=[1,0,2,1,2,0][i]
    }
    return point
  })
  const end=drops.at(-1).s+36
  const portal={x:roadX(end),s:end}
  let previousX=0, previousS=0, time=0
  const trip={
    world,drops,portal,index:0,charge:0,remaining:null,missed:false,
    get target() { return drops[this.index] ?? portal },
    retry(car) {
      const s=Math.max(0,this.target.s-(this.target.air ? 39 : 24))
      previousX=roadX(s)
      previousS=s
      const angle=Math.atan2(roadX(s+5)-previousX,5)
      Object.assign(car,start(),{x:previousX,s,angle,distance:car.distance})
      this.charge=0
      this.remaining=null
      this.missed=false
    },
    update(car,dt) {
      time+=dt
      if(world===1) {
        drops.forEach((point,i)=>{
          const side=worlds[world].route[i][1]
          // Keep the first and last outside the centre lane even when Cruise matches the rhythm.
          const wave=Math.cos(1.48*time+i*1.7)
          const offset=i===0 || i===drops.length-1 ? 2.08+.42*wave : .6+1.66*wave
          point.x=roadX(point.s)+side*offset
        })
      }
      const point=this.target
      const {x,s,speed,altitude}=car
      const dx=x-previousX, ds=s-previousS
      // Check the path between frames so a fast car can't skip a narrow target.
      const t=ds ? (point.s-previousS)/ds : 0
      const crossed=t>0 && t<=1
      const lateral=Math.abs(previousX+dx*t-point.x)
      previousX=x
      previousS=s
      const radius=point.air ? 5 : world===4 ? 2.45 : 1.48
      this.missed=s>point.s+radius || Math.abs(x-point.x)>48 || point.s-s>90
      if(point===portal) return altitude===0 && crossed && lateral<=3.2
      if(world===6 && this.index>0) {
        if(this.remaining===null && Math.abs(speed)>.1) this.remaining=6
        if(this.remaining!==null) this.remaining=Math.max(0,this.remaining-dt)
        if(this.remaining===0) {
          this.missed=true
          return false
        }
      }
      const close=Math.hypot(x-point.x,s-point.s)<=radius
      const hit=close || (crossed && lateral<=radius)
      const level=point.air ? altitude>=14 : altitude===0
      if(world===4) {
        this.charge=level && close && Math.abs(speed)<1 ? this.charge+dt : 0
        if(this.charge<1) return false
      }
      if(!hit || !level || (world===2 && Math.round(Math.abs(speed)*3.6)>30)) return false
      this.index++
      this.charge=0
      this.remaining=world===6 && this.target!==portal ? 6 : null
      this.missed=false
      return false
    }
  }
  return trip
}
