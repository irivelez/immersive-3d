import * as T from 'three'

type Point = [number, number, number]
type Pose = (t: number) => void
const up = new T.Vector3(0, 1, 0)
const tau = 2 * Math.PI

// Tables and bodies share one opaque material. Each animated joint is its own
// batch, so tiny details like the rivets and the quill add no draw calls.
function group(parent: T.Group | T.Scene, x=0, y=0, z=0) {
  const node = new T.Group()
  node.position.set(x,y,z)
  parent.add(node)
  return node
}

function solid(parent: T.Group, geo: T.BufferGeometry, color:number, x=0, y=0, z=0) {
  const mesh = new T.Mesh(geo, paint)
  mesh.userData.pigment = new T.Color(color)
  mesh.position.set(x,y,z)
  parent.add(mesh)
  return mesh
}

const paint = new T.MeshStandardMaterial({vertexColors:true, roughness:.84, side:T.DoubleSide})
const ovoid = new T.SphereGeometry(1, 8, 6)
const cube = new T.BoxGeometry()
function ball(parent:T.Group, color:number, x:number, y:number, z:number, rx:number, ry:number, rz:number) {
  const mesh = solid(parent,ovoid,color,x,y,z)
  mesh.scale.set(rx,ry,rz)
  return mesh
}
function box(parent:T.Group, color:number, x:number, y:number, z:number, sx:number, sy:number, sz:number) {
  const mesh = solid(parent,cube,color,x,y,z)
  mesh.scale.set(sx,sy,sz)
  return mesh
}
function rod(parent:T.Group,color:number,a:Point,b:Point,radius:number,tip=radius) {
  const start = new T.Vector3(...a)
  const d = new T.Vector3(...b).sub(start)
  const mesh = solid(parent, new T.CylinderGeometry(tip,radius,d.length(),radius<.01?6:10), color)
  mesh.position.copy(start).addScaledVector(d,.5)
  mesh.quaternion.setFromUnitVectors(up,d.normalize())
  return mesh
}

// The gradient is generated in memory. Soft contact stays on the local
// surface, independent of whether architectural shadow maps are active.
function occlusion() {
  const n=64, pixels=new Uint8Array(n*n*4)
  for(let i=0;i<n*n;i++) {
    const r=Math.hypot((i%n+.5)/n-.5,(Math.floor(i/n)+.5)/n-.5)
    pixels.set([255,255,255,Math.round(174*Math.max(0,1-r*2)**1.4)],i*4)
  }
  const map = new T.DataTexture(pixels,n,n)
  map.magFilter=T.LinearFilter
  map.needsUpdate=true
  return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,color:0x1a0e06})
}
const shadePaint=occlusion()
function shade(parent:T.Group,x:number,y:number,z:number,w:number,d:number) {
  const footprint=new T.Mesh(new T.PlaneGeometry(w,d),shadePaint)
  footprint.rotation.x=-Math.PI/2
  footprint.position.set(x,y+.001,z)
  parent.add(footprint)
}

