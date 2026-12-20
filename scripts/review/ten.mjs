// Ten seconds of an ordinary visit, advancing the browser's animation
// callbacks in fixed increments to compare intervals between images.
// Never use the playback cadence as a performance measurement.
import {chromium} from 'playwright'
import {observe} from './observe.mjs'
import {pathToFileURL} from 'node:url'
import {resolve,join} from 'node:path'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const [entry,folder]=process.argv.slice(2)
const sha=data=>createHash('sha256').update(data).digest('hex')
const target=resolve(folder)
const info={offline:sha(await readFile(entry)),size:[768,432],clock:30,errors:[],frames:[]}
await mkdir(target)
const b=await chromium.launch({args:['--disable-background-networking','--enable-unsafe-swiftshader']})
const page=await b.newPage({offline:true,viewport:{width:info.size[0],height:info.size[1]}})
try{
 page.on('pageerror',err=>info.errors.push(String(err)))
 page.on('console',m=>{if(m.type()==='error')info.errors.push(m.text().slice(0,1200))})
 page.on('request',r=>{if(!/^(file:|blob:|data:)/.test(r.url()))info.errors.push('Unexpected request')})
 // The audio graph stays off. The recorder reads the shadow sent to WebGL,
 // from which we recover the reader's position independently of the camera.
 await page.addInitScript(observe,{freeze:true,record:true})
 await page.goto(pathToFileURL(resolve(entry)).href)
 const stamp=t=>page.evaluate(t=>window.step(t),t)
 const t0=600000
 await stamp(t0-2000)
 await stamp(t0-1984)
 await page.waitForFunction(()=>document.getElementById('loading').hidden,null,{polling:30,timeout:40000})
 assert(!await page.isVisible('#flat'))
 for(let n=5;n>0;n--)await stamp(t0-16-340*(n-1))
 const kb=page.keyboard
 await kb.press('Enter')
 for(let i=0;i<=300;i++){
   if(i===31)await kb.down('ArrowUp')
   if(i===211)await kb.up('ArrowUp')
   if(i===251)await kb.down('ArrowLeft')
   if(i===281)await kb.up('ArrowLeft')
   const {eye,changed}=await stamp(t0+i*(1000/info.clock))
   const file='f'+('00'+i).slice(-3)+'.png'
   const img=await page.screenshot({path:join(target,file)})
   info.frames.push({i,t:i/info.clock,eye,changed,file,sha256:sha(img)})
   assert(eye.phase==='explore'&&eye.mode==='free'&&!eye.shelf&&eye.reader)
   if(!(i%30))console.log(i,eye.x.toFixed(3),eye.z.toFixed(3),eye.yaw.toFixed(3),eye.reader.z.toFixed(3),eye.buffer.join('×'))
 }
 assert.deepEqual(info.errors,[])
 const eyes=info.frames.map(e=>e.eye)
 const first=eyes[0],last=eyes.at(-1)
 const place=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
 assert(place(first,eyes[30])<.00001&&place(first.reader,eyes[30].reader)>.85)
 assert(last.z< -4.3&&last.z> -4.6&&Math.abs(last.x)<.0001)
 assert(Math.abs(last.yaw+1.58)<.00002)
 assert(place(eyes[224],last)<.00001&&place(eyes[224].reader,last.reader)>2)
 info.inputs=await page.evaluate(()=>visitTrace.inputs)
 assert(info.inputs.length===6&&info.inputs.every(k=>k.trusted))
 info.complete=true
}finally{
 await writeFile(join(target,'walk.json'),JSON.stringify(info,null,2))
 await b.close()
}
