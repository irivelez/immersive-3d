import {
  HalfFloatType, LinearMipmapLinearFilter, Matrix4, PerspectiveCamera, Vector2, WebGLRenderTarget,
  type Mesh, type Scene, type WebGLRenderer,
} from 'three'
import dimensions from '../../../../studio/dimensions.json' with { type: 'json' }
import { mirrorProjection } from './camera'
import type { finishPass } from './finish'

// One honed plane spans the hall. A mirror camera preserves parallax at every
// bay and sees columns and the far window even when they leave the main frame.
export function reflectionPass(renderer: WebGLRenderer, enabled: boolean) {
  const supported = renderer.extensions.has('EXT_color_buffer_float')
  const target = enabled && supported ? new WebGLRenderTarget(1, 1, {
    type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter,
    depthBuffer: true, stencilBuffer: false,
  }) : null
  const floors: Mesh[] = []
  const mirror = new PerspectiveCamera()
  const { hall } = dimensions
  const level = hall.floor_level
  const width = hall.nave_width / 2 + hall.aisle_width
  const flip = new Matrix4().makeScale(1, -1, 1)
  const reflect = flip.clone().setPosition(0, 2 * level, 0)
  const screen = new Vector2()
  const uniforms = {
    floorMin: { value: [-width, 0] }, floorMax: { value: [width, hall.length] },
    mirrored: { value: false }, linearOutput: { value: false }, planeHeight: { value: level },
    reflectionEnabled: { value: !!target }, reflected: { value: target?.texture ?? null },
    viewport: { value: screen }, mirrorFocal: { value: 0 },
  }
  function render(scene: Scene, camera: PerspectiveCamera, finish: ReturnType<typeof finishPass>) {
    renderer.info.reset()
    uniforms.linearOutput.value = !!finish
    if (target && floors.length) {
      renderer.getDrawingBufferSize(screen)
      target.setSize(Math.ceil(screen.x / 3), Math.ceil(screen.y / 3))
      camera.updateMatrixWorld()
      // The second flip restores handedness. Screen Y is reversed in the shader.
      mirror.matrixWorld.multiplyMatrices(reflect, camera.matrixWorld).multiply(flip)
      mirror.matrixWorld.decompose(mirror.position, mirror.quaternion, mirror.scale)
      mirrorProjection(camera, mirror)
      uniforms.mirrorFocal.value = target.height * camera.projectionMatrix.elements[5] * .5
      uniforms.mirrored.value = true
      for (const mesh of floors) mesh.visible = false
      renderer.setRenderTarget(target)
      renderer.render(scene, mirror)
      renderer.setRenderTarget(null)
      for (const mesh of floors) mesh.visible = true
      uniforms.mirrored.value = false
    }
    if (finish) finish.render(scene, camera)
    else renderer.render(scene, camera)
  }
  renderer.info.autoReset = false
  return {
    floors, render, uniforms,
    get bytes() {
      // RGBA16F with its mip chain, plus a conservative 32-bit depth estimate.
      return target ? Math.ceil(target.width * target.height * (8 * 4 / 3 + 4)) : 0
    },
  }
}
export type Reflection = ReturnType<typeof reflectionPass>