function batch(root:T.Group, stationary=false) {
  root.updateWorldMatrix(true,true)
  const inverse=root.matrixWorld.clone().invert()
  const meshes:T.Mesh[]=[]
  root.traverse(child=>{ if(child instanceof T.Mesh && !child.userData.isBatch) meshes.push(child) })
  for(const material of [paint,shadePaint]) {
    const position:number[]=[],normal:number[]=[],color:number[]=[],uv:number[]=[],indices:number[]=[]
    const p=new T.Vector3()
    for (const mesh of meshes) {
      if(mesh.material!==material) continue
      const geo=mesh.geometry
      const transform=new T.Matrix4().multiplyMatrices(inverse,mesh.matrixWorld)
      const rotate=new T.Matrix3().getNormalMatrix(transform)
      const coords=geo.getAttribute('position'), normals=geo.getAttribute('normal')
      const offset=position.length/3
      const tint=mesh.userData.pigment as T.Color | undefined
      for(let i=0;i<coords.count;i++) {
        p.fromBufferAttribute(coords,i).applyMatrix4(transform)
        position.push(p.x,p.y,p.z)
        if(tint) {
          p.fromBufferAttribute(normals,i).applyNormalMatrix(rotate)
          normal.push(p.x,p.y,p.z)
          const light=.87+.13*p.y
          color.push(tint.r*light,tint.g*light,tint.b*light)
        } else {
          const tex=geo.getAttribute('uv')
          uv.push(tex.getX(i),tex.getY(i))
        }
      }
      if (geo.index) for(const id of geo.index.array) indices.push(offset+id)
      else for(let i=0;i<coords.count;i++) indices.push(offset+i)
    }
    if(!position.length) continue
    const output=new T.BufferGeometry()
    output.setAttribute('position',new T.Float32BufferAttribute(position,3))
    if(uv.length) output.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    if(normal.length) output.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
    if(color.length) output.setAttribute('color',new T.Float32BufferAttribute(color,3))
    output.setIndex(indices)
    const merged=new T.Mesh(output,material)
    merged.userData.isBatch=true
    merged.castShadow=stationary && material===paint
    merged.receiveShadow=material===paint
    root.add(merged)
  }
  for(const mesh of meshes) mesh.removeFromParent()
}
// Sculpt in millimetres, with a continuous profile from the chin to the crown.
function face(parent: T.Group, skin: number, hair: number, beard: boolean, bun: boolean): void {
  type Ring = [y: number, halfWidth: number, front: number, rear: number, nose?: number]
  const shade = (hex: number, value: number) => new T.Color(hex).multiplyScalar(value).getHex()
  function surface(color: number, steps: number, rows: number, vertex: (i: number, angle: number) => Point) {
    const xyz: number[] = [], idx: number[] = [], uv: number[] = []
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < steps; j++) {
        const [x,y,z] = vertex(i, j * Math.PI * 2 / steps)
        xyz.push(x / 1000, y / 1000, z / 1000)
        uv.push(j / steps, i / (rows - 1))
        if (i > 0) {
          const a = steps * (i - 1) + j, b = steps * (i - 1) + (j + 1) % steps
          idx.push(a, b, a + steps, b, b + steps, a + steps)
        }
      }
    }
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(xyz,3))
    geometry.setAttribute('uv', new T.Float32BufferAttribute(uv,2))
    geometry.setIndex(idx)
    geometry.computeVertexNormals()
    solid(parent, geometry, color)
  }

  function profile(color: number, rings: Ring[]) {
    surface(color, 24, rings.length, (i, angle) => {
      const [y,w,f,r,nose = 0] = rings[i]!
      const x = w * Math.sin(angle), c = Math.cos(angle)
      // Flatten the facial plane at the temples, but keep the cranium rounded.
      const z = (r + f + (f - r) * c) / 2
      return [x, y, z + (c > 0 ? (1 - c) * c * 34 + nose * Math.exp(-x*x / 180) : 0)]
    })
  }
  profile(skin, [
    [-113, 2, 57, 53], [-110, 24, 79, 12], [-98, 40, 88, -9], [-80, 56, 88,-28],
    [-63, 61, 92,-39], [-43, 65, 91,-60, 6], [-33, 67, 91,-75, 25],
    [-16, 72, 93,-90, 15], [-1, 73, 87,-97, 11], [14, 75, 94,-102, 6],
    [37, 77, 91,-100], [61, 71, 84,-92], [89, 55, 62,-75], [111, 33, 36,-46], [119, 1, 0,-2],
  ])
  const brow = shade(hair,.62)
  const mouth = new T.Color(skin).lerp(new T.Color(0x82382b),.55).getHex()
  for (const side of [-1,1]) {
    const x = .031 * side
    ball(parent,shade(skin,.9),.074*side,-.013,.001,.013,.029,.019).rotation.x=.22
    ball(parent,shade(skin,.55),.084*side,-.011,.004,.004,.017,.011)
    ball(parent,shade(skin,.77),x,-.001,.086,.017,.006,.004).rotation.y=side*.36
    ball(parent,0x38261f,x,-.002,.089,.014,.0025,.002).rotation.y=side*.36
    ball(parent,brow,x,.013,.089,.021,.004,.004).rotation.set(0,side*.36,side*.075)
    ball(parent,skin,side*.009,-.038,.096,.008,.006,.008)
  }
  ball(parent,mouth,0,-.064,.092,.022,.005,.003)
  ball(parent,shade(mouth,.42),0,-.062,.094,.022,.0013,.002)
  if (beard) {
    profile(shade(hair,.86), [
      [-135, 4, 71, 61],[-128, 30, 90, 26],[-109, 51, 101, -4],
      [-82, 63, 100,-19],[-68,66,89,-25],[-49,70,79,-24],[-21,75,55,-18],[-10,75,22,-10],
    ])
    for (const side of [-1,1]) {
      const whiskers = ball(parent,hair,.015*side,-.055,.093,.021,.007,.009)
      whiskers.rotation.set(0,side*.22,-side*.25)
    }
  }
  // The front hairline sits higher than the nape.
  surface(hair, 20, 7, (i,a) => {
    const c = Math.cos(a), edge = -.37 + .8*c + .046*Math.sin(6*a)
    const p = edge + (Math.PI / 2 - edge) * i / 6
    return [90*Math.cos(p)*Math.sin(a),15+118*Math.sin(p),-4+113*Math.cos(p)*c]
  })
  if (bun) {
    ball(parent,hair,0,.045,-.107,.058,.053,.046)
    solid(parent,new T.TorusGeometry(.044,.004,5,16),0xbc8542,0,.043,-.085)
  } else {
    // Stagger small curls at the hairline. Keep the silhouette at distance.
    const curl = new T.SphereGeometry(1, 6, 4)
    for (let j=0;j<24;j++) {
      const a = Math.PI * j / 12, c = Math.cos(a), p = -.29 + .8*c+.065*Math.cos(4*a)
      const lock = solid(parent,curl,shade(hair,1+.15*Math.cos(j*3)),
        .079*Math.cos(p)*Math.sin(a),.014+.105*Math.sin(p),-.002+.10*Math.cos(p)*c)
      lock.scale.setScalar(.021+.005*Math.sin(j*12))
    }
  }
}
// Built in seat space, with the scribe at -Z and the writing surface at 760 mm.
function desk(parent: T.Group, variant: number): void {
  const oak = variant % 2 ? 0x673426 : 0x70432d
  const walnut = 0x41261b, rim = 0x936039, brass = 0xc5914f
  const block = (color: number, x: number, y: number, z: number, w: number, h: number, d: number) =>
    box(parent, color, x, y, z, w, h, d)
  const turn = (color: number, x: number, z: number, y: number, top: number, r: number, end = r) =>
    rod(parent, color, [x, y, z], [x, top, z], r, end)

  // Lower stretcher on the far side leaves the writer room to sit.
  block(oak, 0, .73, 0, 1.25, .06, .79)
  block(rim, 0, .717, 0, 1.256, .009, .796)
  block(walnut, 0, .678, 0, 1.065, .052, .607)
  block(oak, 0, .17, .304, 1.066, .047, .04)
  for (const s of [-1, 1]) {
    block(oak, .533 * s, .17, 0, .04, .047, .61)
    block(brass, 0, .741, .396 * s, 1.21, .003, .002)
    for (const e of [-1, 1]) {
      const x = .533 * s, z = .304 * e
      block(oak, x, .361, z, .072, .68, .072)
      block(walnut, x, .063, z, .09, .115, .09)
      block(brass, x, .016, z, .095, .032, .095)
      block(rim, x, .624, z, .096, .081, .096)
      block(brass, x, .602, z, .098, .011, .098)
      shade(parent, x, .003, z, .24, .23)
    }
    // Raked chair stiles and small bronze finials.
    const x = .202 * s
    block(oak, x, .219, -.419, .037, .438, .04)
    block(oak, x, .219, -.754, .037, .438, .04)
    block(walnut, x, .155, -.586, .029, .035, .34)
    rod(parent, oak, [x, .425, -.754], [x, .94, -.82], .023, .018)
    ball(parent, brass, x, .945, -.82, .022, .015, .022)
  }
  block(oak, 0, .426, -.59, .466, .044, .411)
  block(0x976837, 0, .454, -.59, .435, .012, .39)
  block(walnut, 0, .728, -.793, .406, .042, .023)
  block(oak, 0, .87, -.812, .434, .101, .028)
  block(brass, 0, .897, -.797, .365, .006, .003)
  for (let i = -2; i <= 2; i++) block(oak, i * .068, .78, -.801, .025, .09, .02)

  // Open roll. The tiny discontinuous marks suggest ink without inventing quotations.
  block(0xe5c387, 0, .762, -.1, .546, .004, .32)
  for (const s of [-1, 1]) {
    const r = s > 0 ? .016 : .011
    rod(parent, 0xe4bf82, [s * .27, .764 + r, -.26], [s * .27, .764 + r, .06], r)
    rod(parent, 0x6b4124, [s * .27, .764 + r, -.261], [s * .27, .764 + r, .061], r * .58)
    for (let i = 0; i < 13; i++) {
      const k = (i * 11 + variant * 3 + s) % 7
      const start = .12 * s - .092
      block(i === 0 ? 0xa14725 : 0x836349, start + .034, .765, .029 - i * .019, .07, .001, .003)
      block(0x755338, start + .128, .765, .029 - i * .019, .082 + .004 * k, .001, .004)
    }
  }

  // The 33.2 cm palette, a reed and two pigment pans.
  const side = variant % 2 ? 1 : -1
  const px = .399 * side
  block(0x452919, px, .768, -.103, .073, .016, .332)
  block(rim, px, .777, -.166, .011, .004, .19)
  for (const s of [-1, 1]) turn(s < 0 ? 0x201717 : 0xab361e, px, -.007 + .029 * s, .776, .779, .02)
  rod(parent, 0xd2a560, [px - .023, .78, -.268], [px + .018, .78, -.057], .003, .005)

  for (let i = 0; i < 2; i++) {
    const x = -side * (.416 + .068 * i)
    const z = -.21 + .044 * i
    rod(parent, i ? 0xe3bd84 : 0xd8ab6f, [x, .788, z], [x, .788, z + .312], .028)
    rod(parent, 0x58331a, [x, .788, z - .001], [x, .788, z + .313], .016)
    rod(parent, 0x8b4527, [x, .788, z + .14], [x, .788, z + .157], .029)
  }

  const x = .46 * side, z = .23
  if (variant === 1 || variant === 3) {
    turn(brass, x, z, .76, .786, .086, .038)
    turn(walnut, x, z, .786, 1.018, .018, .01)
    turn(brass, x, z, 1.018, 1.053, .034, .087)
    turn(0x713e1b, x, z, 1.053, 1.056, .079)
    turn(0xe5a54b, x, z, 1.055, 1.076, .053, .034)
    ball(parent, 0xffde8f, x, 1.103, z, .013, .035, .012)
  } else {
    turn(0x76361e, x, z, .76, .803, .052, .079)
    turn(0xad5b35, x, z, .803, .884, .079, .04)
    turn(0x582814, x, z, .884, .906, .04, .048)
    turn(0x2e1b13, x, z, .906, .907, .04)
    turn(0xc69355, x, z, .828, .837, .068, .064)
  }
  turn(brass, -x, z, .76, .783, .089, .132)
  turn(0x7e4728, -x, z, .783, .784, .118)
  for (let i = 0; i < 5; i++) {
    const angle = i * Math.PI * .4
    ball(parent, i % 2 ? 0x9e3d25 : 0x899342, -x + .064 * Math.sin(angle), .819, z + .064 * Math.cos(angle), .035, .037, .035)
  }
}

