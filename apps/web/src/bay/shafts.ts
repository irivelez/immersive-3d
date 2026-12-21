import {
  BufferGeometry, DepthTexture, Float32BufferAttribute, FloatType, HalfFloatType, Matrix4, Mesh, NearestFilter,
  OrthographicCamera, RedFormat, Scene, ShaderMaterial, UnsignedIntType, Vector2, Vector3, WebGLRenderTarget,
  type Camera, type IUniform, type WebGLRenderer,
} from 'three'
import dimensions from '../../../../studio/dimensions.json' with { type: 'json' }
import type { finishPass } from './finish'
import { compositeShader, downsampleShader, marchShader, resolveShader, vertexShader } from './shafts-shaders'

type Finish = ReturnType<typeof finishPass>
type Shared = Record<string, IUniform>
export type ShaftsOptions = { capture: boolean, mobile: boolean, redraw: () => void }

// Resolution of the air buffer, march budget per cell and per frame, the frames
// a still view averages, and the weight of each new frame while the camera
// moves. The phone tier also leaves the air out of the 1/3-size floor mirror,
// which otherwise marches every reflected fragment through the haze.
export const tiers = {
  half: { factor: 2, intervals: 8, steps: 6, frames: 16, moving: .2, mirrorAir: true },
  quarter: { factor: 4, intervals: 4, steps: 4, frames: 12, moving: .3, mirrorAir: false },
} as const
export type ShaftsTier = keyof typeof tiers

declare global {
  interface Window { __shafts?: Record<string, unknown> }
}

const { clerestory } = dimensions.hall

/**
 * Sunbeams and haze for the bay, drawn after the surfaces instead of inside them.
 *
 * Returns a drop-in for the finish pass (`reflection.render(scene, camera, shafts ?? finish)`),
 * or null to keep the per-fragment air of lighting.glsl. URL options: `shafts=fragment`
 * keeps that path, `shafts=half` or `shafts=quarter` forces a tier, and `timing` exposes
 * `window.__shafts.redraw` for benchmarks. `air=0` still removes the air.
 */
