// Identify sources in the actual opt-in visit, before room and stereo effects.
// This is a deterministic PCM check, independent of the blind listening study.
// node scripts/review/contact-sources.mjs recording-folder [--short]
import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright'
import {bundle,sha} from '../sound/render.mjs'

const dir=resolve(process.argv[2]), short=process.argv.includes('--short')
const source=resolve(dir,'manual.json'), bytes=await readFile(source)
const trace=JSON.parse(bytes), rate=trace.audioStart.rate
const observed=trace.sounds.filter(s=>s.ms<trace.end&&Math.abs(s.duration-.3)<.0001)
assert(!trace.failure&&observed.length&&trace.frames.every(f=>f.mode==='free'))
const graph=await bundle('apps/web/src/sound.ts','Hall')
const gait=await bundle('apps/web/src/cadence.ts','Steps')
const browser=await chromium.launch({headless:true,args:['--disable-background-networking']})
let expected
try{
  const page=await browser.newPage({offline:true})
  // Use a local secure context for SubtleCrypto and the original sample rate.
  await page.goto(pathToFileURL(source).href)
  await page.addScriptTag({content:graph})
  await page.addScriptTag({content:gait})
  expected=await page.evaluate(async ({rate,count})=>{
    const ctx=new OfflineAudioContext(2,rate,rate)
    const engine=Hall.createScore(ctx)
    const ear={x:0,y:1.6,z:3,yaw:0,pitch:0}
    // The two seed streams are independent. Only the order within each
    // stream affects excitation. Use the same heel keys as the live graph.
    const reader=Steps.createCadence().advance(18,18,ear,0,'still',0,18)
    const guest=Steps.createCadence().advance(2,2,ear,count,'free',0,0)
    const events=[],start=AudioBufferSourceNode.prototype.start
    let next
    AudioBufferSourceNode.prototype.start=function(...args){
      if(next&&Math.abs(this.buffer.duration-.3)<.0001){
        const {owner,foot,reason}=next
        const buffer=this.buffer
        events.push({owner,foot,reason,finalPlant:Hall.finalPlant(next),buffer})
        next=undefined
      }
      return start.apply(this,args)
    }
    for(const c of [...reader,...guest]){
      next=c
      engine.update({time:18,dt:0,ear,contacts:[c],close:false},0)
      if(next)throw Error('Missing attack')
    }
    return Promise.all(events.map(async ({buffer,...info})=>{
      const hash=await crypto.subtle.digest('SHA-256',buffer.getChannelData(0))
      return {...info,sourceSha256:Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('')}
    }))
  },{rate,count:observed.length+1})
}finally{await browser.close()}
const index=new Map(expected.map(e=>[e.sourceSha256,e]))
assert.equal(index.size,expected.length)
const sequence={reader:0,visitor:0}
const events=observed.map((s,i)=>{
  const event=index.get(s.sourceSha256)
  assert(event,'Unmatched contact '+i)
  const n=sequence[event.owner]++
  assert.equal(event,expected.filter(e=>e.owner===event.owner)[n],'Missed or repeated contact at '+i)
  return {...event,ordinal:n+1,issuedMs:s.ms,contextTime:Math.max(s.audio,s.at)}
})
if(!short){
  assert.equal(sequence.reader,26)
  assert.equal(events.filter(e=>e.finalPlant).length,1)
  assert.equal(events.filter(e=>e.reason==='tag').length,2)
  assert(sequence.visitor>40)
}
const report={edition:trace.sha256,manualSha256:sha(bytes),rate,sequence,method:
  'SHA-256 of the mono float sample bytes at each live source, compared with the original score and cadence at the same sample rate. Counts include hand contacts. Identity here precedes mixing. This is a separate check from hearing either person.',events}
await writeFile(resolve(dir,'contacts.json'),JSON.stringify(report,null,2)+'\n')
console.log(sequence,'PCM buffers identified in order at',rate,'Hz')
