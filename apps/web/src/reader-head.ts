import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const { sin, cos, abs, PI, exp, pow } = Math
const { smoothstep } = THREE.MathUtils
const bell = (v: number) => exp(-v*v)

// Profiles are measured in millimetres relative to the moving neck joint.
function grid(columns: number, rows: number, sample: (u:number, v:number) => number[]) {
  const pos:number[] = [], colors:number[] = [], uv:number[] = [], indices:number[] = []
  for (let j=0; j<=rows; j++) {
    for (let i=0; i<=columns; i++) {
      const u = i/columns, v = j/rows
      const [x=0,y=0,z=0,r=1,g=r,b=r] = sample(u,v)
      pos.push(.001*x,.001*y,.001*z)
      uv.push(u,v)
      colors.push(r,g,b)
      if (j>0 && i>0) {
        const n = j*(columns+1)+i
        indices.push(n-columns-2,n-1,n, n-columns-2,n,n-columns-1)
      }
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3))
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

function face(skin: THREE.Material) {
  const profile = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1,187,4), new THREE.Vector3(60,158,66),
    new THREE.Vector3(72,104,89), new THREE.Vector3(71,69,88),
    new THREE.Vector3(66,39,86), new THREE.Vector3(58,8,79),
    new THREE.Vector3(43,-17,57), new THREE.Vector3(22,-32,33),
    new THREE.Vector3(1,-35,1)
  ])
  const base = (u:number, v:number) => {
    const a = PI*(2*u-1)
    const profileAt = profile.getPoint(v)
    const x = sin(a)*profileAt.x, y=profileAt.y
    const dx = abs(x)
    const z = profileAt.z*cos(a) - 16 - smoothstep(-y,-17,38)*38
    if (cos(a)>0) return [x,y,z]
    const nose = 16*bell(x/10)*bell((y-46)/32)+9*bell(x/14)*bell((y-30)/8)
    const socket = bell((dx-31)/20)*bell((y-71)/12)
    const cheek = bell((dx-37)/23)*bell((y-44)/17)
    const mouth = 6*bell(x/23)*bell((y-9)/9)
    return [x,y,z-nose+4*socket-6*cheek-mouth]
  }
  const columns=44, rows=32
  const geometry = grid(columns,rows,base)
  const normals = geometry.getAttribute('normal')
  for (let row=0; row<=rows; row++) {
    const l=row*(columns+1), r=l+columns
    const n = new THREE.Vector3().fromBufferAttribute(normals,l).add(new THREE.Vector3().fromBufferAttribute(normals,r)).normalize()
    for (const i of [l,r]) normals.setXYZ(i,n.x,n.y,n.z)
  }
  const pos = geometry.getAttribute('position')
  const uv = geometry.getAttribute('uv')
  for(let i=0;i<pos.count;i++) {
    // Orthographic projection. The sides sample only the bare skin in the margin.
    const x=pos.getX(i)*1000
    const dx=pos.getZ(i)<-.05 ? x : (x<0?-79:79)
    uv.setXY(i,.5+dx/160,(pos.getY(i)*1000+40)/192)
  }
  const material = skin instanceof THREE.MeshStandardMaterial ? skin.clone() : new THREE.MeshStandardMaterial({color:0xd58d62})
  material.map=features(material.color.getStyle())
  material.color.set(0xffffff)
  material.roughness=.71
  return new THREE.Mesh(geometry,material)
}

// One small, locally drawn texture keeps the eyes readable from the far end
// of the walk without adding a separate draw call for each facial feature.
function features(tone:string) {
  const canvas=document.createElement('canvas')
  canvas.width=320
  canvas.height=384
  const c=canvas.getContext('2d')!
  c.fillStyle=tone
  c.fillRect(0,0,320,384)
  c.setTransform(2,0,0,-2,160,304)
  const path=(data:string,color:string)=>{
    c.fillStyle=color
    c.fill(new Path2D(data))
  }
  const oval=(x:number,y:number,w:number,h:number,color:string)=>{
    c.beginPath()
    c.ellipse(x,y,w,h,0,0,PI*2)
    c.fillStyle=color
    c.fill()
  }
  for(const side of [-1,1]) {
    c.save()
    c.scale(side,1)
    const blush=c.createRadialGradient(40,44,0,40,44,22)
    blush.addColorStop(0,'#b3433c49')
    blush.addColorStop(1,'#b3433c00')
    c.fillStyle=blush
    c.fillRect(17,21,46,46)
    path('M 12 83 Q 33 96 51 84 Q 40 88 16 80 Z','#452521')
    const eye='M 17 68 Q 29 77 45 71 Q 33 62 17 68 Z'
    path(eye,'#e1c6ae')
    c.save()
    c.clip(new Path2D(eye))
    oval(30,69,5.4,5.8,'#39211c')
    oval(30,69,3,3,'#130f10')
    oval(30-side*2,71,1,1,'#ffeaca')
    c.restore()
    path('M 16 67 Q 29 78 48 71 L 44 69 Q 29 75 16 67 Z','#35201b')
    oval(7,28,3.2,1.3,'#8a442f')
    c.restore()
  }
  path('M -21 9 Q -8 11 -5 13 L 0 11 L 5 13 Q 8 11 21 9 Q 0 3 -21 9 Z','#8e3e32')
  path('M -21 9 Q 0 5 21 9 Q 0 -5 -21 9 Z','#b75a4d')
  const map=new THREE.CanvasTexture(canvas)
  map.colorSpace=THREE.SRGBColorSpace
  return map
}

