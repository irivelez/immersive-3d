// Render short original character studies with the actual hall and daylight.
// Run from the repository root. All lenses except "visit" are diagnostic.
import {build} from 'vite'
import {chromium} from 'playwright'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
const out=resolve(process.argv[2]||'test-results/reader')
const mode=process.argv[3]||'overview'
const size=Number(process.argv[4]||520)
const entry=resolve('apps/web/src/reader-study.ts')
const code=`
import * as T from 'three'
import {createReader} from './reader'
import {daylight,prepareDaylight} from './daylight'
import {prepareSurfaces} from './baked-surfaces'
import {createRoom} from './room'
import {createScholars} from './scholars'
import {createHarbour} from './harbour'
import {createInstrument} from './instrument'
export async function boot(size) {
  await Promise.all([prepareDaylight(),prepareSurfaces()])
  const renderer=new T.WebGLRenderer({antialias:true})
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.setSize(size,size,false)
  const camera=new T.PerspectiveCamera(52,1,.015,260)
  const scene=new T.Scene()
  const room=createRoom(scene), sea=createHarbour(scene), people=createScholars(scene)
  const reader=createReader(scene)
  const light=daylight(scene,reader.root)
  const dial=createInstrument(scene)
  let prev=0
  window.pose=({time,eye,look,fov=54,waiting=false,dt=0,reduce=false})=>{
    reader.update(time,dt||Math.max(0,time-prev),reduce,waiting)
    prev=time
    reader.root.updateMatrixWorld(true)
    camera.position.copy(reader.root.localToWorld(new T.Vector3(...eye)))
    camera.lookAt(reader.root.localToWorld(new T.Vector3(...look)))
    camera.fov=fov
    camera.updateProjectionMatrix()
    const {x,z}=camera.position
    room(time,-z,reduce,x)
    people(time,reduce)
    sea(time,reduce)
    light(true)
    dial.update(0,false,time,reduce,5000,z,x)
    renderer.render(scene,camera)
    return {data:renderer.domElement.toDataURL('image/jpeg',.96),
      calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,
      camera:camera.position.toArray()}
  }
}`
const result=await build({
 root:'apps/web',configFile:false,logLevel:'error',
 build:{write:false,lib:{entry,formats:['iife'],name:'Study',fileName:'reader'}},
 plugins:[{name:'pose',resolveId:id=>id===entry?entry:null,load:id=>id===entry?code:null}]
})
const views=[]
function add(name,time,eye,look,fov,other={}) {views.push({name,time,eye,look,fov,...other})}
function faces(time,suffix) {
  add('front'+suffix,time,[0,1.6,-.73],[0,1.57,-.03],33)
  add('quarter'+suffix,time,[-.49,1.58,-.58],[0,1.55,-.03],33)
  add('profile'+suffix,time,[.8,1.58,0],[0,1.57,-.03],33)
  add('locks'+suffix,time,[-.2,1.56,.72],[0,1.45,.01],45)
}
function shelf(time,suffix) {
  add('tag'+suffix,time,[1.09,1.6,-.10],[.09,1.37,-.25],42)
  add('pad'+suffix,time,[.77,1.58,-.37],[0,1.46,-.48],26)
  add('over'+suffix,time,[.5,1.76,.36],[.15,1.42,-.4],35)
}
if(mode==='overview'||mode==='body') {
  add('visit',0,[-.84,1.6,4.05],[-.84,1.316,0],54)
  add('front',3,[0,1.35,-2.08],[0,.88,0],54)
  add('back',3,[0,1.35,2.08],[0,.88,0],54)
  add('side',3,[2.08,1.35,0],[0,.88,0],54)
  add('bracelet',3.24,[-.78,.82,.16],[-.21,.79,0],48)
  add('hem',3,[1.08,.37,0],[0,.25,0],58)
}
if(mode==='overview'||mode==='heads') {
  faces(2.75,'-a')
  faces(5,'-b')
}
if(mode==='overview'||mode==='shelf') {
  shelf(13.48,'-a')
  shelf(14.8,'-b')
  add('withdrawn',17,[1.1,1.6,-.06],[.09,1.39,-.25],45)
}
if(mode==='stride'||mode==='feet'||mode==='turn') {
  for(let i=0;i<16;i++) {
    const t=(mode==='turn'?10.26:2.43)+i*.0675
    add(mode+i,t,mode==='feet'? [1.15,.23,0]:[1.92,1.01,.16],
      mode==='feet'?[0,.25,-.05]:[0,.87,0],mode==='feet'?56:54)
  }
}
if(mode==='reach'||mode==='return'||mode==='lift') {
  for(let i=0;i<=14;i++) {
    const t=(mode==='return'?15.4:mode==='lift'?12.08:13.4)+i*.10
    add(mode+i,t,[1.1,1.6,-.06],[.09,1.39,-.25],45)
  }
}
// Fixed source sampling lets one set of poses be examined at walking speed
// and at quarter time. These diagnostic clips are independent of live FPS.
const motion={
  'hem-motion':[2.33,1.23,[1.27,.43,.12],[0,.30,-.03],58],
  'hair-motion':[5.41,1.39,[-.47,1.62,1.07],[0,1.348,.02],48],
  'slip-motion':[13.28,1.83,[1.08,1.61,-.09],[.09,1.403,-.24],44],
  'lift-motion':[12.12,1.44,[1.02,1.46,.22],[.10,1.2,-.21],53],
  'settle-motion':[15.32,1.66,[1.13,1.41,.29],[.10,1.22,-.16],55],
  'turn-motion':[9.13,1.42,[1.92,1.24,-.63],[0,.79,-.03],58],
  'yield-motion':[3.49,1.8,[.97,1.5,-1.97],[0,.86,0],53],
}
const rate=48
if(motion[mode]) {
  const [start,len,eye,look,fov]=motion[mode]
  for(let i=0;i<=Math.round(rate*len);i++) {
    const offset=i/rate
    const stop=mode==='yield-motion'
    const t=offset-(stop?Math.min(.85,Math.max(0,offset-.29)):0)
    add(mode+'-'+String(i).padStart(3,'0'),start+t,eye,look,fov,
      {waiting:stop&&offset>=.29&&offset<1.14,dt:1/rate})
  }
}
if(mode==='waist'){
  for(const [i,t] of [0,2.73,3,3.27,3.54,5.83,6.39,9.8,12.23,13.48].entries()){
    add('waist'+i,t,t>=12.1?[.71,1.29,-.23]:[0,1.22,-.71],[0,1.081,0],27)
  }
}
if(mode==='sun'){
  faces(5.9,'-light')
  for(const [i,t] of [5.83,6.39].entries()){
    add('shoulder'+i,t,[-.47,1.58,.61],[-.039,1.295,.001],38)
    add('sash'+i,t,[-.26,1.18,.67],[0,1.085,0],34)
    add('palm'+i,t,[.77,.89,.18],[.205,.774,0],44)
    add('flax'+i,t,[-.78,.84,.16],[-.21,.79,0],48)
  }
  add('soles',5.7,[.31,.19,-1.09],[0,.18,-.06],41)
  add('left',5.7,[-1.28,.36,0],[0,.195,0],55)
}
if(mode==='portrait'){
  for(const [i,t] of [2.7,3.13,3.8,7.51,11.86,13.5,14.8,17,22].entries()){
    add('portrait'+i,t,t>=11.5?[.77,1.60,-.19]:[.42,1.6,-.69],[0,1.568,-.03],34)
  }
}
assert(views.length,'Unknown pose study')
await mkdir(out,{recursive:true})
const b=await chromium.launch({args:['--enable-unsafe-swiftshader']})
const records=[]
try{
  const page=await b.newPage({viewport:{width:size,height:size}})
  const errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.addScriptTag({content:(Array.isArray(result)?result[0]:result).output[0].code})
  await page.evaluate(size=>Study.boot(size),size)
  for(const v of views) {
    const {data,...info}=await page.evaluate(v=>window.pose(v),v)
    assert.deepEqual(errors,[])
    await writeFile(resolve(out,v.name+'.jpg'),Buffer.from(data.split(',')[1],'base64'))
    records.push({...v,...info})
  }
}finally{await b.close()}
await writeFile(resolve(out,mode+'.json'),JSON.stringify({size,records},null,2))
console.log('Rendered',records.length,mode,'views to',out)
if(motion[mode]){
  const pattern=resolve(out,mode+'-%03d.jpg')
  const encode=(...args)=>execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y',
    '-framerate',String(rate),'-i',pattern,...args],{stdio:'inherit'})
  encode('-filter_complex','[0:v]split=2[n][s];[s]setpts=4*PTS[slow];[n][slow]concat=n=2:v=1:a=0,fps=24[out]',
    '-map','[out]','-an','-pix_fmt','yuv420p','-threads','2','-crf','15','-c:v','libx264',
    '-movflags','+faststart',resolve(out,mode+'.mp4'))
  const sheet=Array.from({length:16},(_,i)=>'eq(n\\,'+Math.round((views.length-1)*i/15)+')').join('+')
  encode('-vf','select='+sheet+',scale=185:185,tile=4x4',
    '-frames:v','1','-q:v','2',resolve(out,mode+'.jpg'))
}
