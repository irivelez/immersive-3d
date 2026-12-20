// Offline ortho depth slice. Run with the prepared toolchain from the project root.
// Project onto the transverse plane along (-1,+.75,-.6). 31.25 mm light-space
// sampling, one 8-bit logarithm-free depth per texel. No per-frame shadow pass.
import {build} from 'vite'
import {chromium} from 'playwright'
import {writeFile} from 'node:fs/promises'
import {deflateSync} from 'node:zlib'
import {createHash} from 'node:crypto'
const job=await build({root:'apps/web',configFile:false,logLevel:'error',plugins:[{name:'bake-exports',enforce:'pre',transform(source,id){
  if(id.endsWith('/src/room.ts'))return source+"\nexport {createScholars} from './scholars'\nexport {createHarbour} from './harbour'\nexport {createInstrument} from './instrument'\nexport {Scene} from 'three'\n"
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
    if(!o.isMesh||o.material.transparent||/signinum|fillet|Recesses|Shelf lights|Papyrus|Cataloguing|Burnished fittings • pulls/.test(o.name))continue
    leaf=o.name==='Sunlit foliage'?o.material.map.image.getContext('2d').getImageData(0,0,512,512).data:null
    o.updateWorldMatrix(true,false)
    const g=o.geometry,q=g.getAttribute('position'),idx=g.index
    for(let k=0;k<(o.isInstancedMesh?o.count:1);k++){
     const mat=o.matrixWorld.clone()
     if(o.isInstancedMesh)o.getMatrixAt(k,mat)
     // The same batch contains display cases, drawers and the ladders.
     // Only the ladders project out into the hall. Include their cedar,
     // treads and lower brass shoes without adding a runtime draw.
     if((o.name==='Cedar cases'||o.name==='Burnished fittings')&&mat.elements[12]>4.39)continue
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
  Court.createInstrument(props)
  props.traverse(o=>{if(o.name==='Olive grove'||o.name==='Sunlit foliage'||o.castShadow||o.material?.name?.startsWith('Meridian •'))add(o)})
  return Array.from(depth)
 }))
}finally{await browser.close()}
// A shaft tends to continue the previous row. Across a horizontal
// surface, the last sample on this row is usually a better predictor.
// The packed stream starts with a vertical eight-texel exception mask.
// An exception always differs from its prediction. Reserve zero for
// the alternate neighbour and keep all other differences modulo 256.
const width=1280, height=544
const packed=new Uint8Array(bytes.length+bytes.length/8)
let end=bytes.length/8
for(let y=0,i=0;y<height;y++){
  let left=255,corner=255
  const mask=(y>>3)*width,bit=128>>(y&7)
  for(let x=0;x<width;x++,i++){
    const above=y?bytes[i-width]:255
    const predicted=above===corner?left:above
    const sample=bytes[i]
    if(sample!==predicted){
      packed[mask+x]|=bit
      const alternate=predicted!==left?left:y&&x+1<width?bytes[i-width+1]:255
      packed[end++]=sample===alternate?0:sample-predicted
    }
    left=sample
    corner=above
  }
}
const zip=deflateSync(packed.subarray(0,end),{level:9})
await writeFile('apps/web/src/sun-data.ts',"// Generated with node scripts/light/sun.mjs\nexport const sunlightDepth='"+zip.toString('base64')+"'\n")
console.log('Solar depth',bytes.length,'bytes, packed',end,'deflated',zip.length)
console.log('Decoded SHA-256',createHash('sha256').update(bytes).digest('hex'))
