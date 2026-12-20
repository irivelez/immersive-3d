import { hall, type Point, type Pose, type Motion, type Mode, type Phase, type Contact, type Owner } from './world'
import { readerPath, readerTiming } from './gait'
import { stepFrom, apart, readerClear, safe } from './navigation'
import { createGuide } from './guide'
import { createCadence } from './cadence'

const clamp = (value:number, min:number, max:number) => Math.max(min, Math.min(max,value))
const door = (tall:number):Pose => ({x:0,z:hall.approachZ,yaw:.075*tall,pitch:-Math.PI/45})
const table:Pose = {x:0,z:hall.approachZ-hall.length,yaw:0,pitch:-Math.atan2(.58,1.15)}
export const idle:Motion = {forward:0, right:0, turn:0, tilt:0}
export const portrait = (w:number,h:number) => clamp((1.2-w/h)/.7,0,1)

// The body always owns a real place on the floor, even when the lens is
// inspecting the instrument. A tour supplies desired steps to the same solver.
export function createVisit(tall:number, reduced=false) {
  const v = {
    pose:door(tall), time:0, readerTime:0, waiting:false, entered:false,
    phase:'arrival' as Phase, mode:'free' as Mode, progress:0, shelf:false,
    reduced, bounce:true, mm:0, trial:5000,
  }
  const gait = createCadence()
  let guide:ReturnType<typeof createGuide> | undefined
  let velocityX=0, velocityZ=0, pace=1
  function brake() { velocityX=velocityZ=0 }
  function endTour() {
    guide=undefined
    v.mode='free'
    v.progress=0
    brake()
  }
  function explore() {
    if(v.mode!=='free') endTour()
    v.entered=true
    v.phase='explore'
  }
  function look(yaw:number,pitch:number) {
    v.pose.yaw=(v.pose.yaw+yaw)%(Math.PI*2)
    v.pose.pitch=clamp(v.pose.pitch+pitch,-1.48,1.46)
  }
  function join(aspect:number) {
    explore()
    brake()
    guide=createGuide(v.pose,v.readerTime,aspect)
    v.mode='guided'
  }
  function pause(value:boolean) {
    brake()
    if(guide) v.mode=value?'paused':'guided'
  }
  function place(pose:Pose) {
    endTour()
    gait.reset()
    v.pose={...pose,...safe(pose,readerPath(v.readerTime))}
  }
  function home(aspect:number,reset:boolean) {
    if(reset) {
      v.time=v.readerTime=0
      v.entered=v.waiting=v.shelf=false
      pace=1
      v.trial=5000
      v.mm=0
    }
    place(door(aspect))
    v.phase='arrival'
  }
  function direct() {
    place(table)
    v.entered=true
    v.phase='table'
  }
  function faceDoor(aspect:number) {
    if(v.phase==='arrival') v.pose=door(aspect)
  }
  function inspect() {
    pause(true)
    return {pose:{...v.pose}, phase:v.phase}
  }
  function restore(saved:ReturnType<typeof inspect>) {
    v.pose={...saved.pose,...safe(saved.pose,readerPath(v.readerTime))}
    v.phase=saved.phase
    v.shelf=false
    brake()
  }
  // Slow before an occupied stretch of floor. Keep her gait clock and
  // contacts together while yielding. No position correction moves the guest.
  function advanceReader(dt:number,first:Point,before:Point) {
    if(!v.entered || v.reduced) return
    const now=v.readerTime
    if(now<readerTiming.last) {
      const slow=!readerClear(v.pose,readerPath(now+.21))
      const target=slow?.24:1
      pace+=clamp(target-pace,-dt*4,dt*3)
      const next=now+dt*pace
      const candidate=readerPath(next)
      v.waiting=!readerClear(v.pose,candidate) || !apart(first,before,v.pose,candidate)
      if(v.waiting) {pace=0;return}
      v.readerTime=next
    } else {
      v.waiting=false
      v.readerTime+=dt
    }
  }
  function manual(input:Motion,dt:number) {
    if(input.turn||input.tilt) look(input.turn*1.58*dt,input.tilt*1.2*dt)
    const scale=hall.speed/Math.max(1,Math.hypot(input.forward,input.right))
    const s=Math.sin(v.pose.yaw), c=Math.cos(v.pose.yaw)
    const dx=scale*(s*input.forward+c*input.right)-velocityX
    const dz=scale*(s*input.right-c*input.forward)-velocityZ
    const acceleration=(input.forward||input.right)?8:13
    const a=v.reduced?1:Math.min(1,acceleration*dt/(Math.hypot(dx,dz)||1))
    velocityX+=dx*a
    velocityZ+=dz*a
    return {dx:velocityX*dt,dz:velocityZ*dt}
  }
  function advance(dt:number,input:Motion,aspect:number,idleLead=0) {
    const contacts:Contact[]=[]
    let travel=0
    const n=Math.ceil(dt*60)
    const first={x:v.pose.x,z:v.pose.z}
    const before=readerPath(v.readerTime)
    for(let i=0;i<n;i++) {
      const step=dt/n
      v.time+=step
      const prev=v.readerTime
      advanceReader(step,first,before)
      let owner:Owner='still', distance=0
      if(v.phase==='explore'&&!v.shelf&&v.mode!=='paused') {
        const shot=guide?.advance(step,v.pose,v.readerTime,aspect)
        if(shot) {
          v.pose.yaw=shot.yaw
          v.pose.pitch=shot.pitch
          v.progress=shot.progress
        }
        // Continue the world before the first input timestamp. Only the
        // visitor's new command waits for the matching substep.
        const {dx,dz}=shot??manual(i*step+1e-9<idleLead?idle:input,step)
        if(dx||dz) {
          const resolved=stepFrom(first,before,v.pose,dx,dz,readerPath(v.readerTime))
          v.pose.x=resolved.x
          v.pose.z=resolved.z
          distance=resolved.travel
          travel+=distance
          if(distance>0) owner=shot?'guided':'free'
        }
        if(shot?.done) {
          endTour()
          v.phase='table'
        }
      }
      contacts.push(...gait.advance(v.time,step,v.pose,distance,owner,prev,v.readerTime))
    }
    return {travel,contacts}
  }
  return {v,explore,join,look,pause,direct,home,faceDoor,inspect,restore,advance,brake,endTour}
}