// Cloth folds run across elliptical sections so the folds follow shoulder,
// waist and bent knee contours without simulating cloth on every frame.
type Row=[height:number,width:number,depth:number,offset:number]
function weave(parent:T.Group,tone:number,rows:Row[],amplitude=.008) {
  const verts:number[]=[],tri:number[]=[]
  const n=36
  for (const [i,[y,w,d,z]] of rows.entries()) {
    for (let j=0;j<n;j++) {
      const a=tau*j/n
      const r=amplitude*(Math.sin(10*a+y*5)+.45*Math.cos(5*a+y*7))
      verts.push((w+r)*Math.sin(a),y,z+(d+r)*Math.cos(a))
      if(i===0) continue
      const l=(i-1)*n+j, h=(i-1)*n+(j+1)%n
      tri.push(l,h,l+n,h,h+n,l+n)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  geo.setIndex(tri)
  geo.computeVertexNormals()
  solid(parent,geo,tone)
  return parent
}

interface Scholar {
  skin:number
  tunic:number
  mantle:number
  hair:number
  bun?:boolean
  beard?:boolean
}
type Act='speaker'|'listener'|'scribe'
const ink=0x342013, leather=0x63371e, gold=0xc89453
function figure(stage:T.Group,poses:Pose[],person:Scholar,act:Act,phase:number) {
  const standing=act==='listener'
  const speaker=act==='speaker'
  const {skin,tunic,mantle,hair}=person
  const costume=group(stage)
  const knee = standing?.075:.395
  for(const s of [-1,1]) {
    const x=s*.098
    const toe=standing?.05*s:.31-s*.026
    rod(costume,skin,[x,.060,toe],[x,.285,(toe+knee)/2],.033,.056)
    rod(costume,skin,[x,.285,(toe+knee)/2],[x,.5,knee],.056,.047)
    ball(costume,leather,x,.017,toe+.064,.051,.015,.136)
    ball(costume,skin,x,.037,toe+.06,.047,.032,.115)
    ball(costume,leather,x,.047,toe+.116,.05,.022,.015)
    box(costume,leather,x,.069,toe+.025,.088,.012,.018)
    shade(costume,x,.001,toe+.054,.38,.57)
  }
  shade(costume,0,.001,.04,1.2,1.3)

  if(standing) {
    weave(costume,tunic,[[.28,.22,.15,.04],[.48,.20,.15,.04],[.72,.201,.157,.005],[.865,.19,.14,0],
      [.983,.151,.12,.047],[1.07,.165,.124,.103],[1.22,.205,.132,.186],
      [1.316,.215,.124,.232],[1.365,.165,.106,.262],[1.398,.061,.055,.29]])
    weave(costume,leather,[[.95,.172,.137,.036],[1.0,.166,.133,.055]],.002)
    weave(costume,mantle,[[.275,.222,.152,.04],[.302,.22,.153,.04]])
  } else {
    weave(costume,tunic,[[.20,.202,.123,.356],[.432,.205,.126,.374],[.46,.21,.313,.161],
      [.543,.206,.33,.172],[.615,.184,.248,.139],[.662,.16,.117,.027],
      [.78,.164,.122,.046],[.945,.199,.128,.077],[1.014,.221,.125,.094],
      [1.057,.169,.09,.108],[1.088,.063,.06,.127]])
    weave(costume,mantle,[[.68,.171,.129,.028],[.715,.171,.13,.032]],.004)
    // Dyed wool on one shoulder, folded behind the seated reader.
    if(speaker) {
      const shawl=group(costume,-.125,0,0)
      weave(shawl,mantle,[[.54,.12,.05,-.156],[.671,.125,.054,-.107],
        [.857,.135,.064,-.057],[1,.14,.108,.019],[1.052,.147,.14,.095],
        [1.082,.113,.128,.104],[1.1,.038,.065,.11]])
      ball(shawl,gold,-.015,1.046,.223,.022,.022,.011)
    }
  }
  const neckZ=standing?.277:.11
  const neckY=standing?1.34:1.041
  rod(costume,skin,[0,neckY,neckZ],[0,neckY+.143,neckZ+.067],.065,.057)
  const head=group(stage,0,neckY+.174,neckZ+.078)
  face(head,skin,hair,!!person.beard,!!person.bun)
  batch(head)
  const pitch=standing?.43:speaker?-.27:.51
  poses.push(time=>{
    const t=time+phase, speaking=(1+Math.sin(t*1.05))*.5
    head.rotation.x=pitch+.049*Math.sin(t*3.4)*speaking+(standing?.18:speaker?.145:.039)*Math.sin(t*1.05)
    head.rotation.y=.123*Math.sin(.97*t)+.049*Math.sin(t*2.3)
    head.rotation.z=.045*Math.cos(1.3*t)
  })

  for(const s of [-1,1]) {
    const ax=s*.184
    const shoulder:Point=[ax,neckY-.026,neckZ-.028]
    const elbow:Point=standing?[s*.238,.981,.379]:[s*.226,.812,.299]
    const sleeve:Point=[s*.23,standing?1.121:.886,standing?.30:.235]
    rod(costume,skin,shoulder,elbow,.065,.042)
    rod(costume,tunic,shoulder,sleeve,.078,.089)
    const sleeveAxis=new T.Vector3(...sleeve).sub(new T.Vector3(...shoulder)).normalize()
    const trim=new T.Vector3(...sleeve).addScaledVector(sleeveAxis,.013)
    rod(costume,mantle,sleeve,trim.toArray(),.089)
    rod(costume,gold,trim.toArray(),trim.addScaledVector(sleeveAxis,.005).toArray(),.089)
    ball(costume,tunic,...shoulder,.081,.065,.084)
    ball(costume,skin,...elbow,.042,.042,.043)
    const arm=group(stage,...elbow)
    const gesturing=speaker && s===-1
    const writing=act==='scribe' && s===-1
    rod(arm,skin,[0,0,0],[0,0,.093],.04,.045)
    rod(arm,skin,[0,0,.093],[0,0,.229],.045,.024)
    if(person.bun) rod(arm,gold,[0,0,.183],[0,0,.197],.034)
    // Hands rest flat on the table while the reader leans in.
    const hand=group(arm,0,0,.226)
    if(standing) hand.rotation.x=-.98
    ball(hand,skin,0,.001,.034,.038,.023,.05)
    ball(hand,skin,-s*.034,.005,.045,.017,.014,.038).rotation.y=-s*.48
    for(let digit=0;digit<4;digit++) {
      const spread=(digit-1.5)*.015
      const tip=.342-.013*Math.abs(digit-1.1)
      rod(hand,skin,[spread,0,.056],[spread*(gesturing?1.8:1.17),-.007,tip-.226],.009,.0065)
    }
    arm.rotation.order='YXZ'
    if(gesturing) {
      arm.rotation.z=-.98
      poses.push(time=>{
        const t=time+phase, emphasis=.5+.5*Math.cos(1.05*t)
        arm.rotation.x=-.63-.43*emphasis-.07*Math.sin(t*4)
        arm.rotation.y=.28+.19*Math.cos(2*t)
      })
    } else if(writing) {
      rod(arm,ink,[.008,.131,.203],[.028,-.045,.315],.004,.002)
      arm.rotation.x=.012
      poses.push(time=>{
        const t=(time+phase)%4.6
        const lift=T.MathUtils.smoothstep(t,4.1,4.6)
        arm.rotation.y=.50+t*.065-.30*lift+.016*Math.sin(t*12)
        arm.rotation.x=.012+.003*Math.sin(t*17)-.064*Math.sin(lift*Math.PI)
      })
    } else {
      arm.rotation.y=-s*(standing?.15:.32)
      arm.rotation.x=standing?1.04:.087
    }
    if(gesturing||writing) batch(arm)
    else costume.add(arm)
    shade(costume,s*.18,.762,standing?.53:.46,.295,.39)
  }
}

// A scholar waits beside the last writing table, reading from her roll.
function observer(stage:T.Group,poses:Pose[]) {
  const root=group(stage,2.32,0,-17.35)
  root.rotation.y=1.92
  const skin=0xb7794e, linen=0xe3c998, sash=0xae4e33
  const head=group(root,0,1.535,.056)
  face(head,skin,0x301b16,false,true)
  batch(head)
  poses.push(t=>{
    const look=T.MathUtils.smoothstep(Math.sin(t*.67),.37,.88)
    head.rotation.y=.41*look+.112*Math.sin(2*t)
    head.rotation.x=.60-.44*look+.039*Math.cos(1.3*t)
  })
  rod(root,skin,[0,1.36,0],[0,1.485,.051],.06,.045)
  weave(root,linen,[[.088,.259,.22,0],[.25,.236,.204,0],[.625,.193,.148,0],[.72,.169,.123,0],
    [.915,.164,.112,0],[1.028,.132,.108,0],[1.123,.155,.125,.01],[1.255,.175,.128,.024],
    [1.356,.18,.104,.004],[1.395,.153,.084,.008],[1.415,.058,.058,.021]],.014)
  weave(root,sash,[[.629,.208,.166,.004],[.87,.197,.145,.005],
    [1.019,.161,.138,0],[1.063,.154,.134,.005]],.014)
  weave(root,gold,[[1.033,.163,.141,.002],[1.047,.162,.14,.003]],.014)
  for(const s of [-1,1]) {
    const foot=s*.055
    ball(root,leather,s*.091,.021,foot+.046,.052,.018,.119)
    ball(root,skin,s*.091,.047,foot+.043,.043,.023,.116)
    rod(root,skin,[s*.091,.041,foot],[s*.099,.182,foot],.032,.049)
    const elbow:Point=[s*.206,1.056,.093]
    rod(root,skin,[s*.17,1.341,0],elbow,.062,.039)
    rod(root,linen,[s*.18,1.338,.01],[s*.205,1.196,.06],.068,.087)
    ball(root,linen,s*.174,1.343,.01,.074,.064,.075)
    rod(root,skin,elbow,[s*.175,1.153,.314],.039,.026)
    ball(root,skin,...elbow,.039,.042,.04)
    ball(root,skin,s*.174,1.169,.342,.039,.039,.046)
    rod(root,0xd4ac77,[s*.156,1.126,.305],[s*.156,1.295,.435],.024)
    rod(root,0x502f1f,[s*.156,1.125,.304],[s*.156,1.296,.436],.015)
  }
  box(root,0xf7d8a5,0,1.21,.37,.31,.006,.213).rotation.x=-.916
  for(let i=0;i<9;i++) {
    box(root,0x856133,0,1.16+i*.012,.321+i*.009,.19,.003,.003).rotation.x=-.916
  }
  shade(root,0,0,0,1.03,.94)
  batch(root,true)
}

export function createScholars(scene:T.Scene) {
  const root=group(scene)
  root.name='The Mouseion • working tables'
  const poses:Pose[]=[]
  const elder:Scholar={skin:0xaf7050,hair:0x998577,tunic:0xefe1bf,mantle:0x993d21,beard:true}
  const pupil:Scholar={skin:0x93512e,hair:0x2c180e,tunic:0x837a4e,mantle:0x4b3928,beard:true}
  const readers:Scholar[]=[
    {skin:0x955331,hair:0x341b12,tunic:0xd9cec1,mantle:0x455867,bun:true},
    {skin:0xc1865a,hair:0x48332c,tunic:0x83939a,mantle:0x844a32,beard:true},
    {skin:0x70402c,hair:0x211916,tunic:0xb47d4e,mantle:0x52352e},
    {skin:0xb87543,hair:0x2d160c,tunic:0xceb08a,mantle:0x954723,bun:true}
  ]
  function station(x:number,z:number,angle:number,index:number) {
    const table=group(root,x,0,z)
    table.rotation.y=angle
    const wood=group(table)
    desk(wood,index%4)
    shade(wood,0,.001,0,2.25,1.67)
    const debate=index===0||index===5
    const scribe=group(table,0,0,-.59)
    figure(scribe,poses,index?readers[(index-1)%4]!:elder,debate?'speaker':'scribe',index*1.94)
    if(debate) {
      const listener=group(table,.04,0,.658)
      listener.rotation.y=Math.PI
      figure(listener,poses,index?{...pupil,tunic:0xb15c3e,hair:0x5b3620}:pupil,'listener',index*1.94+.43)
    }
    batch(table,true)
  }
  station(-2.8,-6.52,1.69,0)
  station(3.15,-8.45,-1.25,1)
  station(-2.92,-12.97,1.16,2)
  station(3.22,-19.08,-1.88,3)
  station(-2.85,-17.2,1.51,4)
  station(-2.67,-23.5,1.31,5)
  observer(root,poses)
  for(const pose of poses) pose(0)
  return (time:number,reduced:boolean)=>{
    for (const pose of poses) pose(reduced?0:time)
  }
}
