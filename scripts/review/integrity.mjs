// Run from prepared checkout with node scripts/review/integrity.mjs . apps/web/dist "$KIT"
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { readFileSync, existsSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { gzipSync } from 'node:zlib'
import { createHash } from 'node:crypto'

const root=resolve(process.argv[2]||'.')
const kit=resolve(process.argv[4])
const file=name=>readFileSync(name,'utf8')
const src=name=>file(root+'/apps/web/'+name)
const text=src('index.html')
const facts=JSON.parse(file(kit+'/reference/Evidence.json'))
const fixtures=JSON.parse(file(kit+'/fixtures.json')).stations
const record=id=>facts.records.find(r=>r.id===id)
const close=(a,b,tol=1e-8)=>assert.ok(Math.abs(a-b)<tol,`${a} ≠ ${b}`)
const digest=s=>createHash('sha256').update(s).digest('hex')
console.log(root,process.version)
for(const f of ['index.html','src/world.ts','src/evidence.ts','src/instrument.ts','src/lost.ts','src/catalogue.ts','src/controls.ts','src/main.ts']) console.log('source',f,digest(src(f)).slice(0,12))
registerHooks({
  resolve(s,c,next){if(s.startsWith('.')&&!s.includes('.css')&&!s.endsWith('.js')&&!s.endsWith('.ts'))s+='.ts';return next(s,c)},
  load(u,c,next){if(u.endsWith('.css'))return {format:'module',source:'',shortCircuit:true};return next(u,c)}
})
const app=name=>import(root+'/apps/web/src/'+name+'.ts')
const {sun,survey,trialAngle,answer,ARC,TRACK_MM,RECORDED,TARGET,EXTRA,sources}=await app('evidence')
const {hall}=await app('world')
const {createInstrument}=await app('instrument')
const {catalogue}=await app('catalogue')
const {createRoll}=await app('lost')
const {createControls}=await app('controls')
const {illustrate}=await app('illustration')
const {Scene,Vector3}=await import('three')

const lost=record('catalogue'), rec=record('shadow')
for(const [q,k] of Object.entries({'Who is Callimachus?':'A2','What was Eratosthenes’ original treatise?':'C3','What year is this?':'C3','What is the floor made of?':'E1','Could they see the harbour?':'S2','How were rolls kept on shelves?':'V2','Was this the real library?':'S1'})) assert.equal(answer(q).citation.url,facts.sources[k][2],q)
for(const code of ['A1','A2','C1','C2','C3','S4'])assert.ok(sources.some(s=>s.url===facts.sources[code][2]),code)
assert.match(answer('What year is this?').text,/Imagine.*240 BCE.*Ptolemy III.*third century BCE.*uncertain/)
assert.match(answer('What is the rosette?').text,/house.*older.*do not know/)
assert.match(answer('What is the floor made of?').text,/domestic.*unknown/)
assert.match(answer('Was this the real library?').text,/later.*plan is unknown.*imagined.*240 BCE/)
assert.match(answer('What is the blue dress?').text,/imagined reader.*interpretation/)
assert.match(answer('What survives of Eratosthenes’ book?').text,/treatise.*lost.*later/)
assert.match(answer('How many marks?').text,/Athenaeus.*Callimachus.*Chaerephon.*375 lines.*lost/)
assert.match(answer('What is a stadion?').text,/disputed/)
assert.match(answer('Did he use 5,040 stadia?').text,/thought experiment.*252,000.*no evidence/)
assert.match(answer('What is −2.88°?').text,/4,960.*248,000.*anticlockwise.*−2.88°/)
assert.match(answer('What is +2.88°?').text,/clockwise.*\+2.88°/)
assert.match(text,/imag[i]ne a day in Alexandria around 240 BCE, during the reign of Ptolemy III/)
assert.match(text,/modern teaching model/)
assert.ok(text.includes(answer('rosette').citation.url))
assert.ok(text.includes('https://www.metmuseum.org/art/collection/search/247110'))
for(const m of text.matchAll(/<a [^>]*href="https?:[^>]*>/g))assert.ok(m[0].includes('target="_blank"')&&m[0].includes('rel="noreferrer"'))
console.log('PASS: attribution, distinct losses, interpretation, chronology copy, 10 source URLs compared with evidence kit, 2 new links present')
assert.equal(hall.needle*1000,rec.uprightMM)
assert.equal(hall.sunAngle,rec.angleDeg)
assert.equal(ARC,rec.arcStadia)
assert.equal(RECORDED,rec.straboStadia)
assert.equal(TARGET.toFixed(2),String(fixtures.shadowMm))
close(TARGET,250*Math.tan(Math.PI/25))
close(Math.hypot(sun.x,sun.y,sun.z),1)
close(survey(TARGET).angle,fixtures.angleDeg)
close(survey(TARGET).circumference,fixtures.baseResult)
close(survey(TARGET,fixtures.trialStadia).circumference,fixtures.trialResult)
close(EXTRA,fixtures.extraArcDeg)
assert.equal((EXTRA*Math.PI/180*TRACK_MM).toFixed(2),'28.15')
for(const x of [0,-1,NaN,Infinity])assert.equal(survey(x).circumference,null)
console.log('PASS: upright',hall.needle*1000,'mm, shadow',TARGET,'mm, angle',survey(TARGET).angle.toFixed(2),'degrees, positive arc',EXTRA.toFixed(2),'degrees, length',(EXTRA*Math.PI/180*TRACK_MM).toFixed(2),'mm')

// Observe the original drawing calls without a renderer, substituting only DOM and canvas primitives.
class Node {
  constructor(id=''){this.id=id;this.style={};this.listeners={};this.children=[];this.attrs={};this.dataset={};this.classList={toggle:(k,v)=>this[k]=v};this.clientWidth=920;this.clientHeight=940;this.hidden=id==='rollGreek'}
  addEventListener(k,fn){(this.listeners[k]??=[]).push(fn)}
  removeEventListener(){}
  emit(k,v){let e={key:'',target:this,currentTarget:this,preventDefault(){this.defaultPrevented=true},...v};for (const f of this.listeners[k]??[])f(e);return e}
  setAttribute(k,v){this.attrs[k]=v}
  removeAttribute(k){delete this.attrs[k]}
  get valueAsNumber(){return +this.value}
  set valueAsNumber(x){this.value=String(x)}
  focus(){document.activeElement=this}
  querySelector(sel){return get(sel.replace(/^#/,''))}
  querySelectorAll(){return []}
  append(...x){this.children.push(...x)}
  getBoundingClientRect(){return {top:0,left:0,width:this.clientWidth,height:this.clientHeight,bottom:this.clientHeight}}
  scrollIntoView(){}
  getContext(){return this.ctx??=pen(this)}
  setPointerCapture(){}
  hasPointerCapture(){return false}
}
class Button extends Node{}
class Path {lineTo(){} closePath(){}}
const el={},get=id=>el[id]??=new Node(id)
function pen(canvas){
  const entries=[]
  const shape=(p)=>{if(['#9b3214','#40200eeb'].includes(p.fillStyle))entries.push(['mark',p.fillStyle])}
  const p={canvas,entries,createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),
    clearRect(){entries.length=0},fill(){shape(p)},fillRect(){shape(p)},fillText(t){entries.push(['text',t])},rotate(a){entries.push(['rotate',a])},arc(...a){entries.push(['arc',...a])}}
  return new Proxy(p,{get(o,k){return k in o?o[k]:(()=>{})}})
}
Object.assign(globalThis,{window:new Node(),document:Object.assign(new Node(),{createElement:id=>new Node(id),body:get('body'),getElementById:get}),screen:{},devicePixelRatio:1,matchMedia:()=>({matches:false}),HTMLElement:Node,HTMLButtonElement:Button,Path2D:Path})
const scene=new Scene(),instrument=createInstrument(scene)
instrument.update(TARGET,false,0,false,5000,hall.approachZ)
const table=scene.getObjectByName('Meridian • local noon')
const upright=scene.getObjectByName('Meridian • gnomon and rim')
const ys=Array.from(upright.geometry.attributes.position.array).filter((_,i)=>i%3===1)
close(1000*Math.max(...ys),250)
const footprint=table.children.find(c=>c.material?.name==='Meridian • limestone')
footprint.geometry.computeBoundingBox()
close(footprint.geometry.boundingBox.min.y+table.position.y,0,1e-6)
for(const z of [-11,-13.1,-16])instrument.update(TARGET,false,.5,false,5000,z)
assert.equal(scene.getObjectByName('Meridian • distant face'),undefined)
const shadow=table.children.find(c=>c.geometry?.type==='ShapeGeometry')
shadow.geometry.computeBoundingBox()
close(shadow.geometry.boundingBox.max.x*1000,TARGET,1e-5)
const indicator=scene.getObjectByName('Meridian • signed trial index')
const cursor=scene.getObjectByName('Lapis • radial cursor')
close(cursor.position.x*1000,TARGET)
const extension=scene.getObjectByName('Meridian • 2.88 degree extension')
const attrs=extension.geometry.attributes.position
const radii=Array.from({length:attrs.count},(_,i)=>Math.hypot(attrs.getX(i),attrs.getZ(i)))
const angles=Array.from({length:attrs.count},(_,i)=>Math.atan2(attrs.getX(i),-attrs.getZ(i))*180/Math.PI)
close(500*(Math.min(...radii)+Math.max(...radii)),560,1e-4)
close(Math.max(...angles),EXTRA,1e-5)
close(Math.min(...angles),0,1e-5)
assert.equal(extension.geometry.drawRange.count,0)
instrument.update(TARGET,true,3,true,5040)
assert.equal(extension.geometry.drawRange.count,120)
const arc=get('arc')
Object.assign(arc,{min:'4960',max:'5080',value:'5000'})
const cat=catalogue()
cat.reset()
assert.equal(get('answer').textContent,'250,000')
assert.equal(get('record').textContent,'252,000')
assert.match(get('gap').innerHTML,/\+2.88° · 28.15 mm/)
for(let d=4960;d<=5080;d++){
  const expected=.072*(d-5000)
  close(survey(TARGET,d).circumference,d*50)
  close(trialAngle(d),expected)
  arc.value=String(d)
  arc.oninput()
  assert.equal(get('result').textContent,d.toLocaleString('en-US')+' × 50 = '+(d*50).toLocaleString('en-US')+' stadia')
  assert.equal(get('model').textContent,d.toLocaleString('en-US')+' stadia · '+(expected>0?'+':'')+expected.toFixed(2)+'°')
  assert.equal(get('distance').matches,d===5040)
  assert.equal(arc.attrs['aria-valuetext'].includes('matches'),d===5040)
  const pos=Number(get('trialIndex').attrs.transform.match(/translate\(([^ ]+)/)[1])
  close(pos,118+2.6*(d-5000))
  assert.ok(pos>=9&&pos<=331)
  instrument.update(TARGET,true,4,false,d)
  const tip=new Vector3(0,0,-.56).applyQuaternion(indicator.quaternion)
  close(Math.atan2(tip.x,-tip.z)*180/Math.PI,expected)
  if([4960,5000,5040,5080].includes(d)){
    const fallback=get('fallback')
    illustrate(fallback,false,true,TARGET,d)
    const turns=fallback.getContext().entries.filter(e=>e[0]==='rotate')
    close(turns.at(-1)[1]*180/Math.PI,expected)
    console.log(d, get('model').textContent, get('result').textContent, 'x',pos.toFixed(2))
  }
}
console.log('PASS: actual gnomon mesh, base grounding, projection, signed trial 3D angle, comparison panel, ARIA status and index position for 121 values, 4 illustrated fallback positions')
const roll=createRoll(get('visit'),()=>{})
get('reduce').checked=true
const expected=lost.greekOpening.split(' ')
for(const width of [320,920]){
  const sheet=get('rollPaper')
  sheet.clientWidth=width
  roll.open()
  get('rollFirst').onclick()
  const range=get('rollExtent')
  for(const n of [0,1,23,25,374,375]){
    range.value=String(n)
    range.oninput()
    assert.equal(range.attrs['aria-valuetext'],n+(n===1?' mark':' marks')+' revealed out of 375')
    const entries=sheet.getContext().entries
    assert.equal(entries.filter(e=>e[0]==='mark').length,n)
    assert.deepEqual(entries.filter(e=>e[0]==='text').map(e=>e[1]).join(' '),lost.greekOpening)
  }
  assert.match(get('rollLesson').textContent,/375 lines.*Only the opening survives/)
  assert.ok(get('rollLine').textContent.includes(lost.workingGloss))
  assert.equal(get('rollGreek').hidden,false)
  assert.equal(get('rollTurn').textContent,'Wind back')
  roll.close()
  roll.open()
  assert.equal(range.value,'375')
  get('rollTurn').onclick()
  assert.equal(range.value,'0')
  roll.close()
  roll.reset()
}
console.log('PASS: exact supplied Greek opening and working gloss, 375 marks at two canvas sizes, no other lettering drawn, re-open and reset')
const input=createControls(get('view'),{canWalk:()=>true,canScrub:()=>false,engage(){},action(){},stop(){},escape(){},look(){}})
for(const id of ['discover','openRoll','go','help','question','arc']){
  const target=id==='question'||id==='arc'?get(id):new Button(id)
  const pass=[]
  for(const key of ['w','ArrowUp','ArrowLeft','a','PageUp','Enter',' ','Tab']){
    target.focus()
    const e=window.emit('keydown',{target,key})
    const value=input.sample(1/60)
    if(Object.values(value).some(v=>v))pass.push(key)
    if(['Enter',' ','Tab'].includes(key))assert.ok(!e.defaultPrevented)
    window.emit('keyup',{target,key})
    input.clear()
  }
  console.log('Movement from focused button/control',id,pass.join(' ')||'none')
  if(['discover','openRoll','go'].includes(id))assert.equal(pass.length,5)
  if(['help','question','arc'].includes(id))assert.equal(pass.length,0)
}
console.log('PASS: #discover, #openRoll and #go movement, native Enter, Space and Tab, unrelated controls unaffected')
const dir=resolve(process.argv[3]||root+'/apps/web/dist')
if(existsSync(dir+'/Alejandria.html')){
  const offline=file(dir+'/Alejandria.html')
  for(const t of ['240 BCE','Ptolemy III','rosette','Alexandria','375 lines','31.58 mm','250 mm','id="licences"','data:font/woff;base64,'])assert.ok(offline.includes(t),t)
  assert.equal((offline.match(/(?:src|srcset)="data:image\/webp;base64,/g)||[]).length,4)
  assert.equal((offline.match(/<(?:img|source|script) [^>]*(?:src|srcset)="(?!data:)/g)||[]).length,0)
  assert.equal((offline.match(/<link rel="stylesheet"/g)||[]).length,0)
  for(const t of ['arrival-wide.webp','arrival-square.webp','arrival-panorama.webp','arrival-tall.webp'])assert.ok(offline.includes(readFileSync(dir+'/'+t).toString('base64')))
  console.log('PASS: structural offline check on',dir,'sha256',digest(offline),offline.length,'chars')
}
const {createVisit,idle}=await app('simulation')
const {exchangeTime}=await app('layout')
const refReader=JSON.parse(file(kit+'/fixtures.json')).reader
for(const dt of [1/60,1/30,.1,.4]){
  const sim=createVisit(0)
  sim.explore()
  const contacts=[]
  for(let i=0;i<Math.round(16/dt);i++)contacts.push(...sim.advance(dt,idle,0).contacts)
  const feet=contacts.filter(c=>c.reason==='gait')
  const hands=contacts.filter(c=>c.reason==='tag')
  assert.equal(feet.length,refReader.count)
  assert.equal(contacts.length,26)
  assert.equal(hands.length,2)
  for(let k=0;k<feet.length;k++)close(feet[k].time,refReader.firstContact+k*refReader.contactInterval)
  for(let k=0;k<2;k++)close(hands[k].time,refReader.tagContacts[k])
  assert.equal(sim.v.pose.z,3)
  const stopped=sim.v.readerTime
  sim.v.reduced=true
  assert.equal(sim.advance(.65,idle,0).contacts.length,0)
  assert.equal(sim.v.readerTime,stopped)
  sim.explore()
  const moved=sim.advance(.65,{...idle,forward:1},0)
  assert.ok(moved.travel>.8)
  assert.ok(moved.contacts.every(c=>c.owner==='visitor'))
  assert.equal(sim.v.readerTime,stopped)
  assert.equal(sim.advance(.65,idle,0).travel,0)
}
let trigger=[0,0]
for(let i=1,previous=0;i<60*180;i++){
 const t=exchangeTime(i/60)
 const step=(t-previous+15)%15
 assert.ok(step>.005&&step<.028)
 ;[3.35,4.07].forEach((at,index)=>{if(previous<at&&t>=at)trigger[index]++})
 previous=t
}
assert.deepEqual(trigger,[12,12])
assert.match(src('src/harbour.ts'),/const t=reduced\?0:time/)
assert.match(src('src/scholars.ts'),/pose\(reduced\?0:time\)/)
assert.match(src('src/room.ts'),/motes.visible=!reduced/)
assert.match(src('src/sound.ts'),/!close&&!frame.still/)
assert.match(text,/id="sound"[^>]*aria-pressed="false"/)
console.log('PASS: stationary visitor, all 24 reader heel strikes and two tag contacts at four time steps, reduced-motion freeze, no duplicated desk cues over 180 s simulation, sound opt-in')
const takeover=createVisit(0)
takeover.join(0)
for(let i=0;i<90;i++)takeover.advance(1/60,idle,0)
const view=get('tourview')
const hu=createControls(view,{canWalk:()=>true,canScrub:()=>false,engage:()=>takeover.explore(),action(){},stop(){},escape(){},look:(x,y)=>takeover.look(x,y)})
assert.equal(takeover.v.mode,'guided')
const pre={...takeover.v.pose}
window.emit('keydown',{target:view,key:'ArrowLeft'})
assert.equal(takeover.v.mode,'free')
assert.deepEqual(takeover.v.pose,pre)
takeover.advance(1/60,hu.sample(1/60),0)
assert.ok(takeover.v.pose.yaw<pre.yaw)
window.emit('keyup',{target:view,key:'ArrowLeft'})
takeover.join(0)
const stick=get('stick')
for (const [id,surface] of [[1,stick],[2,view]])surface.emit('pointerdown',{button:0,pointerType:'touch',pointerId:id,clientX:0,clientY:0})
stick.emit('pointermove',{pointerId:1,pointerType:'touch',clientX:0,clientY:-200})
assert.equal(takeover.v.mode,'free')
const prev=takeover.v.pose.yaw
view.emit('pointermove',{pointerId:2,pointerType:'touch',clientX:100,clientY:30})
assert.ok(takeover.v.pose.yaw>prev)
assert.ok(hu.sample(1/60).forward>.3)
view.emit('pointerup',{pointerId:2,pointerType:'touch',clientX:100,clientY:30})
assert.ok(hu.sample(1/60).forward>.3)
stick.emit('pointerup',{pointerId:1,pointerType:'touch',clientX:0,clientY:-200})
assert.equal(hu.sample(1/60).forward,0)
console.log('PASS: keyboard takeover preserves pose, uses new heading on first update, guided rejoin and two independent touch inputs controlled by the original handlers')
for (const q of ['When did Eratosthenes measure Earth?','Who ruled in Alexandria?','What time is the shadow measured?','When are we?','How far is 5040 stadia?','Who was king?'])console.log('Question probe',q,'→',answer(q).text)
