import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { hall } from './world'
import { ARC, RECORDED, survey, TARGET } from './evidence'

const turn = Math.PI * 2
const excess = turn * (RECORDED / survey(TARGET, ARC).circumference! - 1)
const pitch = 60 // millimetres of radial travel per revolution
const ink = '#332517'
const gild = '#ffde91'
const blue = '#103940'
type Pen = CanvasRenderingContext2D

// Artwork is drawn in millimetres. +x points right and +z toward the visitor.
// Separate maps keep the tiny engraved scale crisp even on the full table.
function enamel(radius: number, pixels: number, paint: (c: Pen) => void) {
  const sheet = document.createElement('canvas')
  sheet.width = sheet.height = pixels
  const c = sheet.getContext('2d')!
  c.translate(pixels / 2, pixels / 2)
  c.scale(pixels / (2 * radius), pixels / (2 * radius))
  paint(c)
  // Fine irregular pits break the printed perfection of the enamel, especially under zoom.
  let seed = 277
  const random = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296)
  c.resetTransform()
  c.globalCompositeOperation = 'source-atop'
  c.fillStyle = '#240e0526'
  for (let i = 0; i < (pixels >= 512 ? 5_000 : 0); i++) c.fillRect(random()*pixels, random()*pixels, .9, 1.4)
  const map = new T.CanvasTexture(sheet)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return new T.MeshBasicMaterial({ map, toneMapped: false })
}

function arc(c: Pen, radius: number, color: string, width = 1, a = 0, b = turn) {
  c.beginPath()
  c.arc(0, 0, radius, a, b)
  c.strokeStyle = color
  c.lineWidth = width
  c.stroke()
}

function metal(c: Pen, radius: number, color: string) {
  c.fillStyle = color
  c.beginPath()
  c.arc(0, 0, radius, 0, turn)
  c.fill()
  // Only tooling and pigment belong in the artwork. Moving reflections are
  // evaluated on the horizontal plate, even while the engraved ring turns.
  if (c.canvas.width < 512) return
  for (let i = .5; i < radius; i += radius / 560) {
    arc(c, i, Math.sin(i * 275) > 0 ? '#3c150c16' : '#ffd79217', radius / 910)
  }
}

// An analytic brushed-metal lobe, not a second camera or a texture of a
// highlight. The grain follows the lathe circles in world space. A broad
// slot at the left represents the colonnade, the overhead lobe the aperture.
function burnish(material:T.MeshBasicMaterial) {
  material.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 dialPoint; varying vec2 dialRadius;\n'+shader.vertexShader
      .replace('#include <project_vertex>', `
        #include <project_vertex>
        dialPoint = (modelMatrix * vec4(transformed,1.)).xyz;
        dialRadius = mat3(modelMatrix)[0].xz * transformed.x + mat3(modelMatrix)[2].xz * transformed.z;`)
    shader.fragmentShader = 'varying vec3 dialPoint; varying vec2 dialRadius;\n'+shader.fragmentShader
      .replace('#include <opaque_fragment>', `
        vec3 eye = normalize(cameraPosition - dialPoint);
        vec2 radial = dialRadius * inversesqrt(max(1e-7, dot(dialRadius,dialRadius)));
        vec2 grain = vec2(-radial.y,radial.x);
        vec3 halfRay = normalize(eye + normalize(vec3(-1.,.75,-.6)));
        float across = dot(grain,halfRay.xz);
        float along = dot(radial,halfRay.xz);
        float slot = exp2(-125.*across*across - 3.*along*along);
        float over = dot(grain,eye.xz);
        float iris = exp2(-58.*over*over - 3.5*dot(eye.xz,eye.xz));
        float grazing = pow(1.-clamp(eye.y,0.,1.),5.);
        float brass = smoothstep(.04,.34,outgoingLight.r-outgoingLight.b);
        float gloss = slot*.77 + iris*.55;
        vec3 gold = outgoingLight*(.76 + gloss*.87) + vec3(.22,.23,.19)*gloss;
        vec3 glaze = outgoingLight*(.84 + .5*slot) + vec3(.006,.015,.018)*iris;
        outgoingLight = mix(glaze,gold,brass) + grazing*vec3(.07,.066,.06);
        #include <opaque_fragment>`)
  }
  return material
}

function wheel(c: Pen, n: number, draw: (i: number) => void) {
  c.save()
  for (let i = 0; i < n; i++) {
    draw(i)
    c.rotate(turn / n)
  }
  c.restore()
}

function brass(c: Pen, r: number) {
  metal(c, r, '#cf9147')
}

