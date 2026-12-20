import { guardRange } from './range'
import './style.css'
import { prepareSurfaces } from './baked-surfaces'
import { prepareDaylight } from './daylight'
import { illustrate, scaleDrag, rulePoint, gapPixels } from './illustration'
import { createRoll } from './lost'
import { createControls } from './controls'
import { createSound } from './sound'
import { createCaptions } from './captions'
import { createStage, type Reach } from './stage'
import { createVisit, idle, portrait } from './simulation'
import { hall, type Ear, type SoundFrame } from './world'
import { TARGET, survey } from './evidence'
import { catalogue, el } from './catalogue'

performance.mark('alex:module')
const canvas=el<HTMLCanvasElement>('view')
const visit=el('visit')
const illustration=el<HTMLCanvasElement>('flatDial')
const controls=el<HTMLDialogElement>('guide')
const study=el<HTMLDialogElement>('study')
const dial=el<HTMLInputElement>('dial')
guardRange(dial)
const reduce=el<HTMLInputElement>('reduce')
const indirect=el<HTMLInputElement>('indirect')
const captionToggle=el<HTMLInputElement>('captionToggle')
const captions=createCaptions(el('caption'))
const trial=el<HTMLInputElement>('arc')
const compareBtn=el<HTMLButtonElement>('compareBtn')
const {reset:startCatalogue,moveRim}=catalogue()
const preference=matchMedia('(prefers-reduced-motion: reduce)')
const aspect=()=>portrait(canvas.clientWidth||1,canvas.clientHeight||1)
const sim=createVisit(aspect(),preference.matches)
const {v}=sim
const sound=createSound(enabled=>{
  el('sound').setAttribute('aria-pressed',String(enabled))
  el('sound').querySelector('span')!.textContent=enabled?'Sound on':'Sound off'
})
let stage:ReturnType<typeof createStage>|undefined
let gl:WebGL2RenderingContext|null=null
let lost=false, dirty=true, cut=true, lastDraw=-1, animateUntil=0, previous=0
let target:Reach=null, nextCheck=0, nextIdle=0
const inspections:{origin:HTMLElement; saved:ReturnType<typeof sim.inspect>}[]=[]
let priorFocus:HTMLElement=canvas
let pointerFocus:HTMLElement|undefined
let firstMotion=false, opening=false, cueEnd=0, tipShown=false, probe=0
let hasToured=false
let walkingHint:'door'|'sea'|null=null
let ear:Ear={...v.pose,y:hall.eye}
const live=()=>!!stage&&!lost
const near=()=>v.phase==='measure'||v.phase==='compare'
const stationary=()=>!live()||v.reduced
const canWalk=()=>!v.shelf&&!near()&&!controls.open&&!study.open&&live()&&!!el('loading').hidden
const focusView=()=>canvas.focus({preventScroll:true})
const clamp=(n:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,n))
const roll=createRoll(visit,leaveInspection,sound.rub)
// A slow animation clock alone can be harmless. Only rest the canvas
// after an idle submission has kept the UI thread busy for another
// 200 ms. Without that evidence the normal frame schedule stays intact.
let idleDraw=-Infinity, blockedUntil=0
if(window.PerformanceObserver?.supportedEntryTypes?.includes('longtask')){
  new PerformanceObserver(list=>{
    for(const task of list.getEntries()){
      const end=task.startTime+task.duration
      if(task.startTime<=idleDraw&&end-idleDraw>=200)blockedUntil=end+1250
    }
  }).observe({entryTypes:['longtask']})
}
// Give queued input a brief turn after a stall, at most twice a second.
// Starting a walk, interacting or opening the menu wakes the next frame.
const afterIdle=new MessageChannel()
let idleAt:number|undefined, idleTimer:number|undefined, lastBreak=-Infinity
function resumeIdle(){
  if(idleAt===undefined)return
  clearTimeout(idleTimer)
  idleTimer=idleAt=undefined
  requestAnimationFrame(tick)
}
afterIdle.port1.onmessage=({data})=>{
  if(idleAt===undefined||data!==idleAt)return
  const now=performance.now()
  if(now-idleAt<200||now-lastBreak<500)return resumeIdle()
  lastBreak=now
  idleTimer=window.setTimeout(resumeIdle,8)
}
function redraw(snap=false){
  resumeIdle()
  dirty=true
  cut||=snap
  if(snap)nextCheck=0
}
function note(message:string){el('status').textContent=message}
function focus(target:HTMLElement) {
  if(target.getClientRects().length&&!target.closest('[hidden],[inert]')) target.focus({preventScroll:true})
  else focusView()
}
function dismissCue() {
  cueEnd=0
  walkingHint=null
  el('cue').hidden=true
  el('closer').textContent=''
}
function cue(message:string) {
  el('closer').textContent=message
  el('cue').hidden=false
  cueEnd=v.time+3.5
  note(message)
}
function bearings() {
  // Turning in the entrance faces the wall. Wait until the first bay
  // is open, and only say left if the visitor is still facing up the hall.
  if(walkingHint==='door'&&v.pose.z< -3.6) {
    if(Math.cos(v.pose.yaw)<.7)return dismissCue()
    walkingHint='sea'
    cue(matchMedia('(any-pointer:coarse)').matches?'Drag left to see the harbour.':
      'Drag left or press ← to see the harbour.')
  }
  if(walkingHint==='sea'&&(v.pose.z> -3||Math.cos(v.pose.yaw)<.7))return dismissCue()
  if(cueEnd&&v.time>=cueEnd) {
    if(walkingHint!=='door')return dismissCue()
    // A visitor can stop at the door to listen first.
    el('cue').hidden=true
    cueEnd=0
  }
}
function contextAction() {
  const table=v.phase==='table'
  const door=v.phase==='arrival'
  const free=v.phase==='explore'
  el('go').hidden=!door&&!table&&!(free&&(target==='table'||!live()))
  el('go').textContent=door||free&&!live()?(stationary()?'Visit the table':'Enter the library'):'Measure the shadow'
  el('discover').hidden=!(free&&target==='tag'||table)
  el('discover').textContent=table?'Explore the lost catalogue':'Read tags by the lamp'
  if(target) dismissCue()
}
function hud() {
  const door=v.phase==='arrival'
  const table=v.phase==='table'
  const moving=v.phase==='explore'
  const touring=v.mode!=='free'&&moving&&!v.shelf&&live()
  const paused=v.mode==='paused'
  if(!moving||v.shelf||touring) dismissCue()
  if(!moving||v.shelf) {target=null;note('')}
  visit.dataset.phase=v.phase
  visit.dataset.mode=v.mode
  el('intro').hidden=!door
  el('approach').hidden=near()
  el('tour').hidden=!door||stationary()
  el('direct').hidden=!door||stationary()
  el('back').hidden=!table
  el('landing').hidden=!table
  el('stick').hidden=!moving||!live()||v.shelf
  el('tourBar').hidden=!touring
  el('pause').querySelector('span')!.textContent=paused?'Continue':'Pause'
  el('pause').querySelector('path')!.setAttribute('d',paused?'M8 5l10 7-10 7Z':'M8 6v12M16 6v12')
  el('measure').hidden=v.phase!=='measure'
  el('comparison').hidden=el('inspect').hidden=v.phase!=='compare'
  el('openRoll').hidden=near()
  el('location').textContent=near()?'The solar dial':table?'Meridian table':'Meridian Hall'
  el('progress').style.width=(touring?v.progress*100:0)+'%'
  contextAction()
  canvas.setAttribute('aria-label',v.phase==='measure'?'Drag the marker to the shadow tip or tap the scale':
    near()?'Two engraved measurements of Earth':table?'Meridian table. Press Enter to measure the shadow.':!live()?'Illustrated library visit':
    touring?'Guided walk. Press Space to pause or continue. Move or turn to explore.':
    door&&stationary()?'Meridian Hall. Press Enter to visit the table. Escape for controls.':
    'Meridian Hall. Walk with W A S D or up and down arrows. Turn with left and right arrows. Drag to look. Escape for controls.')
}
function enter() {
  const fresh=v.phase==='arrival'
  sim.explore()
  if(fresh) { opening=true; performance.mark('alex:enter') }
  if(fresh&&!tipShown) {
    tipShown=true
    walkingHint='door'
    cueEnd=v.time+7
    el('cue').hidden=false
    note('Use W A S D, arrow keys or the touch circle. Walk straight to the columns. Drag where you want to look.')
  }
  hud()
  redraw()
}
function engage() {
  resumeIdle()
  if(v.mode!=='free'||v.phase!=='explore') enter()
}
function join() {
  if(stationary())return table()
  inputs.clear()
  opening=true
  sim.join(aspect())
  hasToured=true
  performance.mark('alex:enter',{detail:'guided'})
  focusView()
  hud()
  note('Guided walk. Move or turn to explore here.')
  redraw()
}
function pause() {
  if(!live())return
  inputs.clear()
  sim.pause(v.mode==='guided')
  hud()
  focusView()
  redraw(v.mode==='paused')
}
function home(restart:boolean) {
  inputs.clear()
  inspections.length=0
  captions.clear()
  sim.home(aspect(),restart)
  if(restart) {
    hasToured=false
    tipShown=false
    firstMotion=false
    probe=animateUntil=0
    lastDraw=-1
    startCatalogue(true)
    roll.reset()
    measure(0,false)
    el<HTMLDetailsElement>('about').open=false
  }
  hud()
  redraw(true)
  focusView()
}
function table() {
  inputs.clear()
  inspections.length=0
  opening=true
  sim.direct()
  hud()
  note('At the meridian table. Measure the shadow when you are ready.')
  redraw(true)
  focusView()
}
function inspect(from:HTMLElement) {
  inputs.clear()
  inspections.push({origin:from,saved:sim.inspect()})
  target=null
  dismissCue()
  redraw(true)
}
function shelf(from:HTMLElement) {
  inspect(from)
  v.shelf=true
  hud()
  roll.open()
}
function showMeasurement(from?:HTMLElement) {
  if(from) inspect(from)
  v.phase='measure'
  hud()
  el('measure').scrollTop=0
  dial.focus({preventScroll:true})
  redraw(true)
}
function leaveInspection(){
  inputs.clear()
  const entry=inspections.pop()
  if(!entry)return
  const {origin,saved}=entry
  sim.restore(saved)
  v.shelf=false
  if(!live()&&v.phase==='explore'&&!lost)sim.direct()
  if(v.phase==='explore'&&origin===el('go'))target='table'
  if(v.phase==='explore'&&origin===el('discover'))target='tag'
  hud()
  focus(origin)
  redraw(true)
}
function measure(raw:number,audible=true) {
  const prior=v.mm
  const mm=clamp(raw,0,60)
  const aligned=Math.abs(mm-TARGET)<.95
  v.mm=aligned?TARGET:mm
  dial.value=String(v.mm)
  const length=v.mm.toFixed(2)
  el('length').textContent=length
  const degrees=survey(v.mm).angle
  el('degrees').textContent=degrees.toFixed(2)+'°'
  dial.setAttribute('aria-valuetext',length+' millimetres, '+degrees.toFixed(2)+' degrees')
  const hint=aligned?'Aligned · One fiftieth of a turn':v.mm===0?'Move right to find the shadow tip':
    v.mm<TARGET?'Move right · The shadow extends farther':'Move left · You passed the tip'
  if(el('hint').textContent!==hint) el('hint').textContent=hint
  compareBtn.disabled=!aligned
  if(audible&&prior!==v.mm) aligned?sound.chime():sound.dial()
  redraw()
}
function setFromInput(value:number) {
  probe=clamp(value,0,60)
  measure(probe)
}
function compare() {
  if(v.mm!==TARGET)return
  inputs.clear()
  v.phase='compare'
  // The scrolling comparison must be visible before we reset its reading position.
  hud()
  startCatalogue()
  el('topics').querySelector('button')!.focus({preventScroll:true})
  animateUntil=v.time+1.8
  redraw(true)
}

