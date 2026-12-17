import * as T from 'three'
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
  for (let i = 0; i < 5_000; i++) c.fillRect(random()*pixels, random()*pixels, .9, 1.4)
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

function metal(c: Pen, radius: number, colors: string[]) {
  const g = c.createConicGradient(-.72, 0, 0)
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color))
  c.fillStyle = g
  c.beginPath()
  c.arc(0, 0, radius, 0, turn)
  c.fill()
  // Deterministic fine scoring made by the lathe.
  for (let i = .5; i < radius; i += radius / 560) {
    arc(c, i, Math.sin(i * 275) > 0 ? '#3c150c16' : '#ffd79217', radius / 910)
  }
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
  metal(c, r, ['#9b5423', '#ebae54', '#92542a', '#fff2b3', '#cf904e', '#9f5123',
    '#8b491e', '#eab264', '#f7db8e', '#984819', '#ffcb76', '#9b5423'])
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
  metal(c, 500, ['#071d26', '#22616b', '#0a2a32', '#155564', '#071d26'])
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

function disk(parent: T.Object3D, radius: number, y: number, material: T.Material) {
  const mesh = new T.Mesh(new T.CircleGeometry(radius, 144).rotateX(-Math.PI / 2), material)
  mesh.position.y = y
  parent.add(mesh)
  return mesh
}

function lathe(parent: T.Object3D, material: T.Material, points: number[][], segments = 112) {
  const profile = points.map(p => new T.Vector2(p[0]!, p[1]!))
  const mesh = new T.Mesh(new T.LatheGeometry(profile, segments), material)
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
  const shade = disk(table, 1.36, -hall.tableY+.002, enamel(100,256,c=>{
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
  const stone = enamel(100, 512, c=>{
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
  const gold = new T.MeshBasicMaterial({ color: 0xffdd89, toneMapped: false })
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
  lathe(table, metal, [[.673,-.86],[.673,-.83],[.645,-.801],[.616,-.786],[.593,-.747]])
  lathe(table, metal, [[.545,-.709],[.545,-.681],[.527,-.667],[.523,-.659]])
  lathe(table, metal, [[.512,-.318],[.512,-.292],[.548,-.267],[.548,-.242],[.581,-.225]])
  lathe(table, patina, [[.825,-.116],[.833,-.108],[.833,-.087],[.825,-.079]])
  lathe(table, metal, [[.814,-.07],[.834,-.056],[.834,-.032],[.819,-.021],[.815,-.005],[.808,-.001],[.795,-.001]])
  // Round the outside edge and the two knurled chapter rims.
  lathe(table, metal, [[.836,-.045],[.839,-.037],[.833,-.032],[.827,-.028]])
  lathe(table, metal, [[.814,-.003],[.812,.001],[.808,.004],[.804,.003],[.802,-.0017]])
  lathe(table, metal, [[.170,-.002],[.170,.001],[.169,.002],[.167,.001],[.166,-.001]])
  lathe(table, metal, [[.101,-.002],[.100,.001],[.099,.0016],[.098,0]])
  disk(table, .808, -.0011, enamel(808, 2048, outer))
  const moving = new T.Group()
  table.add(moving)
  disk(moving, .169, -.0006, enamel(169, 1024, turningRing))
  disk(table, .100, 0, enamel(100, 1024, bed))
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
  lathe(table, metal, [[.0024,0],[.002,.002],[.00155,.005],[.0011,.216],[.0014,.22],[.0014,.222],[0,hall.needle]], 28)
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
  const end = new T.RingGeometry(.545,.575,20,1,Math.PI/2-excess,excess).rotateX(-Math.PI/2)
  end.translate(0,.0015,0)
  table.add(new T.Mesh(end, new T.MeshBasicMaterial({color:0xfef7de,toneMapped:false})))
  let start: number | undefined
  cursor.name = 'Lapis • radial cursor'
  return {
    update(mm: number, comparing: boolean, t: number, reduced: boolean) {
      moving.rotation.y = Math.PI * 2 * mm / pitch
      cursor.position.set(mm/1000,.0005,0)
      if (!comparing) start = undefined
      else start ??= t
      const elapsed = start === undefined ? 0 : reduced ? 2 : Math.max(t-start,0)
      const sweep = Math.min(1, elapsed / 1.35)
      calculated(sweep)
      recorded(sweep)
      const extra = T.MathUtils.smoothstep(elapsed, 1.35, 1.68)
      end.setDrawRange(0, Math.round(extra * 20) * 6)
    }
  }
}
