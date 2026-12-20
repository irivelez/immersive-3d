// Verify the real instanced windings, resting surfaces and hand envelope.
// The outputs are diagnostics, kept outside the application bundle.
// node scripts/environment/stock-study.mjs /absolute/path/to/stock.json
import {build} from 'vite'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
const output=resolve(process.argv[2])
const virtual=resolve('apps/web/src/check-book.ts')
const content=`
import * as T from 'three'
import {createStacks} from './room-stacks'
import {createReader} from './reader'
import {readerTiming} from './gait'
export function inspect(){
 const scene=new T.Scene()
 createStacks(scene)
 scene.updateMatrixWorld()
 const tags=scene.getObjectByName('Cataloguing slips')
 const ids=tags.userData.catalogue
 const m=new T.Matrix4(),p=new T.Vector3()
 const boxes=[]
 const permanent=[]
 const labels=Array.from({length:tags.count},(_,i)=>{
   tags.getMatrixAt(i,m)
   return m.toArray()
 })
 const rolls=[],stats={}
 for(const mesh of scene.children) {
   const a=mesh.geometry.getAttribute('position')
   stats[mesh.name]=[mesh.count,(mesh.geometry.index?.count??a.count)/3*mesh.count]
   for(let i=0;i<mesh.count;i++) {
     mesh.getMatrixAt(i,m)
     const points=Array.from({length:a.count},(_,j)=>new T.Vector3().fromBufferAttribute(a,j).applyMatrix4(m))
     const box=new T.Box3().setFromPoints(points)
     const [x,y,z]=m.elements.slice(12,15)
     if(['Papyrus','Papyrus • upper'].includes(mesh.name)) {
       const n=a.count/3-1
       const tier=Math.floor((y-1.035)/.53)
       const bay=Math.floor((-z-2.5)/1.5625)
       const ground=1.035+.53*tier+.029
       rolls.push({i,name:mesh.name,x,y,z,bay,tier,ground,clearance:box.min.y-ground,xmin:box.min.x,xmax:box.max.x,xyz:points.slice(0,n).map(p=>[p.z,p.y])})
     }
     if(mesh.name==='Cataloguing slips'&&ids.includes(i))continue
     if(box.max.x<3.5||box.min.x>5.2||box.max.y<.7||box.min.y>2.2||box.max.z<-14.6||box.min.z>-13.4)continue
     boxes.push({name:mesh.name,i,box})
   }
 }
 const reader=createReader(scene), hand=reader.root.getObjectByName('Reading hand')
 const a=hand.geometry.getAttribute('position')
 const {last,touchA,touchB,release,settled}=readerTiming
 const handBox=new T.Box3(),v=new T.Vector3(),pad=new T.Vector3()
 const clearance={}
 const contacts=[]
 let maxX=-Infinity
 const ticks=Array.from({length:Math.ceil(120*(settled-last+.51))+1},(_,i)=>last-.5+i/120)
 ticks.push(touchA,touchB)
 for(const t of ticks) {
   reader.update(t,1/120,false)
   reader.root.updateMatrixWorld(true)
   handBox.makeEmpty()
   pad.x=-Infinity
   for(let j=0;j<a.count;j++){
      p.fromBufferAttribute(a,j).applyMatrix4(hand.matrixWorld)
      handBox.expandByPoint(p)
      if(p.x>pad.x)pad.copy(p)
   }
   maxX=Math.max(maxX,pad.x)
   if(t===touchA||t===touchB) {
     const id=t===touchA?ids[1]:ids[0]
     const tag=new T.Vector3().fromArray(labels[id],12)
     contacts.push({t,id,pad:pad.toArray(),tag:tag.toArray(),normalGap:tag.x-pad.x,radial:pad.distanceTo(tag)})
   }
   for(const {name,i,box} of boxes){
     let d2=0
     for(const axis of ['x','y','z'])d2+=Math.max(0,box.min[axis]-handBox.max[axis],handBox.min[axis]-box.max[axis])**2
     if(d2>=(clearance[name]?.d2??Infinity))continue
     clearance[name]={t,i,d2,metres:Math.sqrt(d2)}
   }
 }
 return {stats,ids,labels,rolls,hand:{ticks:ticks.length,contacts,maxX,gap:labels[ids[0]][12]-maxX,clearance}}
}`
// Signed separation of projected convex winding sections in metres. Tiny
// negative overlaps seal low-poly seams. A positive gap implies floating.
function separation(a,b){
  let gap=-Infinity
  for(const contour of [a,b])for(let i=0;i<contour.length;i++){
    const [x0,y0]=contour[i], [x1,y1]=contour.at(i-1)
    const u=y0-y1,v=x1-x0,d=Math.hypot(u,v)
    if(d<1e-12)continue
    const project=([x,y])=>(x*u+y*v)/d
    const A=a.map(project),B=b.map(project)
    gap=Math.max(gap,Math.min(...A)-Math.max(...B),Math.min(...B)-Math.max(...A))
  }
  return gap
}
const span=values=>{
  const sorted=values.map(v=>v*1000).sort((a,b)=>a-b)
  return {min:sorted[0],median:sorted[sorted.length>>1],max:sorted.at(-1)}
}
function support(rolls) {
  const base=[],upper=[],joints=[],axial=[],margin=[],clearance=[]
  const levels=Object.groupBy(rolls,r=>8*r.bay+r.tier)
  for(const group of Object.values(levels)) {
    const lower=group.filter(r=>r.clearance<.01),top=group.filter(r=>r.clearance>=.01)
    for(const r of lower)base.push(r.clearance)
    for(const r of top){
      upper.push(r.clearance)
      for(const sign of [-1,1]) {
        const candidates=lower.filter(q=>sign*(q.z-r.z)>0&&sign*(q.z-r.z)<.168)
        assert.equal(candidates.length,1,'Expected one supporting winding on each side')
        const q=candidates[0]
        joints.push(separation(r.xyz,q.xyz))
        axial.push(Math.min(r.xmax,q.xmax)-Math.max(r.xmin,q.xmin))
        margin.push(Math.min(r.x-q.xmin,q.xmax-r.x))
      }
    }
    for(const row of [lower,top]){
      row.sort((a,b)=>a.z-b.z)
      for(let i=1;i<row.length;i++) clearance.push(separation(row[i].xyz,row[i-1].xyz))
    }
  }
  return {baysAndTiers:Object.keys(levels).length,base:base.length,upper:upper.length,contacts:joints.length,
    baseGapMM:span(base),upperGapMM:span(upper),jointGapMM:span(joints),sharedAxisMM:span(axial),
    centreMarginMM:span(margin),sameRowMM:span(clearance)}
}
const bin=await build({configFile:false,publicDir:false,logLevel:'error',
  build:{write:false,lib:{entry:virtual,formats:['iife'],name:'Proof'}},
  plugins:[{name:'case-study',resolveId:id=>id===virtual?id:null,load:id=>id===virtual?content:null}]})
