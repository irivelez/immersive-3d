// The actual offline HTML. Hold only the frame gate so the compositor can
// photograph the picture selected before the live module, then the first draw.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { resolve, join } from 'node:path'
import { readFile,writeFile,mkdir } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { createHash } from 'node:crypto'
import { observe } from './observe.mjs'

const file=resolve(process.argv[2]), out=resolve(process.argv[3])
const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
const report={offline:hash(await readFile(file)),checks:[]}
const browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader','--disable-background-networking']})
await mkdir(out,{recursive:true})
try {
  for(const [width,height,deviceScaleFactor=1] of [
    [1152,720],[390,844,2],[667,375],[740,760],[320,560],[800,550],[320,680],
    [1024,854],[844,390],[1280,800],[320,480],[480,320]
  ]){
    if(process.argv[4]&&!process.argv[4].split(',').includes(width+'x'+height))continue
    const page=await browser.newPage({offline:true,serviceWorkers:'block',isMobile:width<760,hasTouch:width<760,
      viewport:{width,height},deviceScaleFactor})
    const errors=[]
    page.on('pageerror',e=>errors.push(String(e)))
    page.on('request',r=>{if(!/^(data:|file:|blob:)/.test(r.url()))errors.push(r.url())})
    await page.addInitScript(observe,{freeze:true})
    await page.goto(pathToFileURL(file).href)
    const first=await page.evaluate(async()=>{
      const image=document.querySelector('#loading img')
      await image.decode()
      await document.fonts.ready
      return {width:image.naturalWidth,height:image.naturalHeight,transform:getComputedStyle(image).transform}
    })
    const label=width+'x'+height
    const capture=async state=>hash(await page.screenshot({path:join(out,label+'-'+state+'.png')}))
    const still=await capture('still')
    await page.evaluate(()=>{window.step(1);window.step(2)})
    await page.waitForFunction(()=>document.getElementById('loading').hidden,{}, {polling:20,timeout:60000})
    const live=await capture('live')
    const buffer=await page.evaluate(()=>[document.getElementById('view').width,document.getElementById('view').height])
    assert.deepEqual(buffer,[width*deviceScaleFactor,height*deviceScaleFactor])
    assert(!await page.isVisible('#flat'))
    assert.deepEqual(errors,[])
    const check={label,width,height,deviceScaleFactor,first,still,live,buffer}
    report.checks.push(check)
    console.log(label,'first',first.width,first.height,'live',...buffer)
    await page.close()
  }
  report.complete=true
}finally{
  await browser.close()
  await writeFile(join(out,'opening.json'),JSON.stringify(report,null,2))
}
