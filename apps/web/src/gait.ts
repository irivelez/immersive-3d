import { hall } from './world'

const {sin,cos,PI,min,max}=Math
const clamp = (n:number,lo:number,hi:number) => min(hi,max(lo,n))
const step=.54, first=step/2
const turn=2.5, straight=-hall.shelfZ-hall.readerLead-turn, curve=turn*PI/2
const endX=hall.shelfX-.55, length=straight+curve+endX-turn-hall.readerX
// Snap the end of a roughly 1.32 second deceleration to a real footfall.
// For the 15.037 m route this is the 24th contact, at 12.69 s.
const last=first+step*Math.round((length/hall.speed+.66-first)/step)
const braking=2*(last-length/hall.speed)

// A line and a circular fillet meet the shelf at a right angle. Each planted
// sandal samples this curve once at its contact time, independent of the pelvis.
export function readerPath(t:number) {
  const b=clamp(t-(last-braking),0,braking)
  const d=hall.speed*(min(t,last)-b*b/(2*braking))
  const yaw=-clamp((d-straight)/turn,0,PI/2)
  const x=hall.readerX+turn*(1-cos(yaw))+max(0,d-straight-curve)
  const z=-hall.readerLead-min(d,straight)+turn*sin(yaw)
  return {x,z,yaw}
}

const touchA=last+.79, touchB=touchA+1.32, release=touchB+.67
export const readerTiming = {first,last,step,touchA,touchB,release,settled:release+1.04}

// Sample the axial path at mid-stance, then offset to the appropriate track.
// The pose, impact emitter and floor contact all use this same footprint.
export const heelOffset=.062
export function footprint(time:number, side:-1|1) {
  const {x,z,yaw}=readerPath(time+first)
  return {x:x+side*.065*cos(yaw), z:z-side*.065*sin(yaw), yaw}
}

export function readerFoot(time:number,foot:'left'|'right') {
  const {x,z,yaw}=footprint(time,foot==='left'?-1:1)
  return {x:x+heelOffset*sin(yaw), z:z+heelOffset*cos(yaw)}
}
