// Replay the gestures that caused friction in the first two unscripted visits.
// The packaged file receives normal browser input only. Coordinates are CSS pixels.
// Run with node scripts/review/gestures.mjs /path/to/Alejandria.html /new/results
import { chromium } from 'playwright'
import { resolve,join } from 'node:path'
import { readFile,mkdir,writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'

const app=resolve(process.argv[2]),out=resolve(process.argv[3])
const fileHash=async()=>createHash('sha256').update(await readFile(app)).digest('hex')
const record={offline:await fileHash(),errors:[],runs:[]}
await mkdir(out)
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--disable-background-networking']})
try {
  for(const touch of [true,false]){
    const viewport=touch?{width:390,height:844}:{width:1344,height:840}
    const log={touch,viewport,gestures:[],captures:[]}
    record.runs.push(log)
    const page=await browser.newPage({viewport,isMobile:touch,hasTouch:touch,locale:'en-US',
      offline:true,serviceWorkers:'block',reducedMotion:'no-preference'})
    page.on('pageerror',e=>record.errors.push(String(e)))
    page.on('request',req=>{if(!/^(file:|data:|blob:)/.test(req.url()))record.errors.push('Remote request')})
    const cdp=await page.context().newCDPSession(page)
    await page.goto(pathToFileURL(app).href)
    await page.waitForSelector('#visit:not([data-boot])',{timeout:60000})
    assert.equal(await page.isVisible('#flat'),false)
    async function shot(name) {
      const file=viewport.width+'-'+name+'.jpg'
      const buf=await page.screenshot({path:join(out,file),quality:92})
      const state=await page.evaluate(()=>{
        const get=id=>document.getElementById(id)
        const text=id=>get(id)?.innerText?.trim()
        return {focus:document.activeElement?.id,phase:get('visit').dataset.phase,mode:get('visit').dataset.mode,
          roll:get('rollExtent')?.value,marks:text('rollCount'),length:text('length'),degrees:text('degrees'),
          arc:get('arc')?.value,model:text('model'),result:text('result'),join:text('join')}
      })
      log.captures.push({file,sha256:createHash('sha256').update(buf).digest('hex'),...state})
      console.log(file,state.phase,state.focus,state.roll,state.length,state.arc,state.join)
      return state
    }
    async function act(id) {
      log.gestures.push(id)
      await page.locator('#'+id)[touch?'tap':'click']()
    }
    async function drag(from,to) {
      log.gestures.push({from,to})
      if(touch){
        const send=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{id:5,x,y}]:[]})
        await send('touchStart',...from)
        for(let i=1;i<=5;i++)await send('touchMove',...to.map((v,k)=>Math.round(from[k]+(v-from[k])*i/5)))
        await send('touchEnd')
      } else {
        await page.mouse.move(...from)
        await page.mouse.down()
        await page.mouse.move(...to,{steps:6})
        await page.mouse.up()
      }
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
    }
    await act('go')
    await act('openRoll')
    if(touch){
      await drag([198,467],[196,375])
      assert.equal(await page.locator('#rollFirst').getAttribute('aria-pressed'),'true')
      assert.equal(await page.inputValue('#rollExtent'),'0')
    }else await act('rollFirst')
    await shot('opened')
    if(touch)await drag([116,574],[273,574])
    else await drag([520,697],[841,696])
    const roll=await shot('lines')
    assert.equal(roll.roll,'375')
    assert.match(await page.innerText('#rollLesson'),/375 lines.*opening/)
    await act('rollExit')
    await act('help')
    const controls=await shot('controls')
    assert.equal(controls.join,'Guided walk')
    log.resume=await page.locator('#resume').boundingBox()
    if(!touch)assert(log.resume.y+log.resume.height<=viewport.height)
    await act('toTable')
    await act('go')
    await shot('dial')
    if(touch)await drag([158,225],[230,225])
    else await drag([368,366],[474,340])
    const angle=await shot('shadow')
    assert.equal(angle.length,'31.58')
    assert.equal(angle.degrees,'7.20°')
    await act('compareBtn')
    if(touch) {
      // Read Geometry to the end before opening the gap. This used
      // to leave both figures clipped just above the visible sheet.
      await drag([284,745],[280,585])
      await page.waitForFunction(()=>document.getElementById('comparison').scrollTop>50)
      await shot('geometry-end')
      await page.touchscreen.tap(220,329)
      await page.waitForFunction(()=>!document.getElementById('distance').hidden)
      log.gestures.push({tap:[220,329]})
      assert.equal(await page.locator('#comparison').evaluate(el=>el.scrollTop),0)
      for(const id of ['answer','record','arc','result']){
        const visible=await page.locator('#'+id).evaluate(el=>{
          const r=el.getBoundingClientRect()
          return [r.top+1,r.bottom-1].every(y=>el.contains(document.elementFromPoint(r.x+r.width/2,y)))
        })
        assert(visible,'Figure or slider clipped at '+id)
      }
    }else await act('inspect')
    await shot('gap')
    if(touch){
      log.gestures.push({tap:[176,565]})
      await page.touchscreen.tap(176,565)
      assert.equal(await page.inputValue('#arc'),'5000','An unmarked area changed the trial')
    }
    if(touch)await drag([140,573],[250,575])
    else await drag([974,445],[1103,447])
    const gap=await shot('index')
    assert.equal(gap.arc,'5040','The enlarged red index should land at the end of the white arc')
    assert.match(gap.model,/\+2\.88°/)
    assert.match(gap.result,/252,000/)
    assert.equal(gap.focus,'arc')
    // Restore the original position before testing a second grab.
    await page.locator('#arc').press('Home')
    for(let i=0;i<40;i++)await page.keyboard.press('ArrowRight')
    log.gestures.push('Return to 5000 by keyboard')
    assert.equal(await page.inputValue('#arc'),'5000')
    if(touch)await drag([140,588],[250,598])
    else await drag([422,181],[434,181])
    const rim=await shot('second-grab')
    assert.equal(rim.arc,'5040','The second grab must also reach the end of the arc')
    assert.match(rim.model,/\+2\.88°/)
    assert.match(rim.result,/252,000/)
    assert.equal(rim.focus,'arc')
    await act('exit')
    await act('back')
    await act('tour')
    await act('manual')
    await act('help')
    assert.equal((await shot('after-tour')).join,'Rejoin guided walk')
    await page.close()
    assert.deepEqual(record.errors,[])
    log.passed=true
  }
  assert.equal(await fileHash(),record.offline)
}finally{
  await browser.close()
  await writeFile(join(out,'gestures.json'),JSON.stringify(record,null,2)+'\n')
}