function action(from:HTMLElement=canvas) {
  if(controls.open||v.shelf||study.open||v.phase==='compare')return
  if(v.phase==='arrival'||v.phase==='explore'&&!live()) {
    if(stationary())return table()
    enter()
    focusView()
  } else if(v.phase==='measure') compare()
  else if(v.phase==='table'||target==='table') showMeasurement(from)
  else if(target==='tag') shelf(from)
  else if(v.mode!=='free') pause()
  else if(v.phase==='explore') {
    const b=canvas.getBoundingClientRect()
    let observed=false
    stage?.pick(b.x+b.width*.5,b.y+b.height*.5,undefined,line=>{
      dismissCue()
      cue(line)
      observed=true
    })
    if(!observed)openControls()
  }
}
function escape() {
  pointerFocus=undefined
  if(v.shelf) return roll.close()
  if(controls.open) return closeControls()
  if(v.phase==='compare')return showMeasurement()
  if(v.phase==='measure')return leaveInspection()
  if(v.mode==='guided')return pause()
  openControls()
}
function tap(x:number,y:number) {
  if(!canWalk()) return
  dismissCue()
  const pick=stage?.pick(x,y,which=>{
    if(v.phase!=='explore'||v.mode!=='free')return
    cue(which==='table'?'Walk closer to the bronze':'Walk closer to the tags')
  },v.phase==='explore'&&v.mode==='free'&&!target?cue:undefined)
  if(pick==='tag')shelf(canvas)
  else if(pick==='table')showMeasurement(canvas)
  else if(v.phase==='arrival')action()
}

