import * as T from 'three'
import { hall } from './world'

export function greybox(scene: T.Scene) {
  const grey = new T.MeshStandardMaterial({color:0xa29e94})
  const white = new T.MeshStandardMaterial({color:0xdddcd7})
  const box = (x:number,y:number,z:number,w:number,h:number,d:number,m=grey)=>{
    const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),m)
    mesh.position.set(x,y,z)
    scene.add(mesh)
  }
  const post = (x:number,y:number,z:number,r:number,h:number,m=white)=>{
    const mesh=new T.Mesh(new T.CylinderGeometry(r,r,h,32),m)
    mesh.position.set(x,y,z)
    scene.add(mesh)
    return mesh
  }
  scene.background = new T.Color(0xb5cbd5)
  const sun = new T.DirectionalLight(0xfff5dc,2)
  sun.position.set(-8,7,1)
  scene.add(sun, new T.HemisphereLight(0xffffff,0xd7b999,1.5))
  box(0,-.15,-12, hall.width,.3,32)
  box(0,hall.ceiling+.15,-12,10,.3,32)
  box(0,hall.lintel+.25,0,5,.5,5.8)
  for (const s of [-1,1]) box(2.3*s,1.7,0,.4,3.4,5.8)
  box(4.78,3.5,-14,.46,7,28)
  for(let z=-2.6;z>-28;z-=4) {
    post(-4.42,4,z,.54,8)
    box(0,7.84,z,10,.32,.52,white)
  }
  for(let z=0;z>=-18;z--) box(0,.001,z,1.4,.002,.018,white)
  post(0,.4,hall.tableZ,.4,.8)
  post(0,hall.tableY-.065,hall.tableZ,hall.radius,.13)
  const blue = new T.MeshStandardMaterial({ color:0x375297 })
  post(0,hall.tableY+hall.needle/2,hall.tableZ,.006,hall.needle,blue)
  const shadow = hall.needle * Math.tan(hall.sunAngle * Math.PI/180)
  box(shadow/2,hall.tableY+.0005,hall.tableZ,shadow,.001,.01,blue)
  const ring = new T.Mesh(new T.RingGeometry(1.36,2.1,64),grey)
  ring.rotation.x=Math.PI/2
  ring.position.set(0,4,hall.tableZ)
  scene.add(ring)
  const person = new T.Mesh(new T.CapsuleGeometry(.2,1.3),blue)
  scene.add(person)
  person.position.set(hall.readerX,.85,-hall.readerLead)
}
