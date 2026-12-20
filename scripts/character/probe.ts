import { InstancedMesh, Matrix4, Mesh, Object3D, Scene, Vector3 } from 'three'
import { garmentTest } from './clearance'
import { readerFoot, readerTiming } from '../../apps/web/src/gait'
import { createStacks } from '../../apps/web/src/room-stacks'
import { createReader } from '../../apps/web/src/reader'

// Inspect the same live meshes and transforms sent to the renderer. This
// fixture is a separate build and never enters the application or offline page.
export function measure() {
  const scene=new Scene()
  createStacks(scene)
  const tags=scene.getObjectByName('Cataloguing slips') as InstancedMesh
  tags.updateWorldMatrix(true,false)
  const slips=(tags.userData.catalogue as number[]).map(id=>{
    const m=new Matrix4()
    tags.getMatrixAt(id,m)
    return new Vector3().setFromMatrixPosition(m).applyMatrix4(tags.matrixWorld)
  }).sort((a,b)=>b.z-a.z)
  if(slips.length!==2)throw Error('Missing reachable slip')
  const plane=slips[0]!.x
  const reader=createReader(scene)
  const { first,last,step,touchA,touchB,release,settled }=readerTiming
  const joints=reader.root.userData.shadowJoints as Record<string,Object3D>
  const hold=joints.leftAnkle!, neck=joints.neck!
  const hand=reader.root.getObjectByName('Reading hand') as Mesh
  const hair=reader.root.getObjectByName('Reader • loose hair') as Mesh
  const soles=[joints.rightAnkle!,hold].map(ankle=>{
    const shoe=ankle.children.find(node=>node.getObjectByName('Sandal sole'))
    return shoe?.getObjectByName('Sandal sole') as Mesh
  })
  const pose=(time:number,wait=false,dt=1/120)=>{
    reader.update(time,dt,false,wait)
    reader.root.updateMatrixWorld(true)
  }
  const mantle=reader.root.getObjectByName('Pinned lapis mantle') as Mesh
  const sleeves=garmentTest(mantle)
  const right=sleeves(reader.root.getObjectByName('Reading arm') as Mesh)
  const left=sleeves(reader.root.getObjectByName('Carrying arm') as Mesh)
  const trunk=mantle.parent!.children.find(o=>o instanceof Mesh&&o.material===hand.material) as Mesh
  const bodice=sleeves(trunk)
  pose(0)
  const seam={samples:1,trunk:bodice()??null,reading:right()??null,carrying:left()??null}
  function checkSeam(){
    seam.samples++
    seam.reading??=right()??null
    seam.carrying??=left()??null
  }
  const v=new Vector3(), tip=new Vector3()
  function nearest(mesh:Mesh,axis:'x'|'y'|'z',sign:number) {
    const p=mesh.geometry.getAttribute('position')
    let best=-Infinity
    for(let i=0;i<p.count;i++) {
      v.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld)
      if(v[axis]*sign>best) {
        tip.copy(v)
        best=v[axis]*sign
      }
    }
    return tip
  }
  let maxGap=0, maxDrift=0, maxImpactError=0, belowFloor=0, toeDrift=0
  const impacts=[]
  for(let n=0;n<24;n++){
    const foot=n%2===0?'right':'left'
    const time=first+step*n, sole=soles[n%2]!
    const point=readerFoot(time,foot)
    pose(time)
    // At the final flat plant the heel and toe touch simultaneously.
    // Resolve ties using the backmost point on the outsole.
    const p=sole.geometry.getAttribute('position')
    let at=0
    for(let i=1;i<p.count;i++)if(p.getZ(i)>p.getZ(at)||p.getZ(i)===p.getZ(at)&&p.getY(i)<p.getY(at))at=i
    const strike=new Vector3().fromBufferAttribute(p,at).applyMatrix4(sole.matrixWorld)
    const drift=Math.hypot(strike.x-point.x,strike.z-point.z)
    impacts.push({time,foot,drift,height:strike.y})
    maxImpactError=Math.max(maxImpactError,drift)
    maxGap=Math.max(maxGap,Math.abs(strike.y))
    pose(time+.1)
    const plant=sole.getWorldPosition(new Vector3())
    for(let i=1;i<=20;i++){
      pose(time+i*.024)
      maxGap=Math.max(maxGap,Math.abs(nearest(sole,'y',-1).y))
      if(i>4) maxDrift=Math.max(maxDrift,sole.getWorldPosition(v).distanceTo(plant))
    }
    at=0
    for(let i=1;i<p.count;i++)if(p.getZ(i)<p.getZ(at)||p.getZ(i)===p.getZ(at)&&p.getY(i)<p.getY(at))at=i
    const toe=new Vector3().fromBufferAttribute(p,at).applyMatrix4(sole.matrixWorld)
    for(let i=0;i<=6;i++){
      pose(time+.50+i/60)
      toeDrift=Math.max(toeDrift,v.fromBufferAttribute(p,at).applyMatrix4(sole.matrixWorld).distanceTo(toe))
    }
  }
  // Check vertices of the moving drape against the actual calf sections.
  // Transform into the local space of the shin to include pitch and stretch.
  const cloth=reader.root.getObjectByName('Lapis hem') as Mesh
  const clothPoints=cloth.geometry.getAttribute('position')
  const shins=[joints.rightAnkle!,hold].map(ankle=>ankle.children[0]!.children[0] as Mesh)
  const sample=shins[0]!.geometry.getAttribute('position')
  const profile:{y:number,r:number,d:number}[]=[]
  for(let i=0;i<sample.count;i+=20){
    const y=sample.getY(i), max=sample.getZ(i), min=sample.getZ(i+10)
    profile.push({y,r:Math.max((max-min)/2,sample.getX(i+5)),d:(max+min)/2})
  }
  // Reconstruct the carried roll from the opposed vertices on its two rims.
  const roll=reader.root.getObjectByName('Papyrus and flax cord') as Mesh
  const ends=roll.geometry.getAttribute('position')
  const rim=(i:number)=>new Vector3().fromBufferAttribute(ends,i)
  const radius=.5*rim(0).distanceTo(rim(14))
  const start=rim(0).lerp(rim(14),.5), end=rim(29).lerp(rim(43),.5)
  const axis=end.clone().sub(start).normalize()
  const length=end.distanceTo(start)
  let carriedGap=1, carriedTime=0
  const xform=new Matrix4()
  let calfGap=1, calfTime=0, calfPoint:number[]=[]
  const gaps=Array.from({length:Math.ceil(last)},()=>1)
  function checkDrape(t:number) {
    checkSeam()
    xform.copy(roll.matrixWorld).invert().multiply(cloth.matrixWorld)
    for(let i=0;i<clothPoints.count;i++){
      if(clothPoints.getY(i)<.49)continue
      v.fromBufferAttribute(clothPoints,i).applyMatrix4(xform).sub(start)
      const h=v.dot(axis)
      const gap=.001*Math.max(v.addScaledVector(axis,-h).length()-radius,-h,h-length)
      if(gap<carriedGap){carriedGap=gap;carriedTime=t}
    }
    for(const leg of shins){
      xform.copy(leg.matrixWorld).invert().multiply(cloth.matrixWorld)
      for(let i=0;i<clothPoints.count;i++){
        if(clothPoints.getY(i)>.61)continue
        v.fromBufferAttribute(clothPoints,i).applyMatrix4(xform)
        if(v.y<profile[0]!.y||v.y>profile.at(-1)!.y)continue
        let j=1
        while(v.y>profile[j]!.y)j++
        const a=profile[j-1]!,b=profile[j]!,f=(v.y-a.y)/(b.y-a.y)
        const gap=Math.hypot(v.x,v.z-a.d-f*(b.d-a.d))-a.r-f*(b.r-a.r)
        if(t<=last)gaps[Math.floor(t)]=Math.min(gaps[Math.floor(t)]!,gap)
        if(gap<calfGap){
          calfGap=gap;calfTime=t
          calfPoint=[shins.indexOf(leg),i,...v.toArray(),clothPoints.getX(i),clothPoints.getY(i),clothPoints.getZ(i)]
        }
      }
    }
  }
  let flight=0
  for(let i=0;i<=Math.ceil(last*90);i++){
    pose(i/90)
    checkDrape(i/90)
    const right=nearest(soles[0]!,'y',-1).y
    const left=nearest(soles[1]!,'y',-1).y
    belowFloor=Math.min(belowFloor,right,left)
    flight=Math.max(flight,Math.min(right,left))
  }
  let penetration=0, fingerStep=0
  let prev:Vector3|undefined
  for(let t=last-.5;t<=settled+.01;t+=1/120){
    pose(t)
    checkDrape(t)
    const pad=nearest(hand,'x',1)
    penetration=Math.max(penetration,pad.x-plane)
    if(prev&&t>=touchA&&t<=release) fingerStep=Math.max(fingerStep,pad.distanceTo(prev))
    prev=pad.clone()
  }
  const contacts=[touchA,touchB].map((t,i)=>{
    pose(t)
    const pad=nearest(hand,'x',1)
    const target=slips[i]!
    return {time:t,xyz:pad.toArray(),target:target.toArray(),gap:target.x-pad.x,
      centre:pad.distanceTo(target)}
  })
  pose((touchA+.45+touchB)/2)
  const between=plane-nearest(hand,'x',1).x
  pose(settled)
  checkDrape(settled)
  const released=plane-nearest(hand,'x',1).x
  const tilt=neck.quaternion.clone()
  pose(settled+2)
  const scan=neck.quaternion.angleTo(tilt)
  for(let i=1;i<=150;i++){
    pose(settled+i/8)
    checkSeam()
  }
  pose(0)
  // The left sandal is flat while the right leg swings.
  const block=first+step+.29
  pose(block)
  const planted=hold.getWorldPosition(new Vector3())
  const head=neck.quaternion.clone()
  const before=hair.morphTargetInfluences!.slice()
  for(let i=0;i<240;i++)pose(block,true)
  checkDrape(block)
  const held=hold.getWorldPosition(v).distanceTo(planted)
  const yielding=neck.quaternion.angleTo(head)
  const hairLag=Math.max(...before.map((x,i)=>Math.abs(x-hair.morphTargetInfluences![i]!)))
  pose(0)
  reader.update(settled,0,true)
  const still=neck.quaternion.clone()
  reader.update(settled+2,2,true)
  const reduced=neck.quaternion.angleTo(still)
  return {seam,impacts,reduced,carriedGap,carriedTime,toeDrift,calfGap,calfTime,calfPoint,gaps,maxGap,maxDrift,maxImpactError,belowFloor,flight,penetration,fingerStep,
    contacts,between,released,scan,held,yielding,hairLag}
}
