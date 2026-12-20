// An entire visit without a pointer or W/A/S/D. The only interventions are
// key events and the frame clock. Read the camera back from WebGL uniforms.
import {chromium} from 'playwright'
import {observe} from './observe.mjs'
import {pathToFileURL} from 'node:url'
import {resolve,join} from 'node:path'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const [input,out]=process.argv.slice(2)
const file=resolve(input)
const sha=data=>createHash('sha256').update(data).digest('hex')
const log={method:'Chromium, trusted keyboard, offline, controlled animation time. WebGL view matrix readback.',offline:sha(await readFile(file)),marks:[],errors:[]}
await mkdir(out)
const b=await chromium.launch({args:['--disable-background-networking','--enable-unsafe-swiftshader']})
const page=await b.newPage({offline:true,viewport:{width:832,height:520}})
try {
 page.on('pageerror',e=>log.errors.push(String(e)))
 page.on('console',e=>{if(e.type()==='error')log.errors.push(e.text().slice(0,2048))})
 page.on('request',r=>{if(/^https?:/.test(r.url()))log.errors.push(r.url())})
 await page.addInitScript(observe,{freeze:true})
 await page.goto(pathToFileURL(file).href)
 const clock=600000
 let time=0, eye
 const step=async ms=>{time+=ms;eye=(await page.evaluate(t=>window.step(t),clock+time)).eye;return eye}
 const wait=async ms=>{while(ms>.0001){const amount=Math.min(ms,360);await step(amount);ms-=amount}}
 const key=page.keyboard
 const press=async k=>{await key.press(k);await step(25)}
 const focus=()=>page.evaluate(()=>document.activeElement.id)
 const hold=async(k,ms)=>{
   assert(ms>=16)
   await key.down(k)
   await step(16)
   await wait(ms-16)
   await key.up(k)
   await step(235)
 }
 async function mark(label){
   await step(225)
   const name=label+'.png'
   const shot=await page.screenshot({path:join(out,name)})
   const point={name,ms:time,eye,focus:await focus(),sha256:sha(shot)}
   log.marks.push(point)
   console.log(label,time.toFixed(0),eye.x.toFixed(3),eye.z.toFixed(3),eye.yaw.toFixed(3),eye.pitch.toFixed(3),point.focus)
   return eye
 }
 const same=(a,q)=>{for(const k of ['x','y','z','yaw','pitch'])assert(Math.abs(a[k]-q[k])<.00002,k)}
 await step(12);await step(16)
 await page.waitForFunction(()=>document.getElementById('loading').hidden,null,{polling:40,timeout:30000})
 assert(!await page.isVisible('#flat'))
 await wait(1620)
 assert(eye)
 await mark('door')
 await press('Enter')
 await wait(1330)
 assert.equal(eye.phase,'explore')
 assert.equal(await focus(),'view')
 assert(Math.abs(eye.z-3)<.00001)
 const right='ArrowRight', left='ArrowLeft', up='ArrowUp', down='ArrowDown'
 const quarter=500*Math.PI/1.58
 await hold(up,6000)
 const crossing=await mark('column')
 log.turnHint=await page.innerText('#closer')
 assert.match(log.turnHint,/left.*←.*harbour/)
 assert(eye.z< -4.2&&eye.z> -4.7)
 await hold(left,quarter)
 await hold(up,3290)
 await hold('PageUp',210)
 assert(eye.pitch>.1)
 await hold('PageDown',222)
 await mark('sea')
 assert(eye.x< -3.97&&Math.abs(eye.z-crossing.z)<.02&&Math.abs(eye.yaw+Math.PI/2)<.002)
 await hold(down,3290)
 await hold(right,quarter)
 await press('Home')
 assert(Math.abs(eye.x)<.02&&Math.abs(eye.pitch)<.0001&&Math.abs(eye.yaw)<.0001)
 await hold(up,6650)
 await hold(right,quarter)
 await hold(up,3020)
 await hold(left,641)
 await hold('PageDown',77)
 const shelf=await mark('shelf')
 assert(await page.isVisible('#discover'))
 assert.match(await page.innerText('#discover'),/tags by the lamp/)
 await press('e')
 assert(await page.isVisible('#lostRoll'))
 assert.equal(await focus(),'rollFirst')
 await press('Enter')
 await step(350)
 await press('Tab')
 assert.equal(await focus(),'rollExtent')
 await press('End')
 await step(350)
 assert.equal(await page.inputValue('#rollExtent'),'375')
 await mark('open')
 await press('Escape')
 assert.equal(await focus(),'view')
 same(shelf,await step(220))
 await hold(right,641)
 await hold(down,3020)
 await hold(left,quarter)
 await hold(up,4040)
 await hold('PageDown',302)
 const table=await mark('bronze')
 assert(await page.isVisible('#go'))
 await press('Enter')
 assert.equal(eye.phase,'measure')
 await press('Home')
 for(let i=0;i<31;i++)await key.press(right)
 assert.equal(await page.textContent('#length'),'31.58')
 await mark('measure')
 await press('Enter')
 assert.equal(eye.phase,'compare')
 await mark('accounts')
 await press('Escape')
 await press('Escape')
 assert.equal(await focus(),'view')
 same(table,await step(200))
 assert.equal(eye.phase,'explore')
 await hold(left,quarter*2)
 await press('Home')
 await mark('return')
 assert(Math.abs(Math.abs(eye.yaw)-Math.PI)<.002&&Math.abs(eye.pitch)<.0001)
 assert.deepEqual(log.errors,[])
 const inputs=await page.evaluate(()=>visitTrace.inputs)
 assert(inputs.every(i=>i.trusted&&(!i.key||!['w','a','s','d'].includes(i.key.toLowerCase()))&&!i.type.startsWith('pointer')))
 assert.equal(inputs.filter(i=>i.type==='keydown').length,inputs.filter(i=>i.type==='keyup').length)
 log.complete=true
}finally{
 Object.assign(log,await page.evaluate(()=>({inputs:visitTrace.inputs,frames:visitTrace.frames})))
 await writeFile(join(out,'arrows.json'),JSON.stringify(log,null,2)+'\n')
 await b.close()
}
