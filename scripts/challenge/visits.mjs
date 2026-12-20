import assert from 'node:assert/strict'
import { observeCamera } from './lifecycle.mjs'

const phase=(p,name,mode='free')=>p.locator('#visit[data-phase="'+name+'"][data-mode="'+mode+'"]').waitFor()
const focused=(p,sel)=>p.locator(sel+':focus').waitFor()
const key=(p,k)=>p.keyboard.press(k)
const mark=(p,name)=>p.evaluate(n=>performance.getEntriesByName('alex:'+n).map(m=>m.detail),name)

async function readWithoutModule({page,action,wait}){
  await wait('#study')
  for(const i of [1,2,3])await action('#study details:nth-of-type('+i+') summary')
  assert.equal(await page.locator('#study details[open]').count(),3)
  const text=await page.locator('#study').innerText()
  for(const item of ['31.58','7.2°','250,000','252,000','5,040','375','Athenaeus','Cleomedes','bowl','summer solstice']) assert(text.includes(item),item)
}

async function blocked(ctx){
  const {action,wait,retry,ready,page}=ctx
  await wait('#retry')
  await action('#read')
  await readWithoutModule(ctx)
  await action('#study button')
  await wait('#study','hidden')
  await focused(page,'#read')
  retry()
  await action('#retry')
  await ready()
  await action('#go')
  await phase(page,'table')
}

async function slow(ctx){
  const {page,action,wait,release,ready}=ctx
  await wait('#go')
  await key(page,'Enter')
  await wait('#visit[data-intent="go"]')
  await wait('#rescue')
  await action('#tour')
  await wait('#visit[data-intent="tour"]')
  await key(page,'Escape')
  assert.equal(await page.locator('#visit').getAttribute('data-intent'),null)
  assert.equal(await page.locator('#pending').innerText(),'The hall is still loading.')
  await action('#read')
  await wait('#study')
  release()
  await ready()
  await readWithoutModule(ctx)
  await key(page,'Escape')
  await phase(page,'arrival')
  await focused(page,'#go')
}

function queued(...intents){
  return async ({page,wait,action,release,ready,record})=>{
    await wait('#visit[data-boot=pending]')
    for(const id of intents) {
      if(id==='cancel')await key(page,'Escape')
      else await action('#'+id)
    }
    assert.deepEqual(await mark(page,'queued'),intents.filter(k=>k!=='cancel'))
    const choice=intents.at(-1)
    assert.equal(await page.locator('#visit').getAttribute('data-intent'),choice==='cancel'?null:choice)
    if(choice==='direct'){
      await wait('#loading img','hidden')
      assert.equal(await page.locator('#loading img').evaluate(img=>img.naturalWidth),0)
    }
    release()
    await ready()
    assert.equal(await page.locator('#visit').getAttribute('data-intent'),null)
    const entered=await mark(page,'enter')
    if(choice==='cancel'){
      await phase(page,'arrival')
      assert.deepEqual(entered,[])
    } else if(choice==='direct'){
      await phase(page,'table')
      assert.equal(await page.evaluate(()=>window.decodeFailures),2)
      record.rejectedDecodes=2
      await action('#go')
      await focused(page,'#dial')
    } else if(choice==='tour'){
      assert.deepEqual(entered,['guided'])
      await phase(page,'explore','guided')
      await action('#pause')
      await phase(page,'explore','paused')
      await action('#pause')
      await phase(page,'explore','guided')
      await key(page,'Escape')
      await phase(page,'explore','paused')
      await action('#manual')
      await phase(page,'explore')
    } else {
      assert.equal(entered.length,1)
      await phase(page,'explore')
      await focused(page,'#view')
      assert.deepEqual(await mark(page,'motion'),[])
      await key(page,'Escape')
      await wait('#guide[open]')
      await action('#join')
      await phase(page,'explore','guided')
      await action('#openRoll')
      await focused(page,'#rollFirst')
      await key(page,'Escape')
      await phase(page,'explore','paused')
      await focused(page,'#openRoll')
      await action('#manual')
      await phase(page,'explore')
      await action('#help')
      await action('#toTable')
      await phase(page,'table')
    }
  }
}

