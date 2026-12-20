import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { profile } from './reader-drape'
import { illuminateFabric } from './actor-surface'

const {sin,cos,PI}=Math
type Knot=[number,number,number]
// A neutral texel keeps the vertex tint while sharing the mapped fabric
// program. The leather needs neither UV seams nor its own shader.
const white=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1)
white.needsUpdate=true
const leather=new T.MeshStandardMaterial({vertexColors:true,roughness:.59,side:T.DoubleSide,map:white})
illuminateFabric(leather,'plain')

// Build the welt, sole, crossing instep bands and thong as one leather draw.
// A low heel and flat forefoot keep the actual contact pivots on the ground.
export function createSandal(ankle:T.Group,side:-1|1,skin:T.Material) {
  const tibia=new T.Group(), sandal=new T.Group()
  ankle.add(tibia,sandal)
  profile(tibia,skin,[
    [-.032,.013,.017],[-.016,.025,.033],[.011,.028,.035],[.045,.025,.029],
    [.083,.028,.032],[.13,.033,.037,.003],[.16,.037,.041,.005],[.225,.048,.051,.013],
    [.28,.051,.058,.012],[.322,.048,.056,.008],[.37,.041,.048]
  ])
  const uppers:T.BufferGeometry[]=[], foot:T.BufferGeometry[]=[]
  function add(g:T.BufferGeometry,hex:number,parts=uppers){
    g.deleteAttribute('uv')
    const tint=new T.Color(hex)
    const colors=new Float32Array(g.getAttribute('position').count*3)
    for(let i=0;i<colors.length;i+=3)tint.toArray(colors,i)
    g.setAttribute('color',new T.BufferAttribute(colors,3))
    parts.push(g)
  }

  // Stacked horizontal sections in mm. Medial arch and lateral side mirror
  // anatomically rather than scaling the object by a negative determinant.
  const outline=[
    [0,62],[16,56],[28,42],[32,21],[33,-10],[38,-59],
    [47,-104],[47,-128],[41,-148],[31,-162],[11,-176],[-11,-182],
    [-29,-180],[-41,-171],[-47,-155],[-49,-128],[-46,-100],
    [-36,-68],[-26,-38],[-24,-13],[-29,11],[-30,32],[-23,50],[-12,59]
  ] as const
  const pos:number[]=[],idx:number[]=[],colors:number[]=[]
  const bands=[
    [-68,.01,0x44251b],[-68,1,0x4d2815],[-66,1,0x713717],[-62,1,0x73461d],
    [-61,1,0xbf8240],[-60,1,0x8e512a],[-57,1,0x94562a],[-55,.98,0xb0783c],[-55,.01,0x9d5d32]
  ] as const
  const N=outline.length
  for(let k=0;k<bands.length;k++) {
    const [height,radius,color]=bands[k]!
    const tone=new T.Color(color)
    for(let i=0;i<N;i++) {
      const [x,z]=outline[i]!
      const at=k*N+i,next=k*N+(i+1)%N
      pos.push(x*side*radius,height,(z+60)*radius-60)
      colors.push(tone.r,tone.g,tone.b)
      if(k)idx.push(at-N,next-N,at,next-N,next,at)
    }
  }
  const sole=new T.BufferGeometry()
  sole.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  sole.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  sole.setIndex(idx)
  sole.computeVertexNormals()
  uppers.push(sole)

  function band(width:number,color:number,...knots:Knot[]) {
    const curve=new T.CatmullRomCurve3(knots.map(([x,y,z])=>new T.Vector3(side*x,y,z)))
    const strip=new T.TubeGeometry(curve,knots.length*3,width,6)
    // Compress the leather across its thickness, keeping the strap width
    // across the foot. Curves start and end inside the sole.
    const p=strip.getAttribute('position')
    for(let i=0;i<p.count;i++) {
      const v=curve.getPointAt(Math.floor(i/7)/(knots.length*3))
      p.setY(i,v.y+.53*(p.getY(i)-v.y))
    }
    strip.computeVertexNormals()
    add(strip,color)
  }
  band(5.4,0x744824,[-43,-58,-93],[-42,-35,-103],[-29,-26,-111],
    [4,-22,-123],[32,-28,-132],[42,-41,-141],[39,-58,-146])
  band(5.2,0x824826,[42,-58,-86],[42,-37,-95],[29,-25,-103],
    [-1,-19,-119],[-34,-26,-136],[-45,-39,-141],[-43,-58,-145])
  band(5.7,0x6f3b20,[-25,-58,25],[-29,-25,17],[-29,-8,-12],
    [-22,-4,-35],[0,-1,-45],[22,-4,-35],[29,-8,-12],[29,-25,17],[25,-58,25])
  band(4.4,0x9a622d,[0,-2,-45],[0,-7,-64],[0,-13,-84],[0,-19,-119])
  add(new T.SphereGeometry(5.5,10,5).scale(1,.61,1).translate(0,-17,-119),0xce9749)

  // The dorsum falls from the ankle into an asymmetric toe box. Build the
  // arch as transverse rings, then resolve individual toes and short nails.
  const body=[
    // z, width, top, bottom, transverse centre
    [-151,19,-39,-50,-12],[-142,35,-34,-54,-7],[-126,43,-28,-56,-2],
    [-108,44,-24,-56,0],[-91,42,-20,-55,1],[-73,38,-14,-55,2],
    [-52,32,-5,-54,4],[-32,29,8,-53,4],[-11,27,17,-54,2],
    [9,28,17,-56,0],[28,27,4,-55,0],[42,21,-20,-53,0],[52,12,-33,-47,0],[55,0,-40,-40,0]
  ] as const
  const rings:number[]=[],f:number[]=[]
  for(let j=0;j<body.length;j++){
    const [z,width,high,low,offset]=body[j]!
    for(let i=0;i<16;i++){
      const a=i*PI/8,k=j*16+i,n=j*16+(i+1)%16
      rings.push(width*cos(a)+side*offset,low+(high-low)*(.5+.5*sin(a)),z)
      if(j)f.push(k-16,n-16,k,n-16,n,k)
    }
  }
  const instep=new T.BufferGeometry()
  instep.setAttribute('position',new T.Float32BufferAttribute(rings,3))
  instep.setIndex(f)
  instep.computeVertexNormals()
  add(instep,0xfff3ea,foot)
  for(let i=0;i<5;i++) {
    const x=side*[-26,-6,11,25,36][i]!, z=[-153,-152,-148,-142,-134][i]!
    const r=11.4-i*1.28, d=20-i*1.74
    add(new T.SphereGeometry(1,12,6).scale(r,r*.91,d).translate(x,-54+r*.91,z),0xffeee8,foot)
    add(new T.SphereGeometry(1,8,4).scale(r*.61,1.5,5)
      .rotateX(-.27).translate(x,-55+r*1.78,z-d*.38),0xfffbfa,foot)
  }
  for(const [pieces,mat,name] of [[foot,skin,'Foot'],[uppers,leather,'Sandal sole']] as const) {
    const mesh=new T.Mesh(mergeGeometries(pieces),mat)
    mesh.scale.setScalar(.001)
    mesh.name=name
    mesh.receiveShadow=true
    sandal.add(mesh)
    for(const piece of pieces)piece.dispose()
  }
  return {tibia,sandal}
}
