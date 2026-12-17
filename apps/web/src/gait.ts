import { hall } from './world'

const {sin,cos,PI,min,max}=Math
const clamp = (n:number,lo:number,hi:number) => min(hi,max(lo,n))
const step=.54, first=.27, last=11.07
const turn=2.5, straight=-hall.shelfZ-hall.readerLead-turn, curve=turn*PI/2
const endX=hall.shelfX-.55, length=straight+curve+endX-turn-hall.readerX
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

export const readerTiming = { first, last, step }
