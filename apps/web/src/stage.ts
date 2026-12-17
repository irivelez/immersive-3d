import { daylight } from './daylight'
import * as T from 'three'
import { anchors, hall, type Phase } from './world'
import { createRoom } from './room'
import { createHarbour } from './harbour'
import { createReader } from './reader'
import { createScholars } from './scholars'
import { createInstrument } from './instrument'

export interface View {
  distance: number
  bounce: boolean
  trial: number
  shelf: boolean
  yaw: number
  pitch: number
  phase: Phase
  mm: number
  time: number
  readerTime: number
  reduced: boolean
}
export function createStage(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({canvas, antialias:true, powerPreference:'high-performance'})
  renderer.toneMapping=T.ACESFilmicToneMapping
  const camera=new T.PerspectiveCamera(52,1,.015,260)
  camera.rotation.order='YXZ'
  const scene=new T.Scene()
  const room=createRoom(scene)
  const sea=createHarbour(scene)
  const people=createScholars(scene)
  const reader=createReader(scene)
  const light=daylight(scene,reader.root)
  const dial=createInstrument(scene)
  let w=0, h=0, ratio=1, shiftX=0, shiftY=0
  let changed=true
  let lastDistance=0, slowFrames=0, scale=1, lastMotion=-2
  // Camera coordinates and pointer maths are always in CSS pixels. During
  // movement on slower devices only the backing buffer drops in resolution.
  function setScale(value:number) {
    scale=value
    renderer.setSize(w*ratio*scale,h*ratio*scale,false)
  }
  function resize() {
    changed=true
    w=canvas.clientWidth || 1
    h=canvas.clientHeight || 1
    ratio=Math.min(devicePixelRatio || 1,2,Math.sqrt(2_100_000/(w*h)))
    camera.aspect=w/h
    setScale(1)
  }
  resize()
  const aim=new T.PerspectiveCamera()
  aim.rotation.order='YXZ'
  const {clamp,lerp,smoothstep}=T.MathUtils
  const firstTilt=Math.atan( (hall.eye-anchors.arrival.look[1]) / (hall.approachZ-anchors.arrival.look[2]) )
  const lastTilt=Math.atan( (hall.eye-anchors.table.look[1]) / (hall.approachZ-hall.length-hall.tableZ) )

  function render(v:View,dt:number,cut=false){
    if (!w || !h) return
    const close=!v.shelf && (v.phase==='measure' || v.phase==='compare')
    if(v.distance!==lastDistance) {
      lastDistance=v.distance
      lastMotion=v.time
      slowFrames=dt>1/26 ? Math.min(9,slowFrames+1) : Math.max(0,slowFrames-1)
      if(!close&&!cut&&slowFrames>=5&&scale===1) {
        setScale(dt>.09 ? .58 : .8)
      }
    }
    if(scale!==1&&(close||cut||v.time-lastMotion>.38)) {
      slowFrames=0
      setScale(1)
    }
    const narrow=w < 760 && h > 500
    const tall=clamp((1.2-w/h)/.7,0,1)
    const a=changed || v.reduced || cut ? 1 : 1-Math.exp(-dt*8.5)
    changed=false
    const compare=v.phase==='compare'
    const zoom=compare ? 57 : 39
    const fov=close ? zoom + (narrow ? (compare ? 33 : 16)*tall : 0) : 54+17*tall
    if (close) {
      const anchor=compare?anchors.compare:anchors.measure
      aim.position.set(...anchor.eye)
      aim.lookAt(...anchor.look)
    } else if(v.shelf){
      aim.position.set(1.55,hall.eye,-10)
      aim.lookAt(4.55,1.47,-14)
    } else {
      const d=v.distance
      aim.position.set(0,hall.eye,hall.approachZ-d)
      const intro=1-smoothstep(d,4,11)
      const tilt=lerp(.068+(firstTilt-.068)*intro,lastTilt,smoothstep(d,17,hall.length))
      aim.rotation.set(clamp(v.pitch-tilt,-1.4,1.36),-v.yaw-.15*intro*tall,0)
    }
    camera.position.lerp(aim.position, a)
    camera.quaternion.slerp(aim.quaternion,a)
    camera.fov=lerp(camera.fov,fov,a)
    shiftX=lerp(shiftX,close&&!narrow ? .186 : 0,a)
    shiftY=lerp(shiftY,close&&narrow ? .19 : 0,a)
    camera.near=close?.015:.065
    camera.setViewOffset(w,h,w*shiftX,h*shiftY,w,h)
    room(v.time,v.distance-hall.approachZ,v.reduced)
    sea(v.time,v.reduced)
    people(v.time,v.reduced)
    reader.update(v.readerTime,dt,v.reduced)
    light(v.bounce)
    dial.update(v.mm,compare,v.time,v.reduced,v.trial,camera.position.z)
    renderer.render(scene,camera)
  }
  // Project two points on the real engraved ruler. The screen travel of one
  // millimetre changes with the lens, the aspect ratio and the move to the dial.
  // Both endpoints share the same depth when the measurement camera settles.
  function dragLength(pixels:number) {
    const a=new T.Vector3(0,hall.tableY,hall.tableZ).project(camera)
    const b=new T.Vector3(.06,hall.tableY,hall.tableZ).project(camera)
    const length=(b.x-a.x)*w*.5
    return length>1?pixels*60/length:0
  }
  // Pick the two bright tags from the central aisle. Check the first
  // opaque hit so a ladder, another reader or a desk can block a tap.
  const ray=new T.Raycaster()
  const goal=new T.Vector3(4.54,1.477,-14.05)
  function pickShelf(x:number,y:number){
    const pos=goal.clone().project(camera)
    const bounds=canvas.getBoundingClientRect()
    if (pos.z>1||pos.z< -1 || Math.abs(pos.x)>1||Math.abs(pos.y)>1) return false
    if(Math.hypot(x-bounds.left-w*(.5+.5*pos.x), y-bounds.top-h*(.5-.5*pos.y))>39)return false
    for(const z of [-13.96675,-14.13475]){
      const label=new T.Vector3(4.54,1.4765,z).project(camera)
      ray.setFromCamera(new T.Vector2(label.x,label.y),camera)
      const first=ray.intersectObjects(scene.children,true).find(r=>
        r.object instanceof T.Mesh&&r.object.visible&&!r.object.material.transparent&&r.distance>0)
      if(first?.object.name==='Cataloguing slips')return true
    }
    return false
  }
  return {render,resize,dragLength,pickShelf}
}
