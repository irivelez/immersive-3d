// Offline ortho depth slice. Run with the prepared toolchain from the project root.
// Project onto the transverse plane along (-1,+.75,-.6). 4 cm light-space
// sampling, one 8-bit logarithm-free depth per texel. No per-frame shadow pass.
import {build} from 'vite'
import {chromium} from 'playwright'
import {writeFile} from 'node:fs/promises'
import {deflateSync} from 'node:zlib'
const job=await build({root:'apps/web',configFile:false,logLevel:'error',plugins:[{name:'bake-exports',enforce:'pre',transform(source,id){
  if(id.endsWith('/src/room.ts'))return source+"\nexport {createScholars} from './scholars'\nexport {createHarbour} from './harbour'\nexport {Scene} from 'three'\n"
}}],build:{write:false,lib:{entry:'src/room.ts',formats:['iife'],name:'Court',fileName:'room'}}})
const browser=await chromium.launch()
let bytes
try{
 const page=await browser.newPage()
 await page.addScriptTag({content:(Array.isArray(job)?job[0]:job).output.find(x=>x.type==='chunk').code})
 bytes=Buffer.from(await page.evaluate(()=>{
  const W=1280,H=544
  const depth=new Uint8Array(W*H).fill(255)
  // Transforms for opaque static casters from the same meshes seen by visitors.
  let leaf
  function triangle(a,b,c){
    const X1=b[0]-a[0],Y1=b[1]-a[1],X2=c[0]-a[0],Y2=c[1]-a[1]
    const det=X1*Y2-X2*Y1
    if(Math.abs(det)<1e-5)return
    const loX=Math.max(0,Math.ceil(Math.min(a[0],b[0],c[0]))),hiX=Math.min(W-1,Math.floor(Math.max(a[0],b[0],c[0])))
    const loY=Math.max(0,Math.ceil(Math.min(a[1],b[1],c[1]))),hiY=Math.min(H-1,Math.floor(Math.max(a[1],b[1],c[1])))
    for(let y=loY;y<=hiY;y++)for(let x=loX;x<=hiX;x++){
     const u=((x-a[0])*Y2-(y-a[1])*X2)/det,v=(X1*(y-a[1])-Y1*(x-a[0]))/det
     if(u<-.00001||v<-.00001||u+v>1.00001)continue
     if(leaf){
      const xT=Math.min(511,Math.max(0,Math.floor((a[3]*(1-u-v)+b[3]*u+c[3]*v)*512)))
      const yT=Math.min(511,Math.max(0,Math.floor((1-a[4]*(1-u-v)-b[4]*u-c[4]*v)*512)))
      if(leaf[(yT*512+xT)*4+3]<126)continue
     }
     const d=Math.round(a[2]+u*(b[2]-a[2])+v*(c[2]-a[2]))
     depth[y*W+x]=Math.min(depth[y*W+x],Math.max(0,d))
    }
  }
  function add(...objects){for(const o of objects){
    if(!o.isMesh||o.material.transparent||/signinum|fillet|Recesses|Shelf lights|Cedar|Papyrus|Cataloguing|Burnished fittings/.test(o.name))continue
    leaf=o.name==='Sunlit foliage'?o.material.map.image.getContext('2d').getImageData(0,0,512,512).data:null
    o.updateWorldMatrix(true,false)
    const g=o.geometry,q=g.getAttribute('position'),idx=g.index
    for(let k=0;k<(o.isInstancedMesh?o.count:1);k++){
     const mat=o.matrixWorld.clone()
     if(o.isInstancedMesh)o.getMatrixAt(k,mat)
     const m=mat.elements,verts=[]
     for(let j=0;j<q.count;j++){
      const r=q.getX(j),s=q.getY(j),t=q.getZ(j)
      const x=m[0]*r+m[4]*s+m[8]*t+m[12],y=m[1]*r+m[5]*s+m[9]*t+m[13],z=m[2]*r+m[6]*s+m[10]*t+m[14]
      verts.push([(z-.6*x+32)*32-.5,(y+.75*x+4)*32-.5,(x+6)*255/12,leaf&&g.attributes.uv.getX(j),leaf&&g.attributes.uv.getY(j)])
     }
     for(let j=0;j<(idx?.count??q.count);j+=3)triangle(verts[idx?idx.getX(j):j],verts[idx?idx.getX(j+1):j+1],verts[idx?idx.getX(j+2):j+2])
    }
  }}
  Court.createRoom({add})
  const props=new Court.Scene()
  Court.createHarbour(props)
  Court.createScholars(props)
  props.traverse(o=>{if(o.name==='Olive grove'||o.name==='Sunlit foliage'||o.castShadow)add(o)})
  return Array.from(depth)
 }))
}finally{await browser.close()}
const zip=deflateSync(bytes,{level:9})
await writeFile('apps/web/src/sun-data.ts',"// Generated with node scripts/light/sun.mjs\nexport const sunlightDepth='"+zip.toString('base64')+"'\n")
console.log('Solar depth',bytes.length,'bytes, deflated',zip.length)
