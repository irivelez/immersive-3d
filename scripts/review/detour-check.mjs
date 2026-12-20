// node scripts/review/detour-check.mjs  (pinned Node, no browser)
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
import {createDetour,marks} from './detour.mjs'

const src=new URL('../../apps/web/src/',import.meta.url)
const hooks=registerHooks({resolve(spec,ctx,next){
  const local=ctx.parentURL?.startsWith(src.href)&&/^\.\/[\w-]+$/.test(spec)
  return next(local?spec+'.ts':spec,ctx)
}})
const {createVisit}=await import(new URL('simulation.ts',src))
const {hall}=await import(new URL('world.ts',src))
const {readerPath}=await import(new URL('gait.ts',src))
const {clear,separation}=await import(new URL('navigation.ts',src))
hooks.deregister()

const fps=60
const angle=x=>Math.atan2(Math.sin(x),Math.cos(x))
const degrees=x=>x*180/Math.PI
const dial=p=>Math.atan2(p.x,p.z-hall.tableZ)
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
function check(tall) {
  const sim=createVisit(tall),{v}=sim,door={...v.pose}
  // Give the choreography only the three free controls. Check its requested
  // displacement against the solver's result, including possible slides.
  const walk=createDetour({
    explore:sim.explore,look:sim.look,
    advance(dt,input,aspect) {
      const {x,z,yaw}=v.pose,{forward:f,right:r}=input
      const s=Math.sin(yaw),c=Math.cos(yaw),d=dt*hall.speed
      assert.equal(aspect,tall)
      assert(!input.tilt&&!input.turn&&f>=0&&Math.hypot(f,r)<=1)
      const result=sim.advance(dt,input,aspect)
      assert(Math.hypot(v.pose.x-x-d*(s*f+c*r),v.pose.z-z-d*(s*r-c*f))<=1e-8)
      assert(Math.abs(result.travel-d*Math.hypot(f,r))<=1e-8)
      return result
    },
  },tall)
  const count=walk.duration*fps
  assert(Number.isInteger(count)&&walk.duration>=48&&walk.duration<=74)
  const rests=[],events=[]
  let previous=door,reader=readerPath(0),x=0,z=0,pan=0,tilt=0
  let metres=0,speed=0,accel=0,turn=0,angularAccel=0,margin=Infinity,around=0
  for(let i=0;i<=count;i++) {
    const t=i/fps,dt=i?1/fps:0
    const {contacts,travel}=walk.advance(dt)
    const p={...v.pose},r=readerPath(v.readerTime)
    assert(v.entered&&v.phase==='explore'&&v.mode==='free'&&!v.shelf&&!v.waiting)
    assert(Math.abs(v.time-t)<1e-9&&v.readerTime===v.time)
    assert(clear(previous,p,r)&&clear(previous,p,reader))
    assert(separation(r)<=separation(reader))
    // Even if both bodies approached throughout this interval at full
    // speed they would miss. Separation only shrinks on the shelf turn.
    margin=Math.min(margin,distance(previous,reader)-separation(reader)-2*hall.speed*dt)
    if(t<=2.5)assert.deepEqual(p,door)
    if(t===2.5)assert(distance(r,readerPath(0))>3)
    if(t>=14&&t<=15||t>=72)assert.deepEqual(p,previous)
    if(t===14)assert(p.x< -4&&Math.abs(p.z+4.5)<.4&&Math.abs(p.yaw+Math.PI/2)<.35)
    if(t===34)assert(Math.abs(p.x-r.x)<.12&&p.z-r.z>.9&&p.z-r.z<1.35)
    if(t>=44.75&&t<=63) {
      const step=degrees(angle(dial(p)-dial(previous)))
      assert(step>=0&&Math.abs(degrees(angle(dial(p)+p.yaw)))<24)
      around+=step
    }
    if(t===63)assert(Math.abs(angle(dial(p)+p.yaw))<.02&&p.pitch<-.55)
    if(t>=72)assert(!travel&&Math.abs(angle(p.yaw-Math.PI))<.02)
    if(!travel) {
      if(rests.at(-1)?.[1]===i-1)rests.at(-1)[1]=i
      else rests.push([i,i])
    }
    for(const c of contacts) {
      assert(c.time>t-dt-1e-9&&c.time<=t+1e-9)
      assert(c.owner==='reader'||c.reason==='free'&&travel>0&&t>2.5)
      events.push(c)
    }
    const dx=(p.x-previous.x)*fps,dz=(p.z-previous.z)*fps
    const dy=degrees(angle(p.yaw-previous.yaw))*fps,dp=degrees(p.pitch-previous.pitch)*fps
    metres+=travel
    speed=Math.max(speed,Math.hypot(dx,dz))
    accel=Math.max(accel,Math.hypot(dx-x,dz-z)*fps)
    turn=Math.max(turn,Math.hypot(dy,dp))
    angularAccel=Math.max(angularAccel,Math.hypot(dy-pan,dp-tilt)*fps)
    previous=p;reader=r;x=dx;z=dz;pan=dy;tilt=dp
  }
  const contacts=Object.fromEntries(['gait','tag','free'].map(k=>[k,events.filter(c=>c.reason===k).length]))
  assert.deepEqual(contacts,{gait:24,tag:2,free:61})
  assert.equal(events.filter(c=>c.time<=2.5&&c.owner==='reader').length,5)
  assert(events.every((c,i)=>!i||events[i-1].time<c.time))
  assert(speed<1.21&&accel<1.65&&turn<45&&angularAccel<47&&margin>.2&&around>360)
  const holds=[[0,2.5],[13.4,18.4],[32.65,36.6],[44.45,44.7],[62.4,66.6],[71.55,74]]
  assert.equal(rests.length,holds.length)
  holds.forEach(([a,b],i)=>assert(rests[i][0]/fps<=a&&rests[i][1]/fps>=b))
  return {tall,intervals:count,metres,readerClearanceMetres:margin,orbitDegrees:around,
    peak:{metresPerSecond:speed,metresPerSecondSquared:accel,
      degreesPerSecond:turn,degreesPerSecondSquared:angularAccel},contacts,
    rests:rests.map(pair=>pair.map(frame=>frame/fps))}
}
console.log(JSON.stringify({marks,checks:[check(0),check(1)]},(_,v)=>typeof v==='number'?+v.toFixed(4):v,2))
