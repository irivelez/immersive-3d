// Run from prepared checkout: node /path/to/verify.mjs. No build or writes.
import {registerHooks} from 'node:module'
import {pathToFileURL} from 'node:url'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const root=pathToFileURL(process.cwd()+'/')
const load=p=>import(new URL(p,root))
const rev=execFileSync('git',['rev-parse','--short','HEAD'],{encoding:'utf8'}).trim()
console.log('Testing current checkout',rev,'Node',process.version)
registerHooks({
 resolve(id,ctx,next) {
   if (id.startsWith('./') && ctx.parentURL?.endsWith('.ts') && !id.endsWith('.ts')) return next(id+'.ts',ctx)
   return next(id,ctx)
 }
})
const T=await load('node_modules/three/build/three.module.js')
const {createInstrument}=await load('apps/web/src/instrument.ts')
const {hall}=await load('apps/web/src/world.ts')
const {survey,TARGET}=await load('apps/web/src/evidence.ts')
console.log('Three r'+T.REVISION+' | actual createInstrument() and update() | no WebGL or DOM events')
// Skip canvas painting only. All mesh construction, matrix math, and draw ranges run as shipped.
globalThis.document={createElement(name){
 assert.equal(name,'canvas')
 const canvas={}
 const gradient={addColorStop(){}}
 const context=new Proxy({canvas,createRadialGradient(){return gradient}}, {get:(o,key)=>o[key]??(()=>{})})
 canvas.getContext=()=>context
 return canvas
}}
const near=(x,y,tol=1e-5)=>assert.ok(Math.abs(x-y)<tol, x+' versus '+y)
const scene=new T.Scene()
const dial=createInstrument(scene)
const get=name=>{const obj=scene.getObjectByName(name);assert.ok(obj,name);return obj}
const run=(t,trial=5000,compare=true,reduced=false,z=hall.tableZ)=>{
 dial.update(TARGET,compare,t,reduced,trial,z)
 scene.updateMatrixWorld(true)
}
run(-1,5000,false,false,hall.approachZ)
assert.ok(scene.getObjectByName('Meridian • distant face'))
assert.ok(!scene.getObjectByName('Meridian • signed trial index'))
run(0)
assert.ok(!scene.getObjectByName('Meridian • distant face'))
const table=get('Meridian • local noon'), ext=get('Meridian • 2.88 degree extension'), trial=get('Meridian • signed trial index')
const tracks=table.children.filter(v=>v.geometry?.parameters?.thetaSegments===500)
assert.equal(tracks.length,2)
const pos=(mesh,i)=>table.worldToLocal(mesh.localToWorld(new T.Vector3().fromBufferAttribute(mesh.geometry.attributes.position,i)))
const angle=v=>Math.atan2(v.x,-v.z)*180/Math.PI
const fmt=x=>(Math.abs(x)<1e-6?0:x).toFixed(4)
function edges(m) {
 const {index,drawRange:{start,count}}=m.geometry
 assert.equal(start,0)
 if(!count)return []
 return [start,start+count-1].map(i=>angle(pos(m,index.getX(i))))
}
const tip=trial.children.find(v=>v.material.color.getHex()===0xff6443)
assert.ok(tip)
const tipVector=()=>Array.from({length:tip.geometry.attributes.position.count},(_,i)=>pos(tip,i)).sort((a,b)=>a.length()-b.length())[0]
const projection=table.children.find(v=>v.material?.color.getHex()===0x160d0a)
const mm=Math.max(...Array.from({length:projection.geometry.attributes.position.count},(_,i)=>pos(projection,i).x*1000))
near(mm,31.582344612)
near(get('Lapis • radial cursor').position.x*1000,mm)
near(survey(mm).angle,7.2)
near(survey(TARGET).circumference,250000)
near(survey(TARGET,5040).circumference,252000)
console.log('Shadow and cursor',fmt(mm),'mm |',fmt(survey(mm).angle),'degrees')
for(const [t,n] of [[0,0],[.0027,1],[.675,250],[1.35,500]]) {
 run(t)
 for(const m of tracks){
  assert.equal(m.geometry.drawRange.count,n*6)
  if(n){
   const [a,b]=edges(m)
   near(a,0)
   near((b-n*.72+720.01)%360,.01)
  }
 }
 assert.deepEqual(edges(ext),[])
 console.log('Main tracks t='+t+'s | both '+n+'/500 segments | endpoint '+fmt(n*.72)+' degrees')
}
let last=0
let observed=0
for(let j=1;j<=330;j++) {
 const t=1.35+j/1000
 run(t)
 const n=ext.geometry.drawRange.count/6
 if(!n)continue
 const [a,b]=edges(ext)
 near(a,0);near(b,n*.144);assert.ok(b>=last)
 last=b
 if(n!==observed){
  assert.equal(n,observed+1)
  observed=n
  if([1,10,20].includes(n))console.log('Extension '+n+'/20 | '+fmt(a)+' to '+fmt(b)+' degrees | first t='+fmt(t)+'s')
 }
}
assert.equal(observed,20)
near(560*last*Math.PI/180,28.14867)
for (const [d,deg] of [[4960,-2.88],[4999,-.072],[5000,0],[5001,.072],[5039,2.808],[5040,2.88],[5080,5.76]]) {
 run(2,d)
 assert.equal(trial.visible,true)
 const v=tipVector()
 near(Math.hypot(v.x,v.z),.56)
 near(angle(v),deg)
 near(edges(ext)[1],2.88)
 if(d===5040)near(angle(v),edges(ext)[1])
 console.log('Trial',d,'stadia | red tip',fmt(angle(v)),'degrees | extension',fmt(edges(ext)[1]),'degrees')
}
run(3,5000,false)
assert.equal(trial.visible,false);assert.deepEqual(edges(ext),[])
run(4,5040,true,true)
near(edges(ext)[1],2.88);near(angle(tipVector()),2.88)
run(5,5000,false)
run(6,5000,true)
assert.deepEqual(edges(ext),[])
console.log('PASS. Actual mesh buffers, monotonic extension, trial transforms, skip, exit, reduced motion and restart. No rendered pixels or UI verified.')
