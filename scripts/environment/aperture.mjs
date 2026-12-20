// Project the model's solstice ray and a ring of rays 0.27° around it.
// This checks physical clearance through the ceiling and bronze aperture.
import assert from 'node:assert/strict'
import {build} from 'vite'
import {chromium} from 'playwright'
import {writeFile} from 'node:fs/promises'

const job=await build({root:'apps/web',configFile:false,logLevel:'error',plugins:[{name:'scene-exports',enforce:'pre',transform(source,id){
  if(id.endsWith('/src/room.ts'))return source+"\nexport {Scene, Vector3, Raycaster, DoubleSide, Box3, Matrix4, Mesh} from 'three'\nexport {hall} from './world'\n"
}}],build:{write:false,lib:{entry:'src/room.ts',formats:['iife'],name:'Court'}}})
const browser=await chromium.launch({headless:true,args:['--disable-background-networking','--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({offline:true})
 await page.addScriptTag({content:(Array.isArray(job)?job[0]:job).output.find(x=>x.type==='chunk').code})
 const rays=await page.evaluate(()=>{
   const {Scene,Vector3,Raycaster,DoubleSide,Box3,Matrix4,Mesh,hall,createRoom}=Court
   const scene=new Scene()
   createRoom(scene)
   const meshes=scene.children.filter(o=>o.isMesh)
   for(const o of meshes)o.material.side=DoubleSide
   scene.updateMatrixWorld(true)
   const theta=hall.sunAngle*Math.PI/180
   const angle=.27*Math.PI/180
   const sun=new Vector3(-Math.sin(theta),Math.cos(theta),0)
   const e=new Vector3(Math.cos(theta),Math.sin(theta),0)
   const test=[]
   for(const origin of [new Vector3(0,hall.tableY+.001,hall.tableZ),new Vector3(0,hall.tableY+hall.needle,hall.tableZ),new Vector3(hall.needle*Math.tan(theta),hall.tableY+.001,hall.tableZ)]) {
     for(let i=-1;i<16;i++) {
       const a=i*Math.PI/8
       const v=sun.clone()
       if(i>=0) {
         v.addScaledVector(e,Math.tan(angle)*Math.cos(a))
         v.z+=Math.tan(angle)*Math.sin(a)
         v.normalize()
       }
       const ray=new Raycaster(origin,v,0,10)
       const hits=ray.intersectObjects(meshes,false).map(h=>({label:h.object.name,position:h.point.toArray(),instance:h.instanceId}))
       test.push({origin:origin.toArray(),direction:v.toArray(),hits})
     }
   }
   const margin={}
   for(const o of meshes) {
     if(!/Arcade • blocks|Roof|Arcade • leaf/.test(o.name))continue
     const m=new Matrix4()
     const box=new Box3().setFromBufferAttribute(o.geometry.attributes.position)
     for(let i=0;i<(o.count||1);i++){
       if(o.isInstancedMesh)o.getMatrixAt(i,m)
       else m.identity()
       const b=box.clone().applyMatrix4(m.premultiply(o.matrixWorld))
       if(b.min.y<5)continue
       for(const y of [b.min.y,b.max.y]){
         const x=-(y-hall.tableY)*Math.tan(theta)
         const d=b.distanceToPoint(new Vector3(x,y,hall.tableZ))
         if(d<(margin[o.name]?.distance??100))margin[o.name]={distance:d,x,y,min:b.min.toArray(),max:b.max.toArray(),instance:i}
       }
     }
   }
   return {margin,test}
 })
 console.log(JSON.stringify(rays.margin,null,2))
 console.log(rays.test.length,'rays, blocked',rays.test.filter(r=>r.hits.length).length)
 await writeFile(process.argv[2],JSON.stringify(rays,null,2)+'\n')
 assert.equal(rays.test.length,51)
 assert(rays.test.every(ray=>!ray.hits.length),'Noon light obstructed by the building')
}finally {await browser.close()}
