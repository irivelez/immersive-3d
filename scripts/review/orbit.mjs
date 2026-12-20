import {chromium} from 'playwright'
import {createHash} from 'node:crypto'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {join,resolve} from 'node:path'
import {observe} from './observe.mjs'
import {software,driverName} from './software.mjs'
const file=resolve(process.argv[2]), out=resolve(process.argv[3])
const width=832,height=520,url=pathToFileURL(file).href
const sha256=createHash('sha256').update(await readFile(file)).digest('hex')
await mkdir(out,{recursive:true})
process.env.ALEX_MESA??='1'
const b=await chromium.launch(software())
try{
const c=await b.newContext({offline:true,serviceWorkers:'block',viewport:{width,height},recordVideo:{dir:out,size:{width,height}}})
await c.addInitScript(observe,{record:true})
let p=await c.newPage(),video=p.video()
const errors=[];p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,400))});p.on('pageerror',e=>errors.push(String(e)))
await p.goto(url)
await p.waitForFunction(()=>document.querySelector('#loading').hidden,null,{timeout:35000})
const driver=await p.evaluate(driverName)
const eye=()=>p.evaluate(()=>window.eye)
const turn=t=>Math.atan2(Math.sin(t),Math.cos(t))
const click=async id=>{const {x,y,width:w,height:h}=await p.locator('#'+id).boundingBox();await p.mouse.click(x+w/2,y+h/2)}
const snap=async key=>{await p.screenshot({path:join(out,key+'.jpg'),quality:92})}
await click('sound');await click('direct')
await p.waitForFunction(()=>window.eye?.phase==='table')
await p.waitForTimeout(640);await snap('off')
await p.keyboard.down('d');await p.keyboard.down('ArrowLeft')
let prev=0,now=0,rot=true,count=0,start=Date.now(),ms=0,rMax=0,rMin=5
while(now<6.4&&Date.now()-start<15000) {
 let e=await eye()
 if(e.ms===ms){await p.waitForTimeout(20);continue}
 ms=e.ms
 let angle=Math.atan2(e.x,e.z+19.15),r=Math.hypot(e.x,e.z+19.15)
 let target=turn(e.yaw+angle)>-.21
 if(target!==rot){rot=target;await p.keyboard[target?'down':'up']("ArrowLeft")}
 rMax=Math.max(rMax,r);rMin=Math.min(rMin,r)
 now+=turn(angle-prev);prev=angle;count++
}
await p.keyboard.up('d');await p.keyboard.up('ArrowLeft')
await p.waitForTimeout(580);await snap('rest')
await p.keyboard.down('s');await p.waitForTimeout(1150);await p.keyboard.up('s')
await p.waitForTimeout(470);await snap('retreat')
console.log('orbited degrees, frames, min/max r:', now*180/Math.PI,count,rMin,rMax,await eye(),errors)
const science={}
if(process.env.SCIENCE){
 await p.keyboard.press('w',{delay:650})
 await p.waitForTimeout(480)
 await p.keyboard.press('e')
 await p.waitForFunction(()=>window.eye?.phase==='measure',null,{timeout:6500})
 await p.keyboard.press('Home')
 for(let i=0;i<5;i++)await p.keyboard.press('PageUp')
 await p.keyboard.press('ArrowRight')
 await p.waitForTimeout(250)
 science.mm=await p.locator('#length').innerText()
 science.degrees=await p.locator('#degrees').innerText()
 await snap('measure')
 if(science.mm==='31.58') {
  await p.keyboard.press('Enter')
  await p.waitForFunction(()=>window.eye?.phase==='compare',null,{timeout:6500})
  science.cleomedes=await p.locator('#answer').innerText()
  science.strabo=await p.locator('#record').innerText()
  const gap=p.locator('[data-key=distance]')
  await gap.click({timeout:8500})
  const arc=p.locator('#arc')
  await arc.press('End')
  for(let i=0;i<3;i++)await p.keyboard.press('PageDown')
  for(let i=0;i<4;i++)await p.keyboard.press('ArrowLeft')
  await p.waitForTimeout(330)
  science.distance=await arc.inputValue()
  science.sensitivity=await p.locator('#result').innerText()
  science.model=await p.locator('#model').innerText()
  await snap('sensitivity')
 }
 console.log(science)
}
await p.evaluate(()=>window.finishAudio())
const rec=await p.evaluate(async()=>await new Promise(resolve=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.readAsDataURL(window.recorded)}))
await writeFile(join(out,'audio.webm'),Buffer.from(rec.split(',')[1],'base64'))
const trace=await p.evaluate(()=>window.visitTrace)
await writeFile(join(out,'orbit.json'),JSON.stringify({file,sha256,driver,errors,width,height,fov:54,toneMapping:'AgX 1.24',degrees:now*180/Math.PI,rMax,rMin,science,...trace}))
await c.close()
console.log('video path',video.path&&await video.path())
if(errors.length||now<2*Math.PI||rMin<1.10||rMax>1.27)throw Error('Orbit incomplete or outside rim')
if(process.env.SCIENCE&&!(science.mm==='31.58'&&science.degrees.includes('7.20')&&science.distance==='5040'&&science.sensitivity.includes('252,000')&&science.model.includes('+2.88')))throw Error('Check measured values')
}finally{await b.close()}
