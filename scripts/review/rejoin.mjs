// Deterministic stress study of the live guide and collision solver.
// node scripts/review/rejoin.mjs reader 3200 7885846 60 > reader.json
import {registerHooks} from 'node:module'
import assert from 'node:assert/strict'
const src=new URL('../../apps/web/src/',import.meta.url)
const hooks=registerHooks({resolve(spec,context,next){
  const local=context.parentURL?.startsWith(src.href)&&/^\.\/[\w-]+$/.test(spec)
  return next(local?spec+'.ts':spec,context)
}})
const {readerPath}=await import(new URL('gait.ts',src))
const {clear,safe,separation}=await import(new URL('navigation.ts',src))
const {createVisit,idle}=await import(new URL('simulation.ts',src))
const {hall,anchors}=await import(new URL('world.ts',src))
hooks.deregister()

const {atan2,sin,cos,hypot,max,abs,PI}=Math
const [area='hall',count='4000',start='7885846',rate='60']=process.argv.slice(2)
const n=Number(count),seed=Number(start),hz=Number(rate)
assert(Number.isInteger(n)&&n>0&&Number.isInteger(seed)&&Number.isInteger(hz)&&hz>=60&&hz<=240)
assert(['hall','reader','bronze','jamb','arc','touch','near'].includes(area))
let state=seed|0
const rand=()=> (state=(Math.imul(state,1664525)+1013904223)>>>0)/2**32

// Include exact tangencies by projecting random occupied starts onto the
// available floor. The generator never moves the visitor after the join.
function hit(){
  let x=rand()*8.8-4.48,z=3.02-rand()*30.3,t=rand()*22
  const yaw=rand()*12-6,pitch=rand()*2.72-1.36,tall=rand()
  if(area==='jamb'){
    t=rand()*.61
    x=1.63+rand()*.22; z=-1.1-rand()*.94
  } else if(area==='arc'){
    t=6.2+rand()*5.25
    x=.30+rand()*3.86; z=-11.66-rand()*3.28
  } else if(area==='reader'||area==='touch'||area==='near'){
    t=area==='reader'?rand()*12.7:area==='touch'?rand()*12.68:8+rand()*3.4
    const r=readerPath(t),theta=rand()*2*PI
    const rho=separation(r)+(area==='touch'?rand()**4*.025:rand()**3*(area==='reader'?2:.22))
    x=r.x+rho*sin(theta); z=r.z+rho*cos(theta)
  } else if(area==='bronze'){
    const theta=rand()*2*PI,rho=1.12+rand()**3*4
    x=rho*sin(theta);z=hall.tableZ+rho*cos(theta)
    t+=16
  }
  return {pose:{...safe({x,z},readerPath(t)),yaw,pitch},t,tall}
}

const stats={area,n,seed,hz,segments:0,miss:0,invalid:0,abrupt:0,reversed:0,fast:0,
  speed:0,acceleration:0,pan:0,tilt:0,waiting:0,slowest:0,examples:[]}
const dt=1/hz, [cx,cy,cz]=anchors.table.eye
for(let i=0;i<n;i++){
  const {pose,t,tall}=hit()
  const {v,join,advance}=createVisit(tall)
  v.pose={...pose}
  v.readerTime=t
  join(tall)
  let valid=clear(pose,pose,readerPath(t)),peak=0,progress=0,reversed=false,acc=0,vx=0,vz=0,wait=0
  while(v.mode==='guided'&&v.time<35) {
    const {x,z,yaw,pitch}=v.pose,clock=v.readerTime
    advance(dt,idle,tall)
    stats.segments++
    const p=v.pose
    if(clock===v.readerTime)wait+=dt
    valid&&=v.readerTime>=clock&&clear({x,z},p,readerPath(v.readerTime))
    const dx=(p.x-x)/dt,dz=(p.z-z)/dt
    peak=max(peak,hypot(dx,dz))
    acc=max(acc,hypot(dx-vx,dz-vz)/dt)
    stats.pan=max(stats.pan,abs(p.yaw-yaw)/dt)
    stats.tilt=max(stats.tilt,abs(p.pitch-pitch)/dt)
    vx=dx;vz=dz
    if(v.mode==='guided'&&v.progress+.000001<progress)reversed=true
    progress=v.progress
  }
  const q=v.pose
  const done=v.phase==='table'&&abs(q.x-cx)<1e-6&&abs(q.z-cz)<1e-6&&
    abs(atan2(sin(q.yaw),cos(q.yaw)))<1e-5&&abs(q.pitch+atan2(cy-anchors.table.look[1],cz-hall.tableZ))<1e-5
  if(!done)stats.miss++
  if(!valid)stats.invalid++
  if(reversed)stats.reversed++
  if(acc>12)stats.abrupt++
  if(peak>hall.speed+.0001)stats.fast++
  stats.speed=max(stats.speed,peak)
  stats.acceleration=max(stats.acceleration,acc)
  stats.waiting=max(stats.waiting,wait)
  stats.slowest=max(stats.slowest,v.time)
  if(!done||!valid||acc>12||reversed||peak>hall.speed+.0001)
    stats.examples.push({i,pose,t,tall,done,valid,acc,peak,wait,elapsed:v.time,finish:q})
}
console.log(JSON.stringify(stats,null,2))
assert(stats.pan<=1.50001&&stats.tilt<=.95001)
assert(!stats.examples.length,'Inspect flagged rejoins')
