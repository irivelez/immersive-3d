// Drive a packaged file with trusted input. A test-only rAF gate compares
// camera submissions on either side of the same instant, without reading
// internal state or substituting poses. Not a performance measurement.
import { chromium } from 'playwright'
import { resolve, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { createHash } from 'node:crypto'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { observe } from './observe.mjs'

const file=resolve(process.argv[2]), out=resolve(process.argv[3])
const hash=async()=>createHash('sha256').update(await readFile(file)).digest('hex')
const report={sha256:await hash(),method:'Externally stepped rAF, WebGL view matrices and browser input',profiles:[]}
const wrapped=x=>Math.atan2(Math.sin(x),Math.cos(x))
const metres=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z,a.y-b.y)
await mkdir(out,{recursive:true})
const browser=await chromium.launch({headless:true,args:['--disable-background-networking','--enable-unsafe-swiftshader']})
try {
  for(const phone of [false,true]) {
    const width=phone?390:800, height=phone?844:500
    const label=phone?'touch':'desktop'
    if(process.argv[4]&&process.argv[4]!==label)continue
    const profile={label,width,height,checks:[],errors:[]}
    report.profiles.push(profile)
    const page=await browser.newPage({viewport:{width,height},isMobile:phone,hasTouch:phone,offline:true,serviceWorkers:'block'})
    page.on('pageerror',err=>profile.errors.push(String(err)))
    page.on('request',req=>{if(!/^(file|data|blob):/.test(req.url()))profile.errors.push('unexpected request')})
    await page.addInitScript(observe,{freeze:true})
    await page.goto(pathToFileURL(file).href)
    let time=0, eye, latest
    async function step(ms=0) {
      time+=ms
      latest=await page.evaluate(t=>window.step(t),time)
      eye=latest.eye
      return eye
    }
    async function advance(ms) {
      while(ms>0) {
        const next=Math.min(400,ms)
        await step(next)
        ms-=next
      }
      return eye
    }
    async function point(id) {
      const p=await page.evaluate(id=>{
        const el=document.getElementById(id)
        function centre() {
          const r=el.getBoundingClientRect()
          return {x:r.x+.5*r.width,y:r.y+.5*r.height}
        }
        function clear(){
          const {x,y}=centre()
          return el.contains(document.elementFromPoint(x,y))
        }
        if(!el?.getClientRects().length)return null
        if(!clear())el.scrollIntoView({block:'center'})
        return clear()?centre():null
      },id)
      assert(p,'Obstructed or absent control '+id)
      return p
    }
    async function click(id) {
      const {x,y}=await point(id)
      if(phone)await page.touchscreen.tap(x,y)
      else await page.mouse.click(x,y)
    }
    // HTMLDialogElement.close() queues an event on the browser's real
    // clock. Let it arrive before advancing the stepped film clock. The
    // release clears its previous timestamp on that event to discard
    // time spent in the menu. A delayed close would cut a later step.
    async function closeMenuWith(id) {
      await page.evaluate(()=>{
        const dialog=document.getElementById('guide')
        if(!dialog.open)throw Error('Expected open controls')
        window.closedControls=false
        dialog.addEventListener('close',()=>{window.closedControls=true},{once:true})
      })
      await click(id)
      await page.waitForFunction(()=>window.closedControls,undefined,{polling:16,timeout:10000})
    }
    async function plate(name) {
      const filename=label+'-'+name+'.png'
      const img=await page.screenshot({path:join(out,filename)})
      console.log(filename,'simulation gate',time,'buffer',eye?.buffer)
      profile.checks.push({filename,eye,sha256:createHash('sha256').update(img).digest('hex')})
    }
    function match(kind,before,after,dyaw=0,dpitch=0) {
      const distance=metres(before,after)
      const angle=180/Math.PI*Math.hypot(wrapped(after.yaw-before.yaw-dyaw),after.pitch-before.pitch-dpitch)
      console.log(kind,distance.toFixed(7),'m',angle.toFixed(7),'deg')
      profile.checks.push({kind,before,after,dyaw,dpitch,distance,angle})
      assert(distance<.01&&angle<.5,'Camera discontinuity on '+kind)
    }
    const mode=async expected=>assert.equal(await page.getAttribute('#visit','data-mode'),expected)
    const phase=async expected=>assert.equal(await page.getAttribute('#visit','data-phase'),expected)
    async function sizeAtPause(w,h) {
      // The browser dispatches resize outside the test frame queue.
      // Do not release that queue until the drawing buffer is resized.
      await page.setViewportSize({width:w,height:h})
      await page.waitForFunction(({w,h})=>{
        const view=document.getElementById('view')
        return view.width===w&&view.height===h
      },{w,h},{polling:20,timeout:15000})
      await step()
      assert.deepEqual(eye.buffer,[w,h])
      console.log(label,'paused buffer',w,h)
    }
    async function pausedActions() {
      const sizes=[[width,height],[320,480],[480,320],[690,390],[760,430],[820,480],[860,490]]
      profile.actions=[]
      for(const [w,h] of sizes) {
        await sizeAtPause(w,h)
        const boxes=await page.evaluate(()=>['go','pause','manual'].map(id=>{
          const r=document.getElementById(id).getBoundingClientRect()
          const {x,y,width,height}=r
          return {id,x,y,width,height}
        }))
        for(const rect of boxes) {
          assert(rect.x>=0&&rect.y>=0&&rect.x+rect.width<=w+.1&&rect.y+rect.height<=h+.1,'Cropped '+rect.id)
          assert(rect.width>=44&&rect.height>=44,'Small '+rect.id)
          await point(rect.id)
        }
        const [go,pause,manual]=boxes
        for(const btn of [pause,manual]) {
          const horizontal=Math.min(go.x+go.width,btn.x+btn.width)-Math.max(go.x,btn.x)
          const vertical=Math.min(go.y+go.height,btn.y+btn.height)-Math.max(go.y,btn.y)
          assert(horizontal<=.01||vertical<=.01,'Overlapping tour controls at '+w+' × '+h)
        }
        profile.actions.push({w,h,boxes})
        if(w===width||w===690)await plate('paused-bronze-'+w)
      }
      await sizeAtPause(width,height)
    }
    async function guidedInspection() {
      // Enter an encounter before the tour reaches its final pose. The
      // keyboard may refocus the canvas, even with a panel over the dial.
      await mode('guided')
      const before=eye
      await page.keyboard.press('e')
      await step()
      await phase('measure')
      await mode('paused')
      await page.keyboard.press('Home')
      for(let i=0;i<31;i++)await page.keyboard.press('ArrowRight')
      assert.equal(await page.textContent('#length'),'31.58')
      await page.keyboard.press('Enter')
      await step()
      await phase('compare')
      for(let i=0;i<16&&!await page.locator('#view:focus').count();i++)await page.keyboard.press('Shift+Tab')
      assert(await page.locator('#view:focus').count())
      for(const key of ['e','Enter','Space']){
        await page.keyboard.press(key)
        await phase('compare')
        await mode('paused')
      }
      await page.keyboard.press('Escape')
      await phase('measure')
      await page.keyboard.press('Escape')
      await phase('explore')
      await mode('paused')
      match('return to paused guide',before,await step(350))
      match('wait for explicit continue',before,await advance(1100))
      await click('pause')
      await step()
      await mode('guided')
    }
    async function restartTour() {
      await page.keyboard.press('Escape')
      if(await page.getAttribute('#visit','data-mode')==='paused' && !await page.isVisible('#guide'))await page.keyboard.press('Escape')
      await closeMenuWith('restart')
      await step()
      await phase('arrival')
      await click('tour')
      await step(20)
      await mode('guided')
    }
    const cdp=await page.context().newCDPSession(page)
    async function touch(type,points){
      const count=await page.evaluate(()=>window.visitTrace.inputs.length)
      await cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:points.map(({id,x,y})=>({id,x,y,force:.7}))})
      // CDP can acknowledge a move while it is still coalesced in
      // Chromium. Compare the very next submission after DOM delivery.
      const event=({Start:'pointerdown',Move:'pointermove',Cancel:'pointercancel'})[type]
      await page.waitForFunction(({count,event})=>window.visitTrace.inputs.slice(count).some(e=>e.type===event),
        {count,event},{polling:12,timeout:3500})
    }
    async function transfer(region,method) {
      const before=eye
      if(method==='button') {
        await click('manual')
        match(region+' button',before,await step())
      } else if(method==='keyboard'){
        await page.keyboard.down('ArrowLeft')
        match(region+' keyboard',before,await step())
        await step(160)
        await page.keyboard.up('ArrowLeft')
        match(region+' intentional turn',before,eye,-1.58*.16)
      } else if(method==='mouse') {
        const dx=38,dy=-21
        await page.mouse.move(width*.56,height*.45)
        await page.mouse.down()
        await page.mouse.move(width*.56+dx,height*.45+dy)
        await page.mouse.up()
        await step()
        match(region+' deliberate drag',before,eye,dx*2.4/height,-dy*1.8/height)
      } else if(method==='touch') {
        const pad={...await point('stick'),id:22}
        const look={x:width*.55,y:height*.36,id:48}
        const up={...pad,y:pad.y-47}
        await touch('Start',[pad])
        await touch('Start',[pad,look])
        await mode('guided')
        await touch('Move',[up,look])
        await step()
        match(region+' stick',before,eye)
        await touch('Move',[up,{...look,x:look.x+45,y:look.y-13}])
        match(region+' second thumb',before,await step(),2.1*45/width,1.55*13/width)
        await step(260)
        const moved=metres(before,eye)
        assert(moved>.14&&moved<.342,'Independent movement while looking')
        await touch('Cancel',[])
        match(region+' cancellation',eye,await step(300))
      }
      await mode('free')
      assert.equal(eye.mode,'free')
      const rest=eye
      match(region+' no automatic rejoin',rest,await advance(900))
      await mode('free')
      assert.deepEqual(eye.buffer,[width,height],'Stopped visitor should recover the still buffer')
    }
    try {
      await step(1)
      await step(1)
      await page.waitForFunction(()=>document.getElementById('loading').hidden,{}, {polling:30,timeout:60000})
      assert(!await page.isVisible('#flat'))
      time=await page.evaluate(()=>performance.now())
      await advance(1700)
      assert(eye)
      assert(Math.abs(eye.yaw-(phone?.075:0))<.00001)
      await plate('entrance')
      await click('tour')
      await step(20)
      await mode('guided')
      await advance(3800)
      await plate('approach')
      await transfer('approach',phone?'touch':'keyboard')
      if(!phone) {
        await restartTour()
        await advance(2950)
        await transfer('approach','mouse')
      }
      await restartTour()
      await advance(13300)
      assert(Math.abs(eye.x-2.48)<.01&&Math.abs(eye.z+11.09)<.01)
      await plate('shelf')
      const shelf=eye
      await click('pause')
      match('explicit pause',shelf,await step())
      await advance(1850)
      await mode('paused')
      match('pause held',shelf,eye)
      assert.deepEqual(eye.buffer,[width,height])
      await click('pause')
      match('continue',shelf,await step())
      await advance(175)
      await transfer('shelf',phone?'touch':'mouse')
      if(!phone) {
        await restartTour()
        await advance(13900)
        await transfer('shelf','keyboard')
      }
      await click('help')
      await closeMenuWith('join')
      const joining=eye
      match('rejoin on request',joining,await step())
      await mode('guided')
      for(let i=0;i<76&&eye.phase==='explore';i++) {
        await step(360)
        if(eye.z< -17.06&&eye.z> -17.75&&!profile.space&&eye.mode==='guided') {
          profile.space=true
          const near=eye
          await page.keyboard.press('Space')
          await mode('paused')
          match('space at bronze',near,await step())
          assert.deepEqual(eye.buffer,[width,height],'Pause must not freeze the moving buffer')
          await phase('explore')
          await pausedActions()
          await page.keyboard.press('Space')
          await step()
          await guidedInspection()
        }
      }
      await phase('table')
      await mode('free')
      assert(Math.abs(eye.z+18)<.01&&Math.abs(eye.x)<.01)
      assert(profile.space)
      assert.deepEqual(eye.buffer,[width,height],'Tour must land on a sharp table')
      await plate('bronze')
      await restartTour()
      await advance(4550)
      await transfer('approach','button')
      // Footstep captions opt in independently from audio. Test the real
      // control at both sizes, then listen with our eyes as the viewer
      // walks and stops while the reader keeps going.
      assert.equal(await page.getAttribute('#sound','aria-pressed'),'false')
      assert.equal(await page.textContent('#caption'),'')
      await click('help')
      await click('captionToggle')
      assert(await page.isChecked('#captionToggle'))
      await plate('controls')
      await closeMenuWith('resume')
      await step()
      await advance(850)
      const phrases=[]
      async function wording(pattern) {
        const value=await page.textContent('#caption')
        assert.match(value,pattern)
        phrases.push({value,eye})
      }
      await wording(/^The reader’s sandals/)
      if(phone) {
        const pad={...await point('stick'),id:16}
        await touch('Start',[pad])
        await touch('Move',[{...pad,y:pad.y-47}])
      } else await page.keyboard.down('w')
      // Timestamped input and this externally stepped clock can drift.
      // Latch the hold at the current instant, as in the turn checks.
      // Then require more than a complete stride of actual travel before
      // checking captions. Neither the clock nor the listener can move
      // during the latch.
      const origin=eye
      await step()
      assert(metres(eye,origin)<.0001)
      await advance(805)
      const walked=metres(eye,origin)
      assert(walked>.76&&walked<1.02,'Full walking interval before the paired caption')
      profile.captionWalk={origin,after:eye,walked,intervalMs:805}
      await wording(/^Your footsteps · The reader’s sandals/)
      await plate('both')
      if(phone)await touch('Cancel',[])
      else await page.keyboard.up('w')
      await advance(1050)
      await wording(/^The reader’s sandals/)
      await plate('reader-only')
      await advance(6080)
      await wording(/^The reader touches a tag/)
      await advance(2480)
      await wording(/^$/)
      assert.equal(await page.getAttribute('#sound','aria-pressed'),'false')
      profile.captions=phrases
      await click('help')
      await click('reduce')
      assert(await page.isChecked('#reduce'))
      await closeMenuWith('resume')
      await step()
      await page.keyboard.down('ArrowLeft')
      await step()
      await advance(2200)
      await page.keyboard.up('ArrowLeft')
      const last=eye
      assert(last.buffer[0]<width,'Sustained slow motion must exercise the smaller buffer')
      match('reduced-motion stop',last,await advance(850))
      assert.deepEqual(eye.buffer,[width,height],'With no background animation the view must still sharpen')
      await plate('reduced-rest')
      assert.deepEqual(profile.errors,[])
    } catch(error) {
      await plate('failed')
      profile.failure=String(error)
      throw error
    } finally {
      profile.trace=await page.evaluate(()=>window.visitTrace)
      assert(profile.trace.inputs.every(e=>e.trusted))
      await page.close()
    }
  }
  assert.equal(await hash(),report.sha256)
  report.complete=true
} finally {
  await browser.close()
  await writeFile(join(out,'transfers.json'),JSON.stringify(report,null,2))
}
