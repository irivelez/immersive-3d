// A skipped idle draw immediately before a display stall must not let the
// reader jump by more than one 400 ms advance between submitted views.
import {chromium} from 'playwright'
import {observe} from './observe.mjs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

const [input,file]=process.argv.slice(2)
const hash=async()=>createHash('sha256').update(await readFile(input)).digest('hex')
const report={offline:await hash(),method:'Recorded WebGL projection of the reader at rest and through skipped idle ticks. Controlled animation time in milliseconds.',errors:[],times:[]}
const browser=await chromium.launch({headless:true,args:['--disable-background-networking','--enable-unsafe-swiftshader']})
try {
  const page=await browser.newPage({viewport:{width:560,height:350},offline:true,serviceWorkers:'block'})
  page.on('pageerror',e=>report.errors.push(String(e)))
  page.on('request',q=>{if(!/^(file:|data:|blob:)/.test(q.url()))report.errors.push('External request')})
  await page.addInitScript(observe,{freeze:true,record:true})
  await page.goto(pathToFileURL(resolve(input)).href)
  let t=200000
  async function step(dt){
    const frame=await page.evaluate(now=>window.step(now),t+=dt)
    if(frame.eye)report.times.push({ms:t,dt,drew:frame.changed,eye:frame.eye})
  }
  await step(12)
  await step(12)
  await page.waitForFunction(()=>document.getElementById('loading').hidden,null,{polling:25,timeout:60000})
  assert(!await page.isVisible('#flat'))
  await step(1900)
  await page.keyboard.press('Enter')
  // A 550 ms gap observed in a warm motion sequence was split over a
  // quiet 16.7 ms tick with no draw and one very late callback.
  for(const ms of [16.6,33.3,33.4,16.6,533.4,183.3,250,300,416.6,16.7,133.3,
    8.33,8.33,492,33.33,12.5,393,8.33,8.33,600,33.33,33.34])await step(ms)
  const shots=report.times.filter(o=>o.drew&&o.eye.phase==='explore')
  const spans=shots.slice(1).map((s,i)=>{
    const p=shots[i].eye.reader,r=s.eye.reader
    assert(r&&p)
    return {from:shots[i].ms,to:s.ms,distance:p.z-r.z}
  })
  report.spans=spans
  report.skipped=report.times.filter(o=>!o.drew&&o.eye.phase==='explore').length
  report.greatest=Math.max(...spans.map(p=>p.distance))
  const inputs=await page.evaluate(()=>window.visitTrace.inputs)
  assert(inputs.length>=2&&inputs.every(i=>i.trusted))
  report.inputs=inputs
  console.log('Skipped',report.skipped,'draws. Maximum travel',report.greatest,'metres.')
  assert(report.skipped>=3&&shots.length>=12)
  assert(shots.every(o=>Math.abs(o.eye.x)<.00001&&Math.abs(o.eye.z-3)<.00001))
  assert(spans.every(s=>s.distance>=0&&s.distance<=.50001),'An idle tick escaped the 400 ms allowance')
  assert(report.greatest>.4999)
  assert.deepEqual(report.errors,[])
  assert.equal(report.offline,await hash())
}finally{
  await browser.close()
  await writeFile(file,JSON.stringify(report,null,2))
}
