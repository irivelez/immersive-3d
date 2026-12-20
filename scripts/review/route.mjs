// Check the uncut free visit using only its saved browser trace and the
// shipment itself. The solver tests separately cover moving-reader clearance.
import {readFile,writeFile} from 'node:fs/promises'
import {registerHooks} from 'node:module'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

const [html,input,report]=process.argv.slice(2)
assert(html&&input&&report,'Expected Alejandria.html manual.json route.json')
const digest=data=>createHash('sha256').update(data).digest('hex')
const bytes=await readFile(input)
const visit=JSON.parse(bytes)
assert.equal(visit.sha256,digest(await readFile(html)))
assert(!visit.failure)
assert.deepEqual(visit.errors,[])
assert.deepEqual(visit.remote,[])

const source=new URL('../../apps/web/src/',import.meta.url)
const hooks=registerHooks({resolve(spec,context,next){
  const isLocal=context.parentURL?.startsWith(source.href)&&/^\.\/[\w-]+$/.test(spec)
  return next(isLocal?spec+'.ts':spec,context)
}})
const {clear,safe}=await import(new URL('navigation.ts',source))
const {readerPath,readerTiming}=await import(new URL('gait.ts',source))
const {hall}=await import(new URL('world.ts',source))
hooks.deregister()

const distance=(u,v)=>Math.hypot(u.x-v.x,u.z-v.z)
const angle=x=>Math.atan2(Math.sin(x),Math.cos(x))
const deg=x=>x*180/Math.PI
const buttons=visit.inputs.filter(e=>e.type==='click').map(e=>e.target)
assert(visit.inputs.every(e=>e.trusted))
for(const forbidden of ['tour','join','direct','toTable','openRoll','toRoll','discover','manual','restart'])assert(!buttons.includes(forbidden))
assert.equal(buttons.filter(t=>t==='go').length,1)
const frames=visit.frames.filter(f=>f.ms<=visit.end)
assert(frames.length&&frames.every(f=>f.mode==='free'))
const floor=[],inspections=[]
let last,inspection,eyeDrift=0,corr=0,longest=0,travel=0,yaw=0,segments=0
const slack=.00001
for(const [index,p] of frames.entries()){
  if(p.shelf||p.phase==='measure'||p.phase==='compare'){
    if(!inspection){
      const click=visit.inputs.filter(e=>e.type==='click'&&e.ms<=p.ms).at(-1)
      assert.equal(click?.target,'view','Expected a physical click on the object')
      inspection={object:p.shelf?'slips':'bronze',begin:index,clickedMs:click.ms,from:last,phases:[]}
    }
    if(!inspection.phases.includes(p.phase))inspection.phases.push(p.phase)
    continue
  }
  assert(['arrival','explore'].includes(p.phase))
  if(inspection){
    const before=inspection.from
    inspection.returnFrame=index
    inspection.displacementM=distance(p,before)
    inspection.rotationDegrees=deg(Math.hypot(angle(p.yaw-before.yaw),p.pitch-before.pitch))
    assert(inspection.displacementM<.01&&inspection.rotationDegrees<.5,'Changed the view on return')
    inspections.push(inspection)
    inspection=undefined
    last=undefined
  }
  eyeDrift=Math.max(eyeDrift,Math.abs(p.y-hall.eye))
  // Submitted view matrices have single-precision translations. Measure a
  // possible roundoff at contact before evaluating the intervening chords.
  const q=safe(p)
  corr=Math.max(corr,distance(p,q))
  assert(corr<slack,'Submitted eye outside the static free floor')
  assert(clear(q,q),'Illegal stationary point')
  if(last){
    const d=distance(p,last)
    longest=Math.max(longest,d)
    assert(d<=hall.speed*.4+slack,'Impermissible single-frame travel')
    assert(clear(safe(last),q),'Adjacent submitted eyes cut through a static footprint')
    if(d>slack)travel+=d
    yaw+=Math.abs(angle(p.yaw-last.yaw))
    segments++
  }
  floor.push(p)
  last=p
}
assert(eyeDrift<slack)
assert(!inspection)
assert.deepEqual(inspections.map(i=>i.object),['slips','bronze'])
assert.deepEqual(inspections[1].phases,['measure','compare'])
const entry=visit.inputs.find(e=>e.type==='click'&&e.target==='go')
const firstWalk=visit.inputs.find(e=>e.type==='keydown'&&e.key==='w')
const idle=floor.filter(p=>p.ms>=entry.ms&&p.ms<firstWalk.ms)
assert(idle.length&&idle.every(p=>distance(p,floor[0])<slack),'Unexpected automatic walk')
const sea=floor.findIndex(p=>p.x< -3.4&&Math.abs(angle(p.yaw+Math.PI/2))<.15)
assert(sea>=0,'Expected a westward look between columns')
const after=floor.filter(p=>p.ms>inspections[0].clickedMs&&p.ms<inspections[1].clickedMs)
const east=after.findIndex(p=>p.x>1&&Math.abs(p.z-hall.tableZ)<.6)
const far=after.findIndex((p,i)=>i>east&&p.z<hall.tableZ-1.06)
const west=after.findIndex((p,i)=>i>far&&p.x< -1&&Math.abs(p.z-hall.tableZ)<.6)
const front=after.findIndex((p,i)=>i>west&&p.z>hall.tableZ+1)
assert([east,far,west,front].every(i=>i>=0),'Visit did not pass the four sides of the dial in order')
// The longer visit walks the full aisle back after the reverse look.
const extended=process.argv.includes('--extended')
const lookBack=extended?floor.find(p=>p.ms>inspections[1].clickedMs&&p.z< -16&&Math.abs(angle(p.yaw-Math.PI))<.34):last
assert(lookBack&&Math.abs(angle(lookBack.yaw-Math.PI))<.34,'Missing look back after inspection')
if(extended) {
  assert(floor.some(p=>p.ms>lookBack.ms&&p.z> -8.6&&p.z< -7.4&&p.yaw< -1.65&&p.yaw> -2.46),'Missing reverse view of the first desk')
  assert(last.z>1.9&&Math.abs(last.x)<1.1&&Math.abs(angle(last.yaw))<.2,'Expected return to doorway')
}
const width=Math.max(...floor.map(p=>p.x))-Math.min(...floor.map(p=>p.x))
const depth=Math.max(...floor.map(p=>p.z))-Math.min(...floor.map(p=>p.z))
// Check each observed root against the authored trajectory. x - z grows
// monotonically along its straight, quarter circle and last few steps.
// This recovers position along the path independently of the wall clock.
const measured=frames.filter(p=>p.reader)
let first,final,greatestOffset=0,greatestProgress=0,priorFrame=-1,clock=0
for(const [index,p] of frames.entries()){
  if(!p.reader)continue
  const r=p.reader
  first??=r
  final=r
  let lo=0,hi=readerTiming.last
  for(let i=0;i<29;i++){
    const mid=(lo+hi)/2,q=readerPath(mid)
    if(q.x-q.z<r.x-r.z)lo=mid
    else hi=mid
  }
  const q=readerPath(hi)
  greatestOffset=Math.max(greatestOffset,distance(r,q))
  assert(hi>=clock-slack,'Reader reversed in the recording')
  assert(hi<=clock+.4*(index-priorFrame)+slack,'Reader moved through a missing interval')
  greatestProgress=Math.max(greatestProgress,(hi-clock)/(index-priorFrame))
  clock=hi
  priorFrame=index
}
assert(measured.length>0&&greatestOffset<slack,'Missing projection or reader outside her path')
assert(distance(first,readerPath(0))<slack&&distance(final,readerPath(readerTiming.last))<slack)
const doorway=idle.filter(p=>p.reader)
const whileStill=Math.max(...doorway.map(p=>distance(first,p.reader)))
assert(whileStill>.05,'Missing independent motion while the visitor waits')
const reader={frames:measured.length,missing:frames.length-measured.length,first,final,whileStillM:whileStill,
  maximumPathErrorM:greatestOffset,maximumMeanAdvanceSecondsPerFrame:greatestProgress,
  method:'Root recovered from the pavement shadow projection in WebGL. Measure the path by inverting its monotonic x minus z coordinate. Report gaps without inventing positions.'}
const result={htmlSha256:visit.sha256,inputSha256:digest(bytes),freeOnly:true,reader,events:visit.inputs.length,allTrusted:true,
  submissions:frames.length,floorEyes:floor.length,segments,maxRoundoffM:corr,maxEyeDriftM:eyeDrift,
  longestStepM:longest,observedTravelM:travel,totalTurnDegrees:deg(yaw),spanM:{x:width,z:depth},
  stillAtDoorSeconds:(firstWalk.ms-entry.ms)/1000,stillSamples:idle.length,sea:floor[sea],
  aroundTheTable:[east,far,west,front].map(i=>after[i]),inspections,lookBack,returnToDoor:extended?last:undefined,
  method:'WebGL submissions up to the final timestamp. Contact tolerance 10 micrometres. The plan checks the visitor body against static solids. Inspection cuts are excluded. Travel sums sampled chords and can slightly underestimate a curved path.'}
await writeFile(report,JSON.stringify(result,null,2)+'\n')
console.log(segments,'valid floor segments,',travel.toFixed(2),'m. Two object clicks. All events trusted.')
