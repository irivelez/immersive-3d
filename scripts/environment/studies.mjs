// Fixed exposure views of the original scene builders, without UI or guide.
// node scripts/environment/studies.mjs /absolute/path [width] [pose...]
import {build} from 'vite'
import {chromium} from 'playwright'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.argv[2]||'test-results/court')
const w=Number(process.argv[3])||800, h=Math.round(w/1.6)
const poses={
  // x, z, target X, target Z, target height, seconds, reflected light on
  door: [0,3,0,-13,.481,0],
  sea: [-4.1,-4.5,-22,-6.75,.8,7],
  inlet:[-4.29,-4.7,-25,-14.5,.25,28],
  quay:[-4.37,-8.12,-5.76,-8.87,-.48,3],
  broadside:[-4.47,-9.11,-24,-10.73,-.84,13],
  harborAbove:[-3.21,-17.98,-54,-52,12,13],
  harbour: [-4.1,-15,-25,-20,.52,12],
  pharos: [-3.5,-11,-32,-58,2,7],
  yard: [0,-26.8,0,-35,1.25,19],
  court: [4,-27.4,-6,-29,.2,19],
  reverse: [0,-21,0,-14,.62,18],
  doorway: [0,-6.5,0,1.2,1.72,5],
  east:[.43,1.1,2.13,-.34,1.01,.06],
  jamb:[.87,-.07,2.07,-1.37,.64,.91],
  returning:[1.24,-4,2.74,-1.65,.64,1.27],
  leaves: [0,.7,0,3.3,1.6,10],
  hinges: [-.86,2.95,-.3,3.55,1.43,22],
  rafters:[-.34,-15.3,0,-18.9,7.9,23],
  stacks:[1.55,-10,4.55,-14,1.47,13.45],
  tags:[3.95,-12.9,4.54,-14,1.4765,17],
  touch:[4.1,-13.16,4.54,-14,1.4765,13.48],
  otherSlip:[4.1,-14.91,4.54,-14.1,1.49,17],
  detailSlip:[4.13,-13.23,4.54,-14,1.49,15.3],
  caseEnd:[4.67,-2.03,4.9,-2.6,1.55,10],
  cupboard:[3.84,-11.84,4.6,-11.97,.67,20],
  caseStudy:[4.08,-10.96,4.60,-11.15,1.51,10],
  ladder:[3.26,-4.6,4.24,-5,1.45,10],
  observer:[3.37,-17.05,2.32,-17.35,1.41,18],
  roll:[2.6,-18.19,2.52,-17.37,1.28,14],
  scribe:[-2.72,-11.68,-2.99,-12.97,1.13,15],
  scribe2:[2.71,-9.65,3.3,-8.46,1.01,14],
  page:[-2.68,-16.27,-2.89,-17.2,.87,16],
  study:[-2.68,-22.13,-2.72,-23.5,1.11,9.04],
  scholar:[-2.72,-24.52,-2.72,-23.43,1.13,2.4],
  elderClose:[-3.04,-5.72,-3.38,-6.47,1.24,8.4],
  wrist:[-2.77,-16.41,-2.99,-17.25,.815,16],
  reading:[3.01,-17.17,2.27,-17.41,1.49,12.18],
  debate:[-2.66,-5.2,-2.79,-6.52,1.18,3],
  elder:[-3,-5.46,-3.37,-6.43,1.24,4],
  audience:[-1.74,-5.98,-2.34,-6.58,1.41,8],
  rear:[-1.53,-6.43,-2.81,-6.52,1.15,3.62],
  lit:[0,-3.25,-3,-8.61,-.03,5],
  unlit:[0,-3.25,-3,-8.61,-.03,5,false],
  sun:[-.84,-2.1,1.76,-4.18,.26,3.48],
  shade:[-.81,-6,1.13,-4.15,.26,3.48],
  down:[.12,-4.25,-.54,-4.37,0,7.64],
  stride:[2.64,-2.70,1.06,-1.55,.22,.46],
  crossing:[2.19,-3.49,1.63,-.94,.17,.38],
  front:[.42,-5.2,.84,-2.59,1.03,.74],
  passage:[3.5,-10.12,1.76,-7.85,.17,5.37],
  rim:[-2.76,-3.95,-4.64,-2.34,1.17,15],
  pedestal:[-3.54,-3.71,-4.36,-2.52,.31,13.34],
  floor:[-.87,-8.78,-2.41,-10.52,0,9.54],
  lightwell:[.84,-10.41,-1.323,-11.702,0,7],
  burnish:[3.87,-3.56,1.69,-4.864,0,14],
  tile:[-1.14,-13.73,-1.16,-14.02,0,3],
  grain:[.31,-14.8,-2.66,-17.27,.097,12],
  flood:[1.39,-17.83,-2.8,-19.55,.19,12],
  sailLate:[-4.1,-17.8,-28,-18,.86,176],
  anchorage:[-4.1,-7.6,-31,6.4,.26,305],
}
const selection=process.argv.slice(4)
await mkdir(out,{recursive:true})
const entry=resolve('apps/web/src/environment-camera.ts')
const code=`
import * as T from 'three'
import {prepareDaylight,daylight} from './daylight'
import {createRoom} from './room'
import {createReader} from './reader'
import {createHarbour} from './harbour'
import {createScholars} from './scholars'
import {createInstrument} from './instrument'
import {prepareSurfaces} from './baked-surfaces'
export async function boot(w,h) {
  await Promise.all([prepareDaylight(),prepareSurfaces()])
  const canvas=document.querySelector('canvas')
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.setSize(w,h,false)
  const camera=new T.PerspectiveCamera(54,w/h,.047,260)
  const scene=new T.Scene()
  const costs={}
  let at=performance.now()
  function span(key) {
    const now=performance.now()
    costs[key]=now-at
    at=now
  }
  const room=createRoom(scene)
  span('room')
  const sea=createHarbour(scene)
  span('harbour')
  const scholars=createScholars(scene)
  span('scholars')
  const reader=createReader(scene)
  span('reader')
  const light=daylight(scene,reader.root)
  const dial=createInstrument(scene)
  const tags=scene.getObjectByName('Cataloguing slips')
  // Sample exactly the same pixel windows on the alternate G renders.
  function swatch(x,y) {
    const gl=renderer.getContext(), pixels=new Uint8Array(9*9*4)
    gl.readPixels(Math.floor(x*w)-4,Math.floor((1-y)*h)-4,9,9,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
    const rgb=[0,0,0]
    for(let i=0;i<pixels.length;i++) if(i%4!==3) rgb[i%4]+=pixels[i]
    return rgb.map(n=>Number((n/81).toFixed(3)))
  }
  window.pose=([x,z,a,b,y,time,on=true],compare)=>{
    camera.position.set(x,1.6,z)
    camera.lookAt(a,y,b)
    room(time,-z,false,x)
    sea(time,false)
    scholars(time,false)
    reader.update(time,0,false)
    light(on)
    dial.update(0,false,time,false,5000,z,x)
    renderer.render(scene,camera)
    const swatches=compare?{sky:swatch(.085,.119),shaft:swatch(.206,.379),
      sea:swatch(.129,.335),foot:swatch(.194,.471),shade:swatch(.56,.91)}:undefined
    return {swatches,image:canvas.toDataURL('image/png'),info:{...renderer.info.render,...renderer.info.memory,programs:renderer.info.programs.length}}
  }
  return {costs,tags:tags.userData.catalogue.map(id=>{
    const p=new T.Matrix4()
    tags.getMatrixAt(id,p)
    return [id,...p.elements.slice(12,15)]
  })}
}`
const bundle=await build({root:'apps/web',configFile:false,logLevel:'error',build:{write:false,lib:{entry,formats:['iife'],name:'Study',fileName:'study'}},
plugins:[{name:'study-views',enforce:'pre',resolveId:id=>id===entry?entry:null,load:id=>id===entry?code:null}]})
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try {
  const page=await browser.newPage({viewport:{width:w,height:h},offline:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,2000))})
  await page.setContent('<canvas></canvas>')
  await page.addScriptTag({content:(Array.isArray(bundle)?bundle[0]:bundle).output[0].code})
  const {tags,costs}=await page.evaluate(([w,h])=>Study.boot(w,h),[w,h])
  assert.deepEqual(tags.map(t=>t[0]),[29,30])
  for(const [i,[,x,y,z]] of tags.entries()){
    assert(Math.abs(x-4.54)<.00001&&Math.abs(y-1.4765)<.00001&&Math.abs(z+14.13475-.168*i)<.00001)
  }
  console.log('Catalogue',tags,'Builder observations in ms',costs)
  const archive={tags,w,h,costs}
  for(const name of selection.length?selection:Object.keys(poses)) {
    const pose=poses[name]
    assert(pose, 'Unknown pose '+name)
    const {image,info,swatches}=await page.evaluate(([p,compare])=>window.pose(p,compare),
      [pose,name==='lit'||name==='unlit'])
    assert.deepEqual(errors,[])
    console.log(name,info.calls,info.triangles,info.programs)
    await writeFile(resolve(out,name+'.png'),Buffer.from(image.split(',')[1],'base64'))
    archive[name]={pose,info,swatches}
  }
  if(archive.lit&&archive.unlit){
    const a=archive.lit.swatches,b=archive.unlit.swatches
    console.log('G on',a,'G off',b)
    assert.deepEqual(a.sky,b.sky)
    assert.deepEqual(a.sea,b.sea)
    assert(a.shaft[0]>b.shaft[0]+4)
    assert(a.foot[0]>b.foot[0]+4)
  }
  await writeFile(resolve(out,'studies.json'),JSON.stringify(archive,null,2))
} finally { await browser.close() }