const script=(Array.isArray(bin)?bin[0]:bin).output.find(f=>f.type==='chunk'&&f.isEntry).code
const sha=data=>createHash('sha256').update(data).digest('hex')
const browser=await chromium.launch({headless:true,args:['--disable-background-networking','--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({offline:true,serviceWorkers:'block'})
  await page.setContent('<canvas></canvas>')
  await page.addScriptTag({content:script})
  const {labels,rolls,hand,stats,ids}=await page.evaluate(()=>Proof.inspect())
  const geometry=support(rolls)
  const report={study:sha(script),labels:labels.length,labelHash:sha(JSON.stringify(labels)),
    method:'Transformed convex cross-sections and axial spans. Opaque hand vertex bounds sampled at 120 Hz plus the two exact animation keys against nearby non-target instance boxes. Negative sub-millimetre gaps in the wood and windings close joins between faceted surfaces.',
    ids,stats,geometry,hand}
  await writeFile(output,JSON.stringify(report,null,2)+'\n')
  console.log('Slip IDs',ids,'of',labels.length,'Rolls',rolls.length,'Pose samples',hand.ticks)
  console.log(geometry)
  assert(geometry.baseGapMM.max<=.01&&geometry.baseGapMM.min>=-.2)
  assert(geometry.jointGapMM.max<=.01&&geometry.jointGapMM.min>=-.2)
  assert(geometry.centreMarginMM.min>0&&geometry.sharedAxisMM.min>0&&geometry.sameRowMM.min>=0)
  assert.equal(hand.contacts.length,2)
  assert(hand.gap>=0,'Finger passed through a label plane')
  for(const hit of hand.contacts)assert(hit.normalGap>=0&&hit.radial<.001,'Check fingertip contact')
  for(const [name,test] of Object.entries(hand.clearance))
    assert(test.metres>0,'Check the hand against '+name)
}finally{await browser.close()}
