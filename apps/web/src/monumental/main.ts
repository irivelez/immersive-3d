import * as T from 'three'
import './monumental.css'
import { createControls } from '../controls'
import { createNavigation } from '../navigation'
import { planFromWeb, planToWeb } from './frame'
import { createScene, sky } from './scene'
import { createWalker } from './visitor'
import { createWorld, type StationId } from './world'

// M0: the route from the quay to the far wall of the great hall at final
// dimensions, walkable at the visitor's pace. A greybox, not the visit.
const params = new URLSearchParams(location.search)
const capture = params.has('capture')
if (capture) document.body.dataset.capture = ''
const canvas = document.getElementById('view') as HTMLCanvasElement
const notice = document.getElementById('notice')!
const readout = document.getElementById('where')!

const world = createWorld()
const { visitor } = world.d
const station = (id:StationId) => world.stations.find(s => s.id === id)!
const first = station('quay')
const nav = createNavigation({ footprints:world.footprints, inside:world.inside, home:planToWeb(first.x, first.y) })
const walker = createWalker(nav, visitor.walk_speed, { x:0, z:0, yaw:0, pitch:0 })
const pose = walker.pose

let renderer:T.WebGLRenderer
try {
  renderer = new T.WebGLRenderer({ canvas, antialias:true, powerPreference:'high-performance' })
} catch (error) {
  notice.textContent = 'This greybox needs WebGL 2.'
  notice.hidden = false
  throw error
}
renderer.toneMapping = T.AgXToneMapping
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFShadowMap
renderer.shadowMap.autoUpdate = false
const built = createScene(world, Math.min(4096, renderer.capabilities.maxTextureSize))
const { scene, figures } = built
const camera = new T.PerspectiveCamera(60, 1, .1, 700)
// Light distance fog: outdoors it reaches the sky colour at the far plane.
// The roofed hall holds more haze (shots.json uses 30 times the outdoor
// scattering indoors), so its fog closes in as the visitor enters.
const fog = new T.Fog(sky, 0, camera.far)
scene.fog = fog
const indoorFog = 330