const inputs=createControls(canvas,{
  canWalk,engage,tap,escape,
  action:key=>{
    if(key===' '&&v.mode!=='free'&&canWalk()) pause()
    else action()
  },
  stop:sim.brake,
  level:()=>{v.pose.pitch=0;redraw()},
  look:(x,y)=>{sim.look(x,y);redraw()},
  canScrub:()=>!v.shelf&&near()&&!controls.open&&!study.open,
  placeOnTap:(x,y)=>{
    // Input can beat the first draw after an inspection cut or resize.
    // Use the new lens for both placement and dragging, even on a slow frame.
    if(cut&&live())stage!.compose(v)
    if(v.phase!=='measure')return
    const {mm,offset}=live()?stage!.rulePoint(x,y):rulePoint(illustration,x,y)
    // Include the numerals above the ticks and the shadow just below.
    if(mm>=-1&&mm<=61&&offset>=-15&&offset<=3)return ()=>{
      setFromInput(mm)
      dial.focus({preventScroll:true})
    }
  },
  scrub:(dx,first)=>{
    if(v.phase==='compare')moveRim(dx,live()?stage!.gapPixels():gapPixels(illustration),first)
    else setFromInput(probe+(live()?stage!.dragLength(dx):scaleDrag(illustration,dx)))
  },
})
el('go').onclick=()=>action(el('go'))
el('tour').onclick=join
el('pause').onclick=pause
el('manual').onclick=()=>{inputs.clear();enter();focusView()}
el('dismiss').onclick=()=>{dismissCue();focusView()}
el('direct').onclick=table
el('back').onclick=()=>home(false)
for(const id of ['openRoll','discover'])el(id).onclick=()=>shelf(el(id))
el('leave').onclick=leaveInspection
el('exit').onclick=leaveInspection
el('again').onclick=()=>{setFromInput(0);showMeasurement()}
el('reset').onclick=()=>{setFromInput(0);dial.focus({preventScroll:true})}
el('minus').onclick=()=>setFromInput(v.mm-1)
el('plus').onclick=()=>setFromInput(v.mm+1)
compareBtn.onclick=compare
dial.oninput=()=>setFromInput(dial.valueAsNumber)
dial.onkeydown=e=>{
  if(e.key==='Enter'&&!compareBtn.disabled){e.preventDefault();compare()}
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
    e.preventDefault()
    setFromInput(v.mm+(['ArrowRight','ArrowUp'].includes(e.key)?1:-1))
  }
}
trial.addEventListener('input',()=>{v.trial=trial.valueAsNumber;redraw()})

