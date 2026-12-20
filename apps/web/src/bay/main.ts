import {
  AgXToneMapping, Color, FrontSide, LinearFilter, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, PerspectiveCamera, Scene, Vector3, WebGLRenderer,
} from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { EXRLoader } from 'three/addons/loaders/EXRLoader.js'
import { attachWalk } from './walk'

type XYZ = [number, number, number]
type Asset = { file: string, bytes: number, sha256: string }
interface Bake {
  schema: number
  exposure: number
  camera: { pos: XYZ, look_at: XYZ, focal: number }
  assets: { mesh: Asset, light: Asset }
}
declare global {
  interface Window { __bay?: Record<string, unknown> }
}

const canvas = document.querySelector<HTMLCanvasElement>('#view')!
const status = document.getElementById('status')!
const capture = new URLSearchParams(location.search).has('capture')
const world = ([x, y, z]: XYZ) => new Vector3(x, z, -y)

async function start() {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false })
  if (!gl) throw new Error('This study needs WebGL 2. Enable hardware acceleration and reload.')
  const renderer = new WebGLRenderer({ canvas, context: gl, antialias: true })
  const response = await fetch('./bake/bay.json')
  if (!response.ok) throw new Error('The hall bake is missing. Set BAY_ASSETS to the folder containing bay.json.')
  const bake: Bake = await response.json()
  if (bake.schema !== 1) throw new Error('This version needs a fresh hall bake.')
  renderer.toneMapping = AgXToneMapping
  renderer.toneMappingExposure = 2 ** bake.exposure
  const scene = new Scene()
  scene.background = new Color(0xf0f7ff)
  const camera = new PerspectiveCamera(50, 1, .05, 500)
  camera.position.copy(world(bake.camera.pos))
  camera.lookAt(world(bake.camera.look_at))
  const [model, light] = await Promise.all([
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync('./bake/' + bake.assets.mesh.file),
    new EXRLoader().loadAsync('./bake/' + bake.assets.light.file),
  ])
  // EXRLoader puts the bottom scanline first. glTF's UV origin is top left.
  light.channel = 1
  light.repeat.y = -1
  light.offset.y = 1
  light.magFilter = light.minFilter = LinearFilter
  light.generateMipmaps = false
  let geometryBytes = 0
  model.scene.traverse(mesh => {
    if (!(mesh instanceof Mesh)) return
    if (!(mesh.material instanceof MeshStandardMaterial) || !mesh.geometry.hasAttribute('uv1')) {
      throw new Error('Expected PBR factors and TEXCOORD_1 for every architectural surface.')
    }
    const original = mesh.material
    // Cycles DIFFUSE without Color already contains the Lambert 1/pi term.
    // MeshBasicMaterial applies it again, so cancel exactly that conversion.
    mesh.material = new MeshBasicMaterial({
      name: original.name, color: original.color, side: FrontSide,
      lightMap: light, lightMapIntensity: Math.PI,
    })
    original.dispose()
    for (const name in mesh.geometry.attributes) geometryBytes += mesh.geometry.attributes[name].array.byteLength
    geometryBytes += mesh.geometry.index?.array.byteLength ?? 0
  })
  scene.add(model.scene)
  function resize() {
    const width = canvas.clientWidth, height = canvas.clientHeight
    const scale = capture ? 1 : Math.min(devicePixelRatio, Math.sqrt(2073600 / (width * height)))
    renderer.setSize(Math.round(width * scale), Math.round(height * scale), false)
    camera.aspect = width / height
    // Blender HORIZONTAL sensor fit, 36 mm gate. Keep vertical field on narrow screens.
    camera.fov = 360 / Math.PI * Math.atan(18 / (bake.camera.focal * Math.max(camera.aspect, 1.25)))
    camera.updateProjectionMatrix()
    renderer.render(scene, camera)
  }
  resize()
  status.hidden = true
  window.__bay = {
    exposure: bake.exposure, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles,
    geometryBytes, lightBytes: light.image.data!.byteLength,
    loadedBytes: Object.values(bake.assets).reduce((sum, a) => sum + a.bytes, 0),
  }
  if (!capture) {
    document.getElementById('stick')!.hidden = false
    const step = attachWalk(camera, canvas)
    window.addEventListener('resize', resize)
    canvas.addEventListener('webglcontextrestored', resize)
    let previous = performance.now()
    function update(now: number) {
      if (step((now - previous) / 1000)) renderer.render(scene, camera)
      previous = now
      requestAnimationFrame(update)
    }
    requestAnimationFrame(update)
  }
}

start().catch(error => {
  console.error(error)
  status.textContent = error instanceof Error ? error.message : 'The hall could not be loaded.'
})
