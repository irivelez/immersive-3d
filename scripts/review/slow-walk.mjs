// A missed submission must not halve the clock over a run of slow
// frames or swallow the visitor’s next movement just after a long gap.
import {chromium} from 'playwright'
import {observe} from './observe.mjs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {writeFile,readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const [input,out]=process.argv.slice(2)
const file=resolve(input)
const hash=async()=>createHash('sha256').update(await readFile(file)).digest('hex')
const b=await chromium.launch({args:['--disable-background-networking','--enable-unsafe-swiftshader']})
const report={method:'Controlled display time, offline trusted input and WebGL camera and reader shadow.',offline:await hash(),samples:[],errors:[]}
async function ready(){
 const page=await b.newPage({offline:true,viewport:{width:540,height:338},serviceWorkers:'block'})
 page.on('pageerror',e=>report.errors.push(String(e)))
 page.on('request',q=>{if(!/^(file:|data:|blob:)/.test(q.url()))report.errors.push('External request')})
 await page.addInitScript(observe,{freeze:true,project:true})
 await page.goto(pathToFileURL(file).href)
 let t=100000
 const step=async ms=>(await page.evaluate(t=>window.step(t),t+=ms))
 await step(12);await step(16)
 await page.waitForFunction(()=>document.getElementById('loading').hidden,null,{polling:20,timeout:60000})
 assert(!await page.isVisible('#flat'))
 const trace=async()=>{
   const inputs=await page.evaluate(()=>window.visitTrace.inputs)
   assert(inputs.length&&inputs.every(i=>i.trusted))
   await page.close()
   return inputs
 }
 return {page,step,trace}
}
try{
 for(const dt of [400,350,250]){
  const {page,step,trace}=await ready()
  await page.keyboard.press('Enter')
  const first=(await step(16)).eye
  assert(first.phase==='explore'&&first.reader)
  const trial={dt,first,frames:[]}
  report.samples.push(trial)
  let prior=first
  for(let n=0;n<Math.ceil(7500/dt);n++){
    const {eye,changed}=await step(dt)
    const advance=prior.reader.z-eye.reader.z
    trial.frames.push({n:n+1,drew:changed,advance,eye})
    assert(changed&&Math.abs(advance-1.25*dt/1000)<.00002)
    assert(Math.abs(eye.x)<.00001&&Math.abs(eye.z-3)<.00001)
    prior=eye
  }
  assert(!await page.isVisible('#cue'))
  await page.keyboard.down('w')
  trial.takeover=(await step(350)).eye
  await page.keyboard.up('w')
  trial.release=(await step(100)).eye
  assert(trial.takeover.z<2.95)
  console.log(dt,trial.frames.length,'reader Z',prior.reader.z,'W',trial.takeover.z)
  trial.inputs=await trace()
 }
 report.taps=[]
 for(const mode of ['arrival','explore','table']){
   const {page,step,trace}=await ready()
   if(mode==='explore')await page.keyboard.press('Enter')
   if(mode==='table'){
     const [x,y]=await page.locator('#direct').evaluate(el=>{
       const r=el.getBoundingClientRect()
       return [r.left+r.width/2,r.top+r.height/2]
     })
     await page.mouse.click(x,y)
   }
   let view=await step(16)
   // The live doorway can precede the first scheduled callback.
   // Observe its first automatic draw before interrupting the next.
   for(let n=0;!view.eye&&n<95;n++)view=await step(16)
   assert(view.eye)
   const prior=(await step(420)).eye
   assert.equal(prior.phase,mode)
   await page.keyboard.press('ArrowRight')
   const next=(await step(16)).eye
   const turn=Math.atan2(Math.sin(next.yaw-prior.yaw),Math.cos(next.yaw-prior.yaw))
   report.taps.push({mode,prior,next,turn,inputs:await trace()})
   console.log(mode,'ArrowRight',turn)
   assert.equal(next.phase,'explore')
   assert(Math.abs(turn-1.58*.016)<.00002)
 }
 assert.deepEqual(report.errors,[])
 assert.equal(report.offline,await hash())
}finally{
 await b.close()
 await writeFile(out,JSON.stringify(report,null,2)+'\n')
}