function outer(c: Pen) {
  brass(c, 808)
  arc(c, 695, '#1d464a', 146)
  for (const r of [778, 765, 759, 646, 640, 602, 582, 541, 510]) {
    arc(c, r + 2, ink, 4)
    arc(c, r, gild, 2)
  }
  // Palmette border and fine proportional divisions around the instrument.
  wheel(c, 96, i => {
    c.strokeStyle = i % 2 ? '#d8a35a' : gild
    c.lineWidth = 2.5
    c.beginPath()
    c.moveTo(0, -657)
    c.bezierCurveTo(-28, -686, -17, -720, 0, -746)
    c.bezierCurveTo(17, -720, 28, -686, 0, -657)
    c.moveTo(0, -657)
    c.lineTo(0, -725)
    c.stroke()
    c.fillStyle = ink
    c.fillRect(-2, -636, 4, i % 4 ? 14 : 27)
  })
  metal(c, 500, '#13414a')
  arc(c, 545, '#172930', 72)
  arc(c, 545, '#c79452', 1.8)
  for (const r of [530, 560]) arc(c, r, '#050f19', 18)
  wheel(c, 50, i => {
    c.fillStyle = gild
    c.fillRect(-1.7, -497, 3.4, i % 5 ? 35 : 51)
    c.font = '26px Georgia,serif'
    c.textAlign = 'center'
    c.fillText(String(i || 50), 0, -409)
    c.fillRect(-2, -581, 4, 70)
  })
  for (const r of [390, 386, 315, 282, 231]) arc(c, r, '#cc9655', 2)
  wheel(c, 8, () => {
    c.strokeStyle = '#cfab66'
    c.lineWidth = 2
    c.beginPath()
    c.moveTo(-18, -185)
    c.lineTo(0, -378)
    c.lineTo(18, -185)
    c.stroke()
    c.lineTo(0, -185)
    c.fillStyle = '#bc9251'
    c.fill()
    c.beginPath()
    c.moveTo(0,-185)
    c.lineTo(-18,-185)
    c.lineTo(0,-378)
    c.fillStyle = '#fae2a0'
    c.fill()
    // Scribed arcs intersect at each of the compass points.
    c.beginPath()
    c.arc(0, -368, 148, .50, Math.PI-.50)
    c.strokeStyle = '#dba76189'
    c.lineWidth = 1.5
    c.stroke()
  })
  // Fixed index on the right aligns with the turning chapter ring.
  c.beginPath()
  c.moveTo(168.5,0)
  c.lineTo(192,-11)
  c.lineTo(192,11)
  c.fillStyle = '#fff3cb'
  c.fill()
}

function turningRing(c: Pen) {
  brass(c, 170)
  arc(c, 140, blue, 30)
  arc(c, 166, ink)
  arc(c, 161, gild, 1.3)
  arc(c, 152, '#deac66')
  arc(c, 108, '#59381b', 2)
  arc(c, 106, gild)
  c.rotate(Math.PI/2)
  wheel(c, 240, i => {
    c.fillStyle = '#553115'
    c.fillRect(-.34, -125, .68, i % 4 === 0 ? 15 : 7)
    if (i % 4) return
    c.fillStyle = gild
    c.fillRect(-.36, -152, .72, 5)
    if (i % 20) return
    c.font = '10px Georgia,serif'
    c.textAlign = 'center'
    c.fillText(String(i / 4), 0, -135)
  })
}

function bed(c: Pen) {
  // Pale ivory lets the near-vertical gnomon's short dark shadow read clearly.
  const ground = c.createRadialGradient(-38, -25, 13, 0, 0, 98)
  ground.addColorStop(0, '#ffedbc')
  ground.addColorStop(.84, '#e7c288')
  ground.addColorStop(1, '#997040')
  c.fillStyle = ground
  c.fillRect(-100,-100,200,200)
  for (const r of [97, 93, 91, 75]) arc(c, r, '#75522a', .56)
  for (let r = 10; r < 61; r += 10) arc(c, r, '#79512650', .16, .47, turn - .43)
  wheel(c, 120, i => {
    c.fillStyle = '#684a29'
    c.fillRect(-.15, -91, .30, i % 5 === 0 ? 12 : 4)
  })
  c.beginPath()
  c.moveTo(-53, 0)
  c.lineTo(-39, -2.6)
  c.lineTo(-35, -10)
  c.lineTo(-31, -2.6)
  c.lineTo(-17, 0)
  c.lineTo(-31, 2.6)
  c.lineTo(-35, 10)
  c.lineTo(-39, 2.6)
  c.closePath()
  c.strokeStyle = '#9c7138'
  c.lineWidth = .4
  c.stroke()
  c.font = '5px Georgia,serif'
  c.textAlign = 'center'
  c.fillStyle = ink
  c.fillText('A L E X A N D R I A', 0, 41)
  c.font = '3.6px Georgia,serif'
  c.fillText('M E R I D I A N', 0, 48)
  c.fillRect(0, -2.2, 60, .23)
  c.fillStyle = '#271207'
  for (let i = 0; i <= 60; i++) {
    const length = i % 10 === 0 ? 5 : i % 5 === 0 ? 3.2 : 1.5
    c.fillRect(i - .09, -2.2 - length, .18, length)
    if (i % 10 === 0) c.fillText(String(i), i, -8.5)
  }
  c.fillText('mm', 68, -8.5)
}

