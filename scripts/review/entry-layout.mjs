// Offline typography guard. Load the actual embedded font and entry CSS.
// Independently project the opaque vertices of the reader at the initial
// pose. No WebGL draws, changes to the product or width-specific fixtures.
import {build} from 'vite'
import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {observe} from './observe.mjs'

const args=process.argv.slice(2)
const walking=args.includes('--walking')
const touch=args.includes('--touch')
const [file,out,style]=args.filter(v=>!v.startsWith('--')).map(v=>resolve(v))
assert(file&&out,'Expected Alejandria.html and result.json')
const sha=async f=>createHash('sha256').update(await readFile(f)).digest('hex')
const entry=resolve('apps/web/src/layout-probe.ts')
const result=await build({configFile:false,publicDir:false,logLevel:'error',
  plugins:[{name:'entry-projection',resolveId:id=>id===entry?id:null,load:id=>id===entry?`
    import { Scene, Vector3, PerspectiveCamera } from 'three'
    import { portrait, createVisit } from './simulation'
    import { createReader } from './reader'
    import { hall } from './world'
    const reader=createReader(new Scene()), vertices=[]
    reader.update(0,0,false)
    reader.root.updateWorldMatrix(true,true)
    reader.root.traverseVisible(mesh=>{
      if(!mesh.isMesh||mesh.material.transparent)return
      for(let i=0;i<mesh.geometry.getAttribute('position').count;i++){
        const v=new Vector3()
        mesh.getVertexPosition(i,v)
        vertices.push(v.applyMatrix4(mesh.matrixWorld))
      }
    })
    export function audit(w,h,walking) {
      const tall=portrait(w,h)
      const camera=new PerspectiveCamera(54+26*tall,w/h,.047,260)
      const p=createVisit(tall).v.pose
      camera.position.set(p.x,hall.eye,p.z)
      camera.rotation.set(p.pitch,-p.yaw,0,'YXZ')
      camera.updateMatrixWorld()
      const nodes=walking?['#cue']:['#intro h1','#intro .kicker','#go','#tour','#direct']
      const controls=nodes.map(selector=>{
        const r=document.querySelector(selector).getBoundingClientRect()
        return {selector,x:r.left,y:r.top,right:r.right,bottom:r.bottom,intersections:0}
      }).filter(r=>r.right>r.x&&r.bottom>r.y)
      const offscreen=controls.filter(r=>r.x<0||r.right>w+.5||r.y<0||r.bottom>h+.5).map(r=>r.selector)
      if(walking){
        const stick=document.getElementById('stick').getBoundingClientRect()
        const cue=controls[0]
        if(stick.width&&stick.right>cue.x&&stick.y<cue.bottom&&stick.bottom>cue.y)offscreen.push('stick')
      }
      const v=new Vector3()
      let inside=0, bottom=0
      for(const pt of vertices){
        v.copy(pt).project(camera)
        const x=(v.x+1)*w/2,y=(1-v.y)*h/2
        if(x>=0&&y>=0&&x<=w&&y<=h)inside++
        bottom=Math.max(bottom,y)
        for(const b of controls)if(x>b.x&&y>b.y&&x<b.right&&y<b.bottom)b.intersections++
      }
      const left=document.querySelector('header .mark').getBoundingClientRect()
      const right=document.querySelector('header nav').getBoundingClientRect()
      const label=document.querySelector('#location').getBoundingClientRect()
      return {w,h,visible:inside,count:vertices.length,bottom,controls,offscreen,
        headerGap:right.x-left.right,headerOverflow:right.right>w||left.x<0,
        locationLines:Math.round(label.height/parseFloat(getComputedStyle(document.querySelector('#location')).lineHeight))}
    }
  `:null}],build:{write:false,lib:{entry,name:'EntryReview',formats:['iife']}}})
const code=(Array.isArray(result)?result[0]:result).output.find(o=>o.isEntry).code
const report={walking,touch,offline:await sha(file),projection:createHash('sha256').update(code).digest('hex'),
  method:'Entry HTML and embedded font, externally held before the first draw. Projecting opaque mesh vertices into the live CSS rectangles, including line boxes.',views:[]}
const browser=await chromium.launch({headless:true,args:['--disable-background-networking']})
try {
  const page=await browser.newPage({hasTouch:touch,offline:true,serviceWorkers:'block'})
  await page.addInitScript(observe,{freeze:true})
  await page.goto(pathToFileURL(file).href)
  if(style) {
    await page.addStyleTag({path:style})
    report.additionalCss=await sha(style)
  }
  await page.addScriptTag({content:code})
  await page.evaluate(()=>document.fonts.ready.then(()=>true))
  // Show only the first exploration hint before letting the scene advance.
  // first-steps.mjs exercises these same CSS boxes through the live controls.
  if(walking)await page.evaluate(()=>{
    document.getElementById('visit').dataset.phase='explore'
    document.getElementById('approach').hidden=true
    document.getElementById('cue').hidden=false
    document.getElementById('stick').hidden=false
  })
  const views=new Set()
  const add=(w,h)=>views.add([w,h].join('x'))
  for(const w of [320,340,360,375,390,412,440,480,519,560,600,610,611,667,740,760,800,844,916,960,1024,1152,1366,1536,1920]){
    for(const h of [320,375,428,480,500,501,550,600,680,720,800,844,960,1080]){
      if(w/h<=2.8&&h/w<=2.5)add(w,h)
    }
  }
  for(const [w,h] of [[320,560],[321,568],[375,667],[393,852],[568,320],[768,1024],[1024,768],[740,760],[1280,800],[390,844],[844,390],[1280,720],[2560,1080]])add(w,h)
  // Offset probes catch the gaps between the common device sizes.
  let seed=37
  const next=max=>{seed=(seed*16807)%2147483647;return seed%max}
  for(let i=0;i<800;i++) {
    const w=320+next(695),h=320+next(700)
    if(w/h<2.8&&h/w<=2.5)add(w,h)
  }
  for(const pair of views) {
    const [width,height]=pair.split('x').map(Number)
    await page.setViewportSize({width,height})
    report.views.push(await page.evaluate(hint=>EntryReview.audit(innerWidth,innerHeight,hint),walking))
  }
}finally{
  await browser.close()
  await writeFile(out,JSON.stringify(report,null,2)+'\n')
}
const overlaps=report.views.filter(v=>v.controls.some(r=>r.intersections))
const clipped=report.views.filter(v=>v.offscreen.length||v.headerOverflow||v.visible!==v.count)
console.log('Sampled',report.views.length,'sizes. Intersections',overlaps.length,'out of bounds',clipped.length)
for(const view of overlaps.slice(0,16))console.log(view.w,view.h,view.controls.filter(r=>r.intersections).map(r=>[r.selector,r.intersections]))
assert(!clipped.length,'Off-viewport title, control, menu or reader, or hint obstructs movement')
assert(!overlaps.length,'Check the reader against the entry typography')
