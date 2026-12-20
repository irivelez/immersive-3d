// Inspect changes at the same eye positions using the packaged interface.
// Browser events control the visitor. Only the animation ticks are paced by
// the harness. The unstepped recording and benchmark measure actual timing.
import {chromium} from 'playwright'
import {software,checkRenderer,driverName} from './software.mjs'
import {observe} from './observe.mjs'
import {pathToFileURL} from 'node:url'
import {resolve,join} from 'node:path'
import {mkdir,writeFile,readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

const [input,folder,device='desktop',route='sea']=process.argv.slice(2)
assert(input&&folder,'Expected offline HTML and a new output directory')
assert(['desktop','touch'].includes(device)&&['sea','tour','shelf','drag'].includes(route))
const touch=device==='touch'
const [width,height]=touch?[390,844]:[960,600]
const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
const out=resolve(folder)
await mkdir(out)
const report={device,width,height,route,offline:hash(await readFile(input)),images:[],errors:[]}
const browser=await chromium.launch(software())
try{
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,offline:true,serviceWorkers:'block'})
  page.on('pageerror',e=>report.errors.push(String(e)))
  page.on('request',q=>{if(!/^(file:|data:|blob:)/.test(q.url()))report.errors.push('External request')})
  const cdp=await page.context().newCDPSession(page)
  await page.addInitScript(observe,{freeze:true})
  await page.goto(pathToFileURL(resolve(input)).href)
  let t=600000,eye
  async function step(ms) {
    let result
    do {
      const next=Math.min(ms,350)
      result=await page.evaluate(value=>window.step(value),t+=next)
      ms-=next
    }while(ms>0)
    return eye=result.eye
  }
  await step(10)
  await step(16)
  await page.waitForFunction(()=>document.getElementById('loading').hidden,null,{polling:25,timeout:60000})
  assert(!await page.isVisible('#flat'))
  await step(1820)
  assert(eye)
  report.gpu=await page.evaluate(driverName)
  checkRenderer(report.gpu)
  const start=t
  async function click(id) {
    const [x,y]=await page.evaluate(id=>{
      const b=document.getElementById(id).getBoundingClientRect()
      return [b.x+b.width*.5,b.y+b.height*.5]
    },id)
    if(touch)await page.touchscreen.tap(x,y)
    else await page.mouse.click(x,y)
  }
  async function save(label,rest=false) {
    if(rest)await step(516)
    const file=label+'.png'
    const snap=await page.screenshot({path:join(out,file)})
    const data={file,sha256:hash(snap),tick:t-start,eye}
    console.log(file,t-start,eye.buffer,[eye.x,eye.z,eye.yaw,eye.pitch].map(a=>a.toFixed(3)),eye.mode)
    assert(Math.abs(eye.y-1.60)<.00001)
    assert(eye.mode===(route==='tour'&&label!=='door'?'guided':'free'))
    if(rest)assert.deepEqual(eye.buffer,[width,height])
    report.images.push(data)
  }
  async function finger(verb,x,y) {
    const n=await page.evaluate(()=>window.visitTrace.inputs.length)
    const event=({Start:'pointerdown',Move:'pointermove',End:'pointerup'})[verb]
    await cdp.send('Input.dispatchTouchEvent',{type:'touch'+verb,touchPoints:verb==='End'?[]:[{x,y,id:14,force:.77}]})
    await page.waitForFunction(({event,n})=>window.visitTrace.inputs.slice(n).some(p=>p.type===event),{n,event},{polling:10,timeout:4500})
  }
  async function walk(state) {
    if(!touch){
      if(state)await page.keyboard.down('w')
      else await page.keyboard.up('w')
    }else if(state) {
      const s=await page.locator('#stick').boundingBox()
      const x=s.x+s.width/2,y=s.y+s.height/2
      await finger('Start',x,y)
      await finger('Move',x,y-s.height*.44)
    }else await finger('End')
  }
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
  async function face(yaw,pitch) {
    const n=Math.max(1,Math.ceil(Math.abs(wrap(yaw-eye.yaw))/1.35))
    for(let i=n;i>0;i--){
      const scale=Math.min(width,height)
      const dx=wrap(yaw-eye.yaw)*scale/(touch?2.1:2.4)/i
      const dy=(eye.pitch-pitch)*scale/(touch?1.55:1.8)/i
      if(Math.hypot(dx,dy)<(touch?7:4))continue
      const x=width/2-dx/2,y=height*.46-dy/2
      if(touch) {
        await finger('Start',x,y)
        await finger('Move',x+dx,y+dy)
        await finger('End')
      }else{
        await page.mouse.move(x,y)
        await page.mouse.down()
        await page.mouse.move(x+dx,y+dy,{steps:5})
        await page.mouse.up()
      }
      await step(90)
    }
    assert(Math.abs(wrap(eye.yaw-yaw))<.03&&Math.abs(eye.pitch-pitch)<.03,'Aiming through a swipe')
  }
  await save('door')
  await click(route==='tour'?'tour':'go')
  await step(16)
  if(route==='drag'){
    // Reproduce a costly turn. Pauses between events exceed the usual
    // rest threshold. A held pointer must not reset the buffer every time.
    await step(900)
    const initial=eye
    const y=height*.46,x0=width*.73
    const direction=-.04*Math.min(width,height)
    const begin=t
    if(touch)await finger('Start',x0,y)
    else{await page.mouse.move(x0,y);await page.mouse.down()}
    const buffers=[]
    for(let i=1;i<=11;i++){
      const x=x0+direction*i
      if(touch)await finger('Move',x,y)
      else await page.mouse.move(x,y)
      for(const ms of [220,210,210]){
        await step(ms)
        buffers.push(eye.buffer)
      }
      if(i===7)await save('held')
    }
    const before=eye
    const hasDrop=buffers.some(b=>b[0]<width)
    const changes=buffers.filter(([w],i)=>i>0&&w===width&&buffers[i-1][0]<width).length
    assert(hasDrop&&changes===0,'Expected stable motion resolution within a long drag')
    assert(Math.abs(before.yaw-initial.yaw)>.7)
    if(touch)await finger('End')
    else await page.mouse.up()
    await step(230)
    await step(230)
    assert.deepEqual(eye.buffer,[width,height])
    assert(Math.hypot(eye.x-initial.x,eye.z-initial.z)<.00001)
    assert(Math.abs(before.yaw-eye.yaw)<.00001)
    report.pan={ms:t-begin,restorations:changes,buffers}
    await save('release')
  }else if(route==='sea'){
    await step(1420)
    await save('alone')
    assert(Math.abs(eye.x)<.00001&&Math.abs(eye.z-3)<.00001)
    await face(0,-.07)
    await walk(true)
    await step(1970)
    await save('lintel')
    await step(2130)
    await save('crossing')
    await step(1900)
    await walk(false)
    await step(218)
    await save('bay',true)
    assert(Math.abs(eye.z+4.46)<.13)
    await face(-.63,-.19)
    await save('debate',true)
    await face(-Math.PI/2,-.12)
    await save('turn',true)
    await walk(true)
    await step(1830)
    await save('rail')
    await step(1510)
    await walk(false)
    await step(160)
    await save('sea',true)
    assert(Math.abs(eye.x+4.13)<.13)
    await step(1810)
    await save('sails')
    await face(-.867,.072)
    await save('tree',true)
    await face(-.559,.081)
    await save('lighthouse',true)
    await face(-.04,-.05)
    await save('return',true)
    if(process.argv.includes('--notes')){
      // From the rail, target the page in the middle of the table. The
      // air behind the seated scholar’s neck is clear. Test the page by
      // pointer and keyboard. The note should leave the camera where it is.
      const dx=-2.80-eye.x,dz=eye.z+6.52
      await face(Math.atan2(dx,dz),Math.atan2(.765-eye.y,Math.hypot(dx,dz)))
      const before=eye
      for(const method of ['tap','key']){
        if(method==='key')await page.keyboard.press('e')
        else if(touch)await page.touchscreen.tap(width*.5,height*.5)
        else await page.mouse.click(width*.5,height*.5)
        await step(570)
        await save('note-'+method)
        assert.match(await page.innerText('#closer'),/Two scholars/)
        assert(Math.abs(before.x-eye.x)+Math.abs(before.z-eye.z)+Math.abs(before.yaw-eye.yaw)<.001)
        await step(3600)
        assert(await page.isHidden('#cue'))
      }
    }
  }else if(route==='shelf'){
    await step(430)
    await face(0,-.07)
    await walk(true)
    await step(12750)
    await walk(false)
    await step(200)
    await save('aisle',true)
    assert(Math.abs(eye.z+12.90)<.13)
    await face(Math.PI/2,-.08)
    await walk(true)
    await step(3170)
    await walk(false)
    await step(190)
    await save('beside',true)
    assert(Math.abs(eye.x-3.925)<.13)
    for(const [name,z] of [['near',-13.96675],['far',-14.13475]]){
      const x=4.54-eye.x,d=eye.z-z
      await face(Math.atan2(x,d),Math.atan2(1.4765-eye.y,Math.hypot(x,d)))
      await save(name,true)
      const pose=eye
      if(touch)await page.touchscreen.tap(width*.5,height*.5)
      else await page.mouse.click(width*.5,height*.5)
      await step(330)
      assert(await page.isVisible('#lostRoll'))
      assert(eye.shelf)
      const file=name+'-open.png'
      const snap=await page.screenshot({path:join(out,file)})
      report.images.push({file,sha256:hash(snap),tick:t-start,eye})
      await click('rollExit')
      await step(160)
      await save(name+'-return',true)
      assert(!eye.shelf)
      assert(Math.hypot(eye.x-pose.x,eye.z-pose.z,eye.yaw-pose.yaw,eye.pitch-pose.pitch)<.00001)
    }
  }else{
    for(const [ms,name] of [[1770,'first'],[3400,'threshold'],[5360,'wide'],[8250,'across'],[10450,'shelves'],[12060,'approach'],[12780,'stop'],[13480,'touch'],[14800,'second'],[15470,'lift'],[15770,'release'],[16770,'turn'],[18350,'next'],[21000,'brass']]){
      await step(ms-t+start)
      await save(name)
    }
  }
  const trace=await page.evaluate(()=>window.visitTrace)
  assert(trace.inputs.length>0&&trace.inputs.every(e=>e.trusted))
  assert.equal(trace.inputs.filter(e=>e.type==='click'&&e.target===(route==='tour'?'tour':'go')).length,1)
  Object.assign(report,{inputs:trace.inputs,frames:trace.frames})
  assert.deepEqual(report.errors,[])
  assert.equal(report.offline,hash(await readFile(input)))
}finally{
  await browser.close()
  await writeFile(join(out,'evidence.json'),JSON.stringify(report,null,2))
}
