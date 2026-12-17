import './style.css'
import { readerTiming } from './gait'
import { prepareSurfaces } from './baked-surfaces'
import { prepareDaylight } from './daylight'
import { createRoll } from './lost'
import { createControls } from './controls'
import { createSound } from './sound'
import { createStage, type View } from './stage'
import { hall, type Phase } from './world'
import { TARGET, survey } from './evidence'
import { catalogue, el } from './catalogue'

performance.mark('alex:module')
const canvas=el<HTMLCanvasElement>('view')
const guide=el<HTMLDialogElement>('guide')
const dial=el<HTMLInputElement>('dial')
const reduce=el<HTMLInputElement>('reduce')
const compareBtn=el<HTMLButtonElement>('compareBtn')
const visit=el('visit')
const startCatalogue=catalogue()
const sound=createSound()
const preference=matchMedia('(prefers-reduced-motion: reduce)')
const v:View={phase:'arrival',bounce:true,trial:5000,shelf:false,distance:0,mm:0,yaw:0,pitch:0,reduced:preference.matches,time:0,readerTime:0}
const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v))
let direction=0, leftDoor=false, dirty=true, cut=true
let stage:ReturnType<typeof createStage>|undefined
let animation=0
const near=()=>v.phase==='compare'||v.phase==='measure'
const canWalk=()=>!v.shelf&&!near()&&!guide.open&&!el<HTMLDialogElement>('study').open
const still=()=>!stage||v.reduced
const focusView=()=>canvas.focus({preventScroll:true})
const discovery=el('discover')
const indirect=el<HTMLInputElement>('indirect')
const trial=el<HTMLInputElement>('arc')
trial.addEventListener('input',()=>{v.trial=trial.valueAsNumber;redraw()})
indirect.onchange=()=>{v.bounce=indirect.checked;redraw()}
window.addEventListener('keydown',e=>{
  if(e.key.toLowerCase()==='g'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&
      !v.shelf&&!guide.open&&!near()&&!el('study').matches('[open]')&&!(e.target instanceof HTMLInputElement)){
    indirect.click()
  }
})
function locate(){
  discovery.hidden=near()||v.phase==='arrival'||(v.phase!=='table'&&(v.distance<10.75||v.distance>17.7))
}
let origin:HTMLElement
const roll=createRoll(visit,()=>{
  v.shelf=false
  redraw(v.reduced)
  hud()
  if(origin&&!origin.hidden)origin.focus({preventScroll:true})
  else focusView()
},sound.rub)
function shelf(from:HTMLElement){
  origin=from
  stop()
  v.shelf=true
  redraw(v.reduced)
  roll.open()
}
discovery.onclick=()=>shelf(discovery)
el('toRoll').onclick=()=>{ guide.close();shelf(el('help')) }


