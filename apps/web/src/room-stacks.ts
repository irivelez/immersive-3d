import {
  BoxGeometry, CircleGeometry, CylinderGeometry, DoubleSide, Color,
  InstancedMesh, MeshBasicMaterial, Float32BufferAttribute, AdditiveBlending, Object3D, PlaneGeometry,
  Scene, type BufferGeometry, type Material
} from 'three'
import { hall } from './world'
import { noise, painted } from './room-materials'

export function createStacks(scene: Scene) {
  const pi = Math.PI
  const rand = noise(1773)
  const face = hall.shelfX
  const dummy = new Object3D()
  // Keep the whole assembly to eight draw calls regardless of shelf count.
  const mounts: (() => void)[] = []
  function batch(name: string, shape: BufferGeometry, material: Material) {
    const instances: number[] = []
    const colours: number[] = []
    mounts.push(() => {
      const count = colours.length
      if (!count) return
      const mesh = new InstancedMesh(shape, material, count)
      mesh.name = name
      mesh.instanceMatrix.array.set(instances)
      const color = new Color()
      for (let i = 0; i < count; i++) mesh.setColorAt(i, color.setHex(colours[i]!))
      scene.add(mesh)
    })
    return (x: number, y: number, z: number, dx: number, dy: number, dz: number,
      color: number, rx = 0, ry = 0, rz = 0) => {
      dummy.position.set(x,y,z)
      dummy.scale.set(dx,dy,dz)
      dummy.rotation.set(rx,ry,rz)
      dummy.updateMatrix()
      instances.push(...dummy.matrix.elements)
      colours.push(color)
    }
  }

  // Model permanent contact shade in the wood and roll edges. No additional
  // light or shadow passes are needed for the many recessed reading lamps.
  function shaded(geometry: BufferGeometry, intensity: (x:number,y:number,z:number) => number) {
    const vertices = geometry.getAttribute('position')
    const colors: number[] = []
    for(let i=0; i<vertices.count; i++){
      const l = intensity(vertices.getX(i), vertices.getY(i), vertices.getZ(i))
      colors.push(l, l, l)
    }
    geometry.setAttribute('color', new Float32BufferAttribute(colors,3))
    return geometry
  }

  const grain = painted(256, 128, c => {
    c.fillStyle = '#e8ddd2'
    c.fillRect(0,0,256,128)
    for (let i = 0; i < 1100; ++i) {
      c.strokeStyle = rand() < 0.5 ? '#411f1026' : '#fff5db52'
      const x = rand()*300 - 85, y = 128*rand()
      c.beginPath()
      c.moveTo(x,y)
      c.quadraticCurveTo(x+50, y+4*rand()-2, x+105, y+rand())
      c.lineWidth = 0.18 + rand()*0.9
      c.stroke()
    }
  })
  const brassMap = painted(32,128,c=>{
    const g = c.createLinearGradient(0,0,0,128)
    for (const [p,col] of [[0,'#ffebbc'], [.09,'#b98648'], [.18,'#ffffde'], [.33,'#e9b168'], [.47,'#82421c'], [.68,'#673013'], [.93,'#ffeb99'], [1,'#fff9dd']] as const)
      g.addColorStop(p,col)
    c.fillStyle=g
    c.fillRect(0,0,32,128)
  })
  const bloom = painted(64,64,c=>{
    const g = c.createRadialGradient(32,32,0,32,32,32)
    g.addColorStop(0,'#ffe3aeff')
    g.addColorStop(.22,'#ffb54388')
    g.addColorStop(1,'#fb681100')
    c.fillStyle=g
    c.fillRect(0,0,64,64)
  })
  // Let the cylinder carry the roll's depth, but paint the coiled cut edge.
  const spiral = painted(128,128,c => {
    const gradient = c.createRadialGradient(64,64,0,64,64,64)
    for (const [p,hex] of [[0,'#311709'], [.23,'#301608'], [.32,'#af652b'], [.42,'#f5ca8b'], [.92,'#fff5da'], [1,'#b0753d']] as const)
      gradient.addColorStop(p,hex)
    c.fillStyle = gradient
    c.fillRect(0,0,128,128)
    c.lineWidth = 1.9
    c.strokeStyle = '#724118de'
    c.beginPath()
    for(let i=0; i<480; i++) {
      const a = i * .073, r = 16 + i * .1
      c.lineTo(64 + r*Math.sin(a), 64 + r*Math.cos(a))
    }
    c.stroke()
  })
  const inset = painted(256,128,c => {
    const g = c.createRadialGradient(128,18,0,128,18,140)
    g.addColorStop(0,'#ffac59')
    g.addColorStop(.42,'#62250e')
    g.addColorStop(1,'#170c07')
    c.fillStyle=g
    c.fillRect(0,0,256,128)
    const shade = c.createLinearGradient(0,0,0,128)
    shade.addColorStop(0,'#0c0401de')
    shade.addColorStop(.22,'#0c040100')
    shade.addColorStop(1,'#0c0401f8')
    c.fillStyle=shade
    c.fillRect(0,0,256,128)
  })
  const label = painted(64,128,c => {
    const g = c.createLinearGradient(0,0,0,128)
    g.addColorStop(0,'#bc7a37')
    g.addColorStop(.22,'#fff1c2')
    g.addColorStop(1,'#ffdda2')
    c.fillStyle = g
    c.fillRect(0,0,64,128)
    c.fillStyle = '#923a24'
    c.beginPath()
    c.arc(32,13,6,0,pi*2)
    c.fill()
    c.fillRect(8,24,48,1.5)
    c.strokeStyle = '#50230f'
    c.lineWidth = 2
    // Marks suggest catalogue entries at aisle distance, without invented text.
    for(let i=0; i<6; ++i) {
      c.beginPath()
      for(let x=9; x<54-rand()*12; x+=2.5) c.lineTo(x, 38+i*12+rand()*8)
      c.stroke()
    }
  })
  const planks = shaded(new BoxGeometry(), (x,y,z)=> (.65-.74*x+.3*y+.13*z))
  const wood = batch('Cedar cases', planks, new MeshBasicMaterial({map:grain,vertexColors:true}))
  const brass = batch('Burnished fittings',new BoxGeometry(),new MeshBasicMaterial({map:brassMap}))
  const lining = batch('Recesses',new PlaneGeometry(), new MeshBasicMaterial({map:inset}))
  const lamp = batch('Shelf lights', new BoxGeometry(), new MeshBasicMaterial({color:new Color(5,1.8,.22)}))
  const halo = batch('Lamp bloom',new PlaneGeometry(),new MeshBasicMaterial({map:bloom,blending:AdditiveBlending,transparent:true,depthWrite:false}))
  const curved = shaded(new CylinderGeometry(1,1,1,8,1,true), (x,y,z) =>
    (.23+.85*Math.pow(Math.max(0,x*.79+z*.61),4)+.15*x) * (.56+.84*y))
  const rim = shaded(new CircleGeometry(1,8),(x,y)=>.84+.57*y+.15*x)
  const roll = batch('Papyrus',curved,new MeshBasicMaterial({map:grain,vertexColors:true}))
  const lip = batch('Papyrus ends',rim,new MeshBasicMaterial({map:spiral,vertexColors:true}))
  const tag = batch('Cataloguing slips',new PlaneGeometry(), new MeshBasicMaterial({map:label,side:DoubleSide}))
  const width = 25 / 16
  const walnut = 0x5a321e, gold = 0xe2a755, dark = 0x361f17
  const mix = new Color()
  const papers = [0xdfb472,0xd49651,0xfad897,0xf5c884,0xdcb27c,0xffe4b6]
  for(let bay=0; bay<=16; ++bay){
    const edge = -2.5-bay*width
    const z = edge-width*.5
    wood(face+.24,2.8,edge,.57,5.56,.106,walnut)
    wood(face-.058,2.8,edge,.046,5.43,.078,0x804e2f)
    for(const y of [.17,.965,3.615,5.34]){
      wood(face-.042,y,edge,.145,.11,.16,dark)
      brass(face-.046,y+.024,edge,.148,.017,.166,gold)
    }
    brass(face-.109,3.64,edge,.121,.035,.056,gold)
    if(bay===16) break
    wood(face+.28,.51,z,.55,1.02,width,walnut)
    for(const d of [-.355,.355]){
      wood(face+.009,.52,z+d,.03,.741,.643,dark)
      wood(face-.005,.52,z+d,.018,.696,.592,0x64381f)
      brass(face-.042,.774,z+d,.059,.045,.074,gold)
    }
    wood(face-.012,5.47,z,.23,.255,width,dark)
    brass(face-.034,5.508,z,.202,.025,width,gold)
    for(let tier=0;tier<8;tier++){
      const y = 1.035+tier*.53
      wood(face+.261,y,z,.514,.058,width-.1,walnut)
      brass(face-.001,y+.015,z,.021,.01,width-.1,0x905527)
      lining(face+.506,y+.265,z,width-.1,.504,1,tier%2===0?0xffffff:0x4d392f,0,-pi/2)
      if(tier%2===0) {
        brass(face+.14,y+.478,z,.15,.05,.2,gold)
        lamp(face+.12,y+.45,z,.127,.015,.158,0xffffff)
        halo(face+.035,y+.45,z,.5,.25,1,0xffffff,0,-pi/2)
      }
      // Two reachable slips on the second shelf, 1.48 m above the floor.
      const custom = tier===1 && Math.abs(z-hall.shelfZ)<width/2
      for(let j=0; j<8;j++){
        const pos = z + (j-3.5)*.168
        const target = custom && Math.abs(pos-hall.shelfZ)<.15
        const n = target ? 2 : rand() < .18 ? 0 : rand() < .41 ? 1 : rand() < .78 ? 2 : 3
        let base = y+.031
        for(let k=0;k<n;k++){
          const r = .044+rand()*.035
          const x = target ? face+.013 : face-.045+rand()*.205
          const pool = tier%2===0 ? Math.exp(-12*(pos-z)**2) : .06
          const sunlight = .54+.45*Math.sin(z*1.64+y*.84)
          const bounce = .15 + pool*.71 + sunlight*.22
          const shade = Math.max(.16,1-3.8*(x-face))*(k===n-1?1:.6)
          const paper = mix.setHex(papers[Math.floor(rand()*papers.length)]!).multiplyScalar(bounce*shade).getHex()
          const depth = .316 + rand()*.035
          roll(x+depth/2,base+r,pos,r,depth,r,paper,0,0,pi/2)
          lip(x-.001,base+r,pos,r,r,1,paper,0,-pi/2)
          if (k===0 && (target || rand()<.09)) {
            const length = target ? .251 : .14+rand()*.067
            const tilt = target ? .03 : (rand()-.5)*.43
            const tagX = face-(target ? .01 : .052)
            brass((x+tagX)*.5,y+.037,pos,x-tagX+.005,.004,.007,0xac784e)
            tag(tagX,y+.037-length*.5,pos,length*.456,length,1,0xfff5dd,tilt,-pi/2)
          }
          base += r*2
        }
      }
    }
  }

  // The ladders hook over a continuous rail fixed to each pilaster.
  brass(face-.135,3.64,-15,.039,.035,25,gold)
  for(const z of [-5,-16.6,-24.5]){
    const h=3.706, run=.78, tilt = -Math.atan2(run,h)
    for(const d of [-.23,.23]){
      wood(face-run*.5-.113,h*.5,z+d,.061,Math.hypot(h,run),.052,0x98603c,0,0,tilt)
      for (const y of [.061,3.56]) brass(face-run*(1-y/h)-.113,y,z+d,.066,.109,.058,gold,0,0,tilt)
    }
    for(let i=1;i<13;i++){
      const y = i*.28
      wood(face-run*(1-y/h)-.113,y,z,.091,.037,.45,0xa36a45)
    }
  }
  for(const mount of mounts) mount()
}
