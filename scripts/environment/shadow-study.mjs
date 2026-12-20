// Diagnostic only. Project the actual opaque actor triangles onto the floor
// along the daylight ray, then compare the production moving-shadow shader.
// The two passes share the same actor, transforms, pose, origin and scale.
// node scripts/environment/shadow-study.mjs /absolute/output
import {build} from 'vite'
import {chromium} from 'playwright'
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=resolve(process.argv[2]||'test-results/silhouette')
await mkdir(out,{recursive:true})
const entry=resolve('apps/web/src/silhouette-study.ts')
const code=`
import * as T from 'three'
import {movingShadow,casterPoints} from './daylight'
import {createReader} from './reader'
export function study(){
  const w=384,h=312,n=w*h, metres=.01
  const renderer=new T.WebGLRenderer({antialias:false})
  renderer.setSize(w,h)
  const camera=new T.Camera()
  const actor=new T.Scene(), shadow=new T.Scene()
  const reader=createReader(actor)
  const live=casterPoints(reader.root)
  const origin={value:new T.Vector2()}
  const size={value:new T.Vector2(w*metres,h*metres)}
  const uniforms={origin,size,uCaster:{value:live.points},uHem:{value:live.hem}}
  const head='uniform vec2 origin; uniform vec2 size;'
  actor.overrideMaterial=new T.ShaderMaterial({uniforms,side:T.DoubleSide,depthTest:false,
    vertexShader:head+'void main(){ vec3 p=(modelMatrix*vec4(position,1.)).xyz; vec2 f=p.xz+p.y*vec2(1./.75,.8); gl_Position=vec4((f-origin)*2./size,0.,1.); }',
    fragmentShader:'void main(){gl_FragColor=vec4(1.);}'})
  actor.traverse(object=>{
    if(!object.isMesh) return
    object.frustumCulled=false
    if(object.material.transparent)object.visible=false
  })
  const sheet=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms,
    vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:head+movingShadow+'void main(){vec2 f=origin+gl_FragCoord.xy*.01-size*.5;gl_FragColor=vec4(vec3(1.-readerShadow(f)),1.);}'
  }))
  sheet.frustumCulled=false
  shadow.add(sheet)
  const exact=new Uint8Array(n*4), estimate=new Uint8Array(n*4)
  const gl=renderer.getContext()
  function pass(s,pixels){
    renderer.render(s,camera)
    gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
  }
  const frames=[]
  const list=[0,.18,.27,.38,.51,.67,.81,.99,1.18,2.43,3.51,4.32,5.62,7.9,8.82,9.67,10.7,11.85,12.69,13.48,14.8,21]
  const chart=document.createElement('canvas')
  chart.width=3*w
  chart.height=Math.ceil(list.length/3)*h
  const ctx=chart.getContext('2d')
  ctx.fillStyle='#f8e9c6'
  ctx.fillRect(0,0,chart.width,chart.height)
  const sample=ctx.createImageData(w,h)
  for(const [index,t] of list.entries()){
    reader.update(t,0,false)
    live.project()
    const x=reader.root.position.x,z=reader.root.position.z
    origin.value.set(x+1.11,z+.61)
    pass(actor,exact)
    pass(shadow,estimate)
    let common=0,extra=0,lost=0,clipped=0
    for(let i=0;i<n;i++){
      const a=exact[4*i]>127,b=estimate[4*i]>127
      if(a&&b) common++
      else if(a) lost++
      else if(b) extra++
      if((a||b)&&(i<w||i>=n-w||i%w===0||i%w===w-1)) clipped++
      const k=i*4
      sample.data[k]=a?b?60:227:b?49:248
      sample.data[k+1]=a?b?41:94:b?132:233
      sample.data[k+2]=a?b?24:37:b?167:198
      sample.data[k+3]=255
    }
    const dx=(index%3)*w,dy=Math.floor(index/3)*h
    ctx.putImageData(sample,dx,dy)
    ctx.fillStyle='#442612'
    ctx.font='16px monospace'
    const iou=common/(common+lost+extra)
    ctx.fillText(t+'s  '+(iou*100).toFixed(1)+'%',dx+12,dy+20)
    const joints=reader.root.userData.shadowJoints
    const soleCoverage=[0,1,2,3].map(i=>{
      const frame=i<2?joints.leftSandal:joints.rightSandal
      const p=new T.Vector3(0,-.068,i%2?-.169:.054).applyMatrix4(frame.matrixWorld)
      const v=new T.Vector2(p.x+p.y/.75,p.z+p.y*.8)
      const u=Math.floor((v.x-origin.value.x)/metres+w*.5)
      const a=Math.floor((v.y-origin.value.y)/metres+h*.5)
      return estimate[4*(a*w+u)]/255
    })
    frames.push({t,common,lost,extra,iou,clipped,soleCoverage})
  }
  renderer.dispose()
  const strip=document.createElement('canvas')
  strip.width=3*w
  strip.height=h
  for(const [i,j] of [0,6,19].entries()){
    strip.getContext('2d').drawImage(chart,(j%3)*w,Math.floor(j/3)*h,w,h,i*w,0,w,h)
  }
  return {strip:strip.toDataURL(),w,h,metres,description:'brown overlap, terracotta only in mesh, blue only in proxy',frames,png:chart.toDataURL()}
}
`
const bundle=await build({root:'apps/web',configFile:false,logLevel:'error',build:{write:false,
  lib:{entry,formats:['iife'],name:'Silhouette',fileName:'test'}},
  plugins:[{name:'silhouette-study',enforce:'pre',resolveId:id=>id===entry?entry:null,load:id=>id===entry?code:null,
    transform(s,id){
      if(id.endsWith('/src/daylight.ts'))return s+'\nexport {movingShadow,casterPoints}\n'
    }}]})
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage({offline:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,2000))})
  await page.addScriptTag({content:(Array.isArray(bundle)?bundle[0]:bundle).output[0].code})
  const {png,strip,...metrics}=await page.evaluate(()=>Silhouette.study())
  assert.deepEqual(errors,[])
  const frames=metrics.frames
  metrics.mean=frames.reduce((s,f)=>s+f.iou,0)/frames.length
  metrics.min=Math.min(...frames.map(f=>f.iou))
  metrics.minHeelToe=Math.min(...frames.flatMap(f=>f.soleCoverage))
  console.table(frames.map(({t,iou,extra,lost,clipped})=>({t,iou:iou.toFixed(3),extra,lost,clipped})))
  console.log('Mean IoU',metrics.mean,'min',metrics.min,'min heel/toe centre',metrics.minHeelToe)
  await writeFile(resolve(out,'examples.png'),Buffer.from(strip.split(',')[1],'base64'))
  await writeFile(resolve(out,'silhouette.png'),Buffer.from(png.split(',')[1],'base64'))
  await writeFile(resolve(out,'silhouette.json'),JSON.stringify(metrics,null,2))
  assert(frames.every(f=>f.clipped===0))
  assert(metrics.minHeelToe>.9)
}finally{await browser.close()}
