// Independent continuous clearance check for guest and reader.
// node scripts/review/chords.mjs 50000 7011041 > chords.json
// Distances in metres. The two motions are evaluated at the same
// fraction of the submitted interval, even if the display is slow.
import {registerHooks} from 'node:module'
import assert from 'node:assert/strict'
const src=new URL('../../apps/web/src/',import.meta.url)
const hook=registerHooks({resolve(s,c,next){
  return next(c.parentURL?.startsWith(src.href)&&/^\.\/[\w-]+$/.test(s)?s+'.ts':s,c)
}})
const {safe,bodyRadius,separation}=await import(new URL('navigation.ts',src))
const {hall}=await import(new URL('world.ts',src))
const {footprints}=await import(new URL('layout.ts',src))
const {readerPath}=await import(new URL('gait.ts',src))
const {createVisit}=await import(new URL('simulation.ts',src))
hook.deregister()
const {cos,sin,abs,hypot,max,min,sqrt,PI}=Math
const count=Number(process.argv[2]??50000),seed=Number(process.argv[3]??7011041)
assert(Number.isSafeInteger(count)&&count>0&&Number.isSafeInteger(seed))
let state
const rand=()=>(state=(Math.imul(state,1664525)+1013904223)>>>0)/2**32
const fixtures=footprints.map(f=>{
  const u=f.width/2,v=f.depth/2,r=f.rim+bodyRadius
  return {...f,u,v,r,c:cos(f.angle),s:sin(f.angle),reach:r+hypot(u,v)}
})
// For a segment in the axes of a solid, split wherever it crosses
// the lines supporting the four edges. On each resulting interval
// the squared distance to the rectangular core is a quadratic.
function solid(a,b,f){
  const {u,v,r,c,s}=f
  const x=(a.x-f.x)*c-(a.z-f.z)*s,z=(a.z-f.z)*c+(a.x-f.x)*s
  const dx=(b.x-a.x)*c-(b.z-a.z)*s,dz=(b.z-a.z)*c+(b.x-a.x)*s
  const cut=[0,1]
  for(const d of [-1,1]) for(const t of [(d*u-x)/dx,(d*v-z)/dz])
    if(t>0&&t<1)cut.push(t)
  cut.sort((a,b)=>a-b)
  let best=Infinity
  for(let i=1;i<cut.length;i++){
    const l=cut[i-1],h=cut[i],t=(l+h)/2
    const mx=x+t*dx,mz=z+t*dz
    const vx=abs(mx)>u?dx:0,vz=abs(mz)>v?dz:0
    const ox=abs(mx)>u?x-Math.sign(mx)*u:0,oz=abs(mz)>v?z-Math.sign(mz)*v:0
    const dd=vx*vx+vz*vz
    const k=dd?min(h,max(l,-(ox*vx+oz*vz)/dd)):l
    best=min(best,(ox+k*vx)**2+(oz+k*vz)**2)
  }
  return sqrt(best)-r
}
// The two centres travel affine segments. The required radius is
// piecewise linear. Minimise squared distance minus squared radius
// independently of the production solver's normalised tangent test.
function moving(a,b,r,s){
  const x=a.x-r.x,z=a.z-r.z
  const dx=b.x-s.x-x,dz=b.z-s.z-z
  const slices=[0,1]
  for(const d of [1.20,.55]){
    const t=(hall.shelfX-d-r.x)/(s.x-r.x)
    if(t>0&&t<1)slices.push(t)
  }
  slices.sort((a,b)=>a-b)
  const radius=t=>separation({x:r.x+t*(s.x-r.x),z:0})
  const f=t=>(x+t*dx)**2+(z+t*dz)**2-radius(t)**2
  let g=min(...slices.map(f))
  for(let i=1;i<slices.length;i++){
    const l=slices[i-1],h=slices[i],alpha=(radius(h)-radius(l))/(h-l)
    const A=dx*dx+dz*dz-alpha**2
    const B=dx*x+dz*z-alpha*(radius(l)-l*alpha)
    if(A>0&&-B/A>l&&-B/A<h)g=min(g,f(-B/A))
  }
  return g
}
const result={count,seed,bodyRadius,fixtures:fixtures.length,worstStaticM:Infinity,
  worstRelativeM2:Infinity,peakSpeed:0,visitorSteps:0,readerSteps:0,
  stationary:0,relative:0,byKind:{},byMode:{normal:0,reduced:0},issues:0,examples:[]}