let fov:number | undefined, dirty = true
function jump(id:StationId) {
  const s = station(id)
  const p = nav.safe(planToWeb(s.x, s.y))
  pose.x = p.x; pose.z = p.z; pose.yaw = s.yaw; pose.pitch = s.pitch
  walker.stop()
  fov = undefined
  dirty = true
  document.querySelectorAll<HTMLButtonElement>('#stations button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.station === id)))
}
jump('quay')

const controls = createControls(canvas, {
  canWalk:() => true, canScrub:() => false, placeOnTap:() => undefined,
  engage() {}, tap() {}, action() {}, scrub() {},
  look(yaw, pitch) { walker.look(yaw, pitch); dirty = true },
  level() { pose.pitch = 0; dirty = true },
  escape() {}, stop() { walker.stop() },
})
const stick = document.getElementById('stick')
if (stick && matchMedia('(any-pointer:coarse)').matches) stick.hidden = false

function resize() {
  const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight
  const ratio = capture ? 1 : Math.min(devicePixelRatio || 1, 2, Math.sqrt(2_400_000 / (w * h)))
  renderer.setPixelRatio(ratio)
  renderer.setSize(w, h, false)
  camera.aspect = w / h
  dirty = true
}
addEventListener('resize', resize)
resize()

const clamp = (v:number, lo:number, hi:number) => Math.max(lo, Math.min(hi, v))
const { porchFront } = world.at
let frames = 0
function frame() {
  const p = planFromWeb(pose)
  const floor = world.floorAt(p.x, p.y)
  camera.position.set(pose.x, floor + visitor.eye_height, pose.z)
  camera.rotation.set(pose.pitch, -pose.yaw, 0, 'YXZ')
  // Portrait screens see more height; the landscape lens is 60 degrees tall.
  const tall = clamp((1.2 - camera.aspect) / .7, 0, 1)
  camera.fov = fov ?? 60 + 24 * tall
  camera.updateProjectionMatrix()
  // From the foot of the porch to the door the eye adapts to the roofed hall.
  const indoors = clamp((p.y - porchFront) / -porchFront, 0, 1)
  renderer.toneMappingExposure = .95 + .85 * indoors
  fog.far = camera.far + (indoorFog - camera.far) * indoors
  const sun = world.sunAt(p.y)
  if (built.setSun(sun.azimuth, sun.elevation)) renderer.shadowMap.needsUpdate = true
  for (const f of figures.children) f.rotation.y = Math.atan2(camera.position.x - f.position.x, camera.position.z - f.position.z)
  renderer.render(scene, camera)
  frames++
  return { p, floor }
}

let last = performance.now(), shown = -Infinity
let unread:ReturnType<typeof frame> | undefined
function tick(now:number) {
  const dt = Math.min(.1, Math.max(0, (now - last) / 1000))
  last = now
  if (walker.advance(controls.sample(dt, now), dt) > 0) dirty = true
  if (dirty) {
    dirty = false
    unread = frame()
  }
  // The readout trails the view by at most a quarter second and settles
  // on the place where the visitor stopped.
  if (unread && now - shown > 250) {
    shown = now
    const { p, floor } = unread
    unread = undefined
    readout.textContent = `x ${p.x.toFixed(1)} m · y ${p.y.toFixed(1)} m · floor ${floor.toFixed(2)} m · eye ${visitor.eye_height.toFixed(2)} m above it`
  }
  requestAnimationFrame(tick)
}
requestAnimationFrame(tick)

document.querySelectorAll<HTMLButtonElement>('#stations button').forEach(button => {
  button.addEventListener('click', () => {
    jump(button.dataset.station as StationId)
    canvas.focus({ preventScroll:true })
  })
})
addEventListener('keydown', event => {
  const index = '12345'.indexOf(event.key)
  if (index < 0 || event.metaKey || event.ctrlKey || event.altKey) return
  jump(world.stations[index]!.id)
})

// Hooks for the browser spec and the capture script. Not part of a visit.
type View = { station:StationId, fov?:number, pitch?:number }
function debugRenderer(gl:WebGLRenderingContext | WebGL2RenderingContext) {
  const info = gl.getExtension('WEBGL_debug_renderer_info')
  return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)
}
function pixels() {
  const gl = renderer.getContext()
  const width = gl.drawingBufferWidth, height = gl.drawingBufferHeight
  const rgba = new Uint8Array(width * height * 4)
  gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, rgba)
  return { gl, width, height, rgba }
}
const hooks = {
  stations:world.stations.map(s => s.id),
  get frames() { return frames },
  jump(id:StationId) { jump(id); return frame().p },
  pose() {
    const p = planFromWeb(pose)
    return { x:p.x, y:p.y, eye:world.floorAt(p.x, p.y) + visitor.eye_height, yaw:pose.yaw, pitch:pose.pitch }
  },
  // What a steady frame costs: draw calls and triangles, without the shadow
  // pass, which runs only when the sun moves between zones.
  cost() {
    frame(); frame()
    const { render, memory } = renderer.info
    return { calls:render.calls, triangles:render.triangles, geometries:memory.geometries, textures:memory.textures }
  },
  // Draw a fixed view and return the drawing buffer's pixels, bottom row first.
  view(v:View) {
    jump(v.station)
    if (v.pitch !== undefined) pose.pitch = v.pitch
    fov = v.fov
    frame()
    const { gl, width, height, rgba } = pixels()
    let binary = ''
    for (let i = 0; i < rgba.length; i += 0x8000) binary += String.fromCharCode(...rgba.subarray(i, i + 0x8000))
    return { width, height, rgba:btoa(binary), fov:camera.fov, renderer:String(gl.getParameter(gl.VERSION)) + ' / ' + String(debugRenderer(gl)) }
  },
  // Mean and spread of the red channel over the drawn frame.
  sample() {
    frame()
    const { rgba } = pixels()
    let sum = 0, sq = 0, n = 0
    for (let i = 0; i < rgba.length; i += 4 * 97) { sum += rgba[i]!; sq += rgba[i]! ** 2; n++ }
    const mean = sum / n
    return { mean, deviation:Math.sqrt(Math.max(0, sq / n - mean * mean)) }
  },
}
Object.assign(window, { greybox:hooks })
document.body.dataset.ready = ''
