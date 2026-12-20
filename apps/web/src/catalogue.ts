import { guardRange } from './range'
import { ARC, EXTRA, RECORDED, TARGET, TRACK_MM, answer, sources, survey, trialAngle } from './evidence'
import { geometryDiagram } from './geometry-diagram'

export const el = <T extends HTMLElement = HTMLElement>(id:string)=>document.getElementById(id) as T
const number = (n:number)=> Math.round(n).toLocaleString('en-US')
type Topic = 'sources'|'diagram'|'distance'

// Unwrap a small part of each groove about the common seam. Both the
// 3D index and this enlarged reading move with the same signed angle.
const seam=118, extension=104
const gapStadia=Math.round(ARC*EXTRA/360)
function magnifiedGap() {
  const span=TRACK_MM*EXTRA*Math.PI/180
  return `<svg viewBox="0 0 340 72" width="100%" role="img" aria-label="Strabo’s figure extends clockwise by ${EXTRA.toFixed(2)} degrees beyond a full turn. The red index shows your trial.">
    <g font-size="16" fill="#fbe7bf"><text y="15">Gap enlarged</text>
      <text x="340" y="15" text-anchor="end">+${EXTRA.toFixed(2)}° · ${span.toFixed(2)} mm on track</text></g>
    <path d="M0 45h${seam}" stroke="#ffde87" stroke-width="4"/>
    <path d="M0 60h${seam+extension}" stroke="#82d6d5" stroke-width="4"/>
    <path d="M${seam} 60h${extension}" stroke="#fff7e1" stroke-width="8"/>
    <path d="M${seam} 29V69m${extension} 0V29" stroke="#fff7e1" stroke-dasharray="2 3"/>
    <g id="trialIndex"><path d="M0 54L-9 33L0 23L9 33Z" fill="#ff704e" stroke="#291812" stroke-width="1.5"/>
    <circle cy="33" r="3" fill="#ffde87"/></g>
  </svg>`
}

