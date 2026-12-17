import * as T from 'three'
import { bronzeSky, limestone, noise, palmette } from './room-materials'
import { createFloor } from './room-floor'
import { createStacks } from './room-stacks'
import { hall } from './world'

const pi = Math.PI

function flutedShaft() {
  // Tapered shaft, twenty-four channels and a slight swelling above the foot.
  const shaft = new T.CylinderGeometry(.39,.465,6.03,144,5,true)
  const points=shaft.getAttribute('position')
  for (let i=0;i<points.count;i++) {
    const h=points.getY(i)/6.03+.5
    const radius=1+.037*Math.sin(pi*h)-.075*Math.abs(Math.sin(i%145*pi/6))
    points.setXYZ(i,points.getX(i)*radius,points.getY(i),points.getZ(i)*radius)
    shaft.attributes.uv!.setY(i,h*2.3)
  }
  shaft.computeVertexNormals()
  const occlusion=[]
  for(let i=0;i<points.count;i++) {
    const h=points.getY(i)/6.03+.5
    const x=points.getX(i), z=points.getZ(i)
    const soft=.62+.64*Math.sin(pi*h)
    const shade=soft*(.66-.30*x-.42*z+.09*Math.cos((i%145)*pi/3))
    occlusion.push(shade*1.13,shade*1.23,shade*1.48)
  }
  shaft.setAttribute('color',new T.Float32BufferAttribute(occlusion,3))
  return shaft
}

function lighting(scene:T.Scene) {
  scene.fog = new T.FogExp2(0xffdfaf,.0125)
  const sky=new T.HemisphereLight(0xffefd3,0xbb8178,1.3)
  const sun=new T.DirectionalLight(0xffe1b5,6)
  sun.target.position.set(0,2,-13)
  sun.position.copy(sun.target.position).add(new T.Vector3(-10,7.5,-6))
  scene.add(sky,sun,sun.target)
}

