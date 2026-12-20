// Replay both encounter orders twice without camera or clock injection.
// The walk to the physical locations is separately recorded by manual.mjs.
import {chromium} from 'playwright'
import {software,driverName,checkRenderer} from './software.mjs'
import {readFile,mkdir,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

const [input,out]=process.argv.slice(2)
const file=resolve(input)
await mkdir(out)
const hash=async()=>createHash('sha256').update(await readFile(file)).digest('hex')
const report={edition:await hash(),faults:[],episodes:[]}
const browser=await chromium.launch(software())
const page=await browser.newPage({offline:true,viewport:{width:900,height:580}})
const loc=id=>page.locator('#'+id)
const value=id=>loc(id).textContent()
const click=id=>loc(id).click({timeout:9000})
const see=id=>loc(id).waitFor({state:'visible',timeout:10000})
const press=k=>page.keyboard.press(k)
page.on('pageerror',e=>report.faults.push(String(e)))
page.on('request',r=>{if(/^https?:/.test(r.url()))report.faults.push(r.url())})
async function roll(){
  await click('openRoll')
  await see('lostRoll')
  if(await loc('rollFirst').getAttribute('aria-pressed')!=='true')await click('rollFirst')
  await loc('rollExtent').press('End')
  assert.equal(await loc('rollExtent').inputValue(),'375')
  const result=await value('rollLesson')
  assert.match(result,/375 lines.*Only the opening/)
  await press('Escape')
  assert.equal(await page.evaluate(()=>document.activeElement.id),'openRoll')
  return {visible:375,result}
}
async function table(){
  await click('direct')
  await see('landing')
  await click('go')
  await see('dial')
  await click('reset')
  for(let i=0;i<31;i++)await loc('dial').press('ArrowRight')
  assert.equal(await value('length'),'31.58')
  assert.equal(await value('degrees'),'7.20°')
  await click('compareBtn')
  await see('comparison')
  assert.equal(await value('answer'),'250,000')
  assert.equal(await value('record'),'252,000')
  await page.locator('button[data-key=distance]').click()
  const arc=loc('arc')
  await arc.press('Home')
  const lower=await value('model')
  assert.match(lower,/[-−]2\.88°/)
  for(let i=0;i<80;i++)await arc.press('ArrowRight')
  assert.equal(await arc.inputValue(),'5040')
  const higher=await value('model')
  assert.match(higher,/\+2\.88°/)
  const result=await value('result')
  assert.match(result,/252,000/)
  await click('exit')
  await click('back')
  return {lower,higher,result}
}
try {
  for(const n of [0,1,2,3]){
    await page.goto(pathToFileURL(file).href)
    await loc('loading').waitFor({state:'hidden',timeout:60000})
    assert(!await loc('flat').isVisible())
    const record={n,order:n%2?'instrument first':'catalogue first'}
    if(n%2){record.instrument=await table();record.catalogue=await roll()}
    else{record.catalogue=await roll();record.instrument=await table()}
    await see('tour')
    report.episodes.push(record)
    console.log(n,record.order)
  }
  await click('go')
  await see('view')
  await roll()
  await press('ArrowUp')
  assert.equal(await page.evaluate(()=>document.activeElement.id),'view')
  assert.deepEqual(report.faults,[])
  assert.equal(await hash(),report.edition)
  checkRenderer(report.gpu=await page.evaluate(driverName))
  report.ok=true
} catch(error) {
  report.error=String(error)
  await page.screenshot({path:join(out,'stop.png')})
  throw error
} finally {
  await writeFile(join(out,'orders.json'),JSON.stringify(report,null,2))
  await browser.close()
}
