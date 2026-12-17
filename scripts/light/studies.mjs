// Authored poses and aperture continuity checks. Never included in the web app.
import {build} from 'vite'
import {chromium} from 'playwright'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.argv[2]||'test-results/studies')
await mkdir(out,{recursive:true})
const entry=resolve('apps/web/src/study-camera.ts')
const code=`import {createStage} from './stage'
import {prepareSurfaces} from './baked-surfaces'
import {prepareDaylight} from './daylight'
import {voices} from './sound'
export async function boot(){
 await Promise.all([prepareSurfaces(),prepareDaylight()])
 const view=document.getElementById('view')
 const stage=createStage(view)
 const pose={phase:'arrival',distance:0,readerTime:0,bounce:true,time:0,trial:5000,mm:0,pitch:0,yaw:0,reduced:false,shelf:false}
 window.pose=(options,kind,quality)=>{
   const state={...pose,...options}
   stage.render(state,0,true)
   return view.toDataURL(kind,quality)
 }
 window.info=()=>stage.info()
 window.mix=async steps=>{
   window.scoreT=0
   const ctx=new OfflineAudioContext(2,steps.length*2400,48000)
   const bed=voices(ctx)
   bed.volume(true)
   for(const p of steps){
     window.scoreT=p.time
     bed.update(.05,p.distance,p.readerTime,p.yaw,p.phase)
   }
   bed.volume(false)
   const result=await ctx.startRendering()
   const samples=new Int16Array(result.length*2)
   for(let c=0;c<2;c++){
     const ch=result.getChannelData(c)
     for(let i=0;i<result.length;i++)samples[2*i+c]=Math.min(32767,Math.max(-32768,ch[i]*32767))
   }
   const bytes=new Uint8Array(samples.buffer)
   let audio=''
   for(let i=0;i<bytes.length;i+=16384)audio+=String.fromCharCode(...bytes.subarray(i,i+16384))
   return btoa(audio)
 }
}`
const result=await build({root:'apps/web',configFile:false,logLevel:'error',build:{write:false,lib:{entry,formats:['iife'],name:'Experiment',fileName:'camera'}},
plugins:[{name:'test-hook',enforce:'pre',resolveId:id=>id===entry?entry:null,load:id=>id===entry?code:null,transform(s,id){
 if(id.endsWith('/src/sound.ts'))return s.replace('function voices(', 'export function voices(').replaceAll('context.currentTime','window.scoreT')
 if(id.endsWith('/src/stage.ts'))return s.replace('return {render,resize,dragLength,pickShelf}', 'return {render,resize,dragLength,info:()=>({...renderer.info.render,...renderer.info.memory,programs:renderer.info.programs.length})}')
}}]})
const b=await chromium.launch({args:['--enable-unsafe-swiftshader']})
const archive={}
try{
for(const [name,width,height] of [['wide',1280,800],['tall',585,1266],['checks',640,400],['walk',800,500]]){
 if((name==='walk'&&!process.argv[3])||(process.argv[3]&&process.argv[3]!==name))continue
 const page=await b.newPage({viewport:{width,height}})
 const errors=[]
 page.on('pageerror',e=>errors.push(String(e)))
 page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.log(m.text().slice(0,1200))}})
 await page.setContent('<canvas id="view" style="width:100vw;height:100vh;"></canvas>')
 await page.addScriptTag({content:(Array.isArray(result)?result[0]:result).output[0].code})
 await page.evaluate(()=>Experiment.boot())
 async function pose(label,p={},kind='jpg',quality=.95){
   const data=await page.evaluate(([p,format,quality])=>window.pose(p,'image/'+format,quality),[p,kind==='jpg'?'jpeg':kind,quality])
   assert.deepEqual(errors,[])
   const bytes=Buffer.from(data.split(',')[1],'base64')
   await writeFile(resolve(out,label+'.'+kind),bytes)
   archive[label]={width,height,state:p,bytes:bytes.length,info:await page.evaluate(()=>window.info())}
   console.log(label,bytes.length,archive[label].info.calls,archive[label].info.programs)
 }
 if(name==='walk'){
   const smooth=x=>{const s=Math.min(1,Math.max(0,x)); return s*s*(3-2*s)}
   const track=Array.from({length:448},(_,i)=>{
     const time=i/20,t=Math.max(0,time-.45)
     const pause=smooth((t-8.8)/3.1)*(1-smooth((t-14.4)/2.8))
     const distance=Math.min(21,1.25*(Math.min(t,10.55)+Math.max(0,t-15.05)))
     return {distance,readerTime:t,time,phase:distance===21?'table':'approach',yaw:.705*pause,pitch:-.049*pause}
   })
   const audio=await page.evaluate(t=>window.mix(t),track)
   await writeFile(resolve(out,'walk.s16'),Buffer.from(audio,'base64'))
   for(const [i,p] of track.entries())await pose('frame'+String(i).padStart(4,'0'),p)
 } else if(name!=='checks'){
   await pose(name)
   await pose('arrival-'+name,{},'webp',.76)
   if(name==='wide'){
    await pose('arcade',{distance:7.25,readerTime:5.8,phase:'approach'})
    await pose('shelf',{distance:13,readerTime:13.44,phase:'approach',shelf:true})
    await pose('table',{distance:21,readerTime:17,phase:'table'})
    await pose('compare',{distance:21,readerTime:17,phase:'compare',trial:5040,mm:31.58,reduced:true})
   }
 }else{
   for(const bounce of [true,false]){
    await pose(bounce?'lit':'unlit',{bounce,distance:6.25,readerTime:5,phase:'approach',yaw:-.51,pitch:-.19},'png')
   }
   for (const yaw of [0,Math.PI]) for (const side of [-1,1]){
     await pose((yaw?'back':'face')+(side===1?'B':'A'),{yaw,distance:4.6+side*.000005,readerTime:4,phase:'approach'},'png')
   }
 }
 await page.close()
}
}finally{await b.close()}
await writeFile(resolve(out,'renders-'+(process.argv[3]||'all')+'.json'),JSON.stringify(archive,null,2))
