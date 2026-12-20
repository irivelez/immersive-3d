import * as T from 'three'
import { roomLight } from './daylight'
import { anchors, hall, type Ear, type Phase, type Pose } from './world'
import { portrait } from './simulation'
import { createRoom } from './room'
import { createHarbour } from './harbour'
import { createReader } from './reader'
import { createScholars } from './scholars'
import { createInstrument } from './instrument'
import { EXTRA, TRACK_MM } from './evidence'

// The wall is a pair of rigid world-space batches, authored in shelf order.
// Keep a second stream for drawing. Picking always sees the complete stock.
function rollWindow(mesh:T.InstancedMesh,frustum:T.Frustum) {
  const count=mesh.count, shape=mesh.geometry, matrix=new T.Matrix4(), item=new T.Box3()
  // A first partial draw must never define the permanent bounds.
  mesh.computeBoundingSphere()
  const columns=[mesh.instanceMatrix,mesh.instanceColor!,shape.getAttribute('slot') as T.InstancedBufferAttribute]
    .map(attr=>({attr,all:attr.array,draw:attr.array.slice()}))
  const blocks=Array.from({length:Math.ceil(count/12)},(_,i)=>{
    const start=i*12, end=Math.min(count,start+12), box=new T.Box3()
    for(let j=start;j<end;j++) {
      mesh.getMatrixAt(j,matrix)
      box.union(item.copy(shape.boundingBox!).applyMatrix4(matrix))
    }
    const parts=columns.map(({attr,all,draw})=>{
      const k=attr.itemSize, part=all.subarray(k*start,k*end)
      return (offset:number)=>draw.set(part,k*offset)
    })
    return {box:box.expandByScalar(.02),size:end-start,parts,visible:true}
  })
  let n=count
  return (drawing:boolean)=>{
    if(!mesh.visible)return
    if(drawing) {
      let changed=false
      for(const b of blocks) {
        const visible=frustum.intersectsBox(b.box)
        if(b.visible!==visible)changed=true
        b.visible=visible
      }
      if(changed) {
        n=0
        for(const b of blocks)if(b.visible) {
          for(const copy of b.parts)copy(n)
          n+=b.size
        }
        if(n)for(const {attr} of columns) {
          attr.addUpdateRange(0,n*attr.itemSize)
          attr.needsUpdate=true
        }
      }
    }
    mesh.count=drawing?n:count
    for(const {attr,all,draw} of columns)attr.array=drawing?draw:all
  }
}

