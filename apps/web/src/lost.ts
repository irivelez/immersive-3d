import './lost.css'

// A1 / A2. Athenaeus 6.43 reports the opening and length of a work on
// feasts. The vessel, tags and strokes are modern visual interpretations.
const sheet = 552, total = 375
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
  c.fillStyle='#e4bc77'
  c.fillRect(0,0,tile.width,tile.height)
  for(const vertical of [true,false]){
    c.save()
    if(vertical)c.transform(0,1,1,0,0,0)
    const w=vertical?366:960, h=vertical?960:366
    for(let i=0;i<2700;i++){
      const x=(rand()-.5)*w*2,y=rand()*h
      c.fillStyle=rand()<.5?'#fff8c7':'#5f2d0a'
      c.globalAlpha=.025+.085*rand()
      c.fillRect(x,y,rand()*w,rand()**4*3+.4)
    }
    c.restore()
  }
  for(let i=0;i<2400;i++){
    c.fillStyle=rand()<.5?'#55260741':'#fff6ba8c'
    c.fillRect(rand()*960,rand()*366,rand()**4*4+1,rand()+.3)
  }
  return tile
}

function paint(canvas:HTMLCanvasElement) {
  const c=canvas.getContext('2d')
  if(!c)return ()=>{}
  const fibre=papyrus()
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
    c.drawImage(fibre,0,0,2*r,360,-r,30,2*r,360)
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
  function seal(lifted:boolean) {
    if(!c)return
    c.save()
    c.translate(136,210)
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
    if(lifted) {
      c.font='italic 22px Georgia, serif'
      c.textAlign='center'
      for(const [i,line] of ['ἐπειδή μοι','πολλάκις','ἐπέστειλας'].entries())
        c.fillText(line,0,i*29-45)
    } else {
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
    }
    c.restore()
  }
  return (count:number,lifted:boolean)=>{
    const exposed=count*sheet/total
    // Effective thickness includes the air in a loose wrap. The remaining
    // cross-sectional area of the winding falls with exposed length.
    const r=Math.sqrt(32**2+(sheet-exposed)*8/Math.PI)
    const w=272+exposed
    const left=500-w*.5
    c.setTransform(canvas.width/1000,0,0,canvas.height/420,0,0)
    c.clearRect(0,0,1000,420)
    c.save()
    c.translate(left,0)
    c.drawImage(fibre,0,0,w,340,0,40,w,340)
    c.fillStyle=grad(0,w,'#9053245b','#fffbc346','#fffadc16','#6e361541')
    c.fillRect(0,40,w,340)
    c.fillStyle='#793619aa'
    for(const y of [51,55,365,369])c.fillRect(0,y,w,1.3)
    seal(lifted)
    // Fifteen columns, each with 25 brush marks. The exposed line count
    // governs the advancing edge. No missing text is filled in.
    for(let i=0;i<count;i++){
      const col=Math.floor(i/25),row=i%25
      const x=266+col*(sheet/15)
      const width=Math.min(w-x,23+Math.sin(i*378)*3)
      if(width<=0)continue
      const y=81+row*10+Math.floor(row/5)*5
      c.fillStyle=row%5===0?'#9f3f1e':'#41291ac9'
      c.fillRect(x,y,width,2.8)
      c.fillStyle='#603a1a66'
      c.fillRect(x+1,y+3,width*.7,1)
    }
    c.fillStyle=grad(0,70,'#291205e0','#572a127a','#71390700')
    c.fillRect(0,40,70,340)
    c.fillStyle=grad(w-38,38,'#71390700','#572a1266','#291205b9')
    c.fillRect(w-38,40,38,340)
    spindle(-29,36,.44)
    spindle(w+r-3,r,(Math.sqrt(32**2+sheet*8/Math.PI)-r)*2*Math.PI/8)
    c.restore()
  }
}