function rejectSurfaces(){
  const decode=HTMLImageElement.prototype.decode
  window.decodeFailures=0
  HTMLImageElement.prototype.decode=function(){
    if(this.src.startsWith('data:image/webp')){
      window.decodeFailures++
      return Promise.reject(new DOMException('Simulated decoder failure','EncodingError'))
    }
    return decode.call(this)
  }
}

export const trials=[
  {name:'no-script',phone:true,noScript:true,run:readWithoutModule},
  {name:'offline-no-script',file:true,noScript:true,run:readWithoutModule},
  {name:'retry',flat:true,missingJS:true,phone:true,run:blocked},
  {name:'slow-reading',flat:true,delay:true,run:slow},
  {name:'cancel',flat:true,delay:true,run:queued('direct','tour','cancel')},
  {name:'queue-go',delay:true,run:queued('tour','go','go')},
  {name:'queue-tour',phone:true,delay:true,run:queued('go','tour')},
  {name:'queue-direct',delay:true,missingImage:true,init:rejectSurfaces,run:queued('tour','direct')},
]

async function nested({page,ready,action,wait,record}){
  await ready()
  await action('#go')
  await action('#go')
  await page.locator('#dial').fill('31.6')
  await action('#compareBtn')
  await action('#inspect')
  await page.locator('#arc').fill('5040')
  await action('#help')
  await action('#toRoll')
  await focused(page,'#rollFirst')
  await action('#rollFirst')
  await key(page,'Escape')
  await wait('#lostRoll','hidden')
  await phase(page,'compare')
  assert.equal(await page.locator('#arc').inputValue(),'5040')
  record.nestedFocus=await page.evaluate(()=>document.activeElement?.id)
  assert.equal(record.nestedFocus,'arc')
  await key(page,'ArrowLeft')
  assert.equal(await page.locator('#arc').inputValue(),'5039')
  await key(page,'Escape')
  await focused(page,'#dial')
  await key(page,'Escape')
  record.returnedTo=await page.locator('#visit').getAttribute('data-phase')
  assert.equal(record.returnedTo,'table','Second Escape must leave measurement')
  await focused(page,'#go')
}
trials.push({name:'nested',flat:true,run:nested})

async function tabTo(page,selector){
  for(let i=0;i<26;i++){
    if(await page.locator(selector+':focus').count())return
    await key(page,'Tab')
  }
  assert.fail('Tab cannot reach '+selector)
}
async function unobstructed(page,selector){
  const result=await page.locator(selector).evaluate(el=>{
    const {x,y,width,height}=el.getBoundingClientRect()
    const hit=document.elementFromPoint(x+width/2,y+height/2)
    return el.contains(hit)?null:{x,y,width,height,hit:hit?.id||hit?.tagName}
  })
  assert.equal(result,null,selector+' centre is obstructed '+JSON.stringify(result))
}

async function roll(ctx,{drag=false,keyboard=false}={}){
  const {page,action,record}=ctx
  await focused(page,'#rollFirst')
  if(keyboard) await key(page,'Space')
  else await action('#rollFirst')
  assert.match(await page.locator('#rollWords').innerText(),/written to me/i)
  const extent=page.locator('#rollExtent')
  if(drag){
    const cdp=await page.context().newCDPSession(page)
    const {x,y,width,height}=await page.locator('#rollPaper').boundingBox()
    const finger=(type,f)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:f?[{id:9,x:x+f*width,y:y+.5*height}]:[]})
    await finger('touchStart',.62)
    await finger('touchMove',.70)
    await finger('touchMove',.78)
    await finger('touchEnd')
    const exposed=Number(await extent.inputValue())
    assert(exposed>0 && exposed<375,'Drag did not partly open the papyrus')
    await page.waitForTimeout(660)
    assert.equal(Number(await extent.inputValue()),exposed,'Drag release rewound the papyrus')
    record.releasedAt=exposed
    await action('#rollTurn')
    await page.waitForFunction(()=>document.querySelector('#rollExtent').value==='375')
  } else {
    await tabTo(page,'#rollExtent')
    await key(page,'End')
  }
  assert.equal(await extent.inputValue(),'375')
  assert.match(await page.locator('#rollLesson').innerText(),/375/)
  assert.match(await page.locator('#lostRoll a').getAttribute('href'),/^https:\/\//)
}

