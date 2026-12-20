// Real time and trusted inputs only. The only navigation feedback here is
// the last view matrix submitted for drawing. Never change a camera or clock.
import {chromium} from 'playwright'
import {createHash} from 'node:crypto'
import {mkdir,readFile,writeFile,appendFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {join,resolve} from 'node:path'
import assert from 'node:assert/strict'
import {observe} from './observe.mjs'
import {software,checkRenderer,driverName} from './software.mjs'

const file=resolve(process.argv[2]), out=resolve(process.argv[3])
const width=Number(process.argv[4]||800),height=Number(process.argv[5]||500)
const test=process.argv.includes('--short')
const pcm=!process.argv.includes('--opus')
const screencast=!process.argv.includes('--webm')
const url=pathToFileURL(file).href
const hash=async f=>createHash('sha256').update(await readFile(f)).digest('hex')
const sha256=await hash(file)
await mkdir(out,{recursive:true})
const browser=await chromium.launch(software())
const context=await browser.newContext({offline:true,serviceWorkers:'block',
  viewport:{width,height},recordVideo:screencast?undefined:{dir:out,size:{width,height}}})
// A second open starts a fresh visit in a browser that has linked the
// entrance shaders once. Keep both timings. Benchmarks use cold contexts.
const readMarks=()=>Object.fromEntries(performance.getEntriesByType('mark').filter(m=>m.name.startsWith('alex:')).map(m=>[m.name,m.startTime]))
let previousOpen
if(process.argv.includes('--second-open')){
  assert(screencast,'Second-open recording needs the compositor capture')
  const preview=await context.newPage()
  try{
    const faults=[]
    preview.on('pageerror',e=>faults.push(e.message))
    preview.on('request',q=>{if(!/^(file:|data:|blob:)/.test(q.url()))faults.push(q.url())})
    await preview.goto(url)
    await preview.waitForFunction(()=>document.getElementById('loading').hidden,null,{timeout:55000})
    assert(!await preview.isVisible('#flat'))
    const screen=await preview.screenshot()
    previousOpen={gpu:await preview.evaluate(driverName),marks:await preview.evaluate(readMarks),
      endingMs:await preview.evaluate(()=>performance.now()),sha256,view:createHash('sha256').update(screen).digest('hex')}
    checkRenderer(previousOpen.gpu)
    assert.deepEqual(faults,[])
    assert.equal(sha256,await hash(file))
    console.log('Prior open, ms to first draw',previousOpen.marks['alex:draw'])
  }finally{await preview.close()}
}
await context.addInitScript(observe,{record:pcm?'pcm':true})
const page=await context.newPage()
const video=page.video()
const capture=[]
const saves=[]
let screen
if(screencast){
  const frames=join(out,'compositor')
  await mkdir(frames)
  screen=await context.newCDPSession(page)
  screen.on('Page.screencastFrame',({data,metadata,sessionId})=>{
    const filename='frame'+String(capture.length).padStart(5,'0')+'.jpg'
    const buf=Buffer.from(data,'base64')
    capture.push({filename,...metadata,sha256:createHash('sha256').update(buf).digest('hex')})
    saves.push(writeFile(join(frames,filename),buf))
    saves.push(screen.send('Page.screencastFrameAck',{sessionId}))
  })
  await screen.send('Page.startScreencast',{format:'jpeg',quality:96,everyNthFrame:1})
}
const marks=[],errors=[],remote=[]
page.on('pageerror',e=>errors.push(String(e)))
page.on('request',r=>{if(!r.url().startsWith('file:')&&!r.url().startsWith('data:')&&!r.url().startsWith('blob:'))remote.push(r.url())})
page.setDefaultTimeout(45000)
const wait=ms=>page.waitForTimeout(ms)
const eye=()=>page.evaluate(()=>window.eye)
const pose=async()=>page.evaluate(()=>({...window.eye,ms:performance.now()}))
async function mark(name) {
  const s=await pose()
  marks.push({...s,name})
  console.log(name,(s.ms/1000).toFixed(2),[s.x,s.z,s.yaw,s.pitch].map(n=>n.toFixed(3)).join(' '),s.phase,s.mode)
  assert.equal(s.mode,'free')
}
async function click(id) {
  const position=await page.evaluate(id=>{
    const button=document.getElementById(id)
    if(!button||!button.getClientRects().length)return null
    const point=()=>{
      const b=button.getBoundingClientRect()
      return [b.x+b.width/2,b.y+b.height/2]
    }
    if(!button.contains(document.elementFromPoint(...point())))button.scrollIntoView({block:'center'})
    return button.contains(document.elementFromPoint(...point()))?point():null
  },id)
  assert(position,'Button inaccessible: '+id)
  await page.mouse.click(...position)
}
const turn=t=>Math.atan2(Math.sin(t),Math.cos(t))
async function look(yaw,pitch=-.11) {
  for(let i=0;i<4;i++){
    const p=await eye()
    const dx=turn(yaw-p.yaw),dy=pitch-p.pitch
    if(Math.hypot(dx,dy)<.021)return
    const scale=Math.min(width,height)
    const mx=dx*scale/2.4,my=-dy*scale/1.8
    const x=width/2-mx/2,y=height*.48-my/2
    await page.mouse.move(x,y)
    await page.mouse.down()
    await page.mouse.move(x+mx,y+my,{steps:Math.max(1,Math.ceil(Math.hypot(dx,dy)/.135))})
    await page.mouse.up()
    await page.waitForFunction(ms=>window.eye.ms>ms,p.ms)
  }
  const p=await eye()
  assert(Math.abs(turn(yaw-p.yaw))<.04,'A turn was not delivered')
}
async function walk(key,axis,end) {
  const begin=await eye()
  const sign=Math.sign(end-begin[axis])
  if(Math.abs(end-begin[axis])<.085)return
  const delta=Math.abs(end-begin[axis])
  await page.keyboard.down(key)
  try {
    // One key is held throughout each leg, with visual feedback from GL.
    // Watch every submitted view. At low rates, allow for one frame of
    // key-release latency plus braking distance, capped for short legs.
    await page.waitForFunction(({axis,end,sign,delta})=>{
      const p=window.eye, before=window.visitTrace.frames.at(-2)
      const advance=before?Math.abs(p[axis]-before[axis]):0
      return sign*(end-p[axis])<=Math.min(.54,delta*.42,.064+advance)
    },{axis,end,sign,delta},{polling:'raf',timeout:Math.max(9400,delta*2700)})
  }finally{
    await page.keyboard.up(key)
  }
  await wait(360)
  const s=await eye()
  console.log('walk',key,axis,s[axis].toFixed(3),'goal',end)
  assert(Math.abs(s[axis]-end)<.63,'Stopped early or missed target at '+end)
}
async function aim(x,y,z) {
  const p=await eye()
  await look(Math.atan2(x-p.x,p.z-z),Math.atan2(y-p.y,Math.hypot(x-p.x,z-p.z)))
}
async function slider(id,value) {
  const s=page.locator('#'+id)
  await s.scrollIntoViewIfNeeded()
  const b=await s.boundingBox()
  const [min,max]=await s.evaluate(e=>[Number(e.min),Number(e.max)])
  const x=n=>b.x+8+(b.width-16)*(n-min)/(max-min)
  const y=b.y+b.height/2
  const start=x(Number(await s.inputValue()))
  await page.mouse.move(start,y)
  await page.mouse.down()
  // Give the numbers time to change during the drag, even on the
  // faster software driver. Leave both readings visible afterwards.
  for(let i=1;i<=13;i++) {
    await page.mouse.move(start+(x(value)-start)*(.5-.5*Math.cos(i*Math.PI/13)),y)
    await wait(50)
  }
  await page.mouse.up()
  for(let i=0;i<4;i++) {
    const d=value-Number(await s.inputValue())
    if(Math.abs(d)<.06) return
    await s.press(d>0?'ArrowRight':'ArrowLeft')
  }
  assert(Math.abs(value-Number(await s.inputValue()))<.11,'Slider did not reach '+value)
}
async function visit() {
  await page.goto(url,{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>window.eye&&document.getElementById('loading').hidden)
  await mark('Doorway')
  await click('sound')
  if(pcm)await page.waitForFunction(()=>window.visitTrace.recordReady&&window.visitTrace.record.length,{},{polling:30,timeout:10000})
  await wait(290)
  await click('go')
  await wait(test?1250:2080)
  await mark('Reader walking, visitor still')
  if(test) {
    await page.keyboard.down('w');await wait(1200);await page.keyboard.up('w')
    await wait(580)
    await mark('Forward')
    return
  }
  await walk('w','z',-4.52)
  await mark('Stopped at the first bay')
  if(process.argv.includes('--desk')||process.argv.includes('--extended')) {
    await look(-.63,-.19)
    await wait(1300)
    await mark('First exchange')
    await look(0,-.15)
    await walk('a','x',-2.8)
    await aim(-3.32,1.22,-6.45)
    await wait(1800)
    await mark('Elder in profile')
    await look(0,-.26)
    await walk('s','z',-3.88)
    await aim(-2.48,1.29,-6.48)
    await wait(850)
    await look(0,-.12)
    await walk('d','x',-.29)
    if(process.argv.includes('--desk')){
      await walk('w','z',-8.05)
      await aim(-2.87,1.26,-6.51)
      await wait(2200)
      await mark('Reverse exchange')
      return
    }
    await walk('w','z',-4.45)
  }
  await wait(1310)
  await look(-Math.PI/2,-.095)
  await walk('w','x',-4.15)
  await mark('Mediterranean')
  await wait(1940)
  await look(-.35,-.27)
  await wait(720)
  await look(0,-.09)
  await walk('d','x',.18)
  await walk('w','z',-11.98)
  await look(.95,-.12)
  await wait(600)
  await look(0,-.11)
  await walk('d','x',3.77)
  await walk('w','z',-12.98)
  await aim(4.54,1.4765,-13.96675)
  await mark('Beside the reader')
  await wait(1310)
  // The cut is initiated by the real mesh under the centre of the view.
  await page.mouse.click(width*.5,height*.5)
  await page.waitForSelector('#lostRoll',{timeout:7500})
  // Let the detail view reach the canvas before following its invitation.
  // The panel can become active on the input event between two draws.
  await page.waitForFunction(()=>window.eye?.shelf,null,{timeout:7500})
  await wait(1270)
  await click('rollFirst')
  await wait(1880)
  await click('rollTurn')
  await page.waitForFunction(()=>document.getElementById('rollExtent').value==='375')
  await wait(4150)
  await click('rollExit')
  await wait(540)
  await mark('Back at the shelf')
  await look(0,-.14)
  await walk('a','x',1.38)
  await walk('w','z',-21.12)
  await look(-Math.PI,-.19)
  await mark('The far side of the bronze')
  await wait(1840)
  await walk('d','x',-1.54)
  await walk('w','z',-17.84)
  await look(0,-.32)
  await walk('d','x',-.09)
  await aim(0,.93,-19.15)
  await mark('At the meridian table')
  await wait(560)
  await page.mouse.click(width*.5,height*.5)
  await page.waitForSelector('#measure',{timeout:4000})
  await page.waitForFunction(()=>window.eye?.phase==='measure',null,{timeout:7500})
  await wait(1950)
  await slider('dial',31.58)
  await wait(2860)
  await click('compareBtn')
  await page.waitForSelector('#comparison')
  await wait(4950)
  await click('inspect')
  await wait(2080)
  await slider('arc',5040)
  await wait(4150)
  await click('exit')
  await wait(580)
  await mark('Returned to the same place')
  await look(2.98,.015)
  await wait(2570)
  await mark('Looking back at the entrance')
  if(process.argv.includes('--extended')){
    await look(Math.PI,-.085)
    await walk('w','z',-7.86)
    await aim(-2.87,1.26,-6.51)
    await wait(1450)
    await mark('Reverse exchange')
    await look(Math.PI,-.08)
    await walk('w','z',2.3)
    await look(0,-.07)
    await wait(1370)
    await mark('Return to doorway')
  }
}
let failure
try {
  await visit()
  assert.deepEqual(errors,[])
  assert.deepEqual(remote,[])
} catch (e) {
  failure=String(e)
  console.error(e)
  await page.screenshot({path:join(out,'stopped.png')})
} finally {
  const end=await page.evaluate(()=>performance.now())
  const gpu=await page.evaluate(driverName)
  const loadMarks=await page.evaluate(readMarks)
  console.log('Renderer',gpu)
  if(screen) {
    await screen.send('Page.stopScreencast')
    await Promise.all(saves)
    await writeFile(join(out,'capture.json'),JSON.stringify(capture,null,2))
  }
  const pending=pcm?page.waitForEvent('download',{timeout:12000}).catch(()=>null):null
  const size=await page.evaluate(()=>window.finishAudio?.()??0)
  const audio=join(out,pcm?'direct.f32':'direct.webm')
  const fileData=await pending
  if(fileData)await fileData.saveAs(audio)
  for(let i=0;!pcm&&i<size;i+=262144){
    const data=await page.evaluate(async i=>{
      const bytes=new Uint8Array(await window.recorded.slice(i,i+262144).arrayBuffer())
      let result=''
      for(let j=0;j<bytes.length;j+=0x4000)result+=String.fromCharCode(...bytes.subarray(j,j+0x4000))
      return btoa(result)
    },i)
    await (i?appendFile:writeFile)(audio,Buffer.from(data,'base64'))
  }
  const trace=await page.evaluate(end=>({...window.visitTrace,end,origin:performance.timeOrigin}),end)
  await page.close()
  await context.close()
  if(video)await video.saveAs(join(out,'browser.webm'))
  await browser.close()
  const report={edition:'offline',previousOpen,loadMarks,gpu,sha256,width,height,errors,remote,failure,clip:await hash(join(out,screencast?'capture.json':'browser.webm')),
    format:screencast?'CDP.JPEG':'WebM',sound:size&&(!pcm||fileData)?await hash(audio):null,...trace,marks}
  await writeFile(join(out,'manual.json'),JSON.stringify(report,null,2))
  console.log('result',trace.frames.length,trace.sounds.length,'audio bytes',size)
  if(failure) process.exitCode=1
  else {
    checkRenderer(gpu)
    assert.equal(sha256,await hash(file))
    assert(size>0&&(!pcm||fileData))
    if(screencast)assert(capture.length>5)
    assert(trace.inputs.every(i=>i.trusted))
  }
}
