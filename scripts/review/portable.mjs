// Opens disposable headless Chromium with no graphics override requested.
// Use offline HTML alone for a file visit. An optional Web folder selects
// nested loopback. Set KIT on that route for the release hash guards.
// A locally installed binary can be selected via ALEX_CHROMIUM.
import {chromium} from 'playwright'
import {readFile,writeFile,mkdir,copyFile,unlink} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {prepare,serve,kitData} from '../benchmark/site.mjs'
const [player,output,web]=process.argv.slice(2)
const binary=process.env.ALEX_CHROMIUM||undefined
const hash=async path=>createHash('sha256').update(await readFile(path)).digest('hex')
assert(player&&output,'Expected Alejandria.html, a new folder, and optionally Web')
const out=resolve(output)
await mkdir(out)
const site=web?prepare(resolve(web),'candidate',kitData(process.env.KIT).hashes):null
const server=site?await serve(site):null
const copy=join(out,'Guía de Alejandría.html')
if(!web)await copyFile(player,copy)
const url=server?.url??pathToFileURL(copy).href
const b=await chromium.launch({executablePath:binary,headless:true,
 ignoreDefaultArgs:['--enable-unsafe-swiftshader','--disable-gpu','--ignore-gpu-blocklist'],
 args:['--disable-background-networking','--disable-component-update','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1']})
const report={method:web?'Nested Web folder on loopback, remote requests blocked. Standard Playwright automation, no graphics overrides requested.':'Companion offline visit. Non-ASCII file path, standard Playwright automation, no graphics overrides requested.',version:b.version(),player:await hash(player),images:{},errors:[],remote:[],warnings:[]}
const page=await b.newPage({viewport:{width:1120,height:740},offline:!web,serviceWorkers:'block',locale:'en-GB'})
const run=async(label)=>{
 const name=label+'.png'
 const file=join(out,name)
 await page.screenshot({path:file})
 const [phase,mode]=await page.locator('#visit').evaluate(v=>[v.dataset.phase,v.dataset.mode])
 report.images[name]={phase,mode,sha256:await hash(file)}
 console.log(label,phase,mode)
}
page.setDefaultTimeout(40000)
page.on('pageerror',e=>report.errors.push(e.message))
page.on('console',m=>{
 if(m.type()==='warning')report.warnings.push(m.text().slice(0,260))
 if(m.type()==='error')report.errors.push(m.text().slice(0,260))
})
page.on('request',q=>{if(!/^(file:|blob:|data:)/.test(q.url())&&new URL(q.url()).origin!==server?.origin)report.remote.push(new URL(q.url()).protocol)})
try{
 await page.addInitScript(()=>{
   window.controlsLog=[]
   for(const type of ['click','keydown','keyup'])addEventListener(type,e=>{
     window.controlsLog.push({type,target:(e.target.closest?.('button')??e.target).id,key:e.key,ms:performance.now(),trusted:e.isTrusted})
   },true)
 })
 await page.route('**/*',route=>{
   const u=new URL(route.request().url())
   if(u.origin===server?.origin||['file:','data:','blob:'].includes(u.protocol))return route.continue()
   return route.abort()
 })
 await page.goto(url)
 await page.waitForSelector('#loading',{state:'hidden',timeout:60000})
 const click=id=>page.locator('#'+id).click()
 const key=s=>page.keyboard.press(s)
 const phase=k=>page.locator('#visit[data-phase='+k+']').waitFor()
 report.flat=await page.isVisible('#flat')
 report.capabilities=await page.evaluate(()=>{
   const el=document.createElement('video')
   const answer={avc:el.canPlayType('video/mp4; codecs="avc1.64002a, mp4a.40.2"'),webm:el.canPlayType('video/webm; codecs="vp9,opus"')}
   if(document.getElementById('flat').hidden){
     const gl=document.getElementById('view').getContext('webgl2'),info=gl.getExtension('WEBGL_debug_renderer_info')
     answer.renderer=gl.getParameter(info?.UNMASKED_RENDERER_WEBGL??gl.RENDERER)
   }
   return answer
 })
 console.log(report.version, report.flat,report.capabilities)
 await run('01-arrival')
 if(!report.flat){
   await click('go')
   await phase('explore')
   await page.keyboard.down('ArrowUp')
   await page.waitForFunction(()=>performance.getEntriesByName('alex:motion').length>0,null,{polling:80})
   await page.keyboard.up('ArrowUp')
   await page.mouse.move(740,380)
   await page.mouse.down()
   await page.mouse.move(616,320,{steps:3})
   await page.mouse.up()
   await run('02-walk')
 }
 await click('openRoll')
 await click('rollFirst')
 assert.match(await page.innerText('#rollWords'),/written to me/i)
 await key('Tab')
 assert.equal(await page.evaluate(()=>document.activeElement.id),'rollExtent')
 await key('End')
 assert.equal(await page.inputValue('#rollExtent'),'375')
 await run('03-papyrus')
 await key('Escape')
 if(!report.flat){
   await click('help');await click('toTable')
 }else if(await page.isVisible('#go'))await click('go')
 if(await page.locator('#visit[data-phase=table]').count())await click('go')
 await phase('measure')
 for(let i=0;i<5;i++)await key('PageUp')
 await key('ArrowRight')
 assert.equal(await page.innerText('#length'),'31.58')
 assert.equal(await page.innerText('#degrees'),'7.20°')
 await run('04-shadow')
 await key('Enter')
 await phase('compare')
 await click('inspect')
 for(let i=0;i<3;i++)await key('PageUp')
 for(let i=0;i<4;i++)await key('ArrowRight')
 assert.equal(await page.inputValue('#arc'),'5040')
 assert.equal(await page.innerText('#record'),'252,000')
 assert.match(await page.textContent('#gap'),/\+2\.88°/)
 await run('05-difference')
 await key('Escape');await key('Escape')
 await phase('table')
 if(!report.flat){
   await click('help');await click('join')
   await page.locator('#visit[data-mode=guided]').waitFor()
   await key('ArrowLeft')
   await page.locator('#visit[data-mode=free]').waitFor()
   await run('06-here')
 }
 report.inputs=await page.evaluate(()=>window.controlsLog)
 assert(report.inputs.length>=20&&report.inputs.every(e=>e.trusted))
 assert.deepEqual(report.remote,[])
 assert.deepEqual(report.errors,[])
 if(!web){
   assert.equal(report.player,await hash(copy))
   // Keep the images and the hash evidence, without duplicating the edition.
   await unlink(copy)
 }else{
   report.served=server.served
   report.files=Object.fromEntries(Object.entries(site.manifest).map(([k,v])=>[k,v.hash]))
 }
 assert.equal(report.player,await hash(player))
 if(web){
   assert(report.served.some(q=>q.path.endsWith('.js')))
   assert(report.served.some(q=>q.path.endsWith('.webp')))
   for(const [file,digest] of Object.entries(report.files))assert.equal(digest,await hash(join(web,file)))
 }
 report.complete=true
}finally{
 await b.close()
 server?.close()
 await writeFile(join(out,'checks.json'),JSON.stringify(report,null,2)+'\n')
}
