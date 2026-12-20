// Run under the production render lock. Test the supplied files only. No app imports or web server.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile, readdir } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import { chromium } from 'playwright'
import { challengeLifecycle } from './lifecycle.mjs'
import { compareScripts } from './pair.mjs'
import { trials } from './visits.mjs'

const { values } = parseArgs({ options: {
  web:{type:'string'}, offline:{type:'string'}, only:{type:'string'}, list:{type:'boolean'},
}})
trials.push({name:'lifecycle', file:true, run:challengeLifecycle},
  {name:'tour-focus',file:true,run:challengeLifecycle,tour:true})
if (values.list) {
  console.log(trials.map(t=>t.name).join(','))
  process.exit()
}
assert(values.web && values.offline, 'Supply --web DIR --offline FILE [--only comma,separated,names]')
const web = resolve(values.web), offline = resolve(values.offline)
const prefix = 'http://127.0.0.1:19247/test/library/meridian/'
const url = pathToFileURL(offline).href
const chosen = values.only?.split(',') ?? trials.map(t=>t.name)
for (const name of chosen) assert(trials.some(t=>t.name===name),'Unknown trial '+name)

const hash = data=>createHash('sha256').update(data).digest('hex')
const files = new Map()
for (const file of (await readdir(web,{recursive:true})).sort()) {
  if (/^(index\.html|assets\/[\w.-]+|arrival-(tall|wide|square|panorama)\.webp|OFL\.txt|Three-LICENSE\.txt)$/.test(file)) {
    files.set(file,await readFile(join(web,file)))
  }
}
const edition = await readFile(offline,'utf8')
const index = files.get('index.html')?.toString()
assert(index?.includes('id="tour"'),'This is not the free-navigation Web edition')
assert(edition.includes('id="tour"'),'This is not the free-navigation offline edition')
const entry = index.match(/<script[^>]+src="\.\/(assets\/[\w.-]+\.js)"/)?.[1]
const style = index.match(/<link[^>]+href="\.\/(assets\/[\w.-]+\.css)"/)?.[1]
assert(entry && files.has(entry),'Missing relative production entry')
assert(style && files.has(style),'Missing relative production stylesheet')
compareScripts(index, files.get(entry).toString(), edition)
const css = files.get(style).toString()
const font = css.match(/url\(["']?\.\/([\w.-]+\.woff)/)?.[1]
assert(font && files.has('assets/'+font),'Missing local font')
const expectedCSS=css.replace('./'+font,'data:font/woff;base64,'+files.get('assets/'+font).toString('base64'))
assert(edition.includes(expectedCSS),'Offline stylesheet or font differs from Web')
const active=new Set([entry,style,'assets/'+font])
for(const file of files.keys()) if(/\.(js|css|woff)$/.test(file))
  assert(active.has(file),'Unexpected code or font '+file)
for (const file of ['arrival-tall.webp','arrival-wide.webp','arrival-square.webp','arrival-panorama.webp']) {
  assert(edition.includes(files.get(file).toString('base64')),file+' omitted from offline HTML')
}
assert(/SIL OPEN FONT LICENSE/i.test(edition),'No embedded font notice')
assert(/three\.js authors/i.test(edition),'No embedded Three.js notice')
if (dirname(offline)!==web) {
  for (const name of ['OFL.txt','Three-LICENSE.txt']) {
    assert(files.has(name) && edition.includes(files.get(name).toString().trim()), 'Missing or stale notice '+name)
  }
}
const report = {
  method:'Chromium headless with SwiftShader allowed. Offline file URL or intercepted nested loopback. No external services.',
  offlineSha256:hash(edition), webSha256:Object.fromEntries([...files].map(([k,b])=>[k,hash(b)])),
  browser:null, cases:[],
}
const browser = await chromium.launch({args:['--enable-unsafe-swiftshader']})
report.browser = browser.version()

async function visit(t, record) {
  const {phone, file, flat, reduced, missingImage, noScript, delay} = t
  const viewport=t.viewport ?? (phone ? {width:390,height:844} : {width:800,height:550})
  const context=await browser.newContext({
    viewport, hasTouch:!!phone, isMobile:!!phone, deviceScaleFactor:t.dpr ?? 1,
    javaScriptEnabled:!noScript, reducedMotion:reduced?'reduce':'no-preference',
    serviceWorkers:'block', offline:true,
  })
  const page=await context.newPage()
  page.setDefaultTimeout(6000)
  const faults=[], blocked=[], hits=[]
  const target=file?url:prefix
  const gate=Promise.withResolvers()
  let failing=!!t.missingJS
  record.viewport=viewport
  record.dpr=t.dpr ?? 1
  record.input=phone?'touch emulation':'desktop'
  record.graphics=noScript?'no script':flat?'simulated missing WebGL 2':'WebGL 2'
  record.reducedPreference=!!reduced
  record.hits=hits
  record.injectedFailures=blocked
  page.on('pageerror',e=>faults.push(e.message.slice(0,300)))
  page.on('console',m=>{
    if(m.type()==='error' && !(/^Failed to load resource/.test(m.text()) && blocked.length))
      faults.push(m.text().slice(0,300))
  })
  context.on('request',req=>{
    const href=req.url()
    if(file && href===url) hits.push('offline HTML')
    else if(!file && href.startsWith(prefix)) hits.push(href.slice(prefix.length)||'index.html')
    else faults.push('Unexpected request '+href.slice(0,120))
  })
  await context.route('**/*',async r=>{
    const href=r.request().url()
    if(file && href===url) return r.continue()
    if(file || !href.startsWith(prefix)) return r.abort()
    const name=href.slice(prefix.length)||'index.html'
    if(!files.has(name)){
      faults.push('Unpackaged asset '+name)
      return r.abort()
    }
    if((name===entry && failing)||(missingImage && name.endsWith('.webp'))){
      blocked.push(name)
      return r.abort('failed')
    }
    if(name===entry && delay) await gate.promise
    if(!page.isClosed()) await r.fulfill({path:join(web,name)})
  })
  if(flat) await page.addInitScript(()=>{
    const get=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      return type==='webgl2'?null:get.call(this,type,...args)
    }
  })
  if(t.init) await page.addInitScript(t.init)
  // Includes Playwright's actionability checks and trusted input dispatch.
  const clocks=record.clocks=[]
  const action=async selector=>{
    const t=performance.now()
    const v={selector}
    clocks.push(v)
    try{
      await page.locator(selector)[phone?'tap':'click']()
      v.pass=true
    }finally{v.elapsed=Math.round(performance.now()-t)}
  }
  const wait=(selector,state='visible')=>page.locator(selector).waitFor({state})
  const ready=async()=>{
    await page.locator('#visit:not([data-boot])').waitFor({timeout:60000})
    await wait('#loading','hidden')
    assert.equal(await page.locator('#flat').isVisible(),!!flat,'Unexpected graphics mode')
    const marks=await page.evaluate(()=>performance.getEntriesByType('mark').map(m=>m.name))
    assert(marks.includes(flat?'alex:illustrated':'alex:interactive'),'Missing readiness signal')
    if(!flat){
      assert(marks.includes('alex:draw'),'No live draw')
      record.renderer=await page.locator('#view').evaluate(canvas=>{
        const gl=canvas.getContext('webgl2')
        const info=gl.getExtension('WEBGL_debug_renderer_info')
        return gl.getParameter(info?.UNMASKED_RENDERER_WEBGL??gl.RENDERER)
      })
    }
    if(file) assert(await page.locator('#loading img').evaluate(img=>img.currentSrc.startsWith('data:image/webp')))
  }
  try {
    await page.goto(target,{waitUntil:'commit'})
    await t.run({page,record,action,ready,wait,release:gate.resolve,retry:()=>{failing=false}})
    if(!noScript) record.marks=await page.evaluate(()=>performance.getEntriesByType('mark')
      .filter(m=>m.name.startsWith('alex:')).map(m=>m.name.slice(5)+(typeof m.detail==='string'?' '+m.detail:'')))
    if(file) assert(hits.length && hits.every(h=>h==='offline HTML'),'Offline dependencies detected')
    else {
      const aspect=viewport.width/viewport.height
      const lens=aspect<=.50?'tall':aspect<=1.2?'square':aspect>=1.601?'panorama':'wide'
      assert(hits.includes('arrival-'+lens+'.webp'),'Wrong entrance image')
      if(!noScript) assert(hits.includes(entry),'Missing module request')
    }
    if(t.missingJS) assert(blocked.includes(entry))
    if(missingImage) assert(blocked.some(n=>n.endsWith('.webp')))
    assert.deepEqual(faults,[])
  } catch(error) {
    record.failure=await page.evaluate(()=>({
      phase:document.querySelector('#visit')?.dataset.phase, mode:document.querySelector('#visit')?.dataset.mode,
      focus:document.activeElement?.id, visible:[...document.querySelectorAll('button:enabled,input:not([hidden])')]
        .filter(el=>el.checkVisibility()).map(el=>el.id||el.textContent),
    })).catch(()=>null)
    if(faults.length) record.errors=faults
    throw error
  } finally {
    gate.resolve()
    await context.close()
  }
}

try {
  for(const t of trials.filter(t=>chosen.includes(t.name))){
    const record={name:t.name,edition:t.file?'offline':'Web'}
    report.cases.push(record)
    try {
      if(t.run===challengeLifecycle) await t.run({browser,url,record},t.tour)
      else await visit(t,record)
      record.pass=true
    } catch(error) {
      record.pass=false
      record.reason=(error.stack||String(error)).slice(0,1300)
      process.exitCode=1
    }
    console.error(record.pass?'PASS':'FAIL',t.name,record.reason??'')
  }
} finally {
  await browser.close()
}
assert.equal(hash(await readFile(offline)),report.offlineSha256,'Offline file changed during test')
for(const [name,sha] of Object.entries(report.webSha256))
  assert.equal(hash(await readFile(join(web,name))),sha,'Web file changed during test '+name)
console.log(JSON.stringify(report,null,2))
