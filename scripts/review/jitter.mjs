// Additional route stress test across variable display intervals. For example,
// node scripts/review/jitter.mjs 320 812447 120,72,31,160,25,100
// The lowest setting, 2, requests the 400 ms cap. Each batch launches
// seven independent routes and never steers them after the initial join.
import {registerHooks} from 'node:module'
import assert from 'node:assert/strict'
const [number='200',seed='812447',timing='7,11,19,3,6']=process.argv.slice(2)
const src=new URL('../../apps/web/src/',import.meta.url)
const hooks=registerHooks({resolve(spec,context,next){
 const local=context.parentURL?.startsWith(src.href)&&/^\.\/[\w-]+$/.test(spec)
 return next(local?spec+'.ts':spec,context)
}})
const {readerPath}=await import(new URL('gait.ts',src))
const {clear,safe,separation,apart}=await import(new URL('navigation.ts',src))
const {createVisit,idle}=await import(new URL('simulation.ts',src))
const {anchors}=await import(new URL('world.ts',src))
const {footprints}=await import(new URL('layout.ts',src))
hooks.deregister()
let serial=Number(seed)
function rnd(){return (serial=(Math.imul(serial,1664525)+1013904223)>>>0)/2**32}
const furniture=footprints.filter(f=>['desk','seat','listener','ladder','rail','observer'].includes(f.kind))
const starts=['pass','pocket','portico','wood','turn','reader','behind']
const scores=timing.split(',').map(Number).map(hz=>hz===2?.4:1/hz)
assert(Number.isInteger(Number(number))&&Number(number)>0&&Number.isInteger(Number(seed)))
assert(scores.every(t=>t>=1/240&&t<=.4))
const output={number:+number,seed:+seed,timing:scores,n:0,miss:0,blocked:0,fast:0,rot:0,acc:0,bad:0,back:0,waiting:0,peak:0,maxPan:0,maxTilt:0,longest:0,done:0,clips:[],segments:0}
const {hypot,abs,max,cos,sin,PI}=Math
for(let batch=0;batch<Number(number);batch++)for(const k of starts) {
 const tall=rnd(),yaw=rnd()*12-6,pitch=rnd()*2.5-1.25
 let x,z,t
 if(k==='pass'||k==='pocket'){
  t=rnd()*.93
  // Both sides of the portal. Vary along as well as across each cutout.
  const sign=batch%2===0?1:-1
  const delta=rnd()**2*.000021-.000011
  x=sign*((batch%3===0?1.73:1.6975)+delta)
  z=k==='pass'?-.18-rnd()*1.15:-1.23-rnd()*1.13
 }else if(k==='portico'){
  t=rnd()*20;x=-4.2+rnd()*.36;z=1-rnd()*28
 }else if(k==='wood'){
  const f=furniture[Math.floor(furniture.length*rnd())]
  const phi=2*PI*rnd(),d=.1+rnd()
  x=f.x+d*sin(phi);z=f.z+d*cos(phi);t=22*rnd()
 }else if(k==='turn'||k==='reader'){
  t=k==='turn'?7.1+rnd()*5.6:rnd()*12.64
  const r=readerPath(t),phi=2*PI*rnd(),d=separation(r)+rnd()**4*.22
  x=r.x+d*sin(phi);z=r.z+d*cos(phi)
 }else{
  t=12.44+rnd()*8
  x=3.41-7.15*rnd();z=-20.3-6*rnd()
 }
 const pose={...safe({x,z},readerPath(t)),yaw,pitch}
 const {v,join,advance}=createVisit(tall)
 v.pose={...pose};v.readerTime=t;join(tall)
 let dvx=0,dvz=0,dt0=scores[0],wait=0,ok=true,peak=0,acc=0,px=0,py=0,back=false,visual
 for(let i=0;v.mode==='guided'&&v.time<36;i++){
  const dt=scores[(i+batch)%scores.length]
  const a={...v.pose},prev=v.readerTime,before=readerPath(prev),prior=v.progress
  advance(dt,idle,tall)
  output.segments++
  const b=v.pose,r=readerPath(v.readerTime)
  if(prev===v.readerTime&&prev<12.69)wait+=dt
  if(v.mode==='guided'&&v.progress+1e-6<prior)back=true
  const vx=(b.x-a.x)/dt,vz=(b.z-a.z)/dt
  // A segment gives its mean velocity. Compare it to the previous
  // segment over the time between their midpoints.
  const delta=hypot(vx-dvx,vz-dvz)*2/(dt+dt0)
  if(delta>acc){
   acc=delta
   visual={a,b:{...b},delta,i,dt,time:v.time}
  }
  px=max(px,abs(b.yaw-a.yaw)/dt)
  py=max(py,abs(b.pitch-a.pitch)/dt)
  peak=max(peak,hypot(vx,vz))
  ok&&=v.readerTime>=prev&&clear(a,b)&&clear(b,b,r)&&apart(a,before,b,r)
  dt0=dt;dvx=vx;dvz=vz
 }
 const done=v.phase==='table'&&hypot(v.pose.x-anchors.table.eye[0],v.pose.z-anchors.table.eye[2])<1e-6
 output.n++
 output.done+=+done;output.miss+=+!done;output.blocked+=+!ok;output.fast+=+(peak>1.25001)
 output.acc=max(output.acc,acc);output.bad+=+(acc>12);output.rot+=+(px>1.5001||py>.9501);output.back+=+back
 output.peak=max(peak,output.peak);output.waiting=max(output.waiting,wait);output.longest=max(v.time,output.longest)
 output.maxPan=max(output.maxPan,px);output.maxTilt=max(output.maxTilt,py)
 if((!done||!ok||peak>1.25001||acc>12||px>1.5001||py>.9501||back)&&output.clips.length<8)
   output.clips.push({k,batch,t,tall,pose,done,ok,peak,acc,px,py,back,visual})
}
console.log(JSON.stringify(output,null,2))
assert.equal(output.clips.length,0)