// Smoothly varying fractional circumference around the temples. The sweep
// migrates right as the locks pass over the shoulder, leaving the left open.
function mane() {
  const sections = [
    // y, x, radius, z, depth, angular coverage on either side
    [198,-9,1,-22,1,PI], [194,-6,31,-20,35,PI],
    [181,-5,57,-19,68,PI], [160,-3,74,-13,94,PI],
    [135,0,84,-7,108,PI], [100,0,92,-3,109,2.26],
    [63,1,97,3,107,2.25], [20,4,101,10,106,2.05],
    [-18,8,104,24,95,1.92], [-53,14,97,54,73,1.74],
    [-84,16,92,73,59,1.54], [-111,19,87,84,51,1.45],
    [-142,32,81,94,43,1.4], [-166,47,73,101,36,1.25],
    [-192,67,68,101,28,1.14], [-211,86,54,104,20,1.1],
    [-229,101,44,98,16,1.04]
  ]
  const rows=32
  const rings = Array.from({length:rows+1}, (_,index) => {
    const t=index/rows*(sections.length-1)
    const a=sections[Math.floor(t)]!, b=sections[Math.ceil(t)]!
    return a.map((n,j)=>n+(b[j]!-n)*(t%1))
  })
  const point = (u:number,v:number,edge=0) => {
    const [y=0,x=0,w=0,z=0,d=0,arc=0]=rings[Math.round(v*rows)]!
    const curl=smoothstep(v,.24,1)
    const a=(u*2-1)*arc
    const wave=sin(u*39+v*6)+.45*sin(u*100-v*10)+.15*sin(u*240+v*8)
    const amp=smoothstep(v,0,.19)*(1+curl)
    const depth=wave*amp*1.75+edge
    const bend=sin(16*v+u*4)*5+sin(21*v+u*6)*5
    const end=smoothstep(v,.73,1)
    const tone=.76+.18*wave+.09*sin(267*u)-.25*end
    return [
      x+sin(a)*(w+depth)+curl*(bend+6*sin(v*27+u*10))+end*sin(39*u)*8,
      y-17*bell((y-135)/17)*pow(abs(2*u-1),12)+end*(20*sin(28*u)+12*sin(73*u)+20*(1-u)),
      z+cos(a)*(d+depth)+curl*6*sin(10*u+v*18),
      tone,tone*.96,tone*.95
    ]
  }
  const locks=[grid(74,rows,point)]
  for(let i=0;i<26;i++) {
    const center=(i+.5)/26
    const width=.0015+.003*(.5+.5*sin(i*3.19))
    const strands=grid(1,rows,(u,v)=>{
      const offset=(u-.5)*width
      const outward=sin(v*PI*.94)*(3+6*sin(i+v*7))
      const [x=0,y=0,z=0]=point(center+offset+.018*sin(v*14+i),v,outward)
      const tint=.79+.56*sin(i*19.1)
      return [x,y,z,tint]
    })
    locks.push(strands)
  }
  const geo=mergeGeometries(locks)
  for(const part of locks) part.dispose()
  // Fine fibres are aligned with the iso-curves of the swept surface.
  const samples = new Uint8Array(512*4)
  for(let i=0;i<512;i++) {
    const light= .72+.2*sin(127*i)+.12*cos(i*19)+.08*sin(i*.31)
    samples.set([Math.round(164*light),Math.round(140*light),Math.round(132*light),255],4*i)
  }
  const map = new THREE.DataTexture(samples,512,1)
  map.generateMipmaps=true
  map.minFilter=THREE.LinearMipMapLinearFilter
  map.magFilter=THREE.LinearFilter
  map.needsUpdate=true
  const hair = new THREE.Mesh(geo,new THREE.MeshStandardMaterial({
    color:0x4a3028, roughness:.52, vertexColors:true, side:THREE.DoubleSide, map
  }))
  const positions=geo.getAttribute('position')
  const sway:number[]=[], bounce:number[]=[], turn:number[]=[]
  for(let i=0;i<positions.count;i++) {
    const weight=pow(smoothstep(-positions.getY(i),-.008,.27),2)
    const x=positions.getX(i), z=positions.getZ(i)
    sway.push(.021*weight,.003*weight,(.009-.075*x)*weight)
    bounce.push(.002*weight,.006*weight,.009*weight)
    // Locks over the shoulder lag behind the head. Keep their tips on the
    // shoulder instead of sweeping with the full turn of the neck.
    const hold=smoothstep(-positions.getY(i),.035,.18)
    turn.push(-z*hold,0,x*hold)
  }
  geo.morphTargetsRelative=true
  geo.morphAttributes.position=[sway,bounce,turn].map(data=>new THREE.Float32BufferAttribute(data,3))
  hair.updateMorphTargets()
  return hair
}

export function createHead(parent:THREE.Object3D, skin:THREE.Material) {
  const hair=mane()
  const head = face(skin)
  head.receiveShadow = hair.receiveShadow = true
  parent.add(head,hair)
  return (phase:number,walk:number,time:number) => {
    const morph=hair.morphTargetInfluences!
    morph[0] = walk*.84*sin(phase-1.2)+.08*sin(time*1.7)
    morph[1] = walk*.8*sin(2*phase-.85)+.12*sin(time*1.57)
    morph[2] = .82*parent.rotation.y
  }
}