const issue=example=>{
  result.issues++
  if(result.examples.length<6)result.examples.push(example)
}
function exercise(i,sim,reduced,start,t,action,nearReader){
  const {v,explore,advance}=sim
  v.pose=start
  v.readerTime=t
  explore()
  for(let k=0;k<(nearReader?7:6);k++){
    const dt=nearReader?[.4,.016,.033,.1,.25][(k+i)%5]:.017+rand()*.383
    const a={...v.pose},r=readerPath(v.readerTime),clock=v.readerTime
    const {travel,contacts}=advance(dt,action,0)
    const b=v.pose,s=readerPath(v.readerTime)
    const length=hypot(b.x-a.x,b.z-a.z)
    const fail=(reason,value)=>issue({i,k,reason,value,nearReader,reduced,dt,action,a,b:{...b},r,s,clock})
    result.byMode[reduced?'reduced':'normal']++
    if(!Number.isFinite(length+travel+v.readerTime)||v.readerTime<clock||travel<0||
      travel>hall.speed*dt+1e-7||length>travel+1e-7)fail('distance',length)
    result.peakSpeed=max(result.peakSpeed,travel/dt)
    for(const c of contacts){
      if(c.foot==='hand')continue
      if(c.owner==='visitor'){
        result.visitorSteps++
        if(!travel)fail('step without travel',travel)
      }else result.readerSteps++
    }
    if(nearReader)result.relative++
    else result.stationary++
    for(const f of fixtures){
      if(abs(a.x-f.x)>f.reach+length+.001||abs(a.z-f.z)>f.reach+length+.001)continue
      const gap=solid(a,b,f)
      result.byKind[f.kind]=(result.byKind[f.kind]??0)+1
      result.worstStaticM=min(result.worstStaticM,gap)
      if(!(gap>=-1e-8))fail(f.kind,gap)
    }
    const relative=moving(a,b,r,s)
    if(!(relative>=-2e-8))fail('reader',relative)
    result.worstRelativeM2=min(result.worstRelativeM2,relative)
  }
}
for(const nearReader of [false,true]){
  state=seed
  for(let i=0;i<count;i++){
    let t,p,yaw,pitch
    if(nearReader){
      t=rand()*13.16
      const r=readerPath(t),a=rand()*PI*2,d=separation(r)+rand()**4*.4
      p=safe({x:r.x+d*cos(a),z:r.z+d*sin(a)},r)
    }else{
      t=20
      const f=fixtures[i%fixtures.length],a=rand()*2*PI,d=f.r+rand()**4*.52
      const u=(rand()>.5?f.u:-f.u)+d*cos(a),w=(rand()>.5?f.v:-f.v)+d*sin(a)
      p=safe({x:f.x+f.c*u+f.s*w,z:f.z+f.c*w-f.s*u},readerPath(t))
      yaw=a
    }
    const reduced=rand()<.5,sim=createVisit(0,reduced)
    yaw=nearReader?(rand()-.5)*7:yaw+2*rand()-1
    pitch=nearReader?(rand()-.5)*2.94:0
    const action={forward:rand()*2-1,right:rand()*2-1,tilt:0,turn:(rand()-.5)*2}
    exercise(i,sim,reduced,{...p,yaw,pitch},t,action,nearReader)
  }
}
console.log(JSON.stringify(result,null,2))
assert.equal(result.issues,0,'Inspect clearance examples')
