import { guardRange } from './range'
import './lost.css'
import { athenaeus } from './evidence'

// A1 / A2. Athenaeus 6.43 reports the opening and length of a work on
// feasts. The vessel, tags and strokes are modern visual interpretations.
const sheet = 552, total = 375, inscription = ['ἐπειδή μοι','πολλάκις','ἐπέστειλας']
const rollRadius = (length:number) => Math.sqrt(32**2+(sheet-length)*8/Math.PI)
const clamp = (x:number) => Math.max(0, Math.min(1,x))

// Generated only on first inspection. Use sheet coordinates for fibres and ink,
// so dragging a coil exposes more of the drawing without rescaling the text.
function papyrus() {
  let seed = 37
  const rand = () => ((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const tile = document.createElement('canvas')
  tile.width=960
  tile.height=366
  const c=tile.getContext('2d')!
  c.fillStyle='#e8c182'
  c.fillRect(0,0,tile.width,tile.height)
  for(const vertical of [true,false]){
    c.save()
    if(vertical)c.transform(0,1,1,0,0,0)
    const w=vertical?366:960, h=vertical?960:366
    for(let i=0;i<2700;i++){
      const x=(rand()-.5)*w*2,y=rand()*h
      c.fillStyle=rand()<.5?'#fff8c7':'#5f2d0a'
      c.globalAlpha=(.02+.08*rand())*(vertical?.63:1.12)
      c.fillRect(x,y,rand()*w,rand()**4*3+.4)
    }
    c.restore()
  }
  for(let i=0;i<2400;i++){
    c.fillStyle=rand()<.5?'#55260741':'#fff6ba8c'
    c.fillRect(rand()*960,rand()*366,rand()**4*4+1,rand()+.3)
  }
  // Overlapping strips and occasional long fibres in the writing direction.
  for(let i=0;i<290;i++){
    const y=rand()*366, x=rand()*1100-260
    c.strokeStyle=i%2?'#723a1327':'#fff4b746'
    c.lineWidth=.5+rand()
    c.beginPath()
    c.moveTo(x,y)
    c.quadraticCurveTo(x+85,y+4*rand()-2,x+110+rand()*295,y+rand()*3-1.5)
    c.stroke()
  }
  return tile
}

function paint(canvas:HTMLCanvasElement) {
  const c=canvas.getContext('2d')
  if(!c)return ()=>{}
  const fibre=papyrus()
  const edge=new Path2D()
  let seed=478
  const fray=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648-1)**3
  for(let i=0;i<=440;i++){
    const x=2*i
    edge.lineTo(x,40+1.9*fray()+Math.cos(.077*i))
  }
  for(let i=440;i>=0;i--)edge.lineTo(2*i,380+2.4*fray()+Math.cos(.17*i))
  edge.closePath()
  const grad=(x:number,w:number,...colors:string[])=>{
    const g=c.createLinearGradient(x,0,x+w,0)
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
    return g
  }
  function spindle(x:number,r:number,angle:number) {
    if(!c)return
    c.save()
    c.translate(x,0)
    const body=(w:number,y:number,h:number,metal=false)=>{
      c.fillStyle=metal?
        grad(-w,2*w,'#422012','#ad6828','#ffe6ab','#c18437','#8c4d18','#572a13','#2c190e','#bc7d30'):
        grad(-w,2*w,'#8c511f','#f4cf8c','#ffe6a8','#e7b775','#c48141','#73401e','#4b270a')
      c.beginPath()
      c.roundRect(-w,y,w*2,h,Math.min(w,h/3))
      c.fill()
    }
    body(13,12,396,true)
    for (const y of [7,385]) {
      body(16,y,25,true)
      body(19,y+8,6,true)
    }
    body(r,30,360)
    c.save()
    c.clip()
    c.globalCompositeOperation='multiply'
    c.globalAlpha=.5
    c.drawImage(fibre,790-(angle*40)%760,0,2*r,360,-r,30,2*r,360)
    c.restore()
    for(const y of [45,361]){
      c.fillStyle=grad(-r,2*r,'#372a1d','#54777c','#1c4047','#0f2326','#221610')
      c.fillRect(-r,y,2*r,14)
      body(r+1,y-3,4,true)
      body(r+1,y+13,4,true)
    }
    // A radial seam slips behind the wound sheet.
    const seam=angle%(Math.PI*2)
    if(Math.cos(seam)>0) {
      c.fillStyle='#4b291733'
      c.fillRect(Math.sin(seam)*r,63,1.5,297)
    }
    for(let j=1;j<r;j+=3){
      c.strokeStyle='#5b310d90'
      c.lineWidth=.9
      c.beginPath()
      c.ellipse(0,385,j,j*.16,0,0,Math.PI)
      c.stroke()
    }
    c.restore()
  }
  function wreath(){
    if(!c)return
    c.save()
    c.fillStyle='#5d331a'
    c.strokeStyle='#995225'
    for (const dir of [-1,1]) {
      c.save()
      c.scale(dir,1)
      c.beginPath()
      c.moveTo(0,89)
      c.bezierCurveTo(49,75,82,57,86,0)
      c.stroke()
      for(let i=0;i<7;i++) {
        const t=i*.19+.15
        for(const s of [-1,1]) {
          c.beginPath()
          c.ellipse(86*Math.sin(t)+s*6*Math.sin(t),86*Math.cos(t)+s*6*Math.cos(t),10,3,-t+s*.65,0,Math.PI*2)
          c.fill()
        }
      }
      c.restore()
    }
    c.restore()
  }
  // A hinged slip conceals the transmitted opening. Its ink stays attached
  // to the slip while its shadow moves over the underlying papyrus.
  function seal(lift:number) {
    if(!c)return
    c.save()
    c.translate(130,210)
    if(lift>0){
      wreath()
      c.fillStyle='#43230f'
      c.font='italic 24px Georgia, serif'
      c.textAlign='center'
      for(const [i,line] of inscription.entries())c.fillText(line,0,i*31-44)
    }
    const angle=lift*Math.PI/2
    const height=Math.cos(angle)
    c.strokeStyle='#7e461b'
    c.lineWidth=2
    c.beginPath()
    c.moveTo(-16,-154)
    c.lineTo(0,-103)
    c.lineTo(16,-154)
    c.stroke()
    if(lift<1){
      c.save()
      const shadow=Math.sin(angle)
      c.translate(5+13*shadow,-117+5*shadow)
      c.transform(1,0,.018+.08*shadow,height,0,0)
      c.fillStyle='#37200871'
      c.fillRect(-99,0,198,241)
      c.translate(-4,-4)
      c.drawImage(fibre,177,13,198,241,-99,0,198,241)
      c.fillStyle=grad(-99,198,'#7e390d28','#fff7ce60','#ffdea05a')
      c.fillRect(-99,0,198,241)
      c.strokeStyle='#893a15'
      c.lineWidth=1.4
      c.strokeRect(-94,5,188,231)
      c.strokeRect(-90,9,180,223)
      c.translate(0,128)
      c.scale(.85,.85)
      wreath()
      // Amphora device on a contemporary catalogue tag.
      c.fillStyle='#763112'
      c.fill(new Path2D('M-18 -63H18V-57H14V-33C14 -25 35 -30 35 -9Q35 14 13 37V43H18V48H-18V43H-13Q-35 14 -35 -9C-35 -30 -14 -25 -14 -33V-57H-18Z'))
      c.strokeStyle='#763112'
      c.lineWidth=4
      c.stroke(new Path2D('M-14 -49C-49 -63 -53 -39 -29 -18M14 -49C49 -63 53 -39 29 -18'))
      c.strokeStyle='#dfb774'
      c.lineWidth=1.8
      c.stroke(new Path2D('M-32 -18H32M-35 -8H35M-34 -4H34M-23 20H23M-21 24H21'))
      c.fillStyle='#dfb774'
      for(let i=-2;i<=2;i++) {
        c.beginPath()
        c.ellipse(11*i,8,4,8,Math.PI/4,0,Math.PI*2)
        c.fill()
      }
      c.restore()
    }
    c.fillStyle=grad(-8,16,'#42220b','#ffda8b','#633107')
    c.beginPath()
    c.arc(0,-116,8,0,Math.PI*2)
    c.fill()
    c.restore()
  }
  return (count:number,lift:number)=>{
    const exposed=count*sheet/total
    // Effective thickness includes the air in a loose wrap. The remaining
    // cross-sectional area of the winding falls with exposed length.
    const r=rollRadius(exposed)
    const w=272+exposed
    const left=500-w*.5
    c.setTransform(canvas.width/1000,0,0,canvas.height/420,0,0)
    c.clearRect(0,0,1000,420)
    c.save()
    c.translate(left,0)
    c.save()
    c.clip(edge)
    c.drawImage(fibre,0,0,w,340,0,40,w,340)
    c.fillStyle=grad(0,w,'#9053245b','#fffbc346','#fffadc16','#6e361541')
    c.fillRect(0,40,w,340)
    c.fillStyle='#793619aa'
    for(const y of [51,55,365,369])c.fillRect(0,y,w,1.3)
    seal(lift)
    // Fifteen columns, each with 25 brush marks. The exposed line count
    // governs the advancing edge. No missing text is filled in.
    for(let i=0;i<count;i++){
      const col=Math.floor(i/25),row=i%25
      const x=241+col*(sheet/15)+Math.cos(7*i)
      const width=23+Math.sin(i*378)*3
      const y=78+row*10+Math.floor(row/5)*5+.5*Math.sin(97*i)
      c.fillStyle=row%5===0?'#9b3214':'#40200eeb'
      if(canvas.width<600){
        // Small landscape viewports can leave just three pixels per row.
        // Keep a full dark pixel and a full clear pixel between strokes.
        const px=420/canvas.height
        c.fillRect(x,Math.round(y/px)*px,width,Math.max(1,Math.round(3*canvas.height/420))*px)
        continue
      }
      c.beginPath()
      c.moveTo(x,y+1)
      c.lineTo(x+width,y)
      c.lineTo(x+width-.5,y+3.5)
      c.lineTo(x+1,y+4)
      c.fill()
    }
    c.fillStyle=grad(0,70,'#291205e0','#572a127a','#71390700')
    c.fillRect(0,40,70,340)
    c.fillStyle=grad(w-38,38,'#71390700','#572a1266','#291205b9')
    c.fillRect(w-38,40,38,340)
    c.restore()
    spindle(-29,36,.44)
    spindle(w+r-3,r,(rollRadius(0)-r)*2*Math.PI/8)
    c.restore()
  }
}

export function createRoll(visit:HTMLElement, onExit:()=>void, rub?:()=>void){
  const root=document.createElement('section')
  root.id='lostRoll'
  root.hidden=true
  root.setAttribute('role','dialog')
  root.setAttribute('aria-modal','true')
  root.setAttribute('aria-labelledby','rollTitle')
  root.setAttribute('aria-describedby','rollWords rollLesson')
  root.innerHTML=`
    <div class="rollEdges">
      <button class="link" id="rollExit">Return</button>
      <a href="${athenaeus.url}" title="Read the translated passage online" target="_blank" rel="noreferrer">Athenaeus 6.43</a>
    </div>
    <div class="rollInner">
      <div class="kicker">Catalogue of lost knowledge</div>
      <h2 id="rollTitle">Chaerephon’s book on feasts</h2>
      <p id="rollWords" aria-live="polite" aria-atomic="true">
        <span id="rollLine">Lift the tag to read the opening.</span>
        <span id="rollGreek" lang="grc" hidden>${inscription.join(' ')}</span>
      </p>
      <div id="rollSheet" aria-hidden="true">
        <canvas id="rollPaper"></canvas>
        <span id="rollTag"></span>
      </div>
      <div class="rollHands">
        <button id="rollFirst" aria-controls="rollWords" aria-pressed="false">Lift the tag</button>
        <input id="rollExtent" type="range" aria-label="Unroll the papyrus" min="0" max="${total}" value="0" step="1">
        <button id="rollTurn">Unroll</button>
      </div>
      <p id="rollCount"></p>
      <p id="rollLesson" role="status"></p>
      <p class="rollSource">Writing later, Athenaeus cites a list by Callimachus. The tags and English rendering are modern.</p>
    </div>`
  visit.append(root)
  const get=<T extends HTMLElement=HTMLElement>(id:string)=>root.querySelector<T>('#'+id)!
  const paper=get<HTMLCanvasElement>('rollPaper')
  const surface=get('rollSheet'), slip=get('rollTag')
  const range=get<HTMLInputElement>('rollExtent')
  guardRange(range)
  const first=get('rollFirst'), turn=get('rollTurn'), words=get('rollLine'), greek=get('rollGreek')
  const countLabel=get('rollCount'), lesson=get('rollLesson')
  const reduce=visit.querySelector<HTMLInputElement>('#reduce')
  const preference=matchMedia('(prefers-reduced-motion:reduce)')
  const reduced=()=>!!reduce?.checked||preference.matches
  let count=0, lifted=false, lift=0, found=false, quiet=0
  let winding:{from:number,to:number,elapsed:number,duration:number}|undefined
  let draw:ReturnType<typeof paint>|undefined
  let held:{id:number,x:number,y:number,from:number,width:number,height:number,tag:boolean,
            axis?:'paper'|'tag',start:number}|undefined
  let blocked:HTMLElement[]=[]
  function sound(){
    if(quiet<=0){rub?.();quiet=.045}
  }
  function render(){
    // The slip has its own vertical grip. The rest of the sheet can
    // scroll when the reading desk is taller than a landscape phone.
    slip.style.left=(494-count*sheet/(2*total)-105)/10+'%'
    const open=count===total
    if(open&&!found){
      found=true
      lesson.textContent='Athenaeus gives a count of 375 lines. Only the opening survives.'
    }
    range.value=String(count)
    range.setAttribute('aria-valuetext',count+(count===1?' mark':' marks')+' revealed out of '+total)
    const button=open?'Wind back':'Unroll'
    if(turn.textContent!==button)turn.textContent=button
    if(greek.hidden===lifted){
      first.textContent=lifted?'Lower tag':'Lift the tag'
      first.setAttribute('aria-pressed',String(lifted))
      words.textContent=lifted?'“Since you have written to me so often…”':'Lift the tag to read the opening.'
      greek.hidden=!lifted
    }
    countLabel.textContent=count?count+(open?'':' of '+total)+' marks · one per reported line':'Drag the roll right · one mark per line'
    draw?.(count,lift)
  }
  function resize(){
    if(root.hidden)return
    paper.width=Math.round(Math.min(paper.clientWidth*Math.min(devicePixelRatio,2),1600))
    paper.height=Math.round(paper.width*.42)
    render()
  }
  function set(n:number){
    const next=Math.round(clamp(n/total)*total)
    if(next===count)return
    count=next
    sound()
    render()
  }
  function animate(to:number){
    if(reduced()||to===count){set(to);return}
    winding={from:count,to,elapsed:0,duration:.25+.48*Math.abs(to-count)/total}
  }
  // The visit owns the frame clock. Winding is an explicit button action.
  // Ending a drag, closing, or losing focus leaves the latest count intact.
  function advance(dt:number) {
    if(root.hidden)return
    quiet=Math.max(0,quiet-dt)
    const moving=held?.axis!=='tag'&&lift!==Number(lifted), before=count
    if(moving) lift=reduced()?Number(lifted):clamp(lift+(lifted?dt:-dt)/.34)
    if(winding){
      const {from,to,duration}=winding
      winding.elapsed+=dt
      const p=reduced()?1:clamp(winding.elapsed/duration)
      set(from+(to-from)*p*p*(3-2*p))
      if(p===1)winding=undefined
    }
    if(moving&&before===count)draw?.(count,lift)
  }
  function cancel(){
    winding=undefined
    if(!held)return
    const id=held.id
    held=undefined
    if(paper.hasPointerCapture(id))paper.releasePointerCapture(id)
  }
  function toggleTag(){
    lifted=!lifted
    if(reduced())lift=Number(lifted)
    sound()
    render()
  }
  first.onclick=()=>{cancel();toggleTag()}
  turn.onclick=()=>{cancel();animate(count===total?0:total)}
  // At phone widths the last two marks may share one screen pixel. Let
  // a finger finish the roll there, keeping all 375 keyboard stops distinct.
  let sliding=false
  const nearEnd=(n:number,width:number)=>total-n<=Math.min(6,2*total/width)?total:n
  range.onpointerdown=()=>{cancel();sliding=true}
  range.onkeydown=range.onblur=range.onchange=range.onpointercancel=()=>{sliding=false}
  range.oninput=()=>{
    cancel()
    const n=range.valueAsNumber
    const next=sliding?nearEnd(n,range.clientWidth):n
    if(next!==n)range.valueAsNumber=next
    set(next)
  }
  surface.onpointerdown=e=>{
    if(!e.isPrimary||e.button||held)return
    cancel()
    paper.setPointerCapture(e.pointerId)
    const bounds=paper.getBoundingClientRect()
    // The unwinding coil shrinks as it travels, the other spool stays wound.
    const travel=sheet/2+rollRadius(sheet)-rollRadius(0)
    held={id:e.pointerId,x:e.clientX,y:e.clientY,from:count,width:bounds.width*travel/1000,
      height:Math.max(36,bounds.height*.52),tag:e.target===slip,start:lift}
  }
  function drag(e:PointerEvent){
    if(held?.id!==e.pointerId)return
    const dx=e.clientX-held.x,dy=e.clientY-held.y
    if(!held.axis) {
      if(Math.max(Math.abs(dx),Math.abs(dy))<(e.pointerType==='touch'?6:3))return
      if(Math.abs(dy)>Math.abs(dx)){
        if(!held.tag)return
        held.axis='tag'
      } else held.axis='paper'
    }
    if(held.axis==='tag') {
      if(!reduced()) {
        lift=clamp(held.start-dy/held.height)
        draw?.(count,lift)
      }
    } else set(nearEnd(held.from+total*dx/held.width,held.width))
  }
  surface.onpointermove=drag
  // A quick horizontal drag can otherwise become a native fling, swallowing
  // the next button tap. Leave vertical page scrolling and pinch zoom alone.
  surface.addEventListener('touchmove',e=>{
    if(held?.axis&&e.touches.length===1&&e.cancelable)e.preventDefault()
  },{passive:false})
  surface.onpointerup=e=>{
    if(held?.id!==e.pointerId)return
    drag(e)
    const distance=(held.y-e.clientY)*(lifted?-1:1)
    if(held.tag&&(!held.axis||held.axis==='tag'&&distance>held.height*.22))toggleTag()
    cancel()
  }
  surface.onpointercancel=surface.onlostpointercapture=e=>{
    if(held?.id===e.pointerId)cancel()
  }
  function interrupt(){cancel();resize()}
  function close(){
    if(root.hidden)return
    cancel()
    window.removeEventListener('resize',interrupt)
    window.removeEventListener('blur',cancel)
    document.removeEventListener('visibilitychange',cancel)
    root.hidden=true
    paper.width=paper.height=1
    for(const sibling of blocked)sibling.inert=false
    blocked=[]
    onExit()
  }
  const exit=get('rollExit')
  exit.onclick=close
  root.onkeydown=e=>{
    if(e.key!=='Tab')return
    const wrap=e.shiftKey?e.target===exit:e.target===turn
    if(wrap){
      e.preventDefault()
      const target=e.shiftKey?turn:exit
      target.focus()
    }
  }
  return {
    open(){
      if(!root.hidden)return
      blocked=Array.from(visit.children).filter((s):s is HTMLElement=>s instanceof HTMLElement&&s!==root&&!s.inert)
      for(const sibling of blocked)sibling.inert=true
      root.hidden=false
      lift=Number(lifted)
      quiet=0
      draw??=paint(paper)
      root.scrollTop=0
      resize()
      window.addEventListener('resize',interrupt)
      window.addEventListener('blur',cancel)
      document.addEventListener('visibilitychange',cancel)
      first.focus({preventScroll:true})
      const box=first.getBoundingClientRect()
      if(box.bottom>root.clientHeight||box.top<0)first.scrollIntoView({block:'nearest'})
    },
    close,
    advance,
    reset(){
      cancel()
      lifted=found=false
      count=quiet=lift=0
      lesson.textContent=''
      render()
    }
  }
}
