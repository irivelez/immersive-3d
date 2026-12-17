import { ARC, RECORDED, TARGET, answer, sources, survey } from './evidence'
import { geometryDiagram } from './geometry-diagram'

export const el = <T extends HTMLElement = HTMLElement>(id:string)=>document.getElementById(id) as T
const number = (n:number)=> Math.round(n).toLocaleString('en-US')
type Topic = 'sources'|'diagram'|'distance'

function magnifiedGap() {
  const extra=360*(RECORDED/survey(TARGET).circumference!-1)
  const span=560*extra*Math.PI/180
  return `<svg viewBox="0 0 340 68" width="100%" role="img" aria-label="Magnified difference of ${extra.toFixed(2)} degrees">
    <path d="M0 37h137" stroke="#ffde87" stroke-width="3"/>
    <path d="M0 54h307" stroke="#82d6d5" stroke-width="3"/>
    <path d="M137 60V20h170v40" stroke="#ecdec3" fill="none" stroke-dasharray="2 3"/>
    <g font-size="12" fill="#fbe7bf"><text x="142" y="14">+${extra.toFixed(2)}° · ${span.toFixed(2)} mm at rim</text>
    <text x="0" y="20">Gap enlarged</text></g></svg>`
}

export function catalogue() {
  const pane=el('comparison')
  const tabs=Array.from(el('topics').querySelectorAll('button'))
  const arc=el<HTMLInputElement>('arc')
  const reply=el('reply')
  const question=el<HTMLInputElement>('question')
  el('answer').textContent=number(survey(TARGET).circumference!)
  el('record').textContent=number(RECORDED)
  el('gap').innerHTML=magnifiedGap()
  el('diagram').innerHTML=geometryDiagram
  el('sources').innerHTML=sources.map(s=>
    `<a href="${s.url}" target="_blank" rel="noreferrer">${s.name}</a><p>${s.detail}</p>`).join('')+
    '<p class="note">These are modern summaries. The table and adjustable arc are imagined for this visit.</p>'
  function distance(){
    const d=arc.valueAsNumber
    el('model').textContent=number(d)+' stadia'
    el('result').textContent=number(d)+' × 50 = '+number(survey(TARGET,d).circumference!)+' stadia'
    arc.setAttribute('aria-valuetext',el('model').textContent!)
  }
  function select(topic:Topic, reveal=true){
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
  el('inspect').onclick=()=>{
    select('distance')
    el('gap').scrollIntoView({block:'nearest'})
    arc.focus({preventScroll:true})
  }
  el<HTMLFormElement>('search').onsubmit=e=>{
    e.preventDefault()
    const q=question.value.trim()
    if(!q) { question.focus(); return }
    const result=answer(q)
    if(result.action!=='none') select(result.action,false)
    reply.textContent=result.text
    reply.hidden=false
    reply.scrollIntoView({block:'nearest'})
  }
  arc.oninput=distance
  return (restart=false)=>{
    if(restart) arc.value=String(ARC)
    distance()
    question.value=''
    select('diagram',false)
    pane.scrollTop=0
  }
}