function redraw(snap=false) {
  dirty=true
  cut ||= snap
  animation=v.time+.95
}
function orient(){
  v.yaw=v.pitch=0
  redraw()
  hud()
}
function hud(){
  locate()
  const atTable=v.phase==='table'
  const walking=direction!==0
  const atDoor=v.phase==='arrival'
  const flat=!stage
  visit.dataset.phase=v.phase
  el('approach').hidden=near()
  el('intro').hidden=!atDoor
  el('go').classList.toggle('walking',walking)
  el('landing').hidden=!atTable
  el('go').textContent=atTable?'Measure the shadow':walking?'Stop walking':atDoor ?
    still()?'Visit the table':'Enter the library':'Continue walking'
  el('direct').hidden=atTable||still()&&atDoor
  el('back').hidden=atDoor||walking||v.distance===0
  el('back').textContent=still()?'Return to entrance':'Walk back'
  el('centre').hidden=flat||!v.yaw&&!v.pitch
  el('measure').hidden=v.phase!=='measure'
  el('comparison').hidden=el('inspect').hidden=v.phase!=='compare'
  el('location').textContent=near()?'The solar dial':atTable?'Meridian table':'Meridian Hall'
  canvas.setAttribute('aria-label', v.phase==='measure'?'Drag to adjust the marker':near()?'Two engraved measurements of Earth':'Meridian Hall. Tap to walk or stop. Drag to look around.')
  el('progress').style.width=(100*v.distance/hall.length)+'%'
}
function phase(next:Phase){
  v.phase=next
  if (next==='compare') startCatalogue()
  hud()
  redraw()
}
function stop(){
  direction=0
  if(!near()){
    if(v.distance===0) v.phase='arrival'
    else if(v.distance===hall.length) v.phase='table'
  }
  hud()
}
function walk(dir:number){
  if(!canWalk()||!stage) return
  if(!dir){stop();return}
  if(dir<0&&v.distance<=0||dir>0&&v.distance>=hall.length) return
  leftDoor=true
  direction=dir
  phase(dir>0?'approach':'return')
}
function home(restart=true){
  direction=0
  v.distance=0
  if(restart){
    v.readerTime=0
    leftDoor=false
    probe=0
    v.trial=5000
    startCatalogue(true)
    roll.reset()
    measure(0,false)
  }
  orient()
  phase('arrival')
  redraw(true)
  focusView()
}
function table(){
  direction=0
  v.distance=hall.length
  leftDoor=true
  // The stationary route cuts directly to the far end without a fly-through.
  v.readerTime=Math.max(readerTiming.settled,v.readerTime)
  orient()
  phase('table')
  redraw(true)
  focusView()
}
function showMeasurement(){
  stop()
  orient()
  phase('measure')
  el('measure').scrollTop=0
  dial.focus({preventScroll:true})
}
function measure(raw:number,audible=true){
  const previous=v.mm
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
  document.getElementById('pointer')!.setAttribute('transform','translate('+v.mm+' 0)')
  if(audible&&previous!==v.mm) aligned?sound.chime():sound.dial()
  redraw()
}
let probe=0
function setFromInput(value:number){
  probe=clamp(value,0,60)
  measure(probe)
}
function compare(){
  if(v.mm!==TARGET)return
  phase('compare')
  el('topics').querySelector('button')!.focus({preventScroll:true})
  animation=v.time+1.8
}
function action(){
  if(guide.open||v.shelf) return
  if(v.phase==='table') return showMeasurement()
  if(v.phase==='measure') return compare()
  if(near())return
  if(still()&&v.phase==='arrival')return table()
  if(direction)stop()
  else walk(1)
}
function escape(){
  if(v.shelf){roll.close();return}
  if(guide.open) {guide.close();return}
  if(v.phase==='compare')showMeasurement()
  else if(v.phase==='measure')table()
  else {stop();orient();focusView()}
}
function look(x:number,y:number){
  if(!canWalk()) return
  v.yaw=(v.yaw+x)%(Math.PI*2)
  v.pitch=clamp(v.pitch+y,-1.14,1.24)
  hud()
  redraw()
}

const inputs=createControls(canvas,{
  canWalk:()=>canWalk()&&!!stage,
  move:walk,look,action,escape,stop,
  toggleWalk:(x,y)=>{
    if(!discovery.hidden&&stage?.pickShelf(x,y))shelf(discovery)
    else action()
  },
  canScrub:()=>!v.shelf&&v.phase==='measure'&&!guide.open,
  scrub:(dx)=>setFromInput(probe+(stage?.dragLength(dx)??0))
})
el('go').onclick=()=>{focusView();action()}
el('direct').onclick=table
el('centre').onclick=()=>{orient();focusView()}
el('back').onclick=()=>{if(still())home(false);else {focusView();orient();walk(-1)}}
el('leave').onclick=table
el('exit').onclick=table
el('again').onclick=()=>{setFromInput(0);showMeasurement()}
el('reset').onclick=()=>{setFromInput(0);dial.focus({preventScroll:true})}
el('minus').onclick=()=>setFromInput(v.mm-1)
el('plus').onclick=()=>setFromInput(v.mm+1)
compareBtn.onclick=compare
dial.oninput=()=>setFromInput(dial.valueAsNumber)
dial.onkeydown=e=>{
  if(e.key==='Enter'&&!compareBtn.disabled){e.preventDefault();compare()}
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'||e.key==='ArrowUp'||e.key==='ArrowDown'){
    e.preventDefault()
    setFromInput(v.mm+(['ArrowRight','ArrowUp'].includes(e.key)?1:-1))
  }
}
el('help').onclick=()=>{stop();guide.showModal()}
el('resume').onclick=()=>guide.close()
el('restart').onclick=()=>{guide.close();home()}
guide.onclose=()=>{ if(!near()&&!v.shelf)focusView() }
reduce.checked=v.reduced
function reduced(value:boolean){reduce.checked=v.reduced=value; if(!stage)reduce.checked=v.reduced=true;stop();redraw(true)}
reduce.onchange=()=>reduced(reduce.checked)
preference.onchange=e=>reduced(e.matches)
el('sound').onclick=async()=>{
  const enabled=await sound.toggle()
  el('sound').setAttribute('aria-pressed',String(enabled))
  el('sound').querySelector('span')!.textContent=enabled?'Sound on':'Sound off'
}
el('full').hidden=!document.fullscreenEnabled
el('full').onclick=async()=>{
  try {
    if(document.fullscreenElement)await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  }catch{el('full').hidden=true}
}
document.onfullscreenchange=()=>el('full').setAttribute('aria-label',document.fullscreenElement?'Exit full screen':'Full screen')
document.getElementById('rays')!.innerHTML=Array.from({length:17},(_,i)=>'<path d="M0 -8V-'+(i%2?13:17)+'" transform="rotate('+(i-8)*10+',0,3)"/>').join('')
document.getElementById('projection')!.setAttribute('d','M0 -2L'+TARGET+' 0L0 2Z')
function fallback(){
  stage=undefined
  direction=0
  if(!near()&&v.phase!=='arrival')v.phase='table'
  visit.classList.add('flat')
  el('flat').hidden=false
  reduce.disabled=indirect.disabled=true
  reduced(true)
  hud()
}
canvas.addEventListener('webglcontextlost',event=>{event.preventDefault(); fallback()})
window.addEventListener('resize',()=>{stage?.resize();redraw(true)})

