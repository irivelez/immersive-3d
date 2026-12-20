import * as T from 'three'
import { directionToWeb, toWeb } from './frame'
import type { Box, Column, Tone, World } from './world'

// Neutral greys only: the greybox shows form and scale, not surfaces.
const tones:Record<Tone, number> = {
  stone:0xb4b4b4, paving:0x9c9c9c, ground:0x8e8e8e, quay:0x9a9a9a,
  sea:0x505050, timber:0x8a8a8a, dark:0x2c2c2c, lattice:0x3a3a3a, city:0xa2a2a2,
}
export const sky = 0xd2d2d2

// The unshadowed hemisphere fill would light a roofed hall as brightly as
// the open forecourt. Each face therefore carries the share of open sky it
// would see, as an ambient-occlusion value: open air 1, the porch and the
// stoas about half, the aisles a quarter. The sun keeps its shadow map.
function openSky(w:World, x:number, y:number, z:number) {
  const { hall, walk } = w.d
  const m = w.measures
  if (y > 0 && y < m.length && Math.abs(x) < m.inner && z < m.roofTop)
    return Math.abs(x) < m.nave ? .34 : .24
  if (y > w.at.porchFront && y < -m.t && Math.abs(x) < m.outer && z < hall.entablature.top) return .58
  if (y > w.at.walkFar && y < w.at.forecourtFar && Math.abs(x) > walk.width / 2 && Math.abs(x) < m.stairHalf
    && z < m.ground + walk.ceiling_height) return .55
  return 1
}

// A 256-texel ramp: u selects the occlusion value directly.
function ramp() {
  const data = new Uint8Array(256 * 4)
  for (let i = 0; i < 256; i++) data.set([i, i, i, 255], i * 4)
  const texture = new T.DataTexture(data, 256, 1)
  texture.magFilter = texture.minFilter = T.LinearFilter
  texture.needsUpdate = true
  return texture
}