function disk(parent: T.Object3D, radius: number, y: number, material: T.Material, hole=0) {
  const geo=hole ? new T.RingGeometry(hole,radius,144) : new T.CircleGeometry(radius,144)
  const mesh = new T.Mesh(geo.rotateX(-Math.PI / 2), material)
  mesh.position.y = y
  parent.add(mesh)
  return mesh
}

function profile(points:number[][], segments=96) {
  return new T.LatheGeometry(points.map(p=>new T.Vector2(p[0]!,p[1]!)),segments)
}

function lathe(parent: T.Object3D, material: T.Material, points: number[][], segments = 112) {
  const mesh = new T.Mesh(profile(points,segments), material)
  parent.add(mesh)
  return mesh
}

function track(parent: T.Object3D, radius: number, color: number) {
  // The last 2.88 degrees continue in a slightly wider groove so the overlapping
  // end cannot hide under the first sweep.
  const geometry = new T.RingGeometry(radius - .006, radius + .006, 500, 1, Math.PI / 2)
  geometry.rotateX(-Math.PI / 2)
  geometry.rotateZ(Math.PI)
  geometry.translate(0, .001, 0)
  const material = new T.MeshBasicMaterial({ color, side: T.DoubleSide, toneMapped: false })
  parent.add(new T.Mesh(geometry, material))
  return (p: number) => geometry.setDrawRange(0, Math.round(500 * p) * 6)
}