function menuState() {
  el('join').hidden=near()||stationary()||v.mode!=='free'
  el('join').textContent=v.phase==='table'?'Guided walk from entrance':hasToured&&v.phase==='explore'?'Rejoin guided walk':'Guided walk'
  el('freeButton').hidden=!live()||near()||v.mode==='free'&&v.phase==='explore'
  el('freeButton').textContent=v.phase==='arrival'?'Explore on foot':'Explore here'
  el('toTable').hidden=near()||v.phase==='table'
  el('captionLabel').hidden=el('walkHelp').hidden=el('keys').hidden=el('dragHelp').hidden=el('touchHelp').hidden=!live()
}
function openControls() {
  resumeIdle()
  inputs.clear()
  sim.brake()
  dismissCue()
  priorFocus=pointerFocus??document.activeElement as HTMLElement
  pointerFocus=undefined
  menuState()
  controls.showModal()
  controls.scrollTop=0
  sound.pause(true)
}
function closeControls() {
  controls.close()
  if(near()||priorFocus===el('help')&&v.phase==='arrival')focus(priorFocus)
  else focusView()
  previous=0
}
el('help').onpointerdown=()=>{
  const current=document.activeElement
  pointerFocus=near()&&current instanceof HTMLInputElement?current:undefined
}
el('help').onpointercancel=()=>{pointerFocus=undefined}
el('help').onclick=e=>{if(!e.detail)pointerFocus=undefined;openControls()}
el('resume').onclick=el('closeMenu').onclick=closeControls
el('restart').onclick=()=>{controls.close();home(true)}
el('toTable').onclick=()=>{controls.close();table()}
el('join').onclick=()=>{
  controls.close()
  if(v.phase==='table')home(false)
  join()
}
el('freeButton').onclick=()=>{controls.close();enter();focusView()}
el('toRoll').onclick=()=>{controls.close();shelf(near()?priorFocus:el('help'))}
controls.addEventListener('close',()=>{previous=0;redraw()})
reduce.checked=v.reduced
function reduced(value:boolean) {
  inputs.clear()
  reduce.checked=v.reduced=value
  if(v.reduced)sim.endTour()
  sim.brake()
  menuState()
  hud()
  redraw(true)
}
reduce.onchange=()=>reduced(reduce.checked)
preference.onchange=e=>{if(live())reduced(e.matches)}
indirect.onchange=()=>{v.bounce=indirect.checked;redraw()}
window.addEventListener('keydown',e=>{
  if(!e.defaultPrevented&&e.key.toLowerCase()==='g'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&
    (e.target===document.body||e.target===canvas)&&canWalk())indirect.click()
})
el('sound').onclick=async()=>{
  const expected=el('sound').getAttribute('aria-pressed')!=='true'
  const enabled=await sound.toggle()
  if(expected&&!enabled)note('Sound unavailable. Select Sound to retry.')
  if(canWalk()) focusView()
}
el('full').hidden=!document.fullscreenEnabled
el('full').onclick=async()=>{
  try {
    if(document.fullscreenElement)await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
    if(canWalk())focusView()
  }catch{el('full').hidden=true}
}
document.onfullscreenchange=()=>el('full').setAttribute('aria-label',document.fullscreenElement?'Exit full screen':'Full screen')
document.getElementById('rays')!.innerHTML=Array.from({length:17},(_,i)=>'<path d="M0 -8V-'+(i%2?13:17)+'" transform="rotate('+(i-8)*10+',0,3)"/>').join('')

