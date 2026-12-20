// Fixed clocks driving production movement. The one deliberate substitution
// is the sealed 20 Hz camera path used to compare old and new sound design.
import {createVisit, idle} from '../../apps/web/src/simulation'
import {createCadence} from '../../apps/web/src/cadence'
import {readerTiming} from '../../apps/web/src/gait'
import {anchors, hall} from '../../apps/web/src/world'

export function comparison(shot) {
  const cadence=createCadence()
  const smooth=(d,a,b)=>{
    const v=Math.min(1,Math.max(0,(d-a)/(b-a)))
    return v*v*(3-2*v)
  }
  const finalTilt=Math.atan((hall.eye-anchors.table.look[1])/(hall.approachZ-hall.length-hall.tableZ))
  return shot.map((p,i)=>{
    const previous=shot[i-1]??p
    // The 800 × 500 baseline stored pitch as an offset from an aisle tilt.
    const tilt=.068+(Math.PI/45-.068)*(1-smooth(p.distance,4,11))
    const pitch=p.pitch-(tilt+(finalTilt-tilt)*smooth(p.distance,17,hall.length))
    const ear={x:0,y:hall.eye,z:hall.approachZ-p.distance,yaw:p.yaw,pitch}
    const dt=p.time-previous.time
    const travel=Math.abs(p.distance-previous.distance)
    const contacts=cadence.advance(p.time,dt,ear,travel,'guided',previous.readerTime,p.readerTime)
    return {ear,dt,time:p.time,travel,contacts,close:false}
  })
}

const dt=1/60
function walk(duration,init,control) {
  const visit=createVisit(0)
  visit.explore()
  init(visit)
  const frames=[]
  for(let i=0;i<Math.round(duration/dt);i++) {
    const time=i*dt
    const {freeze,muted,cue,ear:anchor,...motion}=control(visit,i,time)
    const input={...idle,...motion}
    const {contacts,travel}=freeze||!i ? {contacts:[],travel:0} : visit.advance(dt,input,0)
    // Suppress hidden simulation time and preserve the exact within-frame
    // crossing when rebasing a cut or a pause to the recording clock.
    const {v}=visit
    for (const h of contacts) h.time+=time-v.time
    frames.push({time,dt,ear:anchor??{...v.pose,y:hall.eye},contacts,close:!!anchor,
      travel,simulation:v.time,readerTime:v.readerTime,waiting:v.waiting,paused:!!(freeze||muted),cue,
      forward:input.forward,right:input.right,mode:v.mode,phase:v.phase})
  }
  return frames
}

// Solve the visitor's input strength, not either voice's trigger time.
// At 1.35 s the second free heel and third sandal share a physical impact.
function duetSpeed() {
  const target=readerTiming.first+2*readerTiming.step
  let min=.34,max=1
  for(let i=0;i<26;i++) {
    const strength=(min+max)/2
    const take=walk(target+.1,()=>{},()=>({forward:strength}))
    const contact=take.flatMap(f=>f.contacts).filter(h=>h.owner==='visitor')[1]
    if (!contact || contact.time>target) min=strength
    else max=strength
  }
  return max
}

// Reach the shelf before her via the stationary table route, physically
// occupy her path, then move away. No pose or contact injection.
export function blocked() {
  return walk(23,v=>{v.direct();v.explore()},(visit,i,t)=>{
    if(t<3.3)return {forward:-1}
    if(t<5.5)return {right:1}
    if(t>=14.5 && t<15.9)return {forward:1}
    return {}
  })
}

export function scenes() {
  const speed=duetSpeed()
  const duet=walk(6.5,()=>{},(v,i,t)=>({forward:t>2?1:speed}))
  const reader=walk(16,()=>{},(v,i,t)=>{
    const turn=t>=3.7 && t<5.7?1:t>=8.5&&t<10.5?-1:0
    return {turn:turn*Math.PI/(2*1.58)}
  })
  const visitor=walk(9,v=>{for(let i=0;i<16*60;i++) v.advance(dt,idle,0)},(v,i,t)=>{
    if(t<2.2) return {forward:1}
    if(t<3.6) return {forward:-1}
    if(t<6.4) return {right:1}
    if(t<7.5) return {right:-1}
    return {turn:1}
  })
  const guide=walk(24,v=>v.join(0),()=>({}))
  let saved
  const transfer=walk(18,v=>v.join(0),(visit,i,t)=>{
    const {v}=visit
    if(i===120) visit.pause(true)
    if(i===180) visit.pause(false)
    if(t>=2&&t<3) return {freeze:true}
    if(i===216) visit.explore()
    if(t>=3.6&&t<4.8) return {right:-1}
    if(i===312) {saved=visit.inspect(); v.shelf=true}
    if(t>=5.2&&t<6.4) return {
      ear:{x:2.52,y:1.6,z:-11.84,yaw:Math.atan2(2.02,2.21),pitch:-Math.atan2(.13,Math.hypot(2.02,2.21))},
      cue:i%14===0?'rub':undefined,
    }
    if(i===384) visit.restore(saved)
    if(i===450) visit.direct()
    if(i===510) {saved=visit.inspect(); v.phase='measure'}
    if(t>=8.5&&t<10) {
      const [x,y,z]=anchors.measure.eye
      return {ear:{x,y,z,yaw:0,pitch:Math.atan2(anchors.measure.look[1]-y,z-anchors.measure.look[2])},cue:i===558?'chime':i<554&&i%8===0?'dial':undefined}
    }
    if(i===600) visit.restore(saved)
    if(i===630) visit.join(0)
    return {muted:t>=12.1&&t<13.6}
  })
  return {duet,reader,visitor,guide,transfer}
}
