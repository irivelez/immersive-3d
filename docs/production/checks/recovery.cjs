// Diagnostic for the 3aeabcb production IDs. Records observed behavior, then enforces
// the new acceptance criteria when --strict is present. Use from the repository root.
const fs=require('node:fs'),path=require('node:path')
const {chromium}=require(path.join(process.cwd(),'node_modules/playwright'))
const root=path.resolve('apps/web/dist'),site='https://alex.test/visit/',out={}
async function probe(){
 const b=await chromium.launch({args:['--enable-unsafe-swiftshader']})
 try{
  for(const trial of ['entry-module-unavailable','context-unavailable','context-lost']){
   const page=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
   const errors=[],requests=[]
   page.on('pageerror',err=>errors.push(err.message))
   await page.route('**/*',r=>{
     const url=r.request().url()
     if(!url.startsWith(site))return r.abort()
     const file=url.slice(site.length).split('?')[0]||'index.html'
     requests.push(file)
     if(!/^(index\.html|assets\/[\w.\-]+)$/.test(file))return r.abort()
     if(trial==='entry-module-unavailable'&&file.endsWith('.js'))return r.abort('failed')
     return r.fulfill({path:path.join(root,file)})
   })
   if(trial==='context-unavailable')await page.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(k,...args){return k==='webgl2'?null:get.call(this,k,...args)}
   })
   await page.goto(site)
   const result=out[trial]={requests,errors}
   if(trial==='entry-module-unavailable'){
    await page.waitForTimeout(3000)
    result.coverStillVisible=await page.locator('#loading').isVisible()
    result.retryVisible=await page.getByRole('button',{name:/retry|reload|try again/i}).isVisible()
    result.readableFallback=await page.locator('#flat').isVisible()
   }else{
    await page.waitForSelector('#loading',{state:'hidden',timeout:60000})
    result.startedFlat=await page.locator('#flat').isVisible()
    const tap=sel=>page.locator(sel).tap({timeout:15000})
    await tap('#go');await tap('#go')
    await page.locator('#dial').fill('31.6')
    await tap('#compareBtn');await tap('#inspect')
    await page.locator('#arc').fill('5040')
    const value=()=>page.locator('#arc').inputValue()
    result.trial=await value()
    if(trial==='context-lost'){
     const available=await page.locator('#view').evaluate(canvas=>{
      const loss=canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')
      if(loss)loss.loseContext()
      return !!loss
     })
     if(!available)throw Error('No WEBGL_lose_context')
     await page.locator('#flat').waitFor({state:'visible'})
     result.afterLoss=await value()
    }
    await tap('#exit')
    await tap('#go')
    result.onReopen=await page.locator('#length').innerText()
    await tap('#compareBtn');await tap('#inspect')
    result.afterReentry=await value()
    await tap('#exit');await tap('#back')
    result.atDoor=await page.locator('#visit').getAttribute('data-phase')
    await tap('#go');await tap('#go')
    result.afterWalkBack=await page.locator('#length').innerText()
   }
   await page.close()
  }
 }finally{await b.close()}
 console.log(JSON.stringify(out,null,2))
 if(process.argv.includes('--strict')){
  const blocked=out['entry-module-unavailable']
  if(!blocked.retryVisible&&!blocked.readableFallback)process.exitCode=1
  for(const trial of ['context-unavailable','context-lost']){
   const r=out[trial]
   if(r.afterReentry!=='5040'||r.afterWalkBack!=='31.58'||r.atDoor!=='arrival'||r.errors.length||
     (trial==='context-unavailable'?!r.startedFlat:(r.startedFlat||r.afterLoss!=='5040')))process.exitCode=1
  }
 }
}
probe().catch(e=>{console.error(e);process.exitCode=2})