export function createRoom(scene:T.Scene) {
  lighting(scene)
  createStacks(scene)
  createFloor(scene)
  const rock=limestone()
  const bronzeEnv=bronzeSky()
  const bronze=new T.MeshBasicMaterial({color:new T.Color(1.63,.98,.44),envMap:bronzeEnv})
  const gilded=new T.MeshBasicMaterial({color:new T.Color(2.31,1.41,.65),envMap:bronzeEnv})
  const blue=new T.MeshLambertMaterial({color:0x204458})
  const brown=new T.MeshLambertMaterial({color:0x754529})
  const box=new T.BoxGeometry()
  const drum=new T.CylinderGeometry(1,1,1,20)
  const sil = new T.Object3D()
  const groups: (()=>void)[]=[]
  function batch(name:string, geo:T.BufferGeometry, mat:T.Material) {
    const transforms:T.Matrix4[]=[]
    groups.push(()=>{
      const mesh=new T.InstancedMesh(geo,mat,transforms.length)
      mesh.name=name
      transforms.forEach((m,i)=>mesh.setMatrixAt(i,m))
      scene.add(mesh)
    })
    return (x:number,y:number,z:number,w=1,h=1,d=1,rx=0,ry=0,rz=0)=>{
      sil.position.set(x,y,z)
      sil.scale.set(w,h,d)
      sil.rotation.set(rx,ry,rz)
      sil.updateMatrix()
      transforms.push(sil.matrix.clone())
    }
  }

  const block=batch('Arcade • blocks',box,rock)
  const plinth=batch('Arcade • dressed limestone',drum,rock)
  const gold=batch('Arcade • bronze profiles',drum,bronze)
  const shaft=batch('Arcade • flutes',flutedShaft(),new T.MeshLambertMaterial({map:rock.map,vertexColors:true}))
  const iris=batch('Arcade • capitals',new T.CylinderGeometry(.677,.417,.96,48,1,true),palmette(12))
  const patina=batch('Entrance • paired leaves',box,blue)
  const stripe=batch('Arcade • lapis bands',drum,blue)
  const foil=batch('Arcade • leaf',box,gilded)
  const rafter=batch('Roof • cedar',box,brown)
  const jewel=batch('Roof • palmettes',box,palmette(30))

  function column(x:number,z:number) {
    block(x,.105,z,1.17,.21,1.17)
    plinth(x,.275,z,.575,.132,.575)
    gold(x,.352,z,.56,.027,.56)
    plinth(x,.39,z,.504,.069,.504)
    shaft(x,3.436,z)
    plinth(x,6.46,z,.433,.082,.433)
    stripe(x,6.553,z,.421,.12,.421)
    gold(x,6.52,z,.425,.035,.425)
    iris(x,7.09,z)
    gold(x,7.601,z,.691,.077,.691)
    plinth(x,7.681,z,.715,.084,.715)
    block(x,7.859,z,1.42,.282,1.42)
  }

  // Aperture for the upright directly below. Keep the centre clear all the way to the sky.
  const z0=hall.tableZ, y0=5.27
  const x0=-(y0-hall.tableY)*Math.tan(hall.sunAngle*pi/180)
  const roof=(a:number,b:number)=>block(0,hall.ceiling+.57,(a+b)/2,11,.38,b-a)
  roof(z0+1.4,4)
  roof(-28,z0-1.4)
  block(-3.725,8.57,z0,3.55,.38,2.8)
  block(2.925,8.57,z0,5.15,.38,2.8)
  for (let i=0;i<7;i++) {
    const z=-2.6-4*i
    column(-4.42,z)
    if (i===6) column(3.65,z)
    if(Math.abs(z-z0)<1.9) {
      for(const dir of [-1,1]) {
        const span=5.1-1.4-dir*x0
        const centre=dir*(5.1-span/2)
        block(centre,8.18,z,span,.38,1)
        foil(centre,8.04,z,span,.046,1.04)
      }
    } else {
      block(0,8.18,z,10.2,.38,1)
      foil(0,8.04,z,9.95,.046,1.04)
    }
    for (let j=1;j<=3;j++) {
      const beamZ=z-j
      if(beamZ> -28 && Math.abs(beamZ-z0)>1.3) rafter(0,8.31,beamZ,10,.205,.18)
    }
  }
  for (const x of [-4.42,4.7]) {
    block(x,8.26,-14.8,1.23,.49,26.4)
    jewel(x,8.12,-14.8,26,.22,1.28,0,pi/2)
  }
  for(let i=-3;i<=3;i++) {
    const x=i*1.13
    if(Math.abs(x-x0)<1.5) {
      rafter(x,8.28,-10.1,.16,.19,15.2)
      rafter(x,8.28,-24.26,.16,.19,7.3)
    } else rafter(x,8.28,-15.2,.16,.19,25.5)
  }
  block(5.34,4,-14.8,.44,8,26.4)
  block(4.92,6.94,-14.8,.74,2.63,26.4)
  jewel(4.505,6.34,-14.8,26.4,.77,.13,0,pi/2)
  for (const y of [5.72,5.91,6.77,7.91]) {
    block(4.52,y,-14.8,.38,.09,26.4)
    foil(4.34,y+.06,-14.8,.072,.04,26.4)
  }

  // Low return at the entrance and an open side colonnade.
  block(0,5.7,1.4,10.3,4.6,6.2)
  block(0,1.7,3.92,10.3,3.4,.16)
  for (const s of [-1,1]) {
    const center=s*.82
    patina(center,1.55,3.75,1.635,3.1,.18)
    for(const x of [-.72,.72]) foil(center+x,1.55,3.635,.024,2.90,.05)
    for(const y of [.11,1.31,1.55,2.98]) foil(center,y,3.635,1.46,.03,.05)
    for (const y of [.82,2.25]) {
      patina(center,y,3.62,.84,.84,.1,0,0,pi/4)
      gold(center,y,3.54,.23,.063,.23,pi/2)
      stripe(center,y,3.50,.17,.025,.17,pi/2)
      gold(center,y,3.48,.066,.026,.066,pi/2)
    }
    gold(s*.16,1.43,3.52,.063,.31,.063,pi/2)
    block(s*3.62,1.7,1.4,3,3.4,6.2)
    block(s*2.12,1.7,-1.61,.22,3.4,.51)
    foil(s*1.995,1.7,-1.56,.035,3.4,.06)
  }
  block(0,3.49,-1.6,4.26,.18,.63)
  foil(0,3.37,-1.6,4.06,.056,.45)
  block(-5,.14,-14.8,.33,.28,26.4)
  block(-5,.78,-14.8,.37,.136,26.4)
  foil(-4.815,.765,-14.8,.023,.023,26.4)
  const baluster=batch('Balustrade',new T.LatheGeometry([[.107,0],[.092,.06],[.063,.09],[.106,.23],[.05,.36],[.087,.4],[.087,.44]].map(([x,y])=>new T.Vector2(x,y)),10),rock)
  for (let i=0;i<84;i++) baluster(-5,.28,-1.95-i*.31)
  const finial=batch('Rail • finials',new T.SphereGeometry(1,20,12),gilded)
  for (let i=0;i<4;i++) {
    const z=.45-1.15*i
    gold(-1.59,.45,z,.037,.9,.037)
    gold(-1.59,.062,z,.072,.124,.072)
    gold(-1.59,.845,z,.056,.08,.056)
    finial(-1.59,.948,z,.078,.078,.078)
  }
  for(const y of [.19,.84,.95]) {
    const r=y===.95?.048:.018
    gold(-1.59,y,-1.275,r,3.47,r,pi*.5)
  }

  const ochre = new T.MeshBasicMaterial({color:new T.Color(2.1,1.22,.51),envMap:bronzeEnv,side:T.DoubleSide})
  const ring=new T.Mesh(new T.RingGeometry(1.03,3.4,128),ochre)
  ring.position.set(x0,y0,z0)
  ring.rotation.x=pi/2
  ring.name='Bronze oculus'
  scene.add(ring)
  for(const r of [1.03,1.13,2.66,3.31,3.4]) {
    const rim=new T.Mesh(new T.TorusGeometry(r,(r===3.4 || r===1.03)?.044:.012,6,96),gilded)
    rim.position.copy(ring.position)
    rim.rotation.x=pi/2
    scene.add(rim)
  }
  for(let i=0;i<96;i++) {
    const a=i*pi/48, r=2.98
    foil(x0+Math.sin(a)*r,y0-.015,z0+Math.cos(a)*r,.014,.024,i%4===0?.6:.24,0,a)
    if(i%16===8) gold(x0+Math.sin(a)*r,6.87,z0+Math.cos(a)*r,.015,3.24,.015)
  }
  groups.forEach(build=>build())
  // A few specks of dust catch sunlight between columns. Avoid motion on the
  // reading surface, and omit all animation when the visitor requests it.
  const random=noise(705), dust=[]
  for(let i=0;i<280;i++) dust.push(random()*5.5-4,random()*4+.78,-random()*18-2)
  const motes = new T.Points(
    new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(dust,3)),
    new T.PointsMaterial({color:0xffeaba,size:.014,transparent:true,opacity:.45,depthWrite:false})
  )
  motes.name='Sunlit dust'
  scene.add(motes)
  return (time:number,distance:number,reduced:boolean)=>{
    motes.visible=distance<16
    if (!reduced) motes.position.set(Math.sin(time*.25)*.08,Math.cos(time*.32)*.046,0)
  }
}
