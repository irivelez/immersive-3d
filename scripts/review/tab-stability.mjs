// Replay the first two phone visits around the illustrated dial.
// The live equivalent is checked by gestures.mjs at 390 × 844.
import {chromium} from 'playwright'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {readFile,mkdir,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const file=resolve(process.argv[2]),out=resolve(process.argv[3])
const sha=async()=>createHash('sha256').update(await readFile(file)).digest('hex')
const report={offline:await sha(),method:'Packaged HTML, illustrated dial, real touch and keys, 1× DPR',cases:[],errors:[]}
await mkdir(out)
const browser=await chromium.launch({args:['--disable-background-networking']})
try{
  for(const [width,height] of [[390,844],[320,568],[360,640],[375,667],[380,740],[385,780],[412,820],[393,852],[420,915],[600,920],[730,1060]]){
    const page=await browser.newPage({offline:true,serviceWorkers:'block',viewport:{width,height},isMobile:true,hasTouch:true})
    page.on('pageerror',e=>report.errors.push(String(e)))
    page.on('request',r=>{if(!/^(file|data|blob):/.test(r.url()))report.errors.push('external request')})
    await page.addInitScript(()=>{
      const get=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(t,...args){return t==='webgl2'?null:get.call(this,t,...args)}
    })
    await page.goto(pathToFileURL(file).href)
    await page.waitForSelector('#visit:not([data-boot])')
    const tap=sel=>page.locator(sel).tap()
    await tap('#go')
    await tap('#go')
    const log={width,height,states:[]}
    report.cases.push(log)
    log.accessible=await page.evaluate(()=>['dial','leave','reset','compareBtn'].every(id=>{
      const e=document.getElementById(id)
      const {x,y,width,height}=e.getBoundingClientRect()
      return y+height<=innerHeight&&e.contains(document.elementFromPoint(x+width/2,y+height/2))
    }))
    await page.locator('#dial').fill('31.6')
    await tap('#compareBtn')
    async function observe(name) {
      const state=await page.evaluate(()=>{
        function box(sel){
          const el=document.querySelector(sel)
          if(!el.getClientRects().length)return null
          const {x,y,width,height}=el.getBoundingClientRect()
          const under=document.elementFromPoint(x+width/2,y+height/2)
          return {x,y,width,height,clear:el.contains(under)}
        }
        return {source:box('[data-key=sources]'),gap:box('#gap svg'),display:box('#result'),note:box('#distance .note'),arc:box('#arc'),trial:document.getElementById('arc').value}
      })
      const filename=width+'-'+name+'.png'
      const shot=await page.screenshot({path:join(out,filename)})
      log.states.push({filename,sha256:createHash('sha256').update(shot).digest('hex'),...state})
      return state
    }
    const a=await observe('before')
    if(width===390)await page.touchscreen.tap(196,325)
    else await tap('#inspect')
    const b=await observe('after')
    log.tabTravel=b.source.y-a.source.y
    if(width===390){
      await page.touchscreen.tap(176,565)
      log.trialAfterLooseTap=await page.inputValue('#arc')
    }
    console.log(width,height,'measure',log.accessible,'tab travel',log.tabTravel,'arc',b.arc?.clear,'result',b.display?.clear,'note',b.note?.clear,'loose',log.trialAfterLooseTap,'gapY',b.gap?.y)
    await tap('[data-key=sources]')
    const c=await observe('sources')
    log.switch=c.source.y-b.source.y
    await tap('[data-key=diagram]')
    log.scrolled=await page.locator('#comparison').evaluate(e=>{e.scrollTop=e.scrollHeight;return e.scrollTop})
    await tap('#inspect')
    const returned=await observe('from-bottom')
    log.visibleFigures=await page.evaluate(()=>['answer','record'].every(id=>{
      const el=document.getElementById(id),r=el.getBoundingClientRect()
      return [r.top+1,r.bottom-1].every(y=>el.contains(document.elementFromPoint(r.x+r.width/2,y)))
    }))
    console.log(width,'from bottom',log.scrolled,'both figures',log.visibleFigures)
    assert(returned.arc.clear&&returned.note.clear&&returned.display.clear)
    await page.close()
  }
  assert.equal(await sha(),report.offline)
  assert.deepEqual(report.errors,[])
  for(const {width,states,trialAfterLooseTap,tabTravel,accessible,switch:diff,visibleFigures} of report.cases) {
    assert(visibleFigures,'Clipped accounts on returning from Geometry at '+width)
    assert(accessible,'Obscured dial at '+width)
    assert(states[1].source?.clear&&states[2].source?.clear&&Math.abs(diff)<1,'Source tab moved at '+width)
    assert(states[1].arc?.clear&&states[1].display?.clear,'Obscured distance at '+width)
    if(width===390) assert.equal(trialAfterLooseTap,'5000')
    assert(states[1].note?.clear,'Hidden caveat at '+width)
    assert(Math.abs(tabTravel)<1,'Visible control shift at '+width)
  }
  report.complete=true
}finally{
  await browser.close()
  await writeFile(join(out,'checks.json'),JSON.stringify(report,null,2)+'\n')
}
