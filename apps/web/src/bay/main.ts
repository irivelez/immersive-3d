import {
  Mesh, MeshStandardMaterial, PerspectiveCamera, Scene, Vector3, WebGLRenderer,
} from 'three'
import shots from '../../../../studio/shots/shots.json' with { type: 'json' }
import details from '../../../../studio/bake/details.json' with { type: 'json' }
import mid from '../../../../studio/bake/mid.json' with { type: 'json' }
import { frame, type Lens } from './camera'
import { finishPass } from './finish'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { illumination, type Bake } from './lighting'
import { reflectionPass } from './reflection'
import { shaftsPass } from './shafts'
import { decode, loadPages, stream, type Resident } from './stream'
import { loadDressing } from './dressing'
import { attachWalk } from './walk'
import { readAsset } from './asset'

declare global {
  interface Window { __bay?: Record<string, unknown> }
}

const canvas = document.querySelector<HTMLCanvasElement>('#view')!
const status = document.getElementById('status')!
const params = new URLSearchParams(location.search)
const capture = params.has('capture')
const world = (p: number[]) => new Vector3(p[0]!, p[2]!, -p[1]!)

async function start() {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false })
  if (!gl) throw new Error('This study needs WebGL 2. Enable hardware acceleration and reload.')
  const renderer = new WebGLRenderer({ canvas, context: gl, antialias: true })
  const response = await fetch('./bake/bay.json', { cache: 'no-cache' })
  if (!response.ok) throw new Error('The hall bake is missing. Set BAY_ASSETS to the folder containing bay.json.')
  const manifest = await response.arrayBuffer()
  const bake: Bake = JSON.parse(new TextDecoder().decode(manifest))
  if (bake.schema !== 1) throw new Error('This version needs a fresh hall bake.')
  renderer.setClearColor(0, 0)
  const scene = new Scene()
  const reflection = reflectionPass(renderer, params.get('reflection') !== '0')
  const camera = new PerspectiveCamera(50, 1, .05, 500)
  // Move only the camera. The matched Cycles views share the S5 scene and meter.
  const view = params.get('view')
  const lenses: Record<string, Lens> = { mid, up: shots.S6_looking_up.camera, ...details }
  const lens = view && Object.hasOwn(lenses, view) ? lenses[view]! : bake.camera
  camera.position.copy(world(lens.pos))
  camera.lookAt(world(lens.look_at))
  const pages = bake.pages ?? [{ start: 0, end: bake.volume.maximum[1], mesh: 'mesh', light: 'light' }]
  const tier = params.get('tier') ?? (capture ? 'full' : 'auto')
  const mobile = matchMedia('(pointer:coarse)').matches
  let loadedBytes = [bake.assets.lut, bake.assets.ambient, bake.assets.visibility, bake.assets.sky]
    .reduce((sum, asset) => sum + asset.bytes, manifest.byteLength + (bake.assets.density?.bytes ?? 0)
      + (bake.assets.marble?.bytes ?? 0) + (bake.assets.grain?.bytes ?? 0))
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const lightingPromise = illumination(bake, params.get('air') !== '0', reflection)
  const [models, lighting, dressing] = await Promise.all([
    loadPages(pages, mobile, async page => {
      const mesh = bake.assets[page.mesh]!
      const map = bake.assets[tier !== 'full' && page.preview ? page.preview : page.light]!
      loadedBytes += mesh.bytes + map.bytes
      const [model, coarse] = await Promise.all([
        readAsset(mesh).then(data => loader.parseAsync(data, './bake/')), decode(map),
      ])
      return { scene: model.scene, page, coarse, uniform: { value: coarse } }
    }),
    lightingPromise,
    lightingPromise.then(({ shared }) =>
      bake.assets.dressing ? loadDressing(bake.assets.dressing, shared) : undefined),
  ])
  const finish = finishPass(renderer, params.get('finish') === '0' ? null : bake.finish, lighting.display)
  const shafts = shaftsPass(renderer, lighting.shared, finish, { capture, mobile, redraw: () => draw() })
  scene.add(lighting.environment)
  if (dressing) {
    scene.add(dressing.scene)
    loadedBytes += bake.assets.dressing!.bytes
  }
  let geometryBytes = dressing?.geometryBytes ?? 0
  const buffers = new Set()
  for (const model of models) {
    model.scene.traverse(mesh => {
      if (!(mesh instanceof Mesh)) return
      if (!(mesh.material instanceof MeshStandardMaterial) || !mesh.geometry.hasAttribute('uv1')) {
        throw new Error('Expected PBR factors and TEXCOORD_1 for every architectural surface.')
      }
      const original = mesh.material
      const floor = original.name === 'AX_paving_marble' || original.name === 'AX_basalt_black'
      if (floor) reflection.floors.push(mesh)
      mesh.material = lighting.surface(original.name, original.color, original.roughness, floor, model.uniform)
      original.dispose()
      for (const attr of [...Object.values(mesh.geometry.attributes), mesh.geometry.index]) {
        if (!attr) continue
        const buffer = 'isInterleavedBufferAttribute' in attr ? attr.data : attr
        if (buffers.has(buffer)) continue
        buffers.add(buffer)
        geometryBytes += buffer.array.byteLength
      }
    })
    scene.add(model.scene)
  }
  const residents: Resident[] = models
  let firstDrawMs: number | undefined
  function draw() {
    reflection.render(scene, camera, shafts ?? finish)
    firstDrawMs ??= performance.now()
    const detailed = residents.filter(item => item.uniform.value !== item.coarse)
    const lightBytes = residents.reduce((sum, item) => sum + item.coarse.image.data!.byteLength +
      (item.uniform.value === item.coarse ? 0 : item.uniform.value.image.data!.byteLength), 0)
    window.__bay = {
      camera: lens, exposure: bake.exposure, finishBytes: finish?.bytes ?? 0,
      calls: renderer.info.render.calls, triangles: renderer.info.render.triangles,
      reflectionBytes: reflection.bytes, geometryBytes, lightBytes, textureBytes: lighting.textureBytes + lightBytes + (dressing?.textureBytes ?? 0),
      firstDrawMs, firstFrameAssetBytes: loadedBytes, tier, pages: pages.length, position: camera.position.toArray(),
      residentAssetBytes: detailed.reduce((sum, item) => sum + bake.assets[item.page.light]!.bytes, loadedBytes),
      refined: detailed.length, ready: tier !== 'auto',
    }
  }
  const refresh = tier === 'auto' ? stream(bake.assets, residents, draw, mobile, decode, () => {
    window.__bay!.failed = residents.filter(item => item.failed).length
    window.__bay!.ready = true
  }, loadedBytes) : undefined
  function resize() {
    const width = canvas.clientWidth, height = canvas.clientHeight
    const scale = capture ? 1 : Math.min(devicePixelRatio, Math.sqrt(2073600 / (width * height)))
    renderer.setSize(Math.round(width * scale), Math.round(height * scale), false)
    frame(camera, lens, width, height)
    draw()
    if (refresh) requestAnimationFrame(() => refresh(-camera.position.z))
  }
  resize()
  status.hidden = true
  if (!capture) {
    document.getElementById('stick')!.hidden = false
    const step = attachWalk(camera, canvas, [...(dressing?.obstacles ?? []), ...(bake.reading?.obstacles ?? [])])
    window.addEventListener('resize', resize)
    canvas.addEventListener('webglcontextrestored', resize)
    let previous = performance.now()
    function update(now: number) {
      if (step((now - previous) / 1000)) {
        draw()
        refresh?.(-camera.position.z)
      }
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
