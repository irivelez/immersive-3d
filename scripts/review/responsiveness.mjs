// End-to-end feedback under load using taps at fixed coordinates.
// Capturing events at document, before the handler, avoids timing app work
// as if it were an input queue. The wall time includes compositor waits.
import {chromium} from 'playwright'
import {software,driverName,checkRenderer} from './software.mjs'
import {observe} from './observe.mjs'
import {readFile,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const [input,out]=process.argv.slice(2)
const file=resolve(input)
const sha=async()=>createHash('sha256').update(await readFile(file)).digest('hex')
const browser=await chromium.launch(software())
const log={method:'Offline Chromium with software WebGL, 390 × 844 touch emulation. Playwright taps at fixed coordinates. Wall times include browser and automation overhead.',player:await sha(),browser:browser.version(),events:[],errors:[]}
const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,offline:true,serviceWorkers:'block'})
page.on('pageerror',e=>log.errors.push(e.message))
try{
 await page.addInitScript(observe,{project:true})
 await page.goto(pathToFileURL(file).href)
 await page.waitForSelector('#loading',{state:'hidden'})
 const box=async sel=>{
   const b=await page.locator(sel).boundingBox()
   return [b.x+b.width/2,b.y+b.height/2]
 }
 assert(!await page.isVisible('#flat'))
 log.renderer=await page.evaluate(driverName)
 checkRenderer(log.renderer)
 const xy=await box('#help'),go=await box('#go')
 const wait=ms=>page.waitForTimeout(ms)
 const record=async(label,loc,phase,id)=>{
  const start=performance.now()
  await page.touchscreen.tap(...loc)
  const returnMs=performance.now()-start
  await page.waitForSelector(phase,{state:'visible',timeout:15000})
  const readyMs=performance.now()-start
  const result=await page.evaluate(()=>{
   const trace=window.visitTrace
   const click=trace.inputs.findLast(q=>q.type==='click')
   const pointer=trace.inputs.findLast(q=>q.type==='pointerdown')
   const prev=trace.frames.filter(q=>q.ms<=pointer.eventTime)
   const frames=prev.filter(q=>q.ms>=pointer.eventTime-3000)
   const gaps=frames.slice(1).map((q,i)=>Math.round(q.ms-frames[i].ms))
   return {click,pointer,last:prev.at(-1),gaps}
  })
  const lag=+(result.pointer.ms-result.pointer.eventTime).toFixed(1),click=+(result.click.ms-result.click.eventTime).toFixed(1)
  const row={label,returnMs,readyMs,...result,pointerLagMs:lag,clickLagMs:click}
  log.events.push(row)
  console.log(label,Math.round(readyMs),'ms total',lag,'ms pointer lag',click,'ms click lag, reader Z',result.last?.reader?.z)
  assert(result.click.trusted&&result.pointer.trusted)
  assert.equal(result.click.target,id)
 }
 const study=async(label,n)=>{
  for(let i=0;i<n;i++){
   await wait([567,1230,710][i])
   await record(label+i,xy,'#guide[open]','help')
   await page.keyboard.press('Escape')
   await page.locator('#guide').waitFor({state:'hidden'})
  }
 }
 await study('door',2)
 await wait(330)
 await record('enter',go,'#visit[data-phase=explore]','go')
 await study('walk',2)
 await page.waitForFunction(()=>window.eye?.reader?.x>3.998,null,{polling:350,timeout:48000})
 await wait(3100)
 await study('late',3)
 assert(log.events.some(e=>e.label.startsWith('walk')&&e.last?.reader?.z< -1.1&&e.last.reader.z> -14))
 assert(log.events.filter(e=>e.label.startsWith('late')).every(e=>e.last?.reader?.x>3.998))
 assert.deepEqual(log.errors,[])
 assert.equal(log.player,await sha())
}finally{
 log.frames=await page.evaluate(()=>window.visitTrace.frames)
 await browser.close()
 await writeFile(out,JSON.stringify(log,null,2)+'\n')
}