export function createInstrument(scene: T.Scene) {
  const table = new T.Group()
  table.name = 'Meridian • local noon'
  table.position.set(0, hall.tableY, hall.tableZ)
  scene.add(table)
  const shade = disk(table, 1.36, -hall.tableY+.002, enamel(100,64,c=>{
    const g=c.createRadialGradient(0,0,42,0,0,100)
    g.addColorStop(0,'#301206c0')
    g.addColorStop(.21,'#30120672')
    g.addColorStop(.41,'#30120636')
    g.addColorStop(1,'#30120600')
    c.fillStyle=g
    c.fillRect(-100,-100,200,200)
  }))
  shade.material.transparent=true
  shade.material.depthWrite=false
  const metal = new T.MeshStandardMaterial({
    color: 0xce8a40, roughness: .32, metalness: .38, emissive: 0x3c2109,
  })
  const stone = enamel(100, 256, c=>{
    c.fillStyle = '#ece0ce'
    c.fillRect(-100,-100,200,200)
    for(let i=0;i<55;i++){
      const y = -140+5*i+8*Math.sin(i*1213)
      c.beginPath()
      c.moveTo(-100,y)
      c.bezierCurveTo(-68,y+9+18*Math.cos(i*205), -12,y-27,25,y+12)
      c.bezierCurveTo(66,y+16*Math.cos(i*825),85,y-8,100,y)
      c.strokeStyle=i%8?'#60341812':'#814c2929'
      c.lineWidth=i%6?.68:2.8
      c.stroke()
    }
  })
  stone.map!.repeat.x=4
  stone.map!.wrapS=T.RepeatWrapping
  const marble = new T.MeshStandardMaterial({map: stone.map, roughness: .53})
  const patina = new T.MeshStandardMaterial({ color: 0x154748, roughness: .5 })
  const base = lathe(table, marble, [[.67,-hall.tableY],[.67,-.85],[.64,-.803],[.57,-.79],[.52,-.69],
    [.49,-.32],[.52,-.25],[.66,-.19],[.80,-.158],[hall.radius,-.134],[hall.radius,-.066],[.812,-.05]], 168)
  // Carve the flutes into the drum itself. The undercut and recessed ribs
  // retain the occlusion of the lip even where no real-time shadow is cast.
  const xyz = base.geometry.getAttribute('position')
  const tint = new T.BufferAttribute(new Float32Array(xyz.count*3), 3)
  for (let i = 0; i < xyz.count; i++) {
    const x = xyz.getX(i), y = xyz.getY(i), z = xyz.getZ(i)
    const flute = (.5 - .5 * Math.cos(24 * Math.atan2(x,z))) ** .6
    const drum = y > -.7 && y < -.30
    const scale = drum ? 1 - flute * .054 : 1
    xyz.setXYZ(i, x * scale, y, z * scale)
    const brightness = drum ? (y > -.5 ? .49 : .93) * (1 - .34 * flute) : 1
    tint.setXYZ(i, brightness, brightness, brightness)
  }
  base.geometry.setAttribute('color',tint)
  base.geometry.computeVertexNormals()
  marble.vertexColors = true
  // Preserve the same edge, pedestal and gnomon silhouette at every distance.
  // Combine all eight metal profiles and the needle into one draw.
  const casting=mergeGeometries([
    profile([[.673,-.86],[.673,-.83],[.645,-.801],[.616,-.786],[.593,-.747]]),
    profile([[.545,-.709],[.545,-.681],[.527,-.667],[.523,-.659]]),
    profile([[.512,-.318],[.512,-.292],[.548,-.267],[.548,-.242],[.581,-.225]]),
    profile([[.814,-.07],[.834,-.056],[.834,-.032],[.819,-.021],[.815,-.005],[.808,-.001],[.795,-.001]]),
    profile([[.836,-.045],[.839,-.037],[.833,-.032],[.827,-.028]]),
    profile([[.814,-.003],[.812,.001],[.808,.004],[.804,.003],[.802,-.0017]]),
    profile([[.170,-.002],[.170,.001],[.169,.002],[.167,.001],[.166,-.001]]),
    profile([[.101,-.002],[.100,.001],[.099,.0016],[.098,0]]),
    profile([[.0024,0],[.002,.002],[.00155,.005],[.0011,.216],[.0014,.22],[.0014,.222],[0,hall.needle]],28)
  ])
  table.add(new T.Mesh(casting,metal))
  lathe(table, patina, [[.825,-.116],[.833,-.108],[.833,-.087],[.825,-.079]])
  // The inexpensive face includes the colours of all three plates. Preserve
  // its narrow central part until the actual moving ring and bed arrive.
  const distant=enamel(808,256,c=>{
    c.fillStyle='#bb853e'
    c.fillRect(-808,-808,1616,1616)
    arc(c,695,'#1d464a',146)
    arc(c,545,'#172930',72)
    arc(c,334,'#13414a',328)
    arc(c,50,'#e8c488',100)
    wheel(c,96,()=>{
      c.fillStyle=gild
      c.fillRect(-7,-735,14,74)
    })
  })
  const proxy=disk(table,.808,-.0011,distant)
  proxy.name='Meridian • distant face'
  const moving = new T.Group()
  table.add(moving)
  let level=0, details:ReturnType<typeof mechanism>|undefined
  function approach(metres:number) {
    // Stagger the first uploads over multiple metres of the walk. A skip
    // creates all three maps in order before the first view of the table.
    // Never allocate the same maps again on subsequent visits.
    if(level===0 && metres<13) {
      const face = burnish(enamel(808,1536,outer))
      disk(table,.808,-.0011,face,.169)
      proxy.geometry.dispose()
      proxy.geometry=new T.CircleGeometry(.169,72).rotateX(-Math.PI/2)
      distant.map!.repeat.setScalar(.169/.808)
      distant.map!.offset.setScalar((1-.169/.808)/2)
      level=1
    }
    if(level===1 && metres<9) {
      disk(moving,.169,-.0006,burnish(enamel(169,768,turningRing)),.100)
      proxy.geometry.dispose()
      proxy.geometry=new T.CircleGeometry(.100,72).rotateX(-Math.PI/2)
      distant.map!.repeat.setScalar(.100/.808)
      distant.map!.offset.setScalar((1-.100/.808)/2)
      level=2
    }
    if(level===2 && metres<6) {
      disk(table,.100,0,enamel(100,1024,bed))
      table.remove(proxy)
      proxy.geometry.dispose()
      distant.map!.dispose()
      distant.dispose()
      details=mechanism(table,moving)
      level=3
    }
  }
  return {
    update(mm:number,comparing:boolean,t:number,reduced:boolean,trial=ARC,cameraZ=hall.tableZ as number) {
      approach(comparing ? 0 : Math.abs(cameraZ-hall.tableZ))
      moving.rotation.y=turn*mm/pitch
      details?.(mm,comparing,t,reduced,trial)
    }
  }
}

