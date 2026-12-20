// Check real page scrolling. The driver taps at screen coordinates and swipes.
// Run from the root of the source archive with the HTML and an empty output path.
import {chromium} from 'playwright'
import {software,checkRenderer,driverName} from './software.mjs'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
const [file,out,only]=process.argv.slice(2), sha=b=>createHash('sha256').update(b).digest('hex')
const data={player:sha(await readFile(file)),method:'Offline Chromium, reduced motion, touch emulation at 1x. Repeated with WebGL disabled. Tap only if the selected point is on screen and hit testing finds the control. Otherwise swipe up or down inside the panel. Text entered with browser keyboard events. No script scroll or filling range inputs.',tests:[]}
await mkdir(out)
const dump=()=>writeFile(join(out,'checks.json'),JSON.stringify(data,null,2)+'\n')
for(const flat of [false,true]){
 const s=software()
 if(flat)s.args.push('--disable-webgl')
 const b=await chromium.launch(s)
 try{
  for(const [width,height] of [[480,320],[320,480],[320,568],[375,667],[740,360],[390,844]]){
   const label=width+'x'+height+(flat?'-still':'-3d')
   if(only&&!label.includes(only))continue
   const e={label,events:[],moves:[],images:[],errors:[]}
   data.tests.push(e)
   const page=await b.newPage({viewport:{width,height},isMobile:true,hasTouch:true,locale:'en-GB',offline:true,serviceWorkers:'block',reducedMotion:'reduce'})
   page.setDefaultTimeout(14000)
   page.on('pageerror',x=>e.errors.push(x.message))
   page.on('request',q=>{if(!/^(file|data|blob):/.test(q.url()))e.errors.push(q.url().slice(0,18))})
   const wire=await page.context().newCDPSession(page)
   await page.addInitScript(()=>{
    window.realEvents=[]
    for(const type of ['keydown','pointerdown','pointerup','click','touchmove','scroll']){
     window.addEventListener(type,q=>{
      const t=q.target
      realEvents.push([type,q.isTrusted,t.id||t.nodeName,q.key??Math.round(q.clientY??t.scrollTop??0)])
     },true)
    }
   })
   const wait=t=>page.waitForTimeout(t)
   async function swipe(panel,path,sign){
    let {x,y,width:w,height:h}=await page.locator(panel).boundingBox()
    const a={x:Math.round(x+10),y:Math.round(y+h*(sign>0?.77:.23))}
    const c={x:a.x,y:Math.round(y+h*(sign>0?.23:.77))}
    const pos=()=>page.locator(panel).evaluate(node=>node.scrollTop)
    const from=await pos()
    const send=(type,point)=>wire.send('Input.dispatchTouchEvent',{type,touchPoints:point?[{...point,id:2,force:.7}]:[]})
    await send('touchStart',a)
    for(let i=1;i<=8;i++){
     await send('touchMove',{x:a.x,y:Math.round(a.y+(c.y-a.y)*i/8)})
     await wait(14)
    }
    await wait(75)
    await send('touchEnd')
    await wait(180)
    const to=await pos()
    e.moves.push({kind:'swipe',path,panel,a,c,from,to})
   }
   async function challengeDial(){
    const {x,y,width:w,height:h}=await page.locator('#dial').boundingBox()
    const at={x:Math.round(x+w*.16),y:Math.round(y+h/2)}
    const send=(type,p)=>wire.send('Input.dispatchTouchEvent',{type,touchPoints:p?[{...p,id:3}]:[]})
    const value=()=>page.textContent('#length')
    // Starting on the scale itself must not disturb a measurement if
    // the browser cancels the contact or the user scrolls vertically.
    for(const end of ['touchCancel','touchEnd']){
     await send('touchStart',at)
     assert.equal(await value(),'31.58')
     if(end==='touchEnd'){
      for(const dy of [8,22,49,91])await send('touchMove',{x:at.x,y:at.y-dy})
      await wait(70)
     }
     await send(end)
     await wait(100)
     e.moves.push({kind:'measure',at,end,reading:await value()})
     assert.equal(await value(),'31.58')
    }
   }
   async function horizontal(){
    const el=page.locator('#arc'),r=await el.boundingBox()
    const send=(type,p)=>wire.send('Input.dispatchTouchEvent',{type,touchPoints:p?[{id:9,x:r.x+r.width*p,y:r.y+r.height/2}]:[]})
    await send('touchStart',.35)
    for(const u of [.42,.52,.62,.75]){
     await send('touchMove',u)
     await wait(36)
    }
    const latest=Number(await el.inputValue())
    assert(latest>5020)
    await send('touchEnd')
    await wait(70)
    e.moves.push({kind:'horizontal',latest,end:Number(await el.inputValue())})
    assert(Number(await el.inputValue())>5020)
   }
   const point=(path,ratio)=>page.evaluate(({path,ratio})=>{
     const el=document.querySelector(path)
     if(!el?.getClientRects().length)return {hidden:true}
     const r=el.getBoundingClientRect()
     const x=Math.round(r.left+7.5+(r.width-15)*ratio),y=Math.round(r.top+r.height/2)
     const ok=el.contains(document.elementFromPoint(x,y))
     const p=el.closest('.panel')
     const panel=p?'#'+p.id:null
     const box=p?.getBoundingClientRect()
     return {x,y,ok,panel,sign:box&&y<(box.top+box.bottom)/2?-1:1,hit:document.elementFromPoint(x,y)?.id}
   },{path,ratio})
   async function act(path,ratio=.5){
    await page.waitForSelector(path,{state:'visible'})
    for(let i=0;i<=7;i++){
     const p=await point(path,ratio)
     if(p.ok){
      e.moves.push({kind:'tap',path,x:p.x,y:p.y})
      await page.touchscreen.tap(p.x,p.y)
      await wait(80)
      return
     }
     assert(p.panel,label+' unreachable '+path+' '+JSON.stringify(p))
     await swipe(p.panel,path,p.sign)
    }
    throw Error(label+' could not find '+path+' by swiping')
   }
   async function snap(name){
    const filename=label+'-'+name+'.jpg'
    const image=await page.screenshot({path:join(out,filename),type:'jpeg',quality:93})
    e.images.push({filename,sha256:sha(image)})
   }
   try{
    await page.goto(pathToFileURL(resolve(file)).href)
    await page.waitForSelector('#loading',{state:'hidden'})
    assert.equal(await page.isVisible('#flat'),flat)
    if(!flat){
     e.gpu=await page.evaluate(driverName)
     checkRenderer(e.gpu)
    }
    await act('#go')
    await page.waitForSelector('#visit[data-phase=table]')
    await act('#go')
    await act('#dial',31.58/60)
    e.value=await page.textContent('#length')
    assert.equal(e.value,'31.58')
    if(width===390||width===480)await challengeDial()
    await act('#compareBtn')
    await act('#inspect')
    if(width===390)await horizontal()
    await act('#arc',2/3)
    e.arc=Number(await page.inputValue('#arc'))
    assert.equal(e.arc,5040)
    e.readout=await page.textContent('#result')
    await snap('trial')
    await act('#question')
    assert.equal(await page.evaluate(()=>document.activeElement.id),'question')
    await page.keyboard.type('Why is the floor red?')
    await act('#search button')
    await page.waitForSelector('#reply',{state:'visible'})
    e.reply=await page.innerText('#reply')
    assert.match(e.reply,/Brucheion/)
    e.retained=Number(await page.inputValue('#arc'))
    assert.equal(e.retained,e.arc)
    assert.equal(await page.textContent('#result'),e.readout)
    await snap('answer')
    await act('#exit')
    await page.waitForSelector('#visit[data-phase=table]')
    assert.deepEqual(e.errors,[])
    e.passed=true
   }finally{
    e.events=await page.evaluate(()=>window.realEvents)
    await dump()
    if(!e.passed){await snap('stopped');await dump()}
    console.log(label,e.value,e.arc,e.passed,e.moves.filter(x=>x.kind==='swipe').length,'swipes',e.events.length,'events')
    assert(e.events.length>2&&e.events.every(q=>q[1]))
    await page.close()
   }
  }
 }finally{await dump();await b.close()}
}
assert.equal(sha(await readFile(file)),data.player)
