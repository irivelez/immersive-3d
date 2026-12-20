// Screens from the delivered offline edition. Leave the entire interface on.
import { chromium } from 'playwright'
import { resolve,join } from 'node:path'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'

const app=resolve(process.argv[2]),out=resolve(process.argv[3]),kind=process.argv[4]||'all'
const flat=kind==='flat'||kind==='short'
const sheet={offline:createHash('sha256').update(await readFile(app)).digest('hex'),kind,states:[]}
await mkdir(out,{recursive:true})
const b=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader','--disable-background-networking']})
try {
  const layouts=kind==='pocket'?[[320,568],[360,640],[375,667]]:kind.startsWith('short')?[[320,480],[480,320]]:kind==='wide'?[[1152,720]]:kind==='tall'?[[390,844]]:
    [[320,680],[390,844],[667,375],[800,550],[1152,720],[1280,800]]
  for(const [width,height] of layouts) {
    const errors=[]
    const phone=width<760
    const page=await b.newPage({offline:true,serviceWorkers:'block',viewport:{width,height},
      isMobile:phone,hasTouch:phone,reducedMotion:'reduce'})
    page.on('pageerror',e=>errors.push(String(e)))
    page.on('request',req=>{if(!/^(file:|data:|blob:)/.test(req.url()))errors.push('Remote request')})
    if(flat)await page.addInitScript(()=>{
      const context=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(type,...args){
        return type==='webgl2'?null:context.call(this,type,...args)
      }
    })
    await page.goto(pathToFileURL(app).href)
    await page.waitForSelector('#loading',{state:'hidden',timeout:60000})
    assert.equal(await page.isVisible('#flat'),flat)
    async function plate(name){
      const info=await page.evaluate(()=>{
        const active=[...document.querySelectorAll('button,input,a,summary')].filter(e=>e.getClientRects().length&&!e.closest('[inert]'))
        const offscreen=[],overlap=[]
        for(const el of active) {
          const r=el.getBoundingClientRect()
          const id=el.id||el.getAttribute('aria-label')||el.textContent.trim()
          if(r.right>innerWidth+.5||r.left<-.5||r.top<-.5||r.bottom>innerHeight+.5)offscreen.push(id)
          else if(!el.contains(document.elementFromPoint((r.x+r.right)/2,(r.y+r.bottom)/2)))overlap.push(id)
        }
        const vis=id=>{
          const e=document.getElementById(id)
          if(!e||!e.getClientRects().length)return null
          const {x,y,width,height}=e.getBoundingClientRect()
          return {x,y,width,height,scrollWidth:e.scrollWidth,clientWidth:e.clientWidth}
        }
        const c=document.getElementById('view')
        return {focus:document.activeElement?.id,offscreen,overlap,
          info:['measure','comparison','landing','intro','lostRoll','flatDial'].map(vis).filter(Boolean),
          drawingBuffer:document.getElementById('flat').hidden?[c.width,c.height]:null}
      })
      const filename=width+'x'+height+'-'+name+'.png'
      const img=await page.screenshot({path:join(out,filename)})
      sheet.states.push({filename,...info,sha256:createHash('sha256').update(img).digest('hex')})
      console.log(filename,info.focus,'off:',info.offscreen,'overlap:',info.overlap)
      assert.deepEqual(errors,[])
    }
    await plate('arrival')
    await page.click('#go')
    await plate('table')
    await page.click('#go')
    await plate('measure')
    await page.locator('#dial').fill('31.6')
    await plate('aligned')
    await page.click('#compareBtn')
    await plate('compare')
    await page.click('#inspect')
    await page.locator('#arc').fill('5040')
    await plate('trial')
    await page.click('#exit')
    await page.click('#discover')
    await plate('tag')
    await page.click('#rollFirst')
    await page.click('#rollTurn')
    await plate('unrolled')
    await page.close()
  }
}finally{
  await b.close()
  await writeFile(join(out,'plates.json'),JSON.stringify(sheet,null,2))
}