let previous=0
let lastDraw=-1
let moved=false
function ready(){
  if(el('loading').hidden)return
  canvas.tabIndex=0
  el('loading').hidden=true
  visit.dispatchEvent(new Event('alex:ready'))
  // Submission and a later callback bound different work. Neither is display timing.
  performance.mark(stage?'alex:interactive':'alex:illustrated')
  requestAnimationFrame(()=>performance.mark('alex:next'))
}
function tick(now:number){
  const dt=previous ? clamp((now-previous)/1000,0,.4):0
  previous=now
  if (!document.hidden&&!guide.open) {
    v.time+=dt
    inputs.update(dt)
    if(leftDoor)v.readerTime+=dt
    if(direction){
      v.distance=clamp(v.distance+direction*hall.speed*dt,0,hall.length)
      locate()
      el('progress').style.width=v.distance/hall.length*100+'%'
      if(direction===1&&v.distance===hall.length) {
        stop()
        phase('table')
      } else if(direction===-1&&v.distance===0) {
        home(false)
      }
      redraw()
    }
    sound.update(dt,v.distance,v.readerTime,v.yaw,v.phase)
    // Allow the scene to settle while reading. In the gallery keep the
    // independent actors alive but avoid rendering idle frames at 120 Hz.
    const animated=v.time<animation||(!near()&&v.time-lastDraw>=1/30)
    if(stage && (dirty||(!v.reduced&&animated))) {
      stage.render(v,dt,cut||v.reduced)
      if(lastDraw===-1){
        performance.mark('alex:draw')
        ready()
      }
      if(!moved&&v.phase==='approach'&&v.distance>0){
        moved=true
        performance.mark('alex:motion')
      }
      lastDraw=v.time
      dirty=cut=false
    }
  }
  requestAnimationFrame(tick)
}
document.addEventListener('visibilitychange',()=>{previous=0})
async function start(){
  try{
    if(canvas.getContext('webgl2',{antialias:devicePixelRatio<1.5,powerPreference:'high-performance'})){
      await Promise.all([prepareDaylight(),prepareSurfaces()])
      stage=createStage(canvas)
    }
    else fallback()
    performance.mark('alex:constructed')
    measure(0,false)
    hud()
    // Consume the latest choice once, before drawing. A direct visit skips the arrival shot.
    if(visit.dataset.intent==='direct')table()
    else if(visit.dataset.intent==='go'){focusView();action()}
    tick(performance.now())
  }catch(error){
    console.error(error)
    fallback()
    if(visit.dataset.intent&&v.phase==='arrival')table()
  }
  if(!stage)ready()
}
requestAnimationFrame(()=>requestAnimationFrame(start))
