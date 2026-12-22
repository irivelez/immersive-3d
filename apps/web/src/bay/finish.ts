import {
  DepthTexture, HalfFloatType, LinearMipmapLinearFilter, ShaderMaterial, Vector2, WebGLRenderTarget,
  type Camera, type IUniform, type Scene, type WebGLRenderer,
} from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'
import lighting from './lighting.glsl?raw'
import film from './finish.glsl?raw'

export interface Finish {
  glow: number, glow_threshold: number, halation: number, fringe: number,
  vignette: number, grain: number, grain_size: number,
}

const vertexShader = 'void main() { gl_Position = vec4(position.xy, 0., 1.); }'
const threshold = `
  uniform sampler2D sensor;
  uniform float threshold;
  vec3 highlights(vec3 rgb) {
    float y = dot(rgb, vec3(.2126, .7152, .0722));
    return rgb * max(0., y - threshold) / max(y, 1.e-6);
  }
`

// Like alexandria.look.finish, process the scene-linear camera image before
// exposure and AgX. The reflected view must never include lens effects.
export function finishPass(renderer: WebGLRenderer, settings: Finish | null | undefined,
  display: Record<'agx' | 'exposure' | 'lutRange' | 'shaftTint', IUniform>) {
  if (!settings || !renderer.extensions.has('EXT_color_buffer_float')) return null
  const sensor = new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthTexture: new DepthTexture(1, 1) })
  const bright = new WebGLRenderTarget(1, 1, {
    type: HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: LinearMipmapLinearFilter,
  })
  const size = new Vector2()
  const depthOrigin = { value: 1 }
  const shared = {
    shaftTint: display.shaftTint,
    sensor: { value: sensor.texture },
    threshold: { value: settings.glow_threshold / display.exposure.value },
  }
  // Average only the energy above the threshold. Taking this threshold after
  // downsampling would extinguish the bright slivers between grille members.
  const collect = new FullScreenQuad(new ShaderMaterial({
    uniforms: shared, vertexShader, depthTest: false, depthWrite: false,
    fragmentShader: threshold + `
      uniform vec3 shaftTint;
      void main() {
        ivec2 high = textureSize(sensor, 0) - 1;
        ivec2 base = ivec2(gl_FragCoord.xy) * 4;
        vec3 sum = vec3(0.);
        for (int j = 0; j < 4; ++j) {
          for (int i = 0; i < 4; ++i) {
            vec4 pixel = texelFetch(sensor, min(high, base + ivec2(i, j)), 0);
            sum += highlights(pixel.rgb + pixel.a * shaftTint);
          }
        }
        gl_FragColor = vec4(sum / 16., 1.);
      }`,
  }))
  const present = new FullScreenQuad(new ShaderMaterial({
    vertexShader, depthTest: false, depthWrite: false,
    uniforms: {
      ...shared, ...display, sceneDepth: { value: sensor.depthTexture }, depthOrigin,
      mirrored: { value: false }, linearOutput: { value: false },
      bright: { value: bright.texture }, glow: { value: settings.glow },
      halation: { value: settings.halation }, fringe: { value: settings.fringe },
      vignette: { value: settings.vignette }, grain: { value: settings.grain },
      grainSize: { value: settings.grain_size },
    },
    fragmentShader: lighting + threshold + film,
  }))

  return {
    render(scene: Scene, camera: Camera) {
      renderer.getDrawingBufferSize(size)
      // Window depth = depthOrigin - constant / camera-space distance.
      depthOrigin.value = .5 * (1 - camera.projectionMatrix.elements[10])
      sensor.setSize(size.x, size.y)
      bright.setSize(Math.ceil(size.x / 4), Math.ceil(size.y / 4))
      renderer.setRenderTarget(sensor)
      renderer.render(scene, camera)
      renderer.setRenderTarget(bright)
      collect.render(renderer)
      renderer.setRenderTarget(null)
      present.render(renderer)
    },
    get bytes() {
      // RGBA16F + 32-bit depth, and one quarter-resolution RGBA16F mip chain.
      return Math.ceil(sensor.width * sensor.height * 12 + bright.width * bright.height * 8 * 4 / 3)
    },
  }
}
