// Follow Tab through each reading pane, including the initially scrolled-out
// controls. Check the focused control itself against the current hit target.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { resolve,join } from 'node:path'
import { readFile,mkdir,writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { pathToFileURL } from 'node:url'

const app=resolve(process.argv[2]),out=resolve(process.argv[3])
const sheet={offline:createHash('sha256').update(await readFile(app)).digest('hex'),layouts:[],failures:[],errors:[]}
await mkdir(out)
const browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader','--disable-background-networking']})
const layouts=[[320,480],[480,320],[320,568],[360,640],[375,667],[320,680],[390,844],[667,375],[800,550],[1152,720],[1280,800],[320,320],[570,320],[740,360],[760,360],[1024,440],[520,320],[390,594],[375,512],[790,510]]
try {
  for(const flat of [true,false]) {
    if(!flat&&process.argv.includes('--quick'))break
    const context=await browser.newContext({offline:true,serviceWorkers:'block',reducedMotion:'reduce'})
    const p=await context.newPage()
    if(flat)await p.addInitScript(()=>{
      const original=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(k,...args){return k==='webgl2'?null:original.call(this,k,...args)}
    })
    p.on('pageerror',e=>sheet.errors.push(String(e)))
    p.on('request',r=>{if(!/^(file:|data:|blob:)/.test(r.url()))sheet.errors.push('Remote request')})
    await p.setViewportSize({width:320,height:480})
    await p.goto(pathToFileURL(app).href)
    await p.waitForSelector('#loading',{state:'hidden',timeout:60000})
    assert.equal(await p.isVisible('#flat'),flat)
    await p.locator('#go').click()
    const press=key=>p.keyboard.press(key)
    for(const [width,height] of layouts){
      const id=width+'x'+height+(flat?'-illustrated':'-3d')
      const records=[]
      sheet.layouts.push({id,records})
      await p.setViewportSize({width,height})
      async function focus(target,key) {
        if(key)await press(key)
        const entry=await p.evaluate(()=>{
          const node=document.activeElement
          const {x,y,width:w,height:h}=node.getBoundingClientRect()
          const hit=document.elementFromPoint(x+w/2,y+h/2)
          const name=e=>e?.id||e?.dataset.key||e?.getAttribute('aria-label')||e?.textContent.trim().slice(0,36)
          return {active:name(node),hit:name(hit),center:!!hit&&node.contains(hit),x,y,w,h}
        })
        assert.equal(entry.active,target,id+' focus order')
        records.push(entry)
        if(!entry.center){
          const file=id+'-'+records.length+'-'+target.replace(/[^A-Za-z0-9]/g,'')+'.png'
          sheet.failures.push({id,target,file,entry})
          await p.screenshot({path:join(out,file)})
        }
      }
      const tab=t=>focus(t,'Tab')
      const back=t=>focus(t,'Shift+Tab')
      await p.locator('#go').click()
      await focus('dial')
      await p.locator('#dial').fill('31.6')
      await back('minus')
      for(const t of ['dial','plus','compareBtn','leave','reset'])await tab(t)
      await back('leave')
      await back('compareBtn')
      await focus('diagram','Enter')
      const tabs=async list=>{for(const t of list)await tab(t)}
      const reverse=async list=>{for(const t of list)await back(t)}
      const ends=['question','Ask','again','exit']
      await tabs(['distance','sources',...ends])
      await reverse(['again','Ask','question','sources','distance'])
      await focus('distance','Enter')
      await tabs(['sources','arc'])
      await press('ArrowRight')
      await tabs(ends)
      await reverse(['again','Ask','question','arc','sources'])
      await focus('sources','Enter')
      const articles=await p.locator('#sources a').evaluateAll(nodes=>nodes.map(n=>n.textContent.trim().slice(0,36)))
      assert(articles.length>1)
      await tabs(['question','Ask',...articles,'again','exit'])
      await press('Enter')
      await p.locator('#discover').click()
      await focus('rollFirst')
      await press('Enter')
      await tab('rollExtent')
      await tab('rollTurn')
      await press('Enter')
      await tabs(['rollExit','Athenaeus 6.43','rollFirst'])
      await reverse(['Athenaeus 6.43','rollExit','rollTurn'])
      await tab('rollExit')
      await press('Enter')
      assert(await p.locator('#lostRoll').isHidden())
      console.log(id,records.length,'checks, missed centers',records.filter(e=>!e.center).map(e=>e.active))
    }
    await context.close()
  }
  assert.deepEqual(sheet.errors,[])
  assert.equal(sheet.failures.length,0)
} finally {
  await browser.close()
  await writeFile(join(out,'focus.json'),JSON.stringify(sheet,null,2))
}