function fallback() {
  inputs.clear()
  sim.pause(true)
  target=null
  visit.classList.add('flat')
  el('flat').hidden=false
  const picture=el<HTMLImageElement>('loading').querySelector('img')!
  if(picture.naturalWidth)el('flatSky').style.backgroundImage='url("'+picture.currentSrc+'")'
  redraw(true)
  reduce.disabled=indirect.disabled=true
  reduce.checked=true
  if(!stage)v.reduced=true
  if(controls.open)menuState()
  hud()
}
canvas.addEventListener('webglcontextlost',e=>{
  e.preventDefault()
  lost=true
  fallback()
  note('Graphics interrupted. You can still read the catalogue and measure the shadow.')
})
canvas.addEventListener('webglcontextrestored',()=>{
  if(!stage)return
  // Three restores resources after context loss. Let it finish first.
  queueMicrotask(()=>{
    inputs.clear() // A held contact on the illustration no longer points at the same mark.
    lost=false
    visit.classList.remove('flat')
    el('flat').hidden=true
    reduce.disabled=indirect.disabled=false
    reduce.checked=v.reduced
    stage?.resize()
    if(controls.open)menuState()
    hud()
    redraw(true)
    note('The hall is visible again.')
  })
})
window.addEventListener('resize',()=>{
  stage?.resize()
  sim.faceDoor(aspect())
  redraw(true)
})
// A second window can take focus without hiding the page. Keep the
// visitor at the last submitted eye until they explicitly continue.
window.addEventListener('blur',()=>{
  if(v.mode==='guided'){
    sim.pause(true)
    sound.pause(true)
    hud()
    redraw(true)
    note('Guided walk paused. Choose Continue to resume.')
  }
})
document.addEventListener('visibilitychange',()=>{
  previous=0
  if(document.hidden) {
    inputs.clear()
    sim.brake()
  } else redraw(true)
})

