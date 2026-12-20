import { InstancedMesh, Matrix4, Mesh, Scene, Vector3 } from 'three'
import { prepareSurfaces } from '../../apps/web/src/baked-surfaces'
import { createInstrument } from '../../apps/web/src/instrument'
import { footprints } from '../../apps/web/src/layout'
import { createRoom } from '../../apps/web/src/room'
import { createScholars } from '../../apps/web/src/scholars'
import { hall } from '../../apps/web/src/world'

// A separate browser build shares the production canvas painters, geometry and
// animation functions. Compare projected mesh vertices to unexpanded solids.
function survey(kinds: string[]) {
  const solids=footprints.filter(f=>kinds.includes(f.kind))
    .map(f=>({...f,s:Math.sin(f.angle),c:Math.cos(f.angle)}))
  const result={
    poses:0, vertices:0, instances:0, outside:0,
    worst:null as null | {time:number,mesh:string,instance:number,position:number[],near:string},
  }
  const p=new Vector3(), local=new Matrix4(), world=new Matrix4()
  function sample(scene:Scene,time:number) {
    scene.updateMatrixWorld(true)
    result.poses++
    scene.traverseVisible(mesh=>{
      if (!(mesh instanceof Mesh)) return
      const materials=Array.isArray(mesh.material)?mesh.material:[mesh.material]
      if (!materials.some(m=>m.visible&&!m.transparent)) return
      if (mesh.name==='Red signinum' || mesh.name==='Bronze fillets') return
      const verts=mesh.geometry.getAttribute('position')
      const instanced=mesh instanceof InstancedMesh
      for(let j=0;j<(instanced?mesh.count:1);j++) {
        if (instanced) {
          mesh.getMatrixAt(j,local)
          world.multiplyMatrices(mesh.matrixWorld,local)
        } else world.copy(mesh.matrixWorld)
        const before=result.vertices
        for(let i=0;i<verts.count;i++) {
          p.fromBufferAttribute(verts,i).applyMatrix4(world)
          if (p.y<-.00001 || p.y>1.9) continue
          result.vertices++
          let best=Infinity, near=''
          for(const f of solids) {
            const x=p.x-f.x,z=p.z-f.z
            const a=Math.max(0,Math.abs(x*f.c-z*f.s)-f.width/2)
            const b=Math.max(0,Math.abs(z*f.c+x*f.s)-f.depth/2)
            const gap=Math.sqrt(a*a+b*b)-f.rim
            if (gap<best) {best=gap;near=f.kind}
            if (best<=0) break
          }
          if (!Number.isFinite(best)) throw Error('Invalid vertex in '+mesh.name)
          if (best>result.outside) {
            result.outside=best
            result.worst={time,mesh:mesh.name||mesh.parent?.name||'batch',instance:j,position:p.toArray(),near}
          }
        }
        if (instanced && before<result.vertices) result.instances++
      }
    })
  }
  return {sample,result}
}

export async function measure() {
  await prepareSurfaces()
  const tables=['desk','seat','listener','observer','scroll']
  const room=survey(footprints.map(f=>f.kind).filter(kind=>!tables.includes(kind)&&kind!=='bronze'))
  const architecture=new Scene()
  createRoom(architecture)
  room.sample(architecture,0)

  const scholars=survey(tables), people=new Scene()
  const pose=createScholars(people)
  // Cover writing cycles, gesturing arms, the leaning listeners, the
  // observer's open papyrus and the stationary reduced-motion pose.
  for(let i=0;i<=60;i++) {
    pose(i/5,false)
    scholars.sample(people,i/5)
  }
  pose(15,true)
  scholars.sample(people,15)

  const dial=survey(['bronze']), bronze=new Scene()
  const instrument=createInstrument(bronze)
  for(const [i,metres] of [15,12,8,5,0].entries()) {
    instrument.update(31.58,metres===0,i,true,5040,hall.tableZ+metres)
    dial.sample(bronze,i)
  }
  return {room:room.result,scholars:scholars.result,dial:dial.result}
}