// One merged geometry for every box of a tone. Faces get the open-sky value
// of a point just in front of them.
function boxes(w:World, list:Box[]) {
  const position:number[] = [], normal:number[] = [], uv:number[] = []
  const faces:[number, number, number, number[][]][] = [
    [1, 0, 0, [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]]],
    [-1, 0, 0, [[0, 0, 1], [0, 1, 1], [0, 1, 0], [0, 0, 0]]],
    [0, 1, 0, [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]]],
    [0, -1, 0, [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]]],
    [0, 0, 1, [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]],
    [0, 0, -1, [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]]],
  ]
  for (const b of list) {
    // Studio box to web corners: x stays, studio z is up, studio y is -z.
    const lo = toWeb(b.x0, b.y1, b.z0), hi = toWeb(b.x1, b.y0, b.z1)
    const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, cz = (b.z0 + b.z1) / 2
    for (const [nx, ny, nz, quad] of faces) {
      // Web normal back to studio: (x, -z, y), for the open-sky probe.
      const sx = nx ? (nx > 0 ? b.x1 : b.x0) + nx * .05 : cx
      const sy = nz ? (nz < 0 ? b.y1 : b.y0) - nz * .05 : cy
      const sz = ny ? (ny > 0 ? b.z1 : b.z0) + ny * .05 : cz
      const ao = openSky(w, sx, sy, sz)
      const corner = quad.map(([u, v, s]) => [
        u ? hi[0] : lo[0], v ? hi[1] : lo[1], s ? hi[2] : lo[2],
      ])
      for (const i of [0, 1, 2, 0, 2, 3]) {
        position.push(...corner[i]!)
        normal.push(nx, ny, nz)
        uv.push(ao, .5)
      }
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.computeBoundingSphere()
  return geometry
}

// Column orders as lathe profiles (radius, height) plus square blocks.
function order(w:World, kind:'ionic'|'doric') {
  const { hall, walk } = w.d
  const c = kind === 'ionic' ? hall.column : walk.column
  const r0 = c.lower_diameter / 2, r1 = c.upper_diameter / 2
  const top = c.height - c.capital_height
  const profile = kind === 'ionic' ? [
    [0, .35], [r0 * 1.2, .35], [r0 * 1.2, .62], [r0 * 1.05, .72], [r0 * 1.14, .86], [r0, c.base_height],
    [r1, top], [r1 * 1.1, top + .12], [r1 * 1.22, top + .45], [0, top + .45],
  ] : [
    [0, 0], [r0, 0], [r1, top], [r1 * 1.05, top + .05], [r1 * 1.4, top + .32], [0, top + .32],
  ]
  const lathe = new T.LatheGeometry(profile.map(([r, h]) => new T.Vector2(r, h)), c.flutes)
  const blocks:T.BufferGeometry[] = []
  const abacus = kind === 'ionic' ? r0 * 2.2 : r1 * 2.8
  blocks.push(new T.BoxGeometry(abacus, c.height - (top + .32), abacus).translate(0, (c.height + top + .32) / 2, 0))
  if (kind === 'ionic') {
    blocks.push(new T.BoxGeometry(hall.column.plinth_side, .35, hall.column.plinth_side).translate(0, .175, 0))
    // The volutes read as a wide cushion under the abacus.
    blocks.push(new T.BoxGeometry(r0 * 2.5, .55, r0 * 1.7).translate(0, top + .5, 0))
  }
  return { lathe, blocks }
}

function silhouette() {
  const canvas = document.createElement('canvas')
  canvas.width = 64
  canvas.height = 192
  const g = canvas.getContext('2d')!
  g.fillStyle = '#fff'
  // Head, shoulders and a long garment: 1.68 m from the soles to the crown.
  const y = (m:number) => 192 * (1 - m / 1.68)
  const x = (m:number) => 32 + m * 192 / 1.68
  g.beginPath()
  g.ellipse(x(0), y(1.565), 0.1 * 192 / 1.68, 0.115 * 192 / 1.68, 0, 0, Math.PI * 2)
  g.fill()
  g.beginPath()
  g.moveTo(x(-.06), y(1.44))
  g.lineTo(x(-.21), y(1.38))
  g.lineTo(x(-.25), y(.9))
  g.lineTo(x(-.22), y(0))
  g.lineTo(x(.22), y(0))
  g.lineTo(x(.25), y(.9))
  g.lineTo(x(.21), y(1.38))
  g.lineTo(x(.06), y(1.44))
  g.closePath()
  g.fill()
  return new T.CanvasTexture(canvas)
}

function cupboards() {
  // One niche: 3.6 m by 2.9 m of 0.46 m pigeonholes in a frame.
  const canvas = document.createElement('canvas')
  canvas.width = 288
  canvas.height = 232
  const g = canvas.getContext('2d')!
  g.fillStyle = '#a6a6a6'
  g.fillRect(0, 0, 288, 232)
  g.fillStyle = '#5c5c5c'
  const cell = 0.46 * 80, gap = 3
  for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++)
    g.fillRect(16 + c * cell + gap, 6 + r * cell + gap, cell - 2 * gap, cell - 2 * gap)
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

// Joints drawn from world position: paving slabs on floors and treads, and
// ashlar courses with staggered blocks on stone faces (kit block of
// dimensions.json). A greybox has no textures, and these give the eye the
// texture gradient it uses to judge size and distance. Lines fade before
// they shrink below a few pixels, so distance never turns them into noise.
function jointed(material:T.MeshLambertMaterial, w:World, walls:boolean) {
  const kit = w.d.kit
  const bevel = kit.ashlar.bevel
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, {
      slab:{ value:kit.paving.slab }, slabJoint:{ value:kit.paving.joint / 2 + bevel },
      course:{ value:kit.ashlar.course_height }, block:{ value:kit.ashlar.block_length },
      courseJoint:{ value:kit.ashlar.joint / 2 + bevel },
    })
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vJointPos;\nvarying vec3 vJointNormal;')
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvJointNormal = objectNormal;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvJointPos = (modelMatrix * vec4(transformed, 1.0)).xyz;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vJointPos;
varying vec3 vJointNormal;
uniform float slab, slabJoint, course, block, courseJoint;
float jointLine(float v, float period, float halfWidth) {
  float d = abs(fract(v / period + 0.5) - 0.5) * period;
  float aa = max(fwidth(v), 1e-4);
  return (1.0 - smoothstep(halfWidth, halfWidth + aa, d)) * (1.0 - smoothstep(0.06, 0.25, aa / period));
}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
{
  vec3 n = normalize(vJointNormal);
  float j = 0.0;
  if (n.y > 0.5) j = max(jointLine(vJointPos.x, slab, slabJoint), jointLine(vJointPos.z, slab, slabJoint));
  ${walls ? `else if (abs(n.y) < 0.5) {
    float along = abs(n.x) > 0.5 ? vJointPos.z : vJointPos.x;
    float offset = mod(floor(vJointPos.y / course), 2.0) * 0.5 * block;
    j = max(jointLine(vJointPos.y, course, courseJoint), jointLine(along + offset, block, courseJoint));
  }` : ''}
  diffuseColor.rgb *= 1.0 - 0.3 * j;
}`)
  }
  material.customProgramCacheKey = () => 'joints' + walls
  return material
}

export function createScene(w:World, maxShadow:number) {
  const scene = new T.Scene()
  scene.background = new T.Color(sky)
  const occlusion = ramp()
  const byTone = new Map<Tone, Box[]>()
  for (const b of w.boxes) byTone.set(b.tone, [...(byTone.get(b.tone) ?? []), b])
  for (const [tone, list] of byTone) {
    const material = new T.MeshLambertMaterial({ color:tones[tone], aoMap:occlusion })
    if (tone === 'paving' || tone === 'quay') jointed(material, w, false)
    if (tone === 'stone') jointed(material, w, true)
    const mesh = new T.Mesh(boxes(w, list), material)
    mesh.name = tone
    mesh.castShadow = tone !== 'sea' && tone !== 'ground'
    mesh.receiveShadow = true
    scene.add(mesh)
  }

  // Columns: one instanced lathe and one instanced block set per order.
  const interior = new T.DataTexture(new Uint8Array([87, 87, 87, 255]), 1, 1)
  interior.needsUpdate = true
  for (const kind of ['ionic', 'doric'] as const) {
    const all = w.columns.filter(c => c.order === kind)
    const inHall = (c:Column) => c.y > 0 && c.y < w.measures.length
    for (const group of [all.filter(inHall), all.filter(c => !inHall(c))]) {
      if (!group.length) continue
      const material = new T.MeshLambertMaterial({ color:tones.stone, aoMap:inHall(group[0]!) ? interior : null })
      const { lathe, blocks } = order(w, kind)
      for (const geometry of [lathe, ...blocks]) {
        const mesh = new T.InstancedMesh(geometry, material, group.length)
        const matrix = new T.Matrix4()
        group.forEach((c, i) => mesh.setMatrixAt(i, matrix.makeTranslation(...toWeb(c.x, c.y, c.z))))
        mesh.castShadow = mesh.receiveShadow = true
        mesh.computeBoundingSphere()
        mesh.name = kind
        scene.add(mesh)
      }
    }
  }

  // Roll cupboards on the aisle walls, facing into the hall.
  {
    const n = w.niches
    const material = new T.MeshLambertMaterial({ map:cupboards(), aoMap:interior })
    const first = n[0]!
    const geometry = new T.PlaneGeometry(first.y1 - first.y0, first.z1 - first.z0)
    const mesh = new T.InstancedMesh(geometry, material, n.length)
    const matrix = new T.Matrix4(), turn = new T.Matrix4()
    n.forEach((c, i) => {
      // A plane faces +Z in the web frame; turn it to face the nave axis.
      turn.makeRotationY(c.side > 0 ? -Math.PI / 2 : Math.PI / 2)
      matrix.makeTranslation(...toWeb(c.x - c.side * .03, (c.y0 + c.y1) / 2, (c.z0 + c.z1) / 2)).multiply(turn)
      mesh.setMatrixAt(i, matrix)
    })
    mesh.receiveShadow = true
    mesh.computeBoundingSphere()
    mesh.name = 'niches'
    scene.add(mesh)
  }

  // Flat figures that turn about their own vertical to face the eye.
  const figures = new T.Group()
  {
    const height = w.d.visitor.figure_height
    const geometry = new T.PlaneGeometry(height * 64 / 192, height).translate(0, height / 2, 0)
    const material = new T.MeshLambertMaterial({ color:0x262626, alphaMap:silhouette(), alphaTest:.5, side:T.DoubleSide })
    for (const f of w.figures) {
      const mesh = new T.Mesh(geometry, material)
      mesh.position.set(...toWeb(f.x, f.y, f.z))
      mesh.name = 'figure ' + f.where
      figures.add(mesh)
    }
    scene.add(figures)
  }

  // Sun and sky. The shadow box covers the whole route, refitted only when
  // the sun moves; the static map is drawn once per change.
  const hemisphere = new T.HemisphereLight(0xffffff, 0x8c8c8c, .95)
  const sun = new T.DirectionalLight(0xffffff, 3.8)
  sun.castShadow = true
  sun.shadow.mapSize.set(maxShadow, maxShadow)
  sun.shadow.bias = -0.0004
  sun.shadow.normalBias = 0.06
  scene.add(hemisphere, sun, sun.target)
  const m = w.measures
  const corners:T.Vector3[] = []
  for (const x of [w.bounds.x0, w.bounds.x1]) for (const y of [w.bounds.y0, w.bounds.y1])
    for (const z of [m.quayZ - 1, m.roofTop + 6]) corners.push(new T.Vector3(...toWeb(x, y, z)))
  const centre = new T.Vector3()
  for (const c of corners) centre.add(c)
  centre.multiplyScalar(1 / corners.length)
  let lastSun = ''
  function setSun(azimuth:number, elevation:number) {
    const key = azimuth.toFixed(4) + elevation.toFixed(4)
    if (key === lastSun) return false
    lastSun = key
    const toward = new T.Vector3(...directionToWeb(azimuth, elevation))
    sun.target.position.copy(centre)
    sun.position.copy(centre).addScaledVector(toward, 600)
    sun.updateMatrixWorld()
    sun.target.updateMatrixWorld()
    // Fit the box in the shadow camera's own view: from the sun to the target, Y up.
    const box = new T.Box3()
    const p = new T.Vector3()
    const inverse = new T.Matrix4().lookAt(sun.position, centre, new T.Vector3(0, 1, 0))
    inverse.setPosition(sun.position)
    inverse.invert()
    for (const c of corners) box.expandByPoint(p.copy(c).applyMatrix4(inverse))
    const cam = sun.shadow.camera
    cam.left = box.min.x; cam.right = box.max.x
    cam.bottom = box.min.y; cam.top = box.max.y
    cam.near = Math.max(.1, -box.max.z - 1); cam.far = -box.min.z + 1
    cam.updateProjectionMatrix()
    return true
  }

  return { scene, sun, hemisphere, figures, setSun }
}