function ready() {
  if(el('loading').hidden)return
  canvas.tabIndex=0
  el('loading').hidden=true
  visit.dispatchEvent(new Event('alex:ready'))
  performance.mark(live()?'alex:interactive':'alex:illustrated')
  if(v.phase!=='arrival'&&!study.open)focusView()
  requestAnimationFrame(()=>performance.mark('alex:next'))
}
let submitted=false,spare=0
function tick(now:number) {
  let yieldIdle=false
  // Context loss is immediate. Delivery of the DOM event may wait behind
  // a pending frame, which would otherwise move the tour without a picture.
  if(stage&&!lost&&gl?.isContextLost()){
    lost=true
    fallback()
  }
  const suspended=document.hidden||controls.open||study.open||lost&&!near()&&!v.shelf||
    v.mode==='paused'&&!near()&&!v.shelf
  // A button or key can arrive at the very end of a slow doorway frame.
  // Never charge the reader or the visitor for time before that gesture.
  // A quiet display tick can advance her stride without submitting a
  // picture. Count that time against the next frame's stall allowance.
  const unseen=lastDraw>=0&&live()&&v.readerTime>0&&!v.reduced&&!near()&&!cut?
    clamp(v.time-lastDraw,0,.4):0
  const limit=Math.min(opening?1/60:.4,.4-unseen)
  const dt=previous&&!suspended?clamp((now-previous)/1000,0,limit):0
  opening=false
  previous=suspended?0:now
  sound.pause(suspended)
  if(!document.hidden) {
    const accepting=canWalk()
    const input=accepting?inputs.sample(dt,now):idle
    const phase=v.phase
    const {travel,contacts}=sim.advance(dt,input,aspect(),accepting?inputs.idleLead:0)
    if(inputs.tappedWalk)sim.brake()
    if(phase!==v.phase) {
      inputs.clear()
      hud()
      note('At the meridian table. Measure the shadow when you are ready.')
      redraw()
    }
    if(v.shelf) roll.advance(dt)
    if(cueEnd||walkingHint)bearings()
    if(v.mode==='guided') el('progress').style.width=(v.progress*100)+'%'
    const control=!suspended&&(travel>0||input.turn||input.tilt||v.mode==='guided')
    // Sample idle motion on the closest display tick. Keep fractional
    // overshoot but discard missed frames after a stall or an interaction.
    const interval=v.shelf?1/10:1/30
    // When the previous frame took over 83 ms, leave the compositor
    // a short interval for input before the next automatic redraw.
    // Walking, looking, the guide and deliberate changes always draw.
    if(submitted&&dt>1/12)spare=now+dt*(v.phase==='explore'&&!v.shelf?100:250)
    submitted=false
    // Bypass that extra wait for contacts and after using half
    // the stall allowance since the last visible pose.
    const due=v.entered&&(contacts.length>0||v.time-lastDraw>=.2)
    const animate=(due||now>=spare)&&!v.reduced&&!suspended&&(
      v.time<animateUntil||!near()&&v.time+Math.min(.008,dt*.5)>=nextIdle)
    if(stage&&live()&&(dirty||control||animate||stage.needsStill(v.time))) {
      const idleFrame=animate&&!control&&!dirty&&!near()&&v.entered
      // An idle draw can span several animation ticks while the reader
      // yields. Moving cameras still use the latest tick for resolution.
      const elapsed=idleFrame?clamp(v.time-lastDraw,0,.4):dt
      ear=stage.render(v,elapsed,cut)
      yieldIdle=idleFrame&&v.phase==='explore'&&!v.shelf&&elapsed>=.2&&
        !inputs.inUse&&!input.forward&&!input.right
      nextIdle=!v.entered?Math.max(1.25,v.time+.33):
        (idleFrame&&Math.abs(v.time-nextIdle)<interval*.5?nextIdle:v.time)+interval
      if(lastDraw===-1) performance.mark('alex:draw')
      if(!firstMotion&&travel>0) {
        firstMotion=true
        performance.mark('alex:motion')
      }
      if(v.phase==='explore'&&!v.shelf&&(v.reduced||v.time>=nextCheck)) {
        const current=stage.reach()
        if(target!==current){
          target=current
          contextAction()
          note(!target?'':target==='table'?'Measure the shadow. Press E to inspect.':'Catalogue tags. Press E to read.')
        }
        nextCheck=v.time+.10
      }
      lastDraw=v.time
      submitted=true
      dirty=cut=false
    } else if(!live()) {
      ear={...v.pose,y:hall.eye}
      if(dirty&&(near()||v.phase==='table')) {
        illustrate(illustration,v.phase==='measure',v.phase==='compare',v.mm,v.trial)
        dirty=false
      }
    }
    const frame:SoundFrame={time:v.time,dt,ear,contacts,still:v.reduced,close:near()||v.shelf}
    if(!suspended)sound.update(frame)
    if(captionToggle.checked&&!suspended&&!frame.close&&live()&&v.entered)captions.update(frame)
    else captions.clear()
    ready()
  }
  if(yieldIdle){
    idleDraw=performance.now()
    if(idleDraw<blockedUntil){
      idleAt=idleDraw
      afterIdle.port2.postMessage(idleAt)
      return
    }
  }
  requestAnimationFrame(tick)
}

// Decode both maps alongside the browser's first pass over the shell.
const maps=Promise.all([prepareDaylight(),prepareSurfaces()])
async function start() {
  try {
    gl=canvas.getContext('webgl2',{antialias:devicePixelRatio<1.5,powerPreference:'high-performance'})
    if(gl){
      await maps
      stage=createStage(canvas,undefined,undefined,visit.dataset.intent==='direct'?undefined:v,inputs)
    }
    if(!stage)fallback()
    performance.mark('alex:constructed')
    measure(0,false)
    hud()
    const chosen=visit.dataset.intent
    if(chosen==='direct')table()
    else if(chosen==='tour')join()
    else if(chosen==='go')action()
    tick(performance.now())
  }catch(error) {
    console.error(error)
    stage=undefined
    fallback()
    if(visit.dataset.intent&&v.phase==='arrival')table()
    ready()
    requestAnimationFrame(tick)
  }
}
// On the Web the opening plate arrives separately. Give it a frame to paint
// before starting WebGL. The standalone page already contains the plate.
if(import.meta.env.MODE==='inline') requestAnimationFrame(start)
else requestAnimationFrame(()=>requestAnimationFrame(start))
