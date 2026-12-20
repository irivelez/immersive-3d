import * as T from 'three'
import { hall, type Point, type Pose } from './world'
import { footprints } from './layout'
import { bodyRadius, separation } from './navigation'

// In-memory floor study. The warm outlines show the limit for the visitor's
// centre. The same outlines work from overhead and from the visitor's eye.
export function greybox(scene: T.Scene) {
  const stone = new T.MeshStandardMaterial({color:0xbdb7a5})
  const wood = new T.MeshStandardMaterial({color:0x896851})
  const copper = new T.LineBasicMaterial({color:0xe79139})
  const sun = new T.DirectionalLight(0xfff5dc,2)
  sun.position.set(-8,7,1)
  scene.background = new T.Color(0xb5cbd5)
  scene.add(sun, new T.HemisphereLight(0xffffff,0xd7b999,1.5))
  const floor=new T.Mesh(new T.PlaneGeometry(11,32),new T.MeshStandardMaterial({color:0x64594e}))
  floor.rotation.x=-Math.PI/2
  floor.position.z=-12
  scene.add(floor)

  const heights:Record<string,number>={
    base:.21, bronze:hall.tableY, desk:.76, seat:1.36, listener:1.66,
    rail:1, sea:.85, garden:.85, observer:1.7, scroll:1.28, stacks:5.6,
  }
  for (const f of footprints) {
    const group=new T.Group()
    group.name=f.kind
    group.position.set(f.x,0,f.z)
    group.rotation.y=f.angle
    scene.add(group)
    const height=heights[f.kind]??hall.lintel
    const material=['seat','desk','stacks','ladder','leaf'].includes(f.kind)?wood:stone
    const profile=(rim:number)=>{
      const shape=new T.Shape()
      const turn=Math.PI/2
      for (let i=0;i<4;i++) {
        const x=(i===0||i===3?1:-1)*f.width/2
        const y=(i<2?1:-1)*f.depth/2
        shape.absarc(x,y,rim,i*turn,(i+1)*turn,false)
      }
      return shape
    }
    const geo=f.rim
      ?new T.ExtrudeGeometry(profile(f.rim),{depth:height,bevelEnabled:false}).rotateX(-Math.PI/2)
      :new T.BoxGeometry(f.width,height,f.depth).translate(0,height/2,0)
    group.add(new T.Mesh(geo,material))
    if (f.kind==='base') {
      const shaft=new T.Mesh(new T.CylinderGeometry(.39,.465,hall.ceiling,24),stone)
      shaft.position.y=hall.ceiling/2
      group.add(shaft)
    }
    const limit=new T.BufferGeometry().setFromPoints(profile(f.rim+bodyRadius).getPoints(12))
    const stroke=new T.LineLoop(limit,copper)
    stroke.rotation.x=-Math.PI/2
    stroke.position.y=.009
    group.add(stroke)
  }

  const marker=(tint:number)=>{
    const disc=new T.Mesh(new T.CircleGeometry(1,48),new T.MeshBasicMaterial({color:tint}))
    disc.rotation.x=-Math.PI/2
    scene.add(disc)
    return disc
  }
  const visitor=marker(0xd9efe4), figure=marker(0x3058b1)
  const gaze=new T.ArrowHelper(new T.Vector3(0,0,-1),new T.Vector3(),.55,0x44ecc5,.1,.08)
  scene.add(gaze)
  function update(p:Pose, reader:Point) {
    visitor.position.set(p.x,.015,p.z)
    visitor.scale.setScalar(bodyRadius)
    gaze.position.set(p.x,.03,p.z)
    gaze.setDirection(new T.Vector3(Math.sin(p.yaw),0,-Math.cos(p.yaw)))
    figure.position.set(reader.x,.015,reader.z)
    figure.scale.setScalar(separation(reader)-bodyRadius)
  }
  update({x:0,z:hall.approachZ,yaw:0,pitch:0},{x:hall.readerX,z:-hall.readerLead})
  return { update, visitor, figure }
}