function mechanism(table:T.Group, moving:T.Group) {
  const gold = new T.MeshBasicMaterial({ color: 0xffdd89, toneMapped: false })
  // One turn of the groove produces exactly pitch mm of travel. Angle is
  // measured clockwise on the table surface when viewed from above.
  const path = new T.BufferGeometry().setFromPoints(Array.from({length:241}, (_,i)=>{
    const u = i/240
    return new T.Vector3(.001 * pitch * u * Math.cos(turn*u), .00006, .001 * pitch * u * Math.sin(turn*u))
  }))
  moving.add(new T.Line(path, new T.LineBasicMaterial({color:0x9f7742,opacity:.52,transparent:true})))
  // The foot of the gnomon and the exact tip position of the projection
  // share a plane with the graduated scale. No shadow-map quantization.
  const shadow = new T.Shape()
  shadow.moveTo(0, -.0021)
  shadow.lineTo(TARGET / 1000, -.65/1000)
  shadow.lineTo(TARGET / 1000, .65/1000)
  shadow.lineTo(0, .0021)
  shadow.closePath()
  const projection = new T.Mesh(new T.ShapeGeometry(shadow).rotateX(-Math.PI/2), new T.MeshBasicMaterial({color:0x160d0a,side:T.DoubleSide}))
  projection.position.y = .0001
  table.add(projection)
  lathe(table, gold, [[.00135,.218],[.00165,.220],[.00135,.222]],16)
  const cursor = new T.Group()
  table.add(cursor)
  const arrow = new T.Shape()
  arrow.moveTo(0,0)
  arrow.lineTo(.004,-.009)
  arrow.lineTo(0,-.015)
  arrow.lineTo(-.004,-.009)
  arrow.closePath()
  const jewel = new T.Mesh(new T.ExtrudeGeometry(arrow, {depth:.001,bevelSize:.00032,bevelThickness:.0003,bevelSegments:2}).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({color:0x126373,toneMapped:false}))
  cursor.add(jewel)
  disk(cursor, .0012, .00131, gold).position.z=.009
  const recorded = track(table, .56, 0x6ce7e0)
  const calculated = track(table, .53, 0xffde87)
  // A prefix of the triangle index must run from the common twelve-o’clock
  // seam outwards. The clockwise flip reverses winding just like track().
  const end = new T.RingGeometry(.545,.575,20,1,Math.PI/2,excess)
    .rotateX(-Math.PI/2).rotateZ(Math.PI).translate(0,.0015,0)
  const overrun = new T.Mesh(end,new T.MeshBasicMaterial({color:0xfef7de,side:T.DoubleSide,toneMapped:false}))
  overrun.name='Meridian • 2.88 degree extension'
  table.add(overrun)

  // A vermilion movable index reads against the two fixed tracks. It can
  // resolve single stadia (0.072 degrees) between the 0.72 degree segments.
  const index = new T.Group()
  index.name='Meridian • signed trial index'
  table.add(index)
  function inlay(width:number, tip:number, y:number, color:number) {
    const shape=new T.Shape()
    shape.moveTo(0,tip)
    shape.lineTo(width,.612)
    shape.lineTo(0,.638)
    shape.lineTo(-width,.612)
    shape.closePath()
    const g=new T.ShapeGeometry(shape).rotateX(-Math.PI/2).translate(0,y,0)
    index.add(new T.Mesh(g,new T.MeshBasicMaterial({color,toneMapped:false})))
  }
  inlay(.025,.557,.0025,0x132d34)
  inlay(.018,.56,.003,0xff6443)
  disk(index,.006,.0035,gold).position.z=-.612
  cursor.name = 'Lapis • radial cursor'
  let start: number | undefined
  return (mm:number, comparing:boolean, t:number, reduced:boolean, trial:number)=>{
    cursor.position.set(mm/1000,.0005,0)
    if (!comparing) start = undefined
    else start ??= t
    const elapsed = start === undefined ? 0 : reduced ? 2 : Math.max(t-start,0)
    const sweep = Math.min(1, elapsed / 1.35)
    calculated(sweep)
    recorded(sweep)
    const extra = T.MathUtils.smoothstep(elapsed, 1.35, 1.68)
    end.setDrawRange(0, Math.round(extra * 20) * 6)
    index.visible=comparing
    index.rotation.y=-turn*(trial-ARC)/ARC
  }
}
