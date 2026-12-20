// Run in a fresh output folder, with the sealed Build directory as input.
// node scripts/sound/study.mjs /path/to/Build /path/to/Sound
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {rate,seed,stats,sha,number,pcm16,fold,openRenderer,bundle} from './render.mjs'
import {original,meter,matched,analyze,describe,median,verify} from './measure.mjs'
import {liveProbe} from './live.mjs'

const [kit,directory]=process.argv.slice(2)
assert(kit&&directory,'Expected Build directory and new output directory')
const audio=resolve(directory,'audio'), evidence=resolve(directory,'evidence'), blind=resolve(directory,'blind')
await mkdir(directory)
for(const d of [audio,evidence,blind])await mkdir(d)
const json=(name,data)=>writeFile(resolve(evidence,name+'.json'),JSON.stringify(data,null,2)+'\n')
const wav=async(name,data,channels=2)=>{
  const bytes=pcm16(data,channels)
  await writeFile(resolve(audio,name+'.wav'),bytes)
  return sha(bytes)
}
const shot=await readFile(resolve(kit,'baseline/shot.json'))
const before=resolve(kit,'reference/Original-walk.m4a')
const baseline=JSON.parse(await readFile(resolve(kit,'records/contacts.json')))
const r=await openRenderer()
const raw={}, stems={}, tests={}, levels={}, metrics={}
let frames
try {
  const scenarios=await bundle('scripts/sound/scenes.mjs','Scenes')
  await r.page.addScriptTag({content:scenarios})
  frames=await r.page.evaluate(shot=>({...Scenes.scenes(),blocked:Scenes.blocked(),after:Scenes.comparison(shot)}),JSON.parse(shot))
  for(const [name,path] of Object.entries(frames)){
    const duration=name==='after'?22.4:path.length/60
    const take=raw[name]=await r.render(path,duration)
    await json(name+'.events',take.report)
    await writeFile(resolve(evidence,name+'.frames.json'),JSON.stringify(path)+'\n')
    console.log(name,take.report.emitted,take.report.unclampedFloat.peakDbfs)
    if(!['guide','duet','reader'].includes(name))continue
    // Remove the independently seeded ambient field in Float32. Preserve the
    // full dry, early reflection and diffuse contribution of each walker.
    const solo=async who=>(await r.render(path.map(f=>({...f,contacts:f.contacts.filter(h=>h.owner===who)})),duration)).samples
    const field=await solo('none')
    const reader=name==='reader'?take.samples:await solo('reader')
    const readers=reader.map((x,i)=>x-field[i])
    const visitor=name==='reader'?null:(await solo('visitor')).map((x,i)=>x-field[i])
    stems[name]={reader:readers,visitor,field}
    const byOwner={}
    for(const who of ['reader','visitor']) {
      if(!stems[name][who])continue
      const measurements=analyze(stems[name][who],take.report.events.filter(h=>h.owner===who))
      byOwner[who]={medians:describe(measurements),events:measurements}
    }
    metrics[name]=byOwner
    if(visitor) {
      const residual=take.samples.map((x,i)=>x-field[i]-readers[i]-visitor[i])
      byOwner.recombineError=stats(residual)
      assert(byOwner.recombineError.peak<.00001)
    }
    if(name==='duet'){
      const repeated=await r.render(path,duration)
      tests.repeatResidual=stats(take.samples.map((x,i)=>x-repeated.samples[i]))
      assert(tests.repeatResidual.peak<.00001)
    }
  }
  tests.driverSha256=sha(scenarios)
  tests.timings=verify(raw.duet,raw.reader,raw.visitor,raw.guide,raw.transfer,raw.blocked,raw.after,frames)
  tests.live=await liveProbe(r.page,frames.reader.slice(0,36))
  assert.deepEqual(await r.page.pageErrors(),[])
} finally {
  await r.close()
}

