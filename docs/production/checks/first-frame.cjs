// Run from the prepared repository with its pinned Node and Playwright binaries.
// Local loopback only. No third-party requests, installs, cache writes to source or deployment.
// node path/to/first-frame.cjs [path/to/dist] [samples-per-profile] [output.json] [desktop|phone|both]
// Designed to compare the untouched shell and future builds that preserve the visit IDs.
// In future builds call performance.mark('alex:interactive') after the first usable 3D render
// and expose a progress bar with CSS width. The baseline instrument uses #loading hidden.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),z=require('node:zlib'),assert=require('node:assert/strict')
const {chromium}=require(path.join(process.cwd(),'node_modules/playwright'))
const dist=fs.realpathSync(process.argv[2]||'apps/web/dist'), samples=Number(process.argv[3]||3)
const out=process.argv[4]||'startup.json',subset=process.argv[5]||'both'
const data=[], prefix='/visit/', types={html:'text/html',js:'text/javascript',css:'text/css',woff:'font/woff',woff2:'font/woff2',webp:'image/webp',avif:'image/avif',jpg:'image/jpeg',png:'image/png',svg:'image/svg+xml',json:'application/json',glb:'model/gltf-binary',mp3:'audio/mpeg',ogg:'audio/ogg',wasm:'application/wasm',ktx2:'image/ktx2'}
const routes=new Map()
function cache(dir){
 for(const f of fs.readdirSync(dir,{withFileTypes:true})){
   if(f.name.startsWith('.')||f.isSymbolicLink())continue
   const file=path.join(dir,f.name)
   if(f.isDirectory()){cache(file);continue}
   const ext=f.name.split('.').pop()
   if(!types[ext]||file===path.join(dist,'Alejandria.html'))continue
   const name=prefix+path.relative(dist,file)
   const raw=fs.readFileSync(file), gzip=['html','js','css','svg','json','wasm'].includes(ext)
   routes.set(name,{body:gzip?z.gzipSync(raw,{level:9}):raw,type:types[ext],gzip})
 }
}
cache(dist)
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://127.0.0.1').pathname
 const route=routes.get(url===prefix?prefix+'index.html':url)
 if(!route){res.writeHead(404);res.end();return}
 const headers={'content-type':route.type,'content-length':route.body.length,'cache-control':'no-store'}
 if(route.gzip)headers['content-encoding']='gzip'
 res.writeHead(200,headers);res.end(route.body)
})
function pageInit(){
 const probe=window.__timings={tasks:[],images:[],frames:[],blocked:0}
 window.performance.setResourceTimingBufferSize(1000)
 for(const [name,key] of [['longtask','tasks'],['element','images']]){
   if(PerformanceObserver.supportedEntryTypes.includes(name))
     new PerformanceObserver(items=>items.getEntries().forEach(x=>probe[key].push({t:x.startTime,d:x.duration,id:x.identifier||x.name}))).observe({type:name,buffered:true})
 }
 const ready=()=>{
   const mark=performance.getEntriesByName('alex:interactive','mark')[0]
   const baseline=document.querySelector('#loading')?.hidden===true
   if(!probe.ready&&(mark||baseline)){
     probe.ready=performance.now()
     probe.readyMethod=mark?'app mark':'#loading hidden'
     // The same observer sees both builds after their first draw. Dispatch a
     // forward intent immediately, then sample the canvas in the microtask
     // following the next movement mutation. Readback forces completion, but
     // it is a diagnostic, not compositor or input-to-photon timing.
     if(!document.querySelector('#flat').hidden)throw Error('No live graphics')
     requestAnimationFrame(()=>{probe.next=performance.now()})
     document.querySelector('#go').click()
     probe.press=performance.now()
   }
   const progress=parseFloat(document.querySelector('#progress')?.style.width)
   if(probe.press&&progress>0&&!probe.response){
     probe.progress=progress
     probe.submit=performance.now()
     const gl=document.querySelector('#view').getContext('webgl2')
     const row=new Uint8Array(gl.drawingBufferWidth*4)
     gl.readPixels(0,gl.drawingBufferHeight>>1,gl.drawingBufferWidth,1,gl.RGBA,gl.UNSIGNED_BYTE,row)
     probe.sample=performance.now()
     probe.size=[gl.drawingBufferWidth,gl.drawingBufferHeight]
     probe.colours=new Set(new Uint32Array(row.buffer)).size
     probe.response=probe.sample-probe.press
     probe.requests=[...performance.getEntriesByType('navigation'),...performance.getEntriesByType('resource')].map(x=>({path:new URL(x.name).pathname,bytes:x.encodedBodySize,complete:x.responseEnd}))
     probe.bytes=probe.requests.reduce((a,x)=>a+x.bytes,0)
     document.querySelector('#go').click()
   }
 }
 new MutationObserver(ready).observe(document,{subtree:true,attributes:true,childList:true})
}
async function run(browser,profile,i){
 const phone=profile==='phone', width=phone?390:1152,height=phone?844:720
 const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:phone?2:1,isMobile:phone,hasTouch:phone,reducedMotion:'no-preference',serviceWorkers:'block'})
 try{
 const page=await context.newPage()
 const cdp=await context.newCDPSession(page)
 await cdp.send('Network.enable')
 await cdp.send('Network.setCacheDisabled',{cacheDisabled:true})
 const base='http://127.0.0.1:'+server.address().port
 const errors=[]
 await context.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin===base||['data:','blob:'].includes(u.protocol))return r.continue();errors.push(u.origin);return r.abort()})
 page.on('response',r=>{if(r.status()>=400)errors.push([r.url(),r.status()])})
 page.on('pageerror',e=>errors.push(e.message))
 await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:phone?100:30,downloadThroughput:(phone?4:20)*1e6/8,uploadThroughput:1e6})
 await page.addInitScript(pageInit)
 await page.goto(base+prefix,{waitUntil:'domcontentloaded',timeout:90000})
 await page.waitForFunction(()=>window.__timings?.next,undefined,{timeout:90000})

 await page.waitForFunction(()=>window.__timings?.response>0,undefined,{timeout:45000})

 const result=await page.evaluate(()=>{
   const t=window.__timings,canvas=document.getElementById('view'),gl=canvas?.getContext('webgl2')
   const info=gl?.getExtension('WEBGL_debug_renderer_info')
   return {...t,renderer:info&&gl.getParameter(info.UNMASKED_RENDERER_WEBGL),graphics:!!gl&&document.querySelector('#flat')?.hidden,paint:performance.getEntriesByType('paint').map(x=>[x.name,x.startTime]),maxTaskMs:Math.max(0,...t.tasks.filter(x=>x.t<t.ready).map(x=>x.d))}
 })
 assert(result.graphics&&result.progress>0&&result.colours>20,'Expected live WebGL with forward movement')
 assert.deepEqual(errors,[])
 data.push({profile,i,browser:browser.version(),width,height,dpr:phone?2:1,downloadMbps:phone?4:20,latencyMs:phone?100:30,...result})
 fs.writeFileSync(out,JSON.stringify(data,null,2))
 console.log(profile,i,'ready',Math.round(result.ready),'next',Math.round(result.next),'complete',Math.round(result.sample),'bytes',result.bytes,'longest',result.maxTaskMs, 'img',result.images.map(x=>Math.round(x.t)))
 }finally{await context.close()}
}
;(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r))
 try{
 for(let i=0;i<samples;i++){
  for(const p of ['desktop','phone']){
   if(subset!=='both'&&p!==subset)continue
   const b=await chromium.launch({args:['--enable-unsafe-swiftshader']})
   try{await run(b,p,i)}finally{await b.close()}
  }
 }
 }finally{server.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
