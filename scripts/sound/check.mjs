import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdir,readFile,readdir} from 'node:fs/promises'
import assert from 'node:assert/strict'

const [directory,plates]=process.argv.slice(2)
const url=pathToFileURL(resolve(directory,'index.html')).href
if(plates)await mkdir(plates,{recursive:true})
const browser=await chromium.launch({headless:true})
try {
  const page=await browser.newPage({offline:true,viewport:{width:1180,height:830}})
  const unexpected=[],errors=[]
  page.on('request',req=>{if(!req.url().startsWith('file:'))unexpected.push(req.url())})
  page.on('pageerror',e=>errors.push(String(e)))
  await page.goto(url)
  assert.equal(await page.locator('audio').count(),5)
  const seen=new Set()
  async function inspect(id) {
    const audio=page.locator(id+' audio')
    await page.waitForFunction(selector=>{
      const a=document.querySelector(selector+' audio')
      return !!a.error || (a.readyState>0 && Number.isFinite(a.duration))
    },id,{timeout:6000})
    const info=await audio.evaluate(a=>({src:a.currentSrc,duration:a.duration,error:a.error?.message}))
    assert(!info.error,info.error)
    assert(info.duration>1)
    seen.add(info.src)
    return info
  }
  const player=page.locator('#compare audio')
  assert.equal((await inspect('#compare')).duration,22.4)
  assert(await player.evaluate(a=>a.paused))
  await page.locator('#compare [data-time="10.4"]').click()
  await page.waitForFunction(()=>document.querySelector('#compare audio').currentTime>10.42)
  await page.locator('#compare [data-src="before"]').click()
  await inspect('#compare')
  await page.waitForFunction(()=>document.querySelector('#compare audio').currentTime>10.42)
  assert.equal(await player.evaluate(a=>a.paused),false)
  await player.evaluate(a=>a.pause())
  for(const id of ['#compare','#duet','#hall','#movement','#challenge']){
    const section=page.locator(id)
    const modes=section.locator('[data-mode]')
    for(let m=0;m<Math.max(1,await modes.count());m++) {
      if(await modes.count())await modes.nth(m).click()
      for(const b of await section.locator('[data-src]').all()) {
        await b.click()
        const info=await inspect(id)
        assert(info.src.includes('/'+await b.getAttribute('data-src')))
        assert.equal(await b.getAttribute('aria-pressed'),'true')
      }
    }
  }
  for(const dir of ['audio','blind']){
    for(const name of await readdir(resolve(directory,dir))) {
      if(!name.endsWith('.wav'))continue
      const file=resolve(directory,dir,name)
      assert(seen.has(pathToFileURL(file).href),name)
      const wav=await readFile(file)
      assert.equal(wav.readUInt32LE(24),48000)
      assert.equal(wav.readUInt16LE(34),16)
    }
  }
  const sizes=[]
  for(const [width,height] of [[1180,830],[390,844],[320,680]]) {
    await page.setViewportSize({width,height})
    await page.goto(url)
    await page.waitForFunction(()=>[...document.querySelectorAll('audio')].every(a=>a.readyState>0))
    const scrollWidth=await page.evaluate(()=>document.documentElement.scrollWidth)
    assert.equal(scrollWidth,width)
    sizes.push({width,height,scrollWidth})
    if(plates)await page.screenshot({path:resolve(plates,width+'.png'),fullPage:true})
  }
  assert.deepEqual(errors,[])
  assert.deepEqual(unexpected,[])
  console.log(JSON.stringify({tracks:seen.size,errors,unexpected,sizes},null,2))
} finally {
  await browser.close()
}