export function shaftsPass(renderer: WebGLRenderer, shared: Shared, finish: Finish, options: ShaftsOptions) {
  const params = new URLSearchParams(location.search)
  const requested = params.get('shafts')
  const air = shared.airEnabled!
  const supported = renderer.extensions.has('EXT_color_buffer_float')
  const name: ShaftsTier | null = !air.value || !supported || requested === 'fragment' ? null
    : requested === 'half' || requested === 'quarter' ? requested : options.mobile ? 'quarter' : 'half'
  const report: Record<string, unknown> = { mode: name ?? (air.value ? 'fragment' : 'off'), supported }
  // A benchmark can force synchronous redraws of the whole frame in any mode.
  if (params.has('timing')) report.redraw = options.redraw
  window.__shafts = report
  if (!name) return null

  const tier = tiers[name]
  // reflection.render draws the mirror before this pass, from the first frame on.
  air.value = tier.mirrorAir
  const size = new Vector2()
  const lowSize = new Vector2()
  const depthTexture = new DepthTexture(1, 1, UnsignedIntType)
  const colour = new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthTexture, stencilBuffer: false })
  const cells = { depthBuffer: false, minFilter: NearestFilter, magFilter: NearestFilter } as const
  const lowDepth = new WebGLRenderTarget(1, 1, { ...cells, type: FloatType, format: RedFormat })
  const raw = new WebGLRenderTarget(1, 1, { ...cells, type: HalfFloatType })
  // Bilinear reads let the reprojected history land between cells.
  const history = [0, 1].map(() => new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false }))
  const targets = [colour, lowDepth, raw, ...history]

  const view = {
    inverseProjection: { value: new Matrix4() }, cameraWorld: { value: new Matrix4() },
    fullSize: { value: size }, factor: { value: tier.factor }, depthCoefficients: { value: new Vector2() },
  }
  const pass = (fragmentShader: string, uniforms: Shared, defines?: Record<string, number>) => {
    const material = new ShaderMaterial({ vertexShader, fragmentShader, uniforms, depthTest: false, depthWrite: false })
    if (defines) material.defines = defines
    const mesh = new Mesh(triangle, material)
    mesh.frustumCulled = false
    const scene = new Scene().add(mesh)
    return { material, scene }
  }
  const quadCamera = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const downsample = pass(downsampleShader, { ...view, depthMap: { value: depthTexture } })
  const march = pass(marchShader, {
    ...shared, ...view, lowDepth: { value: lowDepth.texture }, eye: { value: new Vector3() },
    serial: { value: 0 }, occluder: { value: (clerestory.sill + clerestory.head) / 2 },
    tanSun: { value: Math.tan(Number(shared.discRadius!.value)) },
  }, { INTERVALS: tier.intervals, STEPS: tier.steps })
  const resolve = pass(resolveShader, {
    ...view, current: { value: raw.texture }, history: { value: history[0]!.texture },
    lowDepth: { value: lowDepth.texture }, previousViewProjection: { value: new Matrix4() },
    eyeWorld: { value: new Vector3() }, blend: { value: 1 }, reproject: { value: false },
  })
  const composite = pass(compositeShader, {
    ...shared, ...view, colour: { value: colour.texture }, depthMap: { value: depthTexture },
    air: { value: history[0]!.texture }, lowDepth: { value: lowDepth.texture },
    toScreen: { value: !finish }, mirrored: { value: false }, linearOutput: { value: false },
  })

  const viewProjection = new Matrix4()
  const previous = new Matrix4()
  let valid = false, accumulated = 0, serial = 0, read = 0
  let external = 0, own = false, scheduled = false

  function draw(target: WebGLRenderTarget | null, { scene }: { scene: Scene }) {
    renderer.setRenderTarget(target)
    renderer.render(scene, quadCamera)
  }

  function resize() {
    renderer.getDrawingBufferSize(size)
    lowSize.set(Math.ceil(size.x / tier.factor), Math.ceil(size.y / tier.factor))
    if (colour.width === size.x && colour.height === size.y) return
    colour.setSize(size.x, size.y)
    for (const target of [lowDepth, raw, ...history]) target.setSize(lowSize.x, lowSize.y)
    valid = false
  }

  // Keep averaging a still view after the walk stops drawing. Wait one frame
  // to see whether the walk draws again, so a moving view never draws twice.
  function settle() {
    if (options.capture || scheduled || accumulated >= tier.frames) return
    scheduled = true
    const seen = external
    requestAnimationFrame(() => requestAnimationFrame(() => {
      scheduled = false
      if (external !== seen) return settle()
      own = true
      try { options.redraw() } finally { own = false }
    }))
  }

  return {
    render(scene: Scene, camera: Camera) {
      if (!own) external++
      resize()
      air.value = false
      renderer.setRenderTarget(colour)
      renderer.render(scene, camera)
      air.value = tier.mirrorAir

      const e = camera.projectionMatrix.elements
      view.inverseProjection.value.copy(camera.projectionMatrixInverse)
      view.cameraWorld.value.copy(camera.matrixWorld)
      view.depthCoefficients.value.set(e[14]!, e[10]!)
      viewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      const position = camera.position
      march.material.uniforms.eye!.value.set(position.x, -position.z, position.y)
      resolve.material.uniforms.eyeWorld!.value.copy(position)

      draw(lowDepth, downsample)
      // A capture averages the whole sequence at once, so its single frame is final.
      const iterations = options.capture ? tier.frames : 1
      for (let i = 0; i < iterations; i++) {
        const still = valid && (i > 0 || viewProjection.equals(previous))
        let blend: number
        if (!valid) [blend, accumulated] = [1, 1]
        else if (still) {
          accumulated = Math.min(accumulated + 1, tier.frames)
          blend = 1 / accumulated
        } else [blend, accumulated] = [tier.moving, Math.round(1 / tier.moving)]
        march.material.uniforms.serial!.value = serial++
        draw(raw, march)
        const uniforms = resolve.material.uniforms
        uniforms.history!.value = history[read]!.texture
        uniforms.previousViewProjection!.value.copy(previous)
        uniforms.reproject!.value = valid && !still
        uniforms.blend!.value = blend
        read = 1 - read
        draw(history[read]!, resolve)
        previous.copy(viewProjection)
        valid = true
      }

      composite.material.uniforms.air!.value = history[read]!.texture
      if (finish) finish.render(composite.scene, quadCamera)
      else draw(null, composite)
      Object.assign(report, {
        factor: tier.factor, cells: lowSize.toArray(), samples: tier.intervals * tier.steps,
        accumulated, frames: tier.frames, bytes: this.bytes,
      })
      settle()
    },
    get bytes() {
      // RGBA16F with 32-bit depth at full size; R32F, RGBA16F and two RGBA16F cells.
      return targets.reduce((sum, target) => sum + target.width * target.height *
        (target === colour ? 12 : target === lowDepth ? 4 : 8), 0)
    },
  }
}

// One triangle covers the viewport; the shaders ignore the camera.
const triangle = new BufferGeometry()
triangle.setAttribute('position', new Float32BufferAttribute([-1, 3, 0, -1, -1, 0, 3, -1, 0], 3))
