import {
  BufferGeometry, CatmullRomCurve3, Color, CylinderGeometry, DoubleSide, Float32BufferAttribute,
  Mesh, MeshStandardMaterial, SphereGeometry, TorusGeometry, TubeGeometry, Vector3,
  type Material, type Object3D,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Hand-local millimetres. The pose is built once and follows the wrist bone.
type Point = [number, number, number]
type Section = [number, number, number, number, number]
const point = (p: Point) => new Vector3(...p)
const tau = 2 * Math.PI

// Elliptical sections following a finger or the palm, with a transported frame
// so a knuckle can bend past a right angle without twisting the surface.
function shape(rings: Section[], sides = 10) {
  const positions: number[] = [], indices: number[] = [], uv:number[]=[]
  const centres = rings.map(([x,y,z]) => new Vector3(x,y,z))
  const u = new Vector3(0,0,1), v = new Vector3()
  for (let i = 0; i < rings.length; ++i) {
    const [x,y,z,width,depth] = rings[i]!
    const axis = centres[Math.min(i + 1, rings.length - 1)]!.clone()
      .sub(centres[Math.max(i-1, 0)]!).normalize()
    u.addScaledVector(axis, -axis.dot(u)).normalize()
    v.crossVectors(axis, u)
    for (let j = 0; j < sides; ++j) {
      const a = depth * Math.cos(j*tau/sides), b = width * Math.sin(j*tau/sides)
      positions.push(x+a*u.x+b*v.x, y+a*u.y+b*v.y, z+a*u.z+b*v.z)
      uv.push(j/sides,i/(rings.length-1))
      const k = i*sides+j, next = i*sides+(j+1)%sides
      if (i) indices.push(k-sides, next-sides, k, next-sides, next, k)
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(positions, 3))
  g.setAttribute('uv',new Float32BufferAttribute(uv,2))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

function pearl(x:number, y:number, z:number, rx:number, ry=rx, rz=rx) {
  return new SphereGeometry(1, 8, 6).scale(rx, ry, rz).translate(x,y,z)
}

function cord(radius:number, ...knots:Point[]) {
  return new TubeGeometry(new CatmullRomCurve3(knots.map(point)), knots.length*3, radius, 5)
}

export function createHand(parent:Object3D, side:-1|1, skin:Material) {
  const grip = side < 0
  const palm = shape([
    [0,13,0,18,25], [0,1,0,21,28], [0,-13,0,20,30], [0,-31,0,19,34],
    [0,-53,1,16,37], [0,-70,2,14,36], [0,-81,1,12,34], [0,-88,-1,7,27], [0,-89,-1,0,0],
  ], 16)
  const flesh = [palm, pearl(-5*side,-41,-22,16,28,16)]
  // The index finger points a little farther than the remaining fingers.
  const lengths = [81,82,75,61]
  const digitStates:{offset:number,open:Float32Array,closed:Float32Array}[]=[]
  for (let i=0; i<4; ++i) {
    const z = -25+i*17, f = 1-i*.065, span = lengths[i]!, bend = 9+i*8
    if (grip) {
      // Close the hand around the sloping axis of the roll.
      const cy = -91 - .47*z
      flesh.push(shape([
        [0,-59,z,9*f,9*f], [1,cy+10,z,9*f,8*f], [1,cy-6,z,8*f,8*f],
        [6,cy-17,z-1,8*f,8*f], [17,cy-26,z-2,7*f,7*f],
        [30-i,cy-29,z-3,6.5*f,7*f], [41-i*2,cy-25,z-4,5*f,6*f],
        [48-i*3,cy-19,z-4,0,0],
      ]))
    } else {
      const dy = 86 + span - i*3
      const offset=flesh.reduce((n,g)=>n+g.getAttribute('position').count,0)
      const finger=shape([
        [0,-69,z,10*f,10*f], [1,-85,z,10*f,9*f], [2,-100,z,8*f,8*f],
        [0,-115,z*1.08,8*f,8*f], [-.3*bend,-130,z*1.14,7*f,7*f],
        [-.7*bend,-dy+7,z*1.19,6.5*f,7*f], [-bend,-dy+2,z*1.2,5*f,6*f],
        [-bend-3,-dy,z*1.2,0,0],
      ])
      const open=new Float32Array(finger.getAttribute('position').array)
      const closed=open.slice()
      // Bend the distal joints toward the palm. The index relaxes during the
      // walk, then straightens while the neighbouring fingers curl inward.
      const angle=i===0?.63:.98+i*.095
      for(let j=0;j<closed.length;j+=3) {
        const y=closed[j+1]!+99
        if(y>=0) continue
        const x=closed[j]!-2
        const a=Math.min(-y/43,1)*angle
        closed[j]=2+x*Math.cos(a)+y*Math.sin(a)
        closed[j+1]=-99+y*Math.cos(a)-x*Math.sin(a)
      }
      digitStates.push({offset,open,closed})
      flesh.push(finger)
    }
  }
  flesh.push(grip ? shape([
    [8,-33,-25,14,13], [18,-42,-34,13,12], [33,-48,-36,11,10],
    [48,-58,-31,10,10], [54,-74,-24,9,9], [54,-81,-22,7,7], [52,-86,-21,0,0],
  ]) : shape([
    [-7,-29,-22,13,13], [-15,-47,-33,13,12], [-18,-65,-43,11,10],
    [-23,-85,-49,10,9], [-28,-98,-48,8,9], [-30,-103,-47,6,6], [-31,-106,-46,0,0],
  ]))

  // All pieces of a given finish become one indexed draw at the wrist.
  function batch(pieces:BufferGeometry[], material:Material, name:string) {
    const mesh = new Mesh(mergeGeometries(pieces), material)
    if (material === skin && material.vertexColors) {
      const count = mesh.geometry.getAttribute('position').count
      mesh.geometry.setAttribute('color',new Float32BufferAttribute(new Float32Array(count*3).fill(1),3))
    }
    mesh.name = name
    mesh.scale.setScalar(.001)
    mesh.receiveShadow = true
    parent.add(mesh)
    return mesh
  }
  const hand=batch(flesh,skin,grip ? 'Papyrus grip' : 'Reading hand')
  if (!grip) {
    const vertices=hand.geometry.getAttribute('position')
    let previous=NaN
    return (extend:number) => {
      if(extend===previous)return
      previous=extend
      for(const [i,{offset,open,closed}] of digitStates.entries()) {
        const weight=i===0 ? 1-extend : .38+.62*extend
        for(let j=0;j<open.length;j++) vertices.array[3*offset+j]=open[j]!+weight*(closed[j]!-open[j]!)
      }
      vertices.needsUpdate=true
      hand.geometry.computeVertexNormals()
    }
  }

  const silver:BufferGeometry[] = []
  for (let i=0; i<22; ++i) {
    const t = i*tau/22
    silver.push(new TorusGeometry(3.8,.87,4,9)
      .scale(1.18,.83,1).rotateX(i%2===0?.8:-.8).rotateY(-t-Math.PI/2)
      .translate(23*Math.cos(t),-6+4*Math.sin(t),31*Math.sin(t)))
  }
  silver.push(new TorusGeometry(3, .8, 4, 9).translate(-12,-7,29), pearl(-12,-14,30,4.5,5.5,1.8))
  batch(silver, new MeshStandardMaterial({color:0xefe5d5, metalness:.62, roughness:.25}), 'Silver charm bracelet')

  const paper:BufferGeometry[] = []
  function add(g:BufferGeometry, tint:number) {
    const c = new Color(tint)
    const colors = new Float32Array(g.getAttribute('position').count*3)
    for (let i=0; i<colors.length; i+=3) c.toArray(colors,i)
    g.setAttribute('color', new Float32BufferAttribute(colors,3))
    paper.push(g.rotateX(.44).translate(30,-91,0))
  }
  add(new CylinderGeometry(22,22,304,28,1,true).rotateX(Math.PI/2),0xe6bd83)
  for (const end of [-1,1]) {
    add(new CylinderGeometry(20,20,38,28,1,true).rotateX(Math.PI/2).translate(0,0,end*133),0x865326)
    add(new CylinderGeometry(21,21,1,28).rotateX(Math.PI/2).translate(0,0,end*114),0x512e1d)
    add(new TorusGeometry(21,1.2,6,28).translate(0,0,end*152),0xf1ca8c)
    add(new TorusGeometry(22.1,1.3,5,22).translate(0,0,59+end*2),0x936133)
  }
  add(pearl(-21,0,59,4,4,4),0xab713a)
  add(cord(1.4,[-21,0,59],[-30,18,65],[-40,11,67],[-33,4,65],[-21,0,59],[-38,-17,65],[-43,-9,62],[-22,0,59]),0xaa713b)
  add(cord(1.2,[-21,0,59],[-26,-16,72],[-28,-42,89]),0x9a592b)
  add(cord(1.3,[-21,0,59],[-36,-17,59],[-44,-35,65]),0xb47c42)
  batch(paper,new MeshStandardMaterial({vertexColors:true,roughness:.82,side:DoubleSide}), 'Papyrus and flax cord')
}