async function measure(ctx,keyboard=false){
  const {page,action}=ctx
  await focused(page,'#dial')
  await unobstructed(page,'#dial')
  assert(await page.locator('#compareBtn').isDisabled())
  if(keyboard){
    for(let i=0;i<5;i++)await key(page,'PageUp')
    await key(page,'ArrowRight')
  } else {
    const box=await page.locator('#dial').boundingBox()
    const x=box.x+8+(box.width-16)*31.58/60, y=box.y+box.height/2
    if(await page.evaluate(()=>navigator.maxTouchPoints>0)) await page.touchscreen.tap(x,y)
    else await page.mouse.click(x,y)
  }
  assert.equal(await page.locator('#length').innerText(),'31.58')
  assert.equal(await page.locator('#degrees').innerText(),'7.20°')
  if(keyboard) await key(page,'Enter')
  else await action('#compareBtn')
  await focused(page,'#topics [data-key=diagram]')
  assert.equal(await page.locator('#answer').innerText(),'250,000')
  assert.equal(await page.locator('#record').innerText(),'252,000')
  if(keyboard) {
    await tabTo(page,'#inspect')
    await key(page,'Enter')
  } else await action('#inspect')
  await focused(page,'#arc')
  await unobstructed(page,'#arc')
  const arc=page.locator('#arc')
  assert.equal(await arc.inputValue(),'5000')
  assert.match(await page.locator('#gap').textContent(),/\+2\.88°/)
  for(let i=0;i<3;i++)await key(page,'PageUp')
  for(let i=0;i<4;i++)await key(page,'ArrowRight')
  assert.equal(await arc.inputValue(),'5040')
  assert.match(await page.locator('#result').innerText(),/5,040.+252,000/)
}