export function createRoll(visit:HTMLElement, onExit:()=>void, rub?:()=>void){
  const root=document.createElement('section')
  root.id='lostRoll'
  root.hidden=true
  root.setAttribute('aria-labelledby','rollTitle')
  root.innerHTML=`
    <div class="rollEdges">
      <button class="link" id="rollExit">Return</button>
      <a href="https://www.attalus.org/old/athenaeus6b.html#244" target="_blank" rel="noreferrer">Athenaeus 6.43</a>
    </div>
    <div class="rollInner">
      <div class="kicker">Catalogue of lost knowledge</div>
      <h2 id="rollTitle">Chaerephon’s book on feasts</h2>
      <p id="rollWords" aria-live="polite">Lift the first tag to read the opening.</p>
      <canvas id="rollPaper" aria-hidden="true"></canvas>
      <div class="rollHands">
        <button id="rollFirst" aria-pressed="false">Lift the tag</button>
        <input id="rollExtent" type="range" aria-label="Unroll the papyrus" min="0" max="375" value="0" step="1">
        <button id="rollTurn">Unroll</button>
      </div>
      <p id="rollCount">Drag the paper to the right. Each mark stands for a line.</p>
      <p id="rollLesson" role="status"></p>
      <p class="rollSource">Athenaeus cites a list by Callimachus. The English is a modern rendering. The tags are imagined.</p>
    </div>`
  visit.append(root)
  const get=<T extends HTMLElement=HTMLElement>(id:string)=>root.querySelector<T>('#'+id)!
  const paper=get<HTMLCanvasElement>('rollPaper')
  const range=get<HTMLInputElement>('rollExtent')
  const first=get('rollFirst'), turn=get('rollTurn'), words=get('rollWords')
  const countLabel=get('rollCount'), lesson=get('rollLesson')
  const reduced=()=>!!visit.querySelector<HTMLInputElement>('#reduce')?.checked||matchMedia('(prefers-reduced-motion:reduce)').matches
  let count=0, lifted=false, found=false, frame=0, lastRub=-100
  let draw:ReturnType<typeof paint>|undefined
  let held:{id:number,x:number,from:number,width:number}|undefined
  let blocked:HTMLElement[]=[]
  function sound(){
    const now=performance.now()
    if(now-lastRub>=45){rub?.();lastRub=now}
  }
  function render(){
    const open=count===total
    if(open&&!found){
      found=true
      lesson.textContent='The catalogue remembers 375 lines. It cannot tell us what followed the opening.'
    }
    range.value=String(count)
    range.setAttribute('aria-valuetext',count+(count===1?' mark':' marks')+' revealed out of '+total)
    turn.textContent=open?'Wind back':'Unroll'
    first.textContent=lifted?'Lower tag':'Lift the tag'
    first.setAttribute('aria-pressed',String(lifted))
    const quote=lifted?'“Since you have written to me so often…”':'Lift the first tag to read the opening.'
    if(words.textContent!==quote)words.textContent=quote
    words.classList.toggle('raised',lifted)
    countLabel.textContent=count?count+(count===1?' mark':' marks')+' · one per reported line':found?'375 lines recorded':'Drag the paper to the right. Each mark stands for a line.'
    draw?.(count,lifted)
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
    cancelAnimationFrame(frame)
    if(reduced()||to===count){set(to);return}
    const from=count, t0=performance.now()
    const duration=250+480*Math.abs(to-count)/total
    function update(now:number){
      const p=clamp((now-t0)/duration)
      set(from+(to-from)*p*p*(3-2*p))
      if(p<1)frame=requestAnimationFrame(update)
    }
    frame=requestAnimationFrame(update)
  }
  function release(){
    if(!held)return
    const id=held.id
    held=undefined
    if(paper.hasPointerCapture(id))paper.releasePointerCapture(id)
    animate(0)
  }
  function cancel(){
    release()
    cancelAnimationFrame(frame)
  }
  first.onclick=()=>{lifted=!lifted;sound();render()}
  turn.onclick=()=>{cancel();animate(count===total?0:total)}
  range.oninput=()=>{cancel();set(range.valueAsNumber)}
  paper.onpointerdown=e=>{
    if(!e.isPrimary||e.button||held)return
    cancel()
    paper.setPointerCapture(e.pointerId)
    held={id:e.pointerId,x:e.clientX,from:count,width:paper.clientWidth*.276}
  }
  paper.onpointermove=e=>{
    if(held?.id===e.pointerId)set(held.from+total*(e.clientX-held.x)/held.width)
  }
  paper.onpointerup=paper.onpointercancel=paper.onlostpointercapture=e=>{
    if(held?.id===e.pointerId)release()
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
  get('rollExit').onclick=close
  return {
    open(){
      if(!root.hidden)return
      blocked=Array.from(visit.children).filter((s):s is HTMLElement=>s instanceof HTMLElement&&s!==root&&!s.inert)
      for(const sibling of blocked)sibling.inert=true
      root.hidden=false
      draw??=paint(paper)
      root.scrollTop=0
      resize()
      window.addEventListener('resize',interrupt)
      window.addEventListener('blur',cancel)
      document.addEventListener('visibilitychange',cancel)
      first.focus({preventScroll:true})
    },
    close,
    reset(){
      cancel()
      lifted=found=false
      count=0
      lesson.textContent=''
      render()
    }
  }
}