export function catalogue() {
  const pane=el('comparison')
  const tabs=Array.from(el('topics').querySelectorAll('button'))
  const arc=el<HTMLInputElement>('arc')
  guardRange(arc)
  const reply=el('reply')
  const question=el<HTMLInputElement>('question')
  el('answer').textContent=number(survey(TARGET).circumference!)
  el('record').textContent=number(RECORDED)
  const gap=el('gap')
  gap.innerHTML=magnifiedGap()
  const scale=gap.querySelector('svg')!
  const index=el('trialIndex')
  el('diagram').innerHTML=geometryDiagram
  el('sources').innerHTML=sources.map(s=>
    `<a href="${s.url}" target="_blank" rel="noreferrer">${s.name}</a><p>${s.detail}</p>`).join('')+
    '<p class="note">These are modern summaries. The table and adjustable arc are imagined for this visit.</p>'
  function distance(){
    const d=arc.valueAsNumber
    const angle=trialAngle(d)
    const signed=(angle>0?'+':'')+angle.toFixed(2)+'°'
    const result=survey(TARGET,d).circumference!
    const aligned=Math.abs(result-RECORDED)<.5
    index.setAttribute('transform','translate('+(seam+extension*angle/EXTRA)+' 0)')
    el('model').textContent=number(d)+' stadia · '+signed
    el('result').textContent=number(d)+' × 50 = '+number(result)+' stadia'
    arc.setAttribute('aria-valuetext',el('model').textContent+(aligned?', matches Strabo’s figure':''))
    el('distance').classList.toggle('matches',aligned)
  }
  // Pointer input is a second handle on the native range. Arrow keys retain
  // one-stadion precision, even inside the pointer's alignment tolerance.
  let grip:{id:number;offset:number;x:number;y:number;dragged:boolean}|undefined
  function release(){
    if(grip&&gap.hasPointerCapture(grip.id))gap.releasePointerCapture(grip.id)
    grip=undefined
  }
  function point(e:PointerEvent) {
    const matrix=scale.getScreenCTM()
    if(!matrix||!matrix.a)return
    return new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse())
  }
  function setTrial(raw:number,tolerance:number) {
    const match=ARC+gapStadia
    const prior=arc.value
    arc.valueAsNumber=Math.round(Math.abs(raw-match)<=tolerance?match:raw)
    if(arc.value!==prior)arc.dispatchEvent(new Event('input',{bubbles:true}))
  }
  gap.onpointerdown=e=>{
    const p=point(e)
    if(grip||!p||p.y<19||e.button!==0)return
    const tip=seam+extension*trialAngle(arc.valueAsNumber)/EXTRA
    const offset=Math.abs(p.x-tip)<13?p.x-tip:0
    grip={id:e.pointerId,offset,x:e.clientX,y:e.clientY,dragged:false}
    gap.setPointerCapture(e.pointerId)
  }
  gap.onpointermove=gap.onpointerup=e=>{
    if(!grip||grip.id!==e.pointerId)return
    const p=point(e)
    if(!p||!gap.hasPointerCapture(e.pointerId))return release()
    const dx=Math.abs(e.clientX-grip.x),dy=Math.abs(e.clientY-grip.y)
    if(!grip.dragged&&dy>dx&&dy>6)return release()
    if(!grip.dragged&&dx<2){
      if(e.type==='pointermove')return
      // A loose tap should set a distance only on the engraved scale.
      // In particular a tap beside the red tip is not a drag.
      const mark=Math.min(Math.abs(p.x-seam),Math.abs(p.x-seam-extension))<=9
      if(!mark&&(p.y<40||p.y>66||p.x>seam+extension+9))return release()
    }
    grip.dragged=true
    arc.focus({preventScroll:true})
    setTrial(ARC+(p.x-grip.offset-seam)*gapStadia/extension,e.pointerType==='touch'?3:1.5)
    if(e.type==='pointerup')release()
  }
  gap.onpointercancel=gap.onlostpointercapture=e=>{if(e.pointerId===grip?.id)release()}
  for(const type of ['blur','pagehide','resize','keydown'])window.addEventListener(type,release)
  document.addEventListener('visibilitychange',release)
  function select(topic:Topic, reveal=true){
    release()
    for(const tab of tabs) {
      const key=tab.dataset.key!
      tab.setAttribute('aria-pressed',String(key===topic))
      tab.setAttribute('aria-controls',key)
      el(key).hidden=key!==topic
    }
    reply.hidden=true
    if(reveal) el('topics').scrollIntoView({block:'nearest'})
  }
  for(const tab of tabs) tab.onclick=()=>select(tab.dataset.key as Topic)
  function inspect(focus:boolean) {
    select('distance',false)
    // The floating control opens a new comparison, even from the end
    // of a long source or geometry panel. Start with both accounts in
    // view, then give the trial priority where they cannot fit together.
    if(focus) {
      pane.scrollTop=0
      arc.focus({preventScroll:true})
    }
    // Include the caveat when it fits. Keep the calculation above
    // the sticky footer even in a short landscape viewport.
    el('distance').scrollIntoView({block:'nearest'})
    el('result').scrollIntoView({block:'nearest'})
  }
  el('inspect').onclick=()=>inspect(true)
  // The actual rim spans only a few CSS pixels for this difference. Track
  // the fractional drag across moves, separately from the rounded readout.
  let raw=ARC
  function moveRim(dx:number,span:number,first:boolean) {
    if(first) {
      inspect(false)
      raw=arc.valueAsNumber
    }
    const units=gapStadia/Math.max(span,1)
    raw=Math.max(+arc.min,Math.min(+arc.max,raw+dx*units))
    setTrial(raw,Math.min(11,units*2.5))
  }
  el<HTMLFormElement>('search').onsubmit=e=>{
    e.preventDefault()
    const q=question.value.trim()
    if(!q) { question.focus(); return }
    const result=answer(q)
    if(result.action!=='none') select(result.action,false)
    reply.textContent=result.text
    if(result.citation){
      const a=document.createElement('a')
      a.href=result.citation.url
      a.textContent=result.citation.name
      a.target='_blank'
      a.rel='noreferrer'
      reply.append(document.createElement('br'),a)
    }
    reply.hidden=false
    // The source list follows the answer. Keep the question and its
    // evidence together even if the preceding article was much longer.
    if(!el('sources').hidden)el('topics').scrollIntoView({block:'nearest'})
    reply.scrollIntoView({block:'nearest'})
  }
  arc.oninput=distance
  function reset(restart=false){
    if(restart) arc.value=String(ARC)
    distance()
    question.value=''
    select('diagram',false)
    pane.scrollTop=0
  }
  return {reset,moveRim}
}
