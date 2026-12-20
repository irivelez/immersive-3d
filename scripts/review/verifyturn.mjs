// From a prepared source tree, node scripts/review/verifyturn.mjs path/to/Alejandria.html outputDir [adaptive|fixed] [live|matched].
// Test observer only. Use serially. Keep every run in a separate folder.
import { chromium } from 'playwright'
import { resolve,join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { readFile,writeFile,mkdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { observe } from './observe.mjs'
import { software,driverName,checkRenderer } from './software.mjs'
const [entry,dir,variant='adaptive',clock='live']=process.argv.slice(2)
const out=resolve(dir), source=resolve(entry), controlled=clock==='matched'
assert(['fixed','adaptive'].includes(variant) && ['live','matched'].includes(clock))
await mkdir(out,{recursive:true})
const hash=b=>createHash('sha256').update(b).digest('hex')
const html=await readFile(source,'utf8'), actual=hash(html)
let file=source,patch=null
if(variant==='fixed'){
  // The external control forces the same two renderer dimensions used when
  // idle. Do not change the input, animation, quality governor or UI state.
  const rx=/\.setSize\(([$\w]+)\*([$\w]+)\*([$\w]+),([$\w]+)\*\2\*\3,!1\)/g
  const matches=[...html.matchAll(rx)]
  assert.equal(matches.length,1,'Check the controlled diagnostic against stage.ts if minifier changes')
  const [,w,ratio,,h]=matches[0]
  patch={before:matches[0][0],after:'.setSize('+w+'*'+ratio+','+h+'*'+ratio+',!1)'}
  file=join(out,'control.html')
  await writeFile(file,html.replace(rx,()=>patch.after))
}
const sha256=hash(await readFile(file))
const report={variant,clock,viewport:[960,600],lens:'Default 54° vertical, AgX, exposure 1.24',actual,patch,sha256,images:[],errors:[]}
process.env.ALEX_MESA??='1'
const browser=await chromium.launch(software())
const page=await browser.newPage({offline:true,serviceWorkers:'block',viewport:{width:960,height:600}})
report.browser=browser.version()
page.on('pageerror',e=>report.errors.push(e.message))
page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,512))})
page.on('request',r=>{if(!/^(file:|data:|blob:)/.test(r.url()))report.errors.push(r.url().slice(0,80))})
await page.addInitScript(observe,{freeze:controlled,project:true})
let cursor=600000,origin
async function step(ms){
 if(!controlled)return page.waitForTimeout(ms)
 do{const seconds=Math.min(350,ms);cursor+=seconds;ms-=seconds;await page.evaluate(t=>window.step(t),cursor)}while(ms>0)
}
const eye=()=>page.evaluate(()=>window.eye)
async function click(id){
 const btn=await page.locator('#'+id).boundingBox()
 await page.mouse.click(btn.x+btn.width/2,btn.y+btn.height/2)
}
async function snap(label){
 const file=label+'.png'
 const cam=await eye()
 const png=await page.screenshot({path:join(out,file)})
 report.images.push({file,sha256:hash(png),eye:cam,...(controlled?{tick:cursor-origin}:{})})
}
const q=(xs,p)=>xs.toSorted((a,b)=>a-b)[Math.floor((xs.length-1)*p)]
const round=x=>Math.round(x*10)/10
function stats(fs){
 const gaps=fs.slice(1).map((f,i)=>f.ms-fs[i].ms)
 const buffers={}
 for(const f of fs)buffers[f.buffer.join('x')]=(buffers[f.buffer.join('x')]??0)+1
 if(!gaps.length)return {frames:fs.length,buffers}
 const elapsed=fs.at(-1).ms-fs[0].ms
 return {frames:fs.length,buffers,duration:round(elapsed),submittedPerSec:round(1e3*gaps.length/elapsed),median:round(q(gaps,.5)),p95:round(q(gaps,.95)),max:round(Math.max(...gaps)),over250:gaps.filter(g=>g>250).length}
}
try{
 await page.goto(pathToFileURL(file).href)
 if(controlled){await step(10);await step(16)}
 await page.waitForFunction(()=>document.getElementById('loading').hidden,null,{polling:25,timeout:60000})
 assert(!await page.isVisible('#flat'))
 if(controlled)await step(1820)
 else await page.waitForFunction(()=>window.eye)
 report.gpu=await page.evaluate(driverName)
 checkRenderer(report.gpu)
 report.attributes=await page.evaluate(()=>{const gl=document.getElementById('view').getContext('webgl2');return {...gl.getContextAttributes(),samples:gl.getParameter(gl.SAMPLES)}})
 report.marks=await page.evaluate(()=>Object.fromEntries(performance.getEntriesByType('mark').filter(m=>m.name.startsWith('alex:')).map(m=>[m.name,m.startTime])))
 if(!controlled){await click('sound');await step(250);report.audioOptIn=await page.getAttribute('#sound','aria-pressed')}
 origin=cursor
 await click('go')
 await step(16)
 await step(1420)
 const keyboard=page.keyboard,mouse=page.mouse
 await keyboard.down('w')
 if(controlled){
   for(const ms of [1970,2130,1900])await step(ms)
 }else{
   await page.waitForFunction(()=>{
    const p=window.eye, before=window.visitTrace.frames.at(-2)
    const dx=before?Math.abs(p.z-before.z):0
    return p.z< -4.46+Math.min(.45,.035+dx)
   },null,{polling:'raf',timeout:30000})
 }
 await keyboard.up('w')
 await step(218)
 await step(516)
 const current=await eye()
 const dx=(-.63-current.yaw)*250,dy=(current.pitch+.19)*600/1.8
 await mouse.move(480-dx/2,276-dy/2)
 await mouse.down()
 await mouse.move(480+dx/2,276+dy/2,{steps:5})
 await mouse.up()
 await step(90);await step(516)
 const base=report.base=await eye()
 assert(Math.abs(base.z+4.46)<.78 && Math.abs(base.yaw+.63)<.01)
 if(controlled){
  assert.equal(cursor-origin,8776);assert(Math.abs(base.z+4.463092)<.0001)
  await snap('debate')
 }
 // Keep the pen, face and beard in frame while turning toward the bright
 // opening, then back through the desk. Inputs are spaced by the same target
 // interval in real time, independent of host speed.
 const x=610,y=267
 await mouse.move(x,y);await mouse.down()
 const start=performance.now()
 for(let i=1;i<=32;i++){
   const d=(1-Math.cos(i/16*Math.PI))*.5
   await mouse.move(x-165*d,y+19*d)
   if(controlled){
      await step(135)
      if([8,16,24,32].includes(i))await snap('turn-'+i)
   }else await page.waitForTimeout(Math.max(0,start+135*i-performance.now()))
 }
 await mouse.up()
 await step(950)
 await snap('rest')
 const trace=await page.evaluate(()=>({frames:window.visitTrace.frames,inputs:window.visitTrace.inputs}))
 Object.assign(report,trace)
 const {inputs,frames}=report
 assert(inputs.filter(f=>f.type!=='click').every(f=>f.trusted))
 const down=inputs.filter(s=>s.type==='pointerdown').at(-1),up=inputs.filter(s=>s.type==='pointerup').at(-1)
 const w=inputs.find(s=>s.type==='keydown'&&s.key==='w'),release=inputs.find(s=>s.type==='keyup'&&s.key==='w')
 const first=frames.find(f=>f.ms>w.ms&&f.z<2.99999),ten=frames.find(f=>f.ms>w.ms&&f.z<=2.90001)
 const turning=frames.filter(f=>f.ms>=down.ms&&f.ms<up.ms)
 assert(turning.some(f=>f.yaw< -1.19))
 assert(Math.abs(frames.at(-1).yaw-base.yaw)<.01)
 if(variant==='fixed')assert(frames.every(f=>f.buffer[0]===960&&f.buffer[1]===600))
 assert.deepEqual(frames.at(-1).buffer,[960,600])
 assert.deepEqual(report.errors,[])
 report.summary=controlled?{paired:report.images.map(({file,eye:e,tick})=>({file,tick,yaw:e.yaw,buffer:e.buffer}))}:{
  toFirstDraw:report.marks['alex:draw'],toInteractive:report.marks['alex:interactive'],wToSubmittedMovement:round(first.ms-w.ms),wTo10cmSubmission:round(ten.ms-w.ms),
  walk:stats(frames.filter(f=>f.ms>=w.ms&&f.ms<release.ms)),turn:stats(turning),turnInputMs:round(up.ms-down.ms),turnInputCount:inputs.filter(s=>s.type==='pointermove'&&s.ms>=down.ms&&s.ms<up.ms).length,
  firstTurnResponse:round(frames.find(f=>f.ms>=down.ms&&Math.abs(base.yaw-f.yaw)>.005).ms-inputs.find(s=>s.type==='pointermove'&&s.ms>=down.ms).ms),
  settled:frames.at(-1).buffer
 }
 console.log(variant,clock,base.z,JSON.stringify(report.summary))
}finally{
 await writeFile(join(out,'measure.json'),JSON.stringify(report,null,2))
 await browser.close()
}
