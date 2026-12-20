// Offline visibility for the table groups. Rasterize one station at a time
// as seen from 48 points on a Fibonacci sphere. Other tables, architecture
// and changing time of day belong to the shared light field in daylight.ts.
import {build} from 'vite'
import {chromium} from 'playwright'
import {writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
const job=await build({root:'apps/web',configFile:false,logLevel:'error',plugins:[
  {name:'occupant-study',enforce:'pre',transform(source,id){
    if(id.endsWith('/src/scholars.ts'))return source+"\nexport {Scene,Vector3,Matrix3} from 'three'\n"
  }}
],build:{write:false,lib:{entry:'src/scholars.ts',formats:['iife'],name:'People'}}})
const browser=await chromium.launch()
try {
 const page=await browser.newPage()
 await page.addScriptTag({content:(Array.isArray(job)?job[0]:job).output.find(x=>x.type==='chunk').code})
 const result=await page.evaluate(()=>{
  const {Scene,Vector3,Matrix3,createScholars}=People
  const scene=new Scene()
  createScholars(scene)(8.75,false)
  scene.updateMatrixWorld(true)
  const sizes=[],samples=[]
  const res=480, scale=146, depth=new Float32Array(res*res)
  for(const station of scene.children[0].children) {
    const parts=[]
    let count=0
    station.traverse(m=>{
      if(!m.isMesh||m.material.transparent)return
      const n=m.geometry.attributes.position.count
      sizes.push(n)
      parts.push({m,off:count})
      count+=n
    })
    if(!count)continue
    const world=new Float32Array(6*count),norm=new Vector3(),point=new Vector3()
    const proj=new Float32Array(count*3),sum=new Float32Array(count),hit=new Float32Array(count)
    for(const {m,off} of parts){
      const {position,normal}=m.geometry.attributes
      const matrix=new Matrix3().getNormalMatrix(m.matrixWorld)
      for(let i=0;i<position.count;i++) {
        point.fromBufferAttribute(position,i).applyMatrix4(m.matrixWorld).sub(station.position)
        point.y-=.85
        point.toArray(world,6*(off+i))
        norm.fromBufferAttribute(normal,i).applyNormalMatrix(matrix).toArray(world,6*(off+i)+3)
      }
    }
    for(let k=0;k<48;k++){
      const y=(k+.5)/24-1,a=k*2.39996323,r=Math.sqrt(1-y*y)
      const u=Math.sin(a),v=Math.cos(a),lx=v*r,lz=u*r
      for(let i=0;i<count;i++){
        const x=world[i*6],h=world[i*6+1],z=world[i*6+2]
        proj[3*i]=res/2+scale*(x*u-z*v)
        proj[3*i+1]=res/2+scale*(x*y*v+z*y*u-h*r)
        proj[3*i+2]=x*lx+h*y+z*lz
      }
      depth.fill(-9)
      for(const {m,off} of parts){
        if(!m.castShadow)continue
        const id=m.geometry.index.array
        for(let j=0;j<id.length;j+=3){
          const l=3*(id[j]+off),b=3*(id[j+1]+off),c=3*(id[j+2]+off)
          const x=proj[l],h=proj[l+1],z=proj[l+2]
          const dx=proj[b]-x,dy=proj[b+1]-h,dz=proj[b+2]-z
          const ex=proj[c]-x,ey=proj[c+1]-h,ez=proj[c+2]-z
          const det=dx*ey-dy*ex
          if(Math.abs(det)<.01)continue
          const lo=Math.max(0,Math.ceil(Math.min(x,proj[b],proj[c])))
          const hi=Math.min(res-1,Math.floor(Math.max(x,proj[b],proj[c])))
          const from=Math.max(0,Math.ceil(Math.min(h,proj[b+1],proj[c+1])))
          const to=Math.min(res-1,Math.floor(Math.max(h,proj[b+1],proj[c+1])))
          for(let py=from;py<=to;py++)for(let px=lo;px<=hi;px++){
            const s=((px-x)*ey-(py-h)*ex)/det,t=((py-h)*dx-(px-x)*dy)/det
            if(s<0||t<0||s+t>1)continue
            const index=py*res+px
            depth[index]=Math.max(depth[index],z+s*dz+t*ez)
          }
        }
      }
      for(let i=0;i<count;i++){
        const d=i*6+3
        const w=(.14+.86*Math.max(0,lx*world[d]+y*world[d+1]+lz*world[d+2]))*(1+.42*y)
        const x=Math.round(proj[3*i]),py=Math.round(proj[3*i+1])
        const delta=depth[py*res+x]-proj[3*i+2]
        sum[i]+=w
        if(delta>.012)hit[i]+=w*Math.min(1,(delta-.012)*105)/(1+6*delta*delta)
      }
    }
    for(const {m,off} of parts){
      // Don't interpolate an entire paper or plank from just four corners.
      // Its narrow contact shadows are in the geometry itself.
      const {position,uv}=m.geometry.attributes
      for(let i=0;i<position.count;i++){
        const visibility=hit[off+i]/sum[off+i]
        samples.push(uv.getY(i)>.10?0:Math.round(Math.min(1,visibility)*15))
      }
    }
  }
  return {sizes,samples}
 })
 const bytes=Buffer.alloc(Math.ceil(result.samples.length/2))
 result.samples.forEach((s,i)=>bytes[i>>1]|=s<<((i&1)*4))
 console.log(bytes.length,'packed bytes',createHash('sha256').update(bytes).digest('hex'))
 await writeFile('apps/web/src/occlusion-data.ts',
  '// Generated from the original assembled figures by scripts/light/occupants.mjs.\nexport const layout='+JSON.stringify(result.sizes)+'\nexport const obscurance="'+bytes.toString('base64')+'"\n')
} finally{await browser.close()}
