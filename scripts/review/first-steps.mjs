// The walkthrough hint must yield to dragging, stay clear of the touch
// stick, and leave a usable close button even when the viewport is short.
// Keep the harbour pictures for an independent visual review.
import {chromium} from 'playwright'
import {observe} from './observe.mjs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {mkdir,writeFile,readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const [file,out]=process.argv.slice(2)
assert(file&&out,'Expected Alejandria.html and a new output folder')
const browser=await chromium.launch({args:['--disable-background-networking','--enable-unsafe-swiftshader']})
const log={method:'Offline Chromium. Trusted pointer and keyboard input with a controlled frame clock. Geometry comes from CSS and submitted view matrices.',sha256:createHash('sha256').update(await readFile(file)).digest('hex'),sizes:[],errors:[]}
await mkdir(out)
try{
 const screens=[
  [390,844,true],[1080,675,false], // walk through, turn left and check the view
  [320,568,true],[375,491,true],[660,340,true],[320,414,false],[750,325,false],
  [391,812,true],[460,338,true],[861,620,true],[320,320,true],[375,375,true],
  [320,322,false],[467,320,true],[680,400,true],[568,320,false]
 ]
 for(const [w,h,touch] of screens){
  const kind=w+'-'+h+(touch?'-touch':'-keys')
  const page=await browser.newPage({offline:true,viewport:{width:w,height:h},isMobile:touch,hasTouch:touch})
  const cdp=await page.context().newCDPSession(page)
  page.setDefaultTimeout(7500)
  const snap=name=>page.screenshot({path:resolve(out,kind+'-'+name+'.jpg'),quality:94})
  page.on('pageerror',e=>log.errors.push(String(e)))
  page.on('request',r=>{if(/^https?:/.test(r.url()))log.errors.push(r.url())})
  await page.addInitScript(observe,{freeze:true})
  await page.goto(pathToFileURL(resolve(file)).href)
  let t=await page.evaluate(()=>performance.now())
  const step=async ms=>(await page.evaluate(t=>window.step(t),t+=ms)).eye
  await step(10);await step(16)
  await page.waitForFunction(()=>document.getElementById('loading').hidden,null,{polling:25,timeout:30000})
  const tap=async e=>{
   const [x,y]=await page.locator('#'+e).evaluate(el=>{
    const r=el.getBoundingClientRect()
    return [r.left+r.width/2,r.top+r.height/2]
   })
   if(touch)await page.touchscreen.tap(x,y)
   else await page.mouse.click(x,y)
  }
  await tap('go')
  const start=await step(16)
  assert.equal(start.phase,'explore')
  assert(!await page.isVisible('#flat'))
  await snap('tip')
  const row=await page.evaluate(()=>{
   const rect=id=>document.getElementById(id).getBoundingClientRect().toJSON()
   const stick=rect('stick'),cue=rect('cue'),close=rect('dismiss'),first=rect('firstSteps')
   return {w:innerWidth,h:innerHeight,cue,stick,close,first,
     allowsLook:document.elementFromPoint(first.x+first.width/2,first.y+first.height/2)?.id==='view',
     allowsDismiss:!!document.elementFromPoint(close.x+close.width/2,close.y+close.height/2)?.closest('#dismiss'),
     overlap:stick.right>cue.x&&stick.y<cue.bottom&&stick.bottom>cue.y,
     offscreen:cue.left<0||cue.right>innerWidth||cue.top<0||cue.bottom>innerHeight}
  })
  row.touch=touch
  row.start=start
  log.sizes.push(row)
  console.log(kind,'above bottom',h-row.cue.bottom,'width',row.cue.width,'off',row.offscreen,'overlap',row.overlap,row.allowsLook,row.allowsDismiss)
  if(w===390||w===1080){
   const point=(x,y)=>({x,y,id:14,force:.77})
   const finger=async(type,x,y)=>{
     const n=await page.evaluate(()=>window.visitTrace.inputs.length)
     const event=({Start:'pointerdown',Move:'pointermove',End:'pointerup'})[type]
     await cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:type==='End'?[]:[point(x,y)]})
     return page.waitForFunction(({n,event})=>window.visitTrace.inputs.slice(n).some(e=>e.type===event),{n,event},{polling:10})
   }
   if(!touch){
    // Wait at the doorway until the short movement tip disappears.
    // The second hint still belongs at the first unobstructed bay.
    for(let i=0;i<19;i++)await step(400)
    assert(!await page.isVisible('#cue'))
   }
   if(touch){
    const a=row.stick, x=a.x+a.width/2,y=a.y+a.height/2
    await finger('Start',x,y)
    await finger('Move',x,y-a.height*.43)
   }else await page.keyboard.down('w')
   let last=start
   for(let n=0;n<28&&last.z>-4.09;n++){
    last=await step(350)
    if(last.z>=-3.6)assert.equal(await page.textContent('#closer'),'')
   }
   if(touch)await finger('End')
   else await page.keyboard.up('w')
   row.after=await step(310)
   console.log('at',row.after.x,row.after.z)
   assert(row.after.z< -3.6&&await page.isVisible('#cue'))
   row.hint=await page.innerText('#closer')
   assert.match(row.hint,/left.*harbour/)
   await snap('past')
   if(touch){
    await finger('Start',331,420)
    await finger('Move',59,420)
    await finger('End')
   }else{
    await page.mouse.move(837,390)
    await page.mouse.down()
    await page.mouse.move(408,390)
    await page.mouse.up()
   }
   row.turn=await step(60)
   assert(row.turn.yaw< -1)
   assert(!await page.isVisible('#cue'))
   await snap('harbour')
  }else {
   await tap('dismiss')
   await step(20)
   assert(!await page.isVisible('#cue'))
  }
  await page.context().close()
 }
 assert.deepEqual(log.errors,[])
 assert(log.sizes.every(r=>!r.offscreen&&!r.overlap&&r.allowsLook&&r.allowsDismiss))
}finally{
 await writeFile(resolve(out,'results.json'),JSON.stringify(log,null,2))
 await browser.close()
}