async function checkText({page,record}){
  const before=await page.locator('#indirect').isChecked()
  await tabTo(page,'#question')
  await page.keyboard.type('Did the original survive?')
  assert.equal(await page.locator('#question').inputValue(),'Did the original survive?')
  await key(page,'Enter')
  assert.match(await page.locator('#reply').innerText(),/lost/i)
  await page.locator('#sources a').first().waitFor()
  const citations=await page.locator('a').evaluateAll(links=>links.map(a=>[a.href,a.target,a.rel]))
  assert(citations.length>=5)
  for(const [href,target,rel] of citations) {
    assert.match(href,/^https:\/\//)
    assert.equal(target,'_blank')
    assert.match(rel,/noreferrer/)
  }
  record.citationCount=citations.length
  await key(page,'Control+a')
  await page.keyboard.type('Why the difference?')
  await key(page,'Enter')
  assert.match(await page.locator('#reply').innerText(),/2,000/)
  assert.equal(await page.locator('#arc').inputValue(),'5040')
  assert.equal(await page.locator('#indirect').isChecked(),before,'Typing toggled daylight')
}

async function discoveries(page,reset=false){
  const state=await page.evaluate(()=>{
    const el=id=>document.getElementById(id)
    return {lifted:el('rollFirst').getAttribute('aria-pressed'),lines:el('rollExtent').value,
      mm:el('length').textContent,angle:el('degrees').textContent,trial:el('arc').value}
  })
  assert.deepEqual(state,reset
    ?{lifted:'false',lines:'0',mm:'0.00',angle:'0.00°',trial:'5000'}
    :{lifted:'true',lines:'375',mm:'31.58',angle:'7.20°',trial:'5040'})
  return state
}

async function keyboardVisit(ctx){
  const {page,ready,record}=ctx
  const choose=async sel=>{await tabTo(page,sel);await key(page,'Enter')}
  await ready()
  await choose('#openRoll')
  await roll(ctx,{keyboard:true})
  await key(page,'Escape')
  await focused(page,'#openRoll')
  await choose('#go')
  await phase(page,'table')
  await key(page,'Enter')
  await measure(ctx,true)
  await checkText(ctx)
  await key(page,'Escape')
  await focused(page,'#dial')
  await key(page,'Escape')
  await phase(page,'table')
  await focused(page,'#view')
  await choose('#discover')
  await focused(page,'#rollFirst')
  record.reopened=await discoveries(page)
  await key(page,'Escape')
  await focused(page,'#discover')
  await choose('#back')
  await phase(page,'arrival')
  await key(page,'Escape')
  await choose('#restart')
  await phase(page,'arrival')
  await choose('#openRoll')
  record.reset=await discoveries(page,true)
}

async function touchVisit(ctx){
  const {page,action,ready,record}=ctx
  await ready()
  assert.equal(await page.locator('#go').innerText(),'Visit the table')
  await action('#go')
  await action('#go')
  await page.setViewportSize({width:667,height:375})
  await measure(ctx)
  await checkText(ctx)
  await action('#exit')
  await phase(page,'table')
  await page.setViewportSize({width:320,height:680})
  await action('#discover')
  await roll(ctx,{drag:true})
  await action('#rollExit')
  await action('#back')
  await action('#go')
  await action('#go')
  await action('#compareBtn')
  await action('#inspect')
  await unobstructed(page,'#arc')
  record.reopened=await discoveries(page)
  const cdp=await page.context().newCDPSession(page)
  await cdp.send('Emulation.setPageScaleFactor',{pageScaleFactor:2})
  record.zoom=await page.evaluate(()=>visualViewport.scale)
  assert.equal(record.zoom,2,'Page zoom prevented')
  await key(page,'ArrowLeft')
  assert.equal(await page.locator('#arc').inputValue(),'5039')
  await cdp.send('Emulation.setPageScaleFactor',{pageScaleFactor:1})
  await action('#again')
  assert(await page.locator('#compareBtn').isDisabled())
  await page.reload()
  await ready()
  await action('#openRoll')
  record.reloaded=await discoveries(page,true)
}

trials.push(
  {name:'touch',phone:true,flat:true,run:touchVisit},
  {name:'offline-keyboard',file:true,flat:true,viewport:{width:640,height:400},dpr:2,run:keyboardVisit},
)

// Sample the real live graph next to its output. This is an electronic level check, not a listening test.
function listen(){
  const connect=AudioNode.prototype.connect
  const resume=AudioContext.prototype.resume
  let meter
  window.audioProbe={created:0,rejected:0,sample(){
    if(!meter)return null
    const pcm=new Float32Array(meter.fftSize)
    meter.getFloatTimeDomainData(pcm)
    return {rms:Math.sqrt(pcm.reduce((sum,x)=>sum+x*x,0)/pcm.length),
      rate:meter.context.sampleRate,state:meter.context.state}
  }}
  window.AudioContext=new Proxy(AudioContext,{construct(ctor,args){
    window.audioProbe.created++
    return Reflect.construct(ctor,args)
  }})
  AudioNode.prototype.connect=function(destination,...args){
    if(destination===this.context.destination){
      meter=this.context.createAnalyser()
      meter.fftSize=4096
      connect.call(this,meter)
    }
    return connect.call(this,destination,...args)
  }
  AudioContext.prototype.resume=function(){
    if(!window.audioProbe.rejected){
      window.audioProbe.rejected++
      return Promise.reject(new DOMException('Simulated refusal','NotAllowedError'))
    }
    return resume.call(this)
  }
}

async function sound({page,ready,action,record,wait}){
  await ready()
  await action('#go')
  await action('#go')
  await action('#plus')
  assert.equal(await page.evaluate(()=>window.audioProbe.created),0)
  const sample=async(on,label)=>{
    await page.waitForTimeout(400)
    record[label]=await page.evaluate(()=>window.audioProbe.sample())
    assert(record[label] && (on ? record[label].rms>1e-6 : record[label].rms<1e-7),label)
  }
  await action('#sound')
  await page.waitForFunction(()=>window.audioProbe.rejected===1)
  await wait('#sound[aria-pressed=false]')
  await sample(false,'afterDeniedResume')
  await action('#sound')
  await wait('#sound[aria-pressed=true]')
  await sample(true,'enabled')
  await action('#help')
  await sample(false,'paused')
  await action('#resume')
  await sample(true,'continued')
  await action('#sound')
  await wait('#sound[aria-pressed=false]')
  await action('#plus')
  await sample(false,'muted')
}
trials.push({name:'sound',file:true,flat:true,init:listen,run:sound})

async function loseGL(page){
  const last=await page.locator('#view').evaluate(canvas=>{
    const gl=canvas.getContext('webgl2')
    window.recovery=gl.getExtension('WEBGL_lose_context')
    if(!window.recovery) throw Error('WEBGL_lose_context unsupported')
    window.recovery.loseContext()
    return window.qa
  })
  await page.locator('#flat').waitFor()
  assert(await page.locator('#view').evaluate(c=>c.getContext('webgl2').isContextLost()))
  return last
}
async function restoreGL(page){
  await page.evaluate(()=>window.recovery.restoreContext())
  await page.locator('#flat').waitFor({state:'hidden',timeout:30000})
  assert.equal(await page.locator('#view').evaluate(c=>c.getContext('webgl2').isContextLost()),false)
}
async function restore(ctx,inside){
  const {page,record,wait}=ctx
  await loseGL(page)
  await wait(inside)
  record.duringLoss=await discoveries(page)
  const range=inside==='#lostRoll'?'#rollExtent':'#arc'
  const retained=await page.locator(range).inputValue()
  await page.locator(range).press('ArrowLeft')
  assert.equal(Number(await page.locator(range).inputValue()),Number(retained)-1)
  await key(page,'ArrowRight')
  await restoreGL(page)
  await wait(inside)
  await focused(page,range)
  record.onRestore=await discoveries(page)
}

async function readWebGL(page){
  const stats=await page.locator('#view').evaluate(async canvas=>{
    const gl=canvas.getContext('webgl2')
    window.dispatchEvent(new Event('resize'))
    await new Promise(requestAnimationFrame)
    const width=gl.drawingBufferWidth,height=gl.drawingBufferHeight
    const row=new Uint8Array(width*4)
    gl.readPixels(0,Math.floor(height/2),width,1,gl.RGBA,gl.UNSIGNED_BYTE,row)
    return {width,height,uniqueMidline:new Set(new Uint32Array(row.buffer)).size}
  })
  assert(stats.uniqueMidline>10,'Restored view lacks visible detail')
  return stats
}

async function compareRecovery(ctx){
  const {ready,action,page,record}=ctx
  await ready()
  await key(page,'g')
  assert(!await page.locator('#indirect').isChecked())
  await key(page,'g')
  assert(await page.locator('#indirect').isChecked())
  await action('#help')
  await action('#toRoll')
  await roll(ctx)
  await key(page,'Escape')
  await focused(page,'#help')
  await phase(page,'arrival')
  await action('#direct')
  await action('#go')
  await measure(ctx)
  await restore(ctx,'#comparison')
  await key(page,'Escape')
  await focused(page,'#dial')
  await key(page,'Escape')
  await phase(page,'table')
  record.restoredFrame=await readWebGL(page)
  await action('#discover')
  await focused(page,'#rollFirst')
  record.reopened=await discoveries(page)
  await action('#rollExit')
  await action('#back')
  await phase(page,'arrival')
  await discoveries(page)
}

async function rollRecovery(ctx){
  const {ready,action,page,record}=ctx
  await ready()
  assert(await page.locator('#reduce').isChecked())
  assert(await page.locator('#tour').isHidden())
  assert.equal(await page.locator('#go').innerText(),'Visit the table')
  await action('#go')
  await phase(page,'table')
  await action('#go')
  await measure(ctx)
  await action('#exit')
  await action('#discover')
  await roll(ctx)
  await restore(ctx,'#lostRoll')
  await key(page,'Escape')
  await focused(page,'#discover')
  await action('#go')
  await action('#compareBtn')
  await action('#inspect')
  record.reopened=await discoveries(page)
  await action('#exit')
  record.restoredFrame=await readWebGL(page)
  await action('#back')
  await phase(page,'arrival')
  assert.deepEqual(await mark(page,'motion'),[])
  await action('#help')
  await action('#restart')
  await action('#openRoll')
  record.reset=await discoveries(page,true)
}

trials.push(
  {name:'loss-compare',phone:true,run:compareRecovery},
  {name:'offline-loss-roll',file:true,reduced:true,run:rollRecovery},
)

async function tourRecovery({page,action,ready,record}){
  await ready()
  await action('#tour')
  await page.waitForFunction(()=>window.qa.z<2.9)
  const before=record.before=await loseGL(page)
  await phase(page,'explore','paused')
  const pause=page.locator('#pause')
  record.continueOffered=await pause.isVisible() && await pause.isEnabled()
  if(record.continueOffered) {
    await action('#pause')
    record.modeAfterContinue=await page.locator('#visit').getAttribute('data-mode')
    assert.notEqual(record.modeAfterContinue,'guided','Tour resumed invisibly during loss')
  }
  assert(await page.locator('#manual').isHidden() || await page.locator('#manual').isDisabled())
  await action('#help')
  assert(await page.locator('#toTable').isVisible())
  assert(await page.locator('#join').isHidden())
  await action('#resume')
  await phase(page,'explore','paused')
  await restoreGL(page)
  await page.waitForFunction(n=>window.qa.uploads>n,before.uploads)
  await phase(page,'explore','paused')
  const after=record.after=await page.evaluate(()=>window.qa)
  assert(Math.hypot(before.x-after.x,before.z-after.z)<.01,'Restoration moved the visitor')
  assert(Math.hypot(before.yaw-after.yaw,before.pitch-after.pitch)<Math.PI/360,'Restore changed the view')
  await action('#pause')
  await phase(page,'explore','guided')
  await page.waitForFunction(z=>window.qa.z<z-.04,after.z)
  await action('#manual')
  await phase(page,'explore')
}
trials.push({name:'loss-tour',file:true,init:observeCamera,run:tourRecovery})

// A pointer may open Controls while the active range retains editing focus.
// A keyboard visitor tabs to Controls, so the opener is the natural return.
async function controlsFocus({page,action,ready,wait,record}){
  await ready()
  await action('#go')
  await action('#go')
  const focus=()=>page.evaluate(()=>document.activeElement?.id)
  const modal=async()=>{
    await wait('#guide[open]')
    assert(await page.evaluate(()=>document.activeElement?.closest('#guide')!==null),'Missing modal focus')
  }
  await focused(page,'#dial')
  await action('#help')
  await modal()
  await key(page,'Escape')
  await wait('#guide','hidden')
  record.afterEscape=await focus()
  assert.equal(record.afterEscape,'dial')
  await key(page,'ArrowRight')
  assert.equal(await page.locator('#length').innerText(),'1.00')
  await page.locator('#dial').fill('31.6')
  await action('#compareBtn')
  await action('#inspect')
  await focused(page,'#arc')
  await action('#help')
  await modal()
  await action('#resume')
  await wait('#guide','hidden')
  record.afterResume=await focus()
  assert.equal(record.afterResume,'arc')
  await key(page,'ArrowRight')
  assert.equal(await page.locator('#arc').inputValue(),'5001')
  await tabTo(page,'#help')
  await key(page,'Enter')
  await modal()
  await key(page,'Escape')
  await wait('#guide','hidden')
  record.afterKeyboard=await focus()
  assert.equal(record.afterKeyboard,'help')
  await phase(page,'compare')
}
trials.push(
  {name:'modal',flat:true,run:controlsFocus},
  {name:'offline-modal',file:true,flat:true,phone:true,run:controlsFocus},
)

// Exercise browser pinch recognition with two actual contacts on the picture.
// This is distinct from the forced-scale check inside an already open panel.
function pinch(dial){
  return async({page,ready,action,record})=>{
    await ready()
    if(dial) {
      await action('#go')
      await action('#go')
      await phase(page,'measure')
    }
    const session=await page.context().newCDPSession(page)
    const y=dial?202:327
    const spread=g=>[{id:8,x:195-g,y},{id:19,x:195+g,y}]
    const send=(type,touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
    record.start=await page.evaluate(()=>visualViewport.scale)
    record.hit=await page.evaluate(y=>document.elementFromPoint(160,y)?.id,y)
    assert.equal(record.hit,'view')
    await send('touchStart',spread(35))
    for(const g of [48,67,86,101,120]) {
      await send('touchMove',spread(g))
      await page.evaluate(()=>new Promise(requestAnimationFrame))
    }
    await send('touchEnd',[])
    await page.waitForFunction(()=>visualViewport.scale>1.15)
    record.zoom=await page.evaluate(()=>visualViewport.scale)
    await phase(page,dial?'measure':'arrival')
    if(dial)assert.equal(await page.locator('#dial').inputValue(),'0')
  }
}
trials.push(
  {name:'pinch',phone:true,run:pinch(false)},
  {name:'pinch-dial',file:true,flat:true,phone:true,run:pinch(true)},
)

async function compactRoll({page,ready,record}){
  await ready()
  await tabTo(page,'#openRoll')
  await key(page,'Enter')
  await focused(page,'#rollFirst')
  await unobstructed(page,'#rollFirst')
  record.focus=await page.locator('#rollFirst').boundingBox()
  await key(page,'Enter')
  await key(page,'Tab')
  await focused(page,'#rollExtent')
  await key(page,'End')
  await unobstructed(page,'#rollExtent')
  assert.match(await page.locator('#rollLesson').innerText(),/375 lines/)
  await key(page,'Escape')
  await focused(page,'#openRoll')
}
trials.push({name:'short-roll',flat:true,viewport:{width:480,height:320},run:compactRoll})

async function citations({page,ready,action,record}){
  await ready()
  await action('#go')
  assert.match(await page.getAttribute('#view','aria-label'),/measure the shadow/)
  await action('#go')
  await page.locator('#dial').fill('31.6')
  await action('#compareBtn')
  await action('#inspect')
  const query=async(q,expected)=>{
    const question=page.locator('#question')
    await question.fill(q)
    await question.press('Enter')
    await focused(page,'#question')
    const reply=await page.locator('#reply').innerText()
    assert.match(reply,expected)
    await unobstructed(page,'#reply')
    return reply
  }
  record.answers=[await query('km',/disputed/)]
  const top=await page.locator('#sources a').first().boundingBox()
  const pane=await page.locator('#comparison').boundingBox()
  record.firstSourceInset=top.y-pane.y
  assert(top.y>=pane.y&&top.y+top.height<=pane.y+pane.height)
  await unobstructed(page,'#sources a:first-child')
  record.answers.push(await query('What survives of the book of Eratosthenes?',/Eratosthenes.*treatise.*lost/))
  record.answers.push(await query('Who wrote the lost papyrus?',/Chaerephon.*375/))
  await key(page,'Escape')
  await key(page,'Escape')
  await action('#back')
  assert.equal(await page.locator('#status').textContent(),'')
}
trials.push({name:'witnesses',flat:true,file:true,viewport:{width:1344,height:840},run:citations})