const readerEvents=metrics.reader.reader.events.filter(e=>e.foot!=='hand')
const front=readerEvents.slice(0,4)
const reverse=readerEvents.filter(e=>e.sample/rate>=5.7 && e.sample/rate<8.5)
const last=readerEvents.slice(-4)
const average=(events,key)=>median(events.map(e=>e[key]))
function balance(samples,start,end) {
  let l=0,r=0
  for(let i=Math.round(start*rate);i<Math.round(end*rate);i++) {
    l+=samples[2*i]**2
    r+=samples[2*i+1]**2
  }
  return number(10*Math.log10(r/l))
}
const turns=tests.doorway={
  readerFirstFourDb:average(front,'monoRmsDb'),
  readerLastFourDb:average(last,'monoRmsDb'),
  readerFrontRightMinusLeft:average(front,'rightMinusLeftDb'),
  readerReverseRightMinusLeft:average(reverse,'rightMinusLeftDb'),
  bedFrontRightMinusLeft:balance(stems.reader.field,.25,2),
  bedReverseRightMinusLeft:balance(stems.reader.field,6.1,8.3),
}
assert(turns.readerFirstFourDb>turns.readerLastFourDb)
assert(turns.readerFrontRightMinusLeft>0 && turns.readerReverseRightMinusLeft<0)
assert(turns.bedFrontRightMinusLeft<0 && turns.bedReverseRightMinusLeft>0)
const {visitor,reader}=metrics.duet
assert(reader.medians.centroidHz>visitor.medians.centroidHz*1.65)
// Keep the 80 ms comparison. Beyond 110 ms the visitor's second sole
// compression has decayed, leaving the independent trailing brush.
assert(reader.medians.lateEnergyDb>visitor.medians.lateEnergyDb)
assert(reader.medians.tailEnergyDb>visitor.medians.tailEnergyDb+2)
assert(reader.medians.powerAbove2kPercent>visitor.medians.powerAbove2kPercent*2)

for(const name of ['reader','visitor','guide','transfer','duet','blocked']) {
  const take=raw[name]
  levels[name]={...meter(take.samples),...take.report.unclampedFloat,
    sha256:await wav(name,take.samples)}
  if(name==='guide'||name==='duet')await wav(name+'-mono',fold(take.samples),1)
}
for(const name of ['visitor','reader','field'])await wav('guide-'+name,stems.guide[name])

// Equal loudness with one constant gain per file. Retain the actual duet as
// well as an isolated equal-level sum. Never move either of its onsets.
async function match(name,samples,channels) {
  const key=name+(channels===2?'':'-mono')
  const {samples:out,...level}=matched(samples,channels===2?-29:-32,channels)
  level.sha256=await wav(key,out,channels)
  levels[key]=level
  return out
}
for(const channels of [2,1]) {
  const prepare=s=>channels===2?s:fold(s)
  const a=await match('solo-visitor',prepare(stems.duet.visitor),channels)
  const b=await match('solo-reader',prepare(stems.duet.reader),channels)
  const pair=a.map((x,i)=>x+b[i])
  const key='together'+(channels===2?'':'-mono')
  levels[key]={...meter(pair,channels),...stats(pair),sha256:await wav(key,pair,channels)}
  assert(levels[key].truePeakDbtp<-.5)
  await match('before',prepare(original(before,raw.after.report.length)),channels)
  await match('after',prepare(raw.after.samples),channels)
}

// Crop only between footfalls and use identical mono duration. A stable
// seeded permutation avoids tying the order to processor rounding.
const trials=[]
for(const who of ['visitor','reader']) {
  const events=raw.guide.report.events.filter(e=>e.owner===who&&e.foot!=='hand')
  for(const index of [1,7,14]){
    const start=events[index].sample-Math.round(rate*.14), n=Math.round(rate*1.7)
    const clip=fold(stems.guide[who].subarray(start*2,(start+n)*2))
    for(let i=0;i<960;i++) {
      clip[i]*=i/960
      clip[n-1-i]*=i/960
    }
    const {samples,...level}=matched(clip,-32,1)
    const bytes=pcm16(samples,1)
    trials.push({bytes,who,start,level,hash:sha(bytes),order:sha([seed,who,index].join('/'))})
  }
}
trials.sort((a,b)=>a.order<b.order?-1:1)
for(const [i,t] of trials.entries()) {
  await writeFile(resolve(blind,String(i+1)+'.wav'),t.bytes)
}
await writeFile(resolve(blind,'answers.txt'),trials.map((t,i)=>(i+1)+'   '+t.who).join('\n')+'\n')
await json('trials',trials.map(({bytes,order,...t})=>t))
await json('levels',levels)
await json('separation',metrics)
await json('baseline',{
  source:'Original-walk.m4a from the reviewed Build kit. Decoded AAC, trimmed to 22.4 seconds.',
  sourceSha256:sha(await readFile(before)),shotSha256:sha(shot),
  note:'Events below come from the kit recording of the original scheduler at 20 Hz.',
  baseline,
})
const summary={
  rate,seed,engine:raw.guide.report.engine,graphBundleSha256:raw.guide.report.graphBundleSha256,
  tests,duet:{reader:reader.medians,visitor:visitor.medians},
  offlineLevels:Object.fromEntries(Object.entries(levels).filter(([name])=>['reader','visitor','guide','transfer','duet','blocked'].includes(name))),
  comparisons:Object.fromEntries(Object.entries(levels).filter(([,level])=>level.after).map(([k,v])=>[k,v.after])),
}
await json('summary',summary)
console.log(JSON.stringify(summary,null,2))
if(process.argv[4]!=='--data-only'){
  const {booklet}=await import('./booklet.mjs')
  await booklet(directory)
}