export interface View {
  pose:Pose
  phase:Phase
  time:number
  readerTime:number
  waiting:boolean
  reduced:boolean
  bounce:boolean
  trial:number
  mm:number
  shelf:boolean
}
export type Reach = 'table'|'tag'|null
export function createStage(canvas:HTMLCanvasElement,camera=new T.PerspectiveCamera(54,1,.015,260),maxPixels=2_100_000,entry?:View,input?:{readonly looking:boolean}) {
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})
  renderer.toneMapping=T.AgXToneMapping
  renderer.toneMappingExposure=1.24
  camera.rotation.order='YXZ'
  const scene=new T.Scene()
  const room=createRoom(scene)
  const lighting=roomLight(scene)
  const projection=new T.Matrix4(), frustum=new T.Frustum()
  let w=canvas.clientWidth||1,h=canvas.clientHeight||1,ratio=1
  // A long wall of rolls can enclose the visitor in its bounding sphere,
  // even when looking out to sea. Tighten the test for rigid scenery.
  // Capture the static shell before adding any moving occupants or indices.
  const scenery=new Map<T.Mesh,T.Box3>()
  function bounds() {
    for(const mesh of scene.children) {
      if(mesh instanceof T.Mesh&&!scenery.has(mesh)&&!mesh.userData.animated&&!mesh.name.startsWith('Harbour • ')) {
        scenery.set(mesh,new T.Box3().setFromObject(mesh).expandByScalar(.02))
      }
    }
  }
  // At the doorway, each shared material has one shader layout. Prepare
  // it on the first visible mesh only. Rendering still checks later variants.
  const prepared=new WeakSet<T.Mesh['material']>()
  function compileVisible() {
    scene.updateMatrixWorld()
    const visible=new T.Group()
    scene.traverseVisible(node=>{
      if(!(node instanceof T.Mesh)||prepared.has(node.material)||node.frustumCulled&&!frustum.intersectsObject(node))return
      const box=scenery.get(node)
      if(box&&!frustum.intersectsBox(box))return
      prepared.add(node.material)
      visible.children.push(node)
    })
    renderer.compile(visible,camera,scene)
  }
  if(entry) {
    // Submit the visible room programs now. The driver can link them
    // during CPU work on the harbour and people, before any uniforms
    // are read. A queued direct visit has a different initial view.
    bounds()
    compose(entry)
    frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    compileVisible()
    renderer.getContext().flush()
  }
  const sea=createHarbour(scene)
  bounds()
  const culled:T.Object3D[]=[]
  const people=createScholars(scene)
  if(entry&&w>1.2*h) {
    // Link the next visible materials while the reader is being built.
    lighting.prepare()
    compileVisible()
    renderer.getContext().flush()
  }
  const reader=createReader(scene)
  const dial=createInstrument(scene)
  const light=lighting.finish(reader.root)
  const table=scene.getObjectByName('Meridian • local noon')
  const tags=scene.getObjectByName('Cataloguing slips') as T.InstancedMesh
  const rolls=['Papyrus','Papyrus • upper'].map(name=>
    rollWindow(scene.getObjectByName(name) as T.InstancedMesh,frustum))
  const slips=(tags.userData.catalogue as number[]).map(id=>{
    const transform=new T.Matrix4()
    tags.getMatrixAt(id,transform)
    return {id,centre:tags.localToWorld(new T.Vector3().setFromMatrixPosition(transform))}
  })
  const ray=new T.Raycaster()
  const uv=new T.Vector2()
  const aim=new T.Vector3()
  let slow=0,fast=0,scale=1,lastMotion=-2
  let first=true,slowStart=false
  let oldX=0, oldZ=0, oldYaw=0, oldPitch=0
  const {clamp}=T.MathUtils
  function setScale(value:number) {
    scale=value
    renderer.setSize(w*ratio*scale,h*ratio*scale,false)
  }
  function resize(){
    w=canvas.clientWidth||1
    h=canvas.clientHeight||1
    camera.aspect=w/h
    ratio=Math.min(devicePixelRatio||1,2,Math.sqrt(maxPixels/(w*h)))
    setScale(1)
    slow=fast=0
  }
  resize()
  function needsStill(time:number) {
    // A slow drag can span several idle draws between pointer events.
    // Allow a held finger to settle, and use the normal delay on release.
    return scale!==1&&time-lastMotion>(input?.looking?.8:.38)
  }

  function compose(v:View) {
    const p=v.pose
    const compare=v.phase==='compare'
    const close=!v.shelf&&(v.phase==='measure'||compare)
    const compact=w<520&&h<=500
    const narrow=w<760&&(h>500||compact)
    const tall=portrait(w,h)
    if (close) {
      const anchor=compare?anchors.compare:anchors.measure
      camera.position.set(...anchor.eye)
      camera.lookAt(...anchor.look)
      camera.fov=(compare?57:39)+(narrow?(compare?33:16)*tall:0)
    } else if(v.shelf) {
      camera.position.set(2.52,hall.eye,-11.84)
      camera.lookAt(4.54,1.47,-14.05)
      camera.fov=47+14*tall
    } else {
      camera.position.set(p.x,hall.eye,p.z)
      camera.rotation.set(p.pitch,-p.yaw,0,'YXZ')
      camera.fov=54+26*tall
    }
    // Inspection uses a cut. Even a short interpolation from the opposite
    // rim of the instrument could pass through the gnomon or a nearby reader.
    camera.near=close?.015:.047
    camera.setViewOffset(w,h,close&&!narrow?w*.186:0,close&&narrow?h*(compact&&compare?.225:.19):0,w,h)
    camera.updateMatrixWorld()
  }

  function render(v:View,dt:number,cut=false):Ear {
    const p=v.pose
    const compare=v.phase==='compare'
    const moving=p.x!==oldX||p.z!==oldZ||p.yaw!==oldYaw||p.pitch!==oldPitch
    oldX=p.x;oldZ=p.z;oldYaw=p.yaw;oldPitch=p.pitch
    const walking=!cut&&!v.shelf&&v.phase==='explore'
    if(walking&&moving) {
      if(v.time-lastMotion>2)slow=0
      lastMotion=v.time
      slow=clamp(slow+(dt>1/26?1:-1),0,9)
      fast=dt>0&&dt<1/42?fast+1:0
      // Avoid queueing several more full buffers after a costly first
      // submission. Only a moving camera can request the smaller buffer.
      if(slow>=5&&dt>.09) {
        const minimum=clamp(Math.sqrt(207360/(w*h))/ratio,.64,.72)
        if(scale>minimum)setScale(minimum)
      } else if(scale===1&&(slowStart||slow>=5))setScale(slowStart?.72:.82)
    }
    if(fast>=12)slowStart=false
    if(scale!==1&&(!walking||needsStill(v.time)||fast>=12)) {
      // A short stop restores full detail. Keep the counter one frame
      // below the limit so another costly drag can skip a transient size.
      slow=walking&&slow>=5&&!fast?4:0
      fast=0
      setScale(1)
    }
    compose(v)
    const {x,y,z}=camera.position
    room(v.time,-z,v.reduced,x)
    sea(v.time,v.reduced)
    people(v.time,v.reduced)
    reader.update(v.readerTime,dt,v.reduced,v.waiting)
    light(v.bounce)
    // The label view looks away from the bronze. Opening the book
    // at the door should not also stage two invisible engraved maps.
    if(!v.shelf||w>3*h)dial.update(v.mm,compare,v.time,v.reduced,v.trial,z,x)
    frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    // The measurement camera sees only the dial. Through 3:1, even the
    // farthest corner projects within 0.61 m of the 0.808 m face centre.
    if(!v.shelf&&v.phase==='measure'&&table&&w<=3*h) {
      for(const node of scene.children) {
        if(node.visible&&node!==table&&!(node instanceof T.Light)) {
          node.visible=false
          culled.push(node)
        }
      }
    } else for(const [mesh,box] of scenery) {
      if(mesh.visible&&!frustum.intersectsBox(box)) {
        mesh.visible=false
        culled.push(mesh)
      }
    }
    const start=first?performance.now():0
    // Link the remaining programs for the actual first view.
    if(first)compileVisible()
    for(const select of rolls)select(true)
    try {renderer.render(scene,camera)}
    finally {for(const select of rolls)select(false)}
    if(first) {
      slowStart=performance.now()-start>240
      first=false
    }
    // The contextual action also works when the object is behind the visitor.
    for(const mesh of culled)mesh.visible=true
    culled.length=0
    return {x,y,z,yaw:-camera.rotation.y,pitch:camera.rotation.x}
  }
  function dragLength(pixels:number) {
    const a=new T.Vector3(0,hall.tableY,hall.tableZ).project(camera)
    const b=new T.Vector3(.06,hall.tableY,hall.tableZ).project(camera)
    const length=(b.x-a.x)*canvas.getBoundingClientRect().width*.5
    return length>1?pixels*60/length:0
  }
  function fromScreen(x:number,y:number) {
    const bounds=canvas.getBoundingClientRect()
    ray.setFromCamera(uv.set(2*(x-bounds.left)/bounds.width-1,1-2*(y-bounds.top)/bounds.height),camera)
  }
  // Intersect the enamel itself so the numbers and shadow use the same
  // millimetre coordinates even at the oblique inspection angle.
  function rulePoint(x:number,y:number) {
    fromScreen(x,y)
    const {origin,direction}=ray.ray
    const p=ray.ray.at((hall.tableY-origin.y)/direction.y,aim)
    return {mm:p.x*1000,offset:(p.z-hall.tableZ)*1000}
  }
  function gapPixels() {
    const r=TRACK_MM/1000,angle=EXTRA*Math.PI/180
    const y=hall.tableY+.003
    const a=new T.Vector3(0,y,hall.tableZ-r).project(camera)
    const b=new T.Vector3(r*Math.sin(angle),y,hall.tableZ-r*Math.cos(angle)).project(camera)
    return (b.x-a.x)*w*.5
  }

  const destination=new T.Vector3(), segment=new T.Box3()
  const candidates:T.Object3D[]=[]
  function firstHit() {
    segment.makeEmpty().expandByPoint(ray.ray.origin).expandByPoint(ray.ray.at(ray.far,destination))
    candidates.length=0
    for(const mesh of scene.children) {
      const box=mesh instanceof T.Mesh?scenery.get(mesh):undefined
      if(!box||box.intersectsBox(segment))candidates.push(mesh)
    }
    return ray.intersectObjects(candidates,true).find(({object:o,distance})=>{
      if(!(o instanceof T.Mesh)||o.material.transparent||distance<=0) return false
      for(let node:T.Object3D|null=o;node;node=node.parent) if(!node.visible) return false
      return true
    })
  }
  function near() {
    const {x,z}=camera.position
    if(Math.hypot(x,z-hall.tableZ)<=2.27) return 'table'
    if(Math.hypot(x-hall.shelfX,z-hall.shelfZ)<=2.16) return 'tag'
    return null
  }
  // For a physical tap the nearest opaque triangle, including its actual
  // instanced slip ID, is decisive. A nearby button allows imprecise aiming.
  function pick(x:number,y:number,tooFar?:(which:NonNullable<Reach>)=>void,observe?:(line:string)=>void):Reach {
    const goal=near()
    const eye=camera.position
    const canHint=tooFar&&(Math.hypot(eye.x,eye.z-hall.tableZ)<6||
      Math.hypot(eye.x-hall.shelfX,eye.z-hall.shelfZ)<6)
    if(!goal&&!canHint&&!observe)return null
    ray.far=goal?3.5:6
    fromScreen(x,y)
    const hit=firstHit()
    if(!hit) return null
    let which:Reach=null
    if(hit.object===tags&&slips.some(({id})=>id===hit.instanceId))which='tag'
    for(let obj:T.Object3D|null=hit.object;obj;obj=obj.parent) {
      if(obj===table)which='table'
      // A tap or E can identify the work at a desk. Only the first
      // visible surface counts. This adds no per-frame picking.
      if(observe&&(obj===reader.root||obj.userData.observation)){
        observe(obj===reader.root?'The reader in blue carries a roll to the tags.':obj.userData.observation)
        return null
      }
    }
    if(which===goal)return goal
    if(which&&!goal)tooFar?.(which)
    return null
  }
  // The contextual action can be used without aiming or a pointer. Verify
  // the line of sight independently of the zoom and aspect of the viewport.
  function reach():Reach {
    const goal=near()
    if(!goal)return null
    const eye=camera.position
    function towards(target:T.Vector3) {
      ray.far=eye.distanceTo(target)+.01
      ray.set(eye,aim.subVectors(target,eye).normalize())
      return firstHit()
    }
    if(goal==='tag') {
      for(const {id,centre} of slips) {
        const hit=towards(centre)
        if(hit?.object===tags&&hit.instanceId===id)return 'tag'
      }
    } else {
      const hit=towards(new T.Vector3(0,hall.tableY,hall.tableZ))
      for(let obj:T.Object3D|null=hit?.object??null;obj;obj=obj.parent) if(obj===table)return 'table'
    }
    return null
  }
  return {render,compose,resize,needsStill,dragLength,rulePoint,gapPixels,pick,reach}
}
