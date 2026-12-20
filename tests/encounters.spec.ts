import { expect, test, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { build } from 'vite'
import { answer, ARC, EXTRA, RECORDED, sources, survey, TARGET, TRACK_MM, trialAngle } from '../apps/web/src/evidence'
import type { catalogue } from '../apps/web/src/catalogue'
import type { createInstrument } from '../apps/web/src/instrument'
import type { createRoll } from '../apps/web/src/lost'
import type { Mesh, Scene } from 'three'
import { hall } from '../apps/web/src/world'

test('reported counts, witnesses and the modern sensitivity experiment stay distinct', () => {
  expect(answer('What survives of Chaerephon’s feasts?').text).toMatch(/Athenaeus.*Callimachus.*opening.*375 lines.*lost/)
  expect(answer('What do the 375 marks mean?').action).toBe('sources')
  expect(sources.find(s=>s.name.includes('Cleomedes'))?.url).toMatch(/cleomedes.*#10$/)
  expect(sources.find(s=>s.name.includes('Athenaeus'))?.url).toMatch(/athenaeus6b.*#244$/)
  expect(answer('5,040 stadia?').text).toMatch(/thought experiment/)
  expect(answer('Why +2.88°?').text).toContain('clockwise')
  expect(trialAngle(ARC)).toBe(0)
  expect(trialAngle(4960)).toBeCloseTo(-2.88,9)
  expect(trialAngle(5040)).toBeCloseTo(EXTRA,9)
  expect(EXTRA*TRACK_MM*Math.PI/180).toBeCloseTo(28.14867,5)
  expect(survey(TARGET,5040).circumference).toBeCloseTo(RECORDED,6)
})

// Exercise the actual calculator, clock-driven roll and mesh buffers in
// isolation. No app observers, server, WebGL, remote links or files in dist.
declare global {
  interface Window {
    Encounters:{createRoll:typeof createRoll, catalogue:typeof catalogue,
      createInstrument:typeof createInstrument, Scene:typeof Scene}
    paper:ReturnType<typeof createRoll>
    resetCatalogue:ReturnType<typeof catalogue>['reset']
  }
}
const probe=resolve('apps/web/src/encounters-probe.ts')
let script:string, css:string
const shell=readFileSync('apps/web/index.html','utf8').split('<script>')[0]!
  .replace(/<picture[\s\S]*?<\/picture>/,'')
test.beforeAll(async ()=>{
  const result=await build({
    root:'apps/web',configFile:false,logLevel:'error',
    plugins:[{name:'encounters-probe',resolveId:id=>id===probe?id:null,load:id=>id===probe?`
      import './style.css'
      export {createRoll} from './lost'
      export {catalogue} from './catalogue'
      export {createInstrument} from './instrument'
      export {Scene} from 'three'
    `:null}],
    build:{write:false, lib:{entry:probe,name:'Encounters',formats:['iife']}}
  })
  const bundle=Array.isArray(result)?result[0]:result
  if(!bundle||!('output' in bundle))throw Error('Missing encounter bundle')
  for(const file of bundle.output){
    if(file.type==='chunk'&&file.isEntry)script=file.code
    else if(file.type==='asset'&&file.fileName.endsWith('.css'))css=file.source.toString()
  }
})
async function open(page:Page){
  await page.route('**/*',route=>route.abort())
  await page.setContent(shell)
  await page.addStyleTag({content:css})
  await page.addScriptTag({content:script})
  await page.evaluate(()=>{
    const visit=document.getElementById('visit')!
    delete visit.dataset.boot
    document.getElementById('approach')!.hidden=true
    document.getElementById('openRoll')!.hidden=true
    window.paper=window.Encounters.createRoll(visit,()=>{})
    window.resetCatalogue=window.Encounters.catalogue().reset
    window.resetCatalogue()
    return document.fonts.ready.then(()=>true)
  })
}
test('distance staging, retained meshes and clockwise trial needle agree with the real shadow',async({page})=>{
  await open(page)
  const result=await page.evaluate(({target,z})=>{
    const scene=new window.Encounters.Scene()
    const dial=window.Encounters.createInstrument(scene)
    const get=(name:string)=>scene.getObjectByName('Meridian • '+name)
    const visit=(x:number, dz:number, testDistance=5000, comparing=false)=>{
      dial.update(target,comparing,1,true,testDistance,z+dz,x)
      scene.updateMatrixWorld(true)
      return !!get('signed trial index')
    }
    const lod=[visit(4,5),visit(0,6.01),visit(-3,5)]
    const table=get('local noon')!
    const index=get('signed trial index')!
    // Sample the actual turned gnomon, independently of the painted scale.
    // Project every part of the stem above the plate along the model ray.
    const shaft=(get('gnomon and rim') as Mesh).geometry.getAttribute('position')
    let highest=0, furthest=0
    for(let i=0;i<shaft.count;i++) {
      const y=shaft.getY(i)
      if(y<0)continue
      highest=Math.max(highest,y)
      furthest=Math.max(furthest,shaft.getX(i)+y*Math.tan(7.2*Math.PI/180))
    }
    const angles=[4960,4999,5000,5001,5040,5080].map(d=>{
      visit(0,0,d,true)
      return -index.rotation.y*180/Math.PI
    })
    const count=table.children.length
    visit(0,22)
    visit(0,1)
    return {lod,angles,highest,furthest,retained:index===get('signed trial index')&&count===table.children.length,
      hidden:!index.visible,mm:scene.getObjectByName('Lapis • radial cursor')!.position.x*1000}
  },{target:TARGET,z:hall.tableZ})
  expect(result.lod).toEqual([false,false,true])
  expect(result.retained&&result.hidden).toBeTruthy()
  expect(result.highest).toBeCloseTo(.25,8)
  expect(result.furthest*1000).toBeCloseTo(31.582344612,7)
  expect(result.mm).toBeCloseTo(31.582344612,8)
  ;[-2.88,-.072,0,.072,2.88,5.76].forEach((v,i)=>expect(result.angles[i]).toBeCloseTo(v,8))
  expect(await page.pageErrors()).toEqual([])
})

test('mouse release, keyboard, interrupted winding and reopening keep the same exposed marks',async({page})=>{
  await open(page)
  await page.evaluate(()=>window.paper.open())
  const range=page.locator('#rollExtent')
  const tag=page.locator('#rollFirst')
  const box=(await page.locator('#rollPaper').boundingBox())!
  await expect(tag).toBeFocused()
  await page.mouse.click(box.x+box.width/2,box.y+box.height/2)
  await page.evaluate(()=>window.paper.advance(.4))
  await expect(tag).toHaveAttribute('aria-pressed','true')
  await expect(page.locator('#rollGreek')).toHaveText('ἐπειδή μοι πολλάκις ἐπέστειλας')
  await page.mouse.move(box.x+box.width*.68,box.y+box.height/2)
  await page.mouse.down()
  await page.mouse.move(box.x+box.width*.81,box.y+box.height/2,{steps:5})
  const marks=Number(await range.inputValue())
  expect(marks).toBeGreaterThan(170)
  expect(marks).toBeLessThan(205)
  await page.mouse.up()
  await page.evaluate(()=>window.paper.advance(2))
  await expect(range).toHaveValue(String(marks))
  await page.locator('#rollTurn').click()
  await page.evaluate(()=>{window.paper.advance(.25);window.dispatchEvent(new Event('blur'))})
  const paused=Number(await range.inputValue())
  expect(paused).toBeGreaterThan(marks)
  expect(paused).toBeLessThan(375)
  await page.evaluate(()=>{window.paper.advance(2);window.paper.close();window.paper.open()})
  await expect(range).toHaveValue(String(paused))
  await expect(tag).toHaveAttribute('aria-pressed','true')
  await range.press('End')
  await expect(range).toHaveValue('375')
  await expect(page.locator('#rollLesson')).toContainText(/375 lines.*opening/)
  await range.press('ArrowLeft')
  await expect(range).toHaveValue('374')
  await page.locator('#rollTurn').press('Tab')
  await expect(page.locator('#rollExit')).toBeFocused()
  await page.evaluate(()=>window.paper.reset())
  await expect(range).toHaveValue('0')
  await expect(tag).toHaveAttribute('aria-pressed','false')
  await expect(page.locator('#rollLesson')).toHaveText('')
  expect(await page.pageErrors()).toEqual([])
})

test.describe('touch and reduced motion',()=>{
  test.use({hasTouch:true,isMobile:true,viewport:{width:320,height:680},reducedMotion:'reduce'})
  test('the slip lifts vertically, survives interruption and leaves all marks in place',async({page})=>{
    await page.setViewportSize({width:390,height:844})
    await open(page)
    await page.evaluate(()=>window.paper.open())
    const tag=page.locator('#rollFirst'), range=page.locator('#rollExtent')
    const cdp=await page.context().newCDPSession(page)
    const point=(type:'touchStart'|'touchMove'|'touchEnd'|'touchCancel',x?:number,y?:number)=>
      cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x&&y?[{id:11,x,y}]:[]})
    // The first gesture attempted at the label in the second blind phone visit.
    await point('touchStart',198,467)
    for(const y of [451,436,421,405,390,375])await point('touchMove',196,y)
    await point('touchEnd')
    await expect(tag).toHaveAttribute('aria-pressed','true')
    await expect(range).toHaveValue('0')
    await expect(page.locator('#rollWords')).toContainText('written to me')
    await point('touchStart',198,432)
    await point('touchMove',197,485)
    await point('touchCancel')
    await expect(tag).toHaveAttribute('aria-pressed','true')
    await point('touchStart',198,437)
    await point('touchMove',197,480)
    await point('touchEnd')
    await expect(tag).toHaveAttribute('aria-pressed','false')
    await expect(range).toHaveValue('0')
    // A horizontal gesture on the same illustration still turns the roll.
    await point('touchStart',198,447)
    await point('touchMove',236,447)
    await point('touchEnd')
    await expect.poll(async()=>Number(await range.inputValue())).toBeGreaterThan(100)
    await expect(tag).toHaveAttribute('aria-pressed','false')
    const b=(await page.locator('#rollTag').boundingBox())!
    await point('touchStart',b.x+b.width/2,b.y+b.height/2)
    await point('touchMove',b.x+b.width/2,b.y)
    await point('touchEnd')
    await expect(tag).toHaveAttribute('aria-pressed','true')
    expect(await page.pageErrors()).toEqual([])
  })
  test('scrolling to the catalogue question leaves the distance and signed result alone',async({page})=>{
    await page.setViewportSize({width:390,height:844})
    await open(page)
    await page.evaluate(()=>{
      document.getElementById('visit')!.dataset.phase='compare'
      document.getElementById('comparison')!.hidden=false
      document.getElementById('inspect')!.hidden=false
    })
    await page.locator('#inspect').tap()
    const arc=page.locator('#arc')
    const box=(await arc.boundingBox())!
    const y=box.y+box.height/2
    await page.touchscreen.tap(box.x+7.5+(box.width-15)*2/3,y)
    await expect(arc).toHaveValue('5040')
    const trial=page.locator('#model')
    await expect(trial).toContainText('+2.88°')
    // A native slider starts tracking before Chromium chooses between
    // a tap and a scroll. No tentative value may reach the model.
    const cdp=await page.context().newCDPSession(page)
    const finger=(type:'touchStart'|'touchMove'|'touchEnd'|'touchCancel',x?:number,y?:number)=>
      cdp.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{id:4,x,y:y!}]:[]})
    const x=box.x+5
    await finger('touchStart',x,y)
    expect(await trial.textContent()).toContain('+2.88°')
    for(const delta of [10,31,65,100,141])await finger('touchMove',x,y-delta)
    await finger('touchEnd')
    await expect.poll(()=>page.locator('#comparison').evaluate(el=>el.scrollTop)).toBeGreaterThan(0)
    await expect(arc).toHaveValue('5040')
    await expect(page.locator('#result')).toContainText('252,000')
    const after=(await arc.boundingBox())!
    await finger('touchStart',x,after.y+after.height/2)
    await finger('touchCancel')
    await expect(arc).toHaveValue('5040')
    await arc.press('ArrowLeft')
    await expect(arc).toHaveValue('5039')
    await expect(page.pageErrors()).resolves.toEqual([])
  })
  test('a vertical swipe over the end of the range cannot discover the missing lines',async({page})=>{
    await page.setViewportSize({width:390,height:844})
    await open(page)
    await page.evaluate(()=>window.paper.open())
    const range=page.locator('#rollExtent')
    const box=(await range.boundingBox())!
    const cdp=await page.context().newCDPSession(page)
    const x=box.x+box.width-2,y=box.y+box.height/2
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:3,x,y}]})
    for(const dy of [4,20,65,109]){
      await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{id:3,x,y:y-dy}]})
    }
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    await expect(range).toHaveValue('0')
    await expect(page.locator('#rollLesson')).toBeEmpty()
    await page.touchscreen.tap(x,y)
    await expect(range).toHaveValue('375')
    await expect(page.locator('#rollLesson')).toContainText('375 lines')
    await range.press('ArrowLeft')
    await expect(range).toHaveValue('374')
  })
  test('the final pixel of the phone slider finishes the roll and the keyboard can undo one mark',async({page})=>{
    await page.setViewportSize({width:390,height:844})
    await open(page)
    await page.evaluate(()=>window.paper.open())
    await page.locator('#rollFirst').tap()
    const range=page.locator('#rollExtent')
    const box=(await range.boundingBox())!
    const cdp=await page.context().newCDPSession(page)
    const slide=(type:'touchStart'|'touchMove'|'touchEnd',x?:number)=>cdp.send('Input.dispatchTouchEvent',{
      type,touchPoints:x?[{id:1,x,y:574}]:[]
    })
    // Replay the coordinates used in the independent 390 × 844 visit.
    expect(box.y).toBeLessThan(574)
    expect(box.y+box.height).toBeGreaterThan(574)
    await slide('touchStart',116)
    for(const x of [147,179,210,242,273])await slide('touchMove',x)
    await slide('touchEnd')
    await expect(range).toHaveValue('375')
    await expect(page.locator('#rollLesson')).toContainText(/375 lines.*opening/)
    await range.press('ArrowLeft')
    await expect(range).toHaveValue('374')
    await expect(page.locator('#rollCount')).toContainText('374 of 375')
  })
  test('touch interruption, rotation and a signed trial at the narrow reading desk',async({page})=>{
    await open(page)
    await page.evaluate(()=>window.paper.open())
    const range=page.locator('#rollExtent')
    await page.locator('#rollFirst').tap()
    const box=(await page.locator('#rollPaper').boundingBox())!
    const cdp=await page.context().newCDPSession(page)
    const touch=(type:'touchStart'|'touchMove'|'touchCancel'|'touchEnd',x?:number)=>cdp.send('Input.dispatchTouchEvent',{
      type,touchPoints:x?[{id:1,x:box.x+x*box.width,y:box.y+box.height/2}]:[]
    })
    await touch('touchStart',.64)
    await touch('touchMove',.75)
    await touch('touchMove',.79)
    // Chrome can coalesce touch moves until the next presentation tick.
    await expect.poll(async()=>Number(await range.inputValue())).toBeGreaterThan(210)
    const saved=await range.inputValue()
    await touch('touchCancel')
    await expect(range).toHaveValue(saved)
    await touch('touchStart',.74)
    await touch('touchMove',.66)
    await touch('touchEnd')
    await expect.poll(async()=>Number(await range.inputValue())).toBeLessThan(Number(saved)-100)
    const retained=await range.inputValue()
    expect(Number(retained)).toBeGreaterThan(90)
    await page.setViewportSize({width:667,height:375})
    await expect(range).toHaveValue(retained)
    await page.locator('#rollTurn').tap()
    await expect(range).toHaveValue('375')
    await page.locator('#rollExit').tap()
    await page.evaluate(()=>{
      document.getElementById('visit')!.dataset.phase='compare'
      document.getElementById('comparison')!.hidden=false
      document.getElementById('inspect')!.hidden=false
    })
    const arc=page.locator('#arc')
    for(const [width,height] of [[667,375],[320,680],[390,844],[800,550]] as const){
      await page.setViewportSize({width,height})
      await page.locator('#inspect').tap()
      await expect(arc).toBeFocused()
      for(const selector of ['#arc','#result','#distance .note'])expect(await page.locator(selector).evaluate(el=>{
        const r=el.getBoundingClientRect()
        return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===el
      })).toBeTruthy()
      if(height<500)continue
      await arc.fill('5000')
      const gap=page.locator('#gap svg')
      await gap.scrollIntoViewIfNeeded()
      const band=(await gap.boundingBox())!
      const red=(type:'touchStart'|'touchMove'|'touchEnd'|'touchCancel',px?:number)=>cdp.send('Input.dispatchTouchEvent',{
        type,touchPoints:px?[{id:2,x:band.x+px*band.width/340,y:band.y+band.height/2}]:[]
      })
      await red('touchStart',118)
      await red('touchMove',155)
      await red('touchMove',222)
      await red('touchEnd')
      await expect(arc).toHaveValue('5040')
      await expect(arc).toBeFocused()
      await red('touchStart',222)
      await red('touchCancel')
      await expect(arc).toHaveValue('5040')
      // Blank space above the rail should not change a trial.
      await red('touchStart',14)
      await red('touchEnd')
      await expect(arc).toHaveValue('5040')
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[
        {id:2,x:band.x+14*band.width/340,y:band.y+45*band.height/72}
      ]})
      await red('touchEnd')
      await expect(arc).toHaveValue('4960')
    }
    await arc.press('Home')
    await expect(page.locator('#model')).toContainText('-2.88°')
    const index=page.locator('#trialIndex')
    const left=(await index.boundingBox())!.x
    await arc.fill('5039')
    await arc.press('ArrowRight')
    await expect(page.locator('#model')).toContainText('+2.88°')
    await expect(page.locator('#result')).toContainText('252,000')
    expect((await index.boundingBox())!.x).toBeGreaterThan(left)
    await page.evaluate(()=>window.resetCatalogue())
    await expect(arc).toHaveValue('5040')
    await page.evaluate(()=>window.resetCatalogue(true))
    await expect(arc).toHaveValue('5000')
    expect(await page.pageErrors()).toEqual([])
  })
})
