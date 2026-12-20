const {chromium}=require(process.cwd()+'/node_modules/playwright')
const path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const root=path.resolve(process.argv[2]||'apps/web/dist')
const site='https://test.invalid/subdir/'
;(async()=>{
const browser=await chromium.launch()
try{
for (const trial of ['script-blocked','queue','disabled','retry','no-script','slow','escape','offline']) {
const errors=[], other=[], req=[]
const phone=['script-blocked','queue','no-script','offline'].includes(trial)
const page=await browser.newPage({viewport:phone?{width:390,height:844}:{width:1152,height:720},javaScriptEnabled:trial!=='no-script',hasTouch:phone,isMobile:phone})
page.on('pageerror',e=>errors.push(e.message))
let blocked=['script-blocked','retry'].includes(trial)
let release;const gate=new Promise(done=>release=done)
await page.route('**/*', async r=>{
const u=r.request().url()
if(u===pathToFileURL(path.join(root,'Alejandria.html')).href)return r.continue()
if(!u.startsWith(site)){other.push(u);return r.abort()}
const filename=u.slice(site.length)||'index.html'
req.push(filename)
if(!/^(index\.html|assets\/[\w.-]+|arrival-(tall|wide)\.webp)$/.test(filename))return r.abort()
if(filename.endsWith('.js')){
  if(blocked)return r.abort()
  if(['queue','slow','escape'].includes(trial))await gate
}
return r.fulfill({path:path.join(root,filename)})
})
await page.addInitScript(()=>{
  const orig=HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext=function(kind,...args){return kind==='webgl2'?null:orig.call(this,kind,...args)}
})
const vis=async sel=>page.locator(sel).isVisible()
const wait=(sel,state='visible')=>page.locator(sel).waitFor({state,timeout:5000})
await page.goto(trial==='offline'?pathToFileURL(path.join(root,'Alejandria.html')).href:site,{waitUntil:'commit'})
if(trial==='no-script'){
  await wait('#study')
  await page.locator('#study summary').first().click()
  assert(await vis('#study details[open]'))
}else if(blocked){
  await wait('#retry')
  if(trial==='script-blocked') {
    await page.tap('#read'); await wait('#study')
    await page.locator('#study summary').first().tap()
    assert(await vis('#study details[open]'))
    await page.tap('#study button'); await wait('#study','hidden')
  }else{
    blocked=false
    await page.click('#retry')
    await wait('#flat')
  }
}else{
  if(trial==='queue'||trial==='escape') {
    await wait('#direct')
    if(trial==='queue') {
      await page.tap('#go')
      await page.tap('#direct')
    } else {
      await page.click('#direct')
      await page.keyboard.press('Escape')
    }
    release()
  }
  if(trial==='slow'){
    await wait('#retry')
    await page.click('#read')
    await wait('#study')
    release()
    await wait('#flat')
    assert(await vis('#study'))
    await page.keyboard.press('Escape')
    await wait('#study','hidden')
  }
  await wait('#flat')
  await wait('#loading','hidden')
  const marks=await page.evaluate(()=>performance.getEntriesByType('mark').map(m=>m.name))
  assert(marks.includes('alex:illustrated')&&!marks.includes('alex:interactive'))
  if(trial==='queue'){
    assert.equal(marks.filter(m=>m==='alex:queued').length,2)
    assert(await vis('#landing'))
  }else{
    assert(await vis('#intro'))
    await page.click('#go')
  }
  await page.click('#go')
  await page.locator('#dial').fill('31.6')
  await page.click('#compareBtn')
  assert(await vis('#comparison'))
  if(trial==='offline') {
    const src=await page.locator('#loading img').evaluate(x=>x.currentSrc)
    assert(src.startsWith('data:image/webp;'))
    assert.deepEqual(req,[])
  }
}
if(trial!=='offline')assert(req.includes(phone?'arrival-tall.webp':'arrival-wide.webp'))
assert.deepEqual(errors,[]);assert.deepEqual(other,[])
console.log('PASS',trial)
await page.close()
}
}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
