const { chromium } = require('playwright')
const { readFileSync, writeFileSync, mkdirSync }=require('node:fs')
const { resolve } = require('node:path')
const { pathToFileURL } = require('node:url')
const { createHash } = require('node:crypto')
const assert=require('node:assert/strict')
if (process.argv.length !== 4) throw new Error('node scripts/review/ruler.cjs <Alejandria.html> <new-output-folder>')
const file=resolve(process.argv[2])
const output=resolve(process.argv[3])
mkdirSync(output)
const report={sha256:createHash('sha256').update(readFileSync(file)).digest('hex'),errors:[],external:[],visits:[]}
const save=()=>writeFileSync(resolve(output,'replay.json'),JSON.stringify(report,null,2)+'\n')
async function run(browser, label, viewport, {flat=false, phone=false, reduced=true}={}){
 const context=await browser.newContext({viewport,isMobile:phone,hasTouch:phone,deviceScaleFactor:phone?2:1,
   serviceWorkers:'block',offline:true,reducedMotion:reduced?'reduce':'no-preference'})
 const page=await context.newPage()
 page.setDefaultTimeout(8000)
 page.on('pageerror',err=>report.errors.push(err.message))
 await page.route(/^https?:/,r=>{ report.external.push(r.request().url());return r.abort() })
 if(flat)await page.addInitScript(()=>{
   const get=HTMLCanvasElement.prototype.getContext
   HTMLCanvasElement.prototype.getContext=function(k,...a){return k==='webgl2'?null:get.call(this,k,...a)}
 })
 await page.addInitScript(()=>{
   window.inputs=[]
   for(const name of ['pointerdown','pointerup','pointercancel','keydown']){
     window.addEventListener(name,e=>window.inputs.push([e.type,e.isTrusted,e.pointerId,e.clientX,e.clientY,e.target.id,e.key]),true)
   }
 })
 const visit={label,viewport,flat,phone,reduced,dpr:await page.evaluate(()=>devicePixelRatio),readings:[]}
 report.visits.push(visit)
 await page.goto(pathToFileURL(file).href)
 await page.locator('#loading').waitFor({state:'hidden',timeout:25000})
 const click=id=>phone?page.locator(id).tap():page.locator(id).click()
 const draw=()=>page.evaluate(()=>new Promise(requestAnimationFrame))
 const read=async(name,want,tolerance=.001)=>{
   const state=await page.evaluate(()=>({
     phase:document.querySelector('#visit').dataset.phase,
     length:document.querySelector('#length').textContent,
     degrees:document.querySelector('#degrees').textContent,
     focused:document.activeElement.id,
     compare:!document.querySelector('#compareBtn').disabled
   }))
   visit.readings.push({name,...state})
   console.log(label,name,state.length,state.degrees,state.focused)
   assert.ok(Math.abs(Number(state.length)-want)<=tolerance,JSON.stringify({name,want,state}))
   if(want===31.58) {
     assert.equal(state.compare,true)
     assert.equal(state.degrees,'7.20°')
   }
 }
 const shot=async name=>{
   await draw()
   await page.screenshot({path:resolve(output,label+'-'+name+'.png'),scale:'css'})
 }
 try{
   assert.equal(await page.locator('#flat').isVisible(),flat)
   await click(reduced?'#go':'#direct')
   await draw()
   if(!flat&&!phone) {
     // Hold the *next* animation frame at the table. Both trusted clicks
     // must work between two renders, even on a very slow machine.
     const button=await page.locator('#go').boundingBox()
     await page.evaluate(async()=>{
       const next=window.requestAnimationFrame, pending=[]
       window.requestAnimationFrame=cb=>pending.push(cb)
       window.resumeFrames=()=>{
         window.requestAnimationFrame=next
         for(const cb of pending)requestAnimationFrame(cb)
       }
       await new Promise(r=>next.call(window,r))
     })
     try{
       await page.mouse.click(button.x+button.width/2,button.y+button.height/2)
       assert.equal(await page.locator('#visit').getAttribute('data-phase'),'measure')
       await page.mouse.click(474,341)
       await read('immediate tap before first inspection draw',31.58)
     }finally{await page.evaluate(()=>window.resumeFrames())}
     await click('#reset')
   }else await click('#go')
   await draw()
   await read('zero',0)
   if(!flat&&!phone) {
     const m=page.mouse
     await m.move(474,341);await m.down()
     await read('before release',0)
     await m.move(474,228);await m.move(474,341);await m.up()
     await read('vertical out and back',0)
     await m.move(474,341);await m.down();await m.move(475,341)
     await page.evaluate(()=>document.querySelector('#view').releasePointerCapture(window.inputs.at(-1)[2]))
     await m.move(475,342);await m.up()
     await read('lost capture',0)
     await m.click(474,341,{button:'right'})
     await read('secondary click',0)
     await m.click(474,341)
     await read('original independent coordinate',31.58)
     await shot('tip')
     await page.keyboard.press('ArrowLeft')
     await read('left one millimetre',30.58)
     await page.keyboard.press('ArrowRight')
     await read('right one millimetre',31.58)
     await click('#reset');await m.click(474,341)
     await read('repeat blind coordinate',31.58)
     await click('#reset')
     await m.move(368,368);await m.down();await m.move(474,368,{steps:4});await m.up()
     await read('drag jewel directly',31.58)
     await m.click(526,340)
     await read('beyond tip',47,.25)
     await m.click(469,303)
     await read('engraved numeral',30,.25)
     await m.click(546,512)
     await read('blank',30,.25)
     await m.click(474,341)
     await page.keyboard.press('Enter')
     await page.locator('#comparison').waitFor()
     await m.click(469,303)
     await page.keyboard.press('Escape')
     await read('unchanged behind comparison',31.58)
     await page.locator('#view').evaluate(canvas=>{
       window.ext=canvas.getContext('webgl2').getExtension('WEBGL_lose_context')
       window.ext.loseContext()
     })
     await page.locator('#flatDial').waitFor()
     const flatBox=await page.locator('#flatDial').boundingBox()
     await m.move(flatBox.x+flatBox.width*(.5+10/218),flatBox.y+flatBox.height/2)
     await m.down()
     await page.evaluate(()=>window.ext.restoreContext())
     await page.locator('#flat').waitFor({state:'hidden',timeout:20000})
     await draw()
     await m.up()
     await read('held on alternate scale through WebGL restoration',31.58)
   } else if (flat) {
     const b=await page.locator('#flatDial').boundingBox()
     visit.box=b
     const mark=async (mm,offset=0)=>{
       const x=b.x+b.width*(.5+mm/218),y=b.y+b.height*(.5+offset/218)
       if(phone)await page.touchscreen.tap(x,y)
       else await page.mouse.click(x,y)
     }
     await mark(30,-5); await read('middle tick',30,.5)
     await mark(31.58); await read('tip',31.58)
     await mark(4,25); await read('blank',31.58)
     await mark(70); await read('off scale',31.58)
     await shot('tip')
   } else {
     const cdp=await context.newCDPSession(page)
     const a={id:1,x:189,y:167}
     const send=async(type,...touchPoints)=>{
       await cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
       if(type==='touchMove')await draw()
     }
     await send('touchStart',a);await send('touchMove',{...a,x:192,y:168});await send('touchEnd')
     await read('small touch drift',31.58)
     await shot('tip')
     await click('#reset')
     await send('touchStart',a);await send('touchMove',{...a,x:208});await send('touchEnd')
     await read('relative touch drag',10,.5)
     await click('#reset')
     await send('touchStart',a,{id:2,x:241,y:167})
     for(const d of [10,20,30,40,50])await send('touchMove',{...a,x:a.x-d},{id:2,x:241+d,y:167})
     await send('touchEnd')
     await read('pinch',0)
     visit.zoom=await page.evaluate(()=>visualViewport.scale)
     assert.ok(visit.zoom>1.1)
   }
 } finally {
   visit.events=await page.evaluate(()=>window.inputs)
   await context.close()
   save()
 }
 assert.ok(visit.events.every(e=>e[1]))
}
;(async()=>{
 const browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader']})
 try{
   report.failures=[]
   for(const args of [
     ['desktop',{width:1344,height:840},{reduced:false}],
     ['narrow',{width:320,height:680},{phone:true}],
     ['illustrated-desktop',{width:1280,height:720},{flat:true}],
     ['illustrated-mobile',{width:375,height:667},{flat:true,phone:true}]
   ])try { await run(browser,...args) } catch(e) { console.error(e); report.failures.push([args[0],String(e)]) }
   assert.deepEqual(report.failures,[])
   assert.deepEqual(report.external,[])
   assert.deepEqual(report.errors,[])
   console.log('OK',report.sha256)
 }finally{ await browser.close();save() }
})().catch(e=>{console.error(e);process.exitCode=1})
