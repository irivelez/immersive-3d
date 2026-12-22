// Draws the panoramas: one full-screen triangle whose fragment shader turns each pixel
// into a ray, the ray into longitude and latitude, and those into the equirectangular
// image. Two layers share the pass so a move can crossfade (and push) from one point's
// panorama to the next, each layer with its own direction and field of view.
import {
  BufferGeometry, DataTexture, Float32BufferAttribute, GLSL3, LinearFilter, LinearMipmapLinearFilter, Matrix3, Mesh,
  NoColorSpace, OrthographicCamera, ClampToEdgeWrapping, RepeatWrapping, Scene, ShaderMaterial, Texture,
  Vector2, WebGLRenderer,
} from 'three'

const vertexShader = /* glsl */`
out vec2 vNdc;
void main() {
  vNdc = position.xy;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`

const fragmentShader = /* glsl */`
precision highp float;
uniform sampler2D uTexA, uTexB;
uniform mat3 uRotA, uRotB;
uniform vec2 uTanA, uTanB;
uniform float uMix, uTime, uGrain, uVignette, uPixel;
in vec2 vNdc;
out vec4 outColor;
const float PI = 3.141592653589793;

vec3 pano(sampler2D tex, mat3 rot, vec2 tanHalf) {
  vec3 d = normalize(rot * vec3(vNdc * tanHalf, -1.0));
  vec2 uv = vec2(0.5 + atan(d.x, -d.z) / (2.0 * PI), 0.5 - asin(clamp(d.y, -1.0, 1.0)) / PI);
  // The longitude jumps from 1 to 0 behind the viewer. Take the screen gradients from a copy
  // whose jump lies in front instead, wherever that copy changes more smoothly, so the
  // mip level stays right across the seam (Tarini, "Cylindrical and toroidal
  // parameterizations without vertex seams", 2012).
  float u2 = fract(uv.x + 0.5) - 0.5;
  vec2 gx = dFdx(uv), gy = dFdy(uv);
  float g2x = dFdx(u2), g2y = dFdy(u2);
  if (abs(g2x) + abs(g2y) < abs(gx.x) + abs(gy.x)) { gx.x = g2x; gy.x = g2y; }
  return textureGrad(tex, uv, gx, gy).rgb;
}

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

void main() {
  vec3 colour = pano(uTexA, uRotA, uTanA);
  if (uMix > 0.0) colour = mix(colour, pano(uTexB, uRotB, uTanB), uMix);
  // A lens and a sensor: a little light falloff towards the corners, and fine grain that
  // changes 24 times a second (frozen when motion is reduced).
  float r2 = dot(vNdc, vNdc) * 0.5;
  colour *= 1.0 - uVignette * r2 * r2;
  vec2 cell = floor(gl_FragCoord.xy / uPixel) + floor(uTime * 24.0) * vec2(37.0, 17.0);
  float n = hash(cell) + hash(cell + vec2(0.37, 0.71)) - 1.0;
  colour *= 1.0 + uGrain * n;
  outColor = vec4(colour, 1.0);
}`

export interface Layer {
  texture:Texture
  /** Yaw (right positive) and pitch of the view in this panorama's own frame, radians. */
  yaw:number
  pitch:number
  /** Field of view relative to the base one: below 1 is narrower (pushed in). */
  zoom:number
}

export interface Frame {
  a:Layer
  b?:Layer | null
  mix:number
  time:number
  grain:number
}

const BLACK = (() => {
  const texture = new DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1)
  texture.needsUpdate = true
  return texture
})()

export class PanoramaView {
  readonly renderer:WebGLRenderer
  readonly maxTexture:number
  private readonly scene = new Scene()
  private readonly camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
  private readonly material:ShaderMaterial
  private readonly size = new Vector2()
  /** Tangent of half the base vertical field of view. */
  tanY = Math.tan(30 * Math.PI / 180)
  aspect = 16 / 9

  constructor(canvas:HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({ canvas, antialias:false, alpha:false, powerPreference:'high-performance',
      preserveDrawingBuffer:false })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    this.maxTexture = this.renderer.capabilities.maxTextureSize
    this.material = new ShaderMaterial({
      glslVersion:GLSL3, vertexShader, fragmentShader, depthTest:false, depthWrite:false, toneMapped:false,
      uniforms:{
        uTexA:{ value:BLACK }, uTexB:{ value:BLACK }, uRotA:{ value:new Matrix3() }, uRotB:{ value:new Matrix3() },
        uTanA:{ value:new Vector2(1, 1) }, uTanB:{ value:new Vector2(1, 1) }, uMix:{ value:0 }, uTime:{ value:0 },
        uGrain:{ value:0.03 }, uVignette:{ value:0.16 }, uPixel:{ value:1 },
      },
    })
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
    const mesh = new Mesh(geometry, this.material)
    mesh.frustumCulled = false
    this.scene.add(mesh)
  }

  /** Fit the drawing buffer to the canvas's CSS size; the field of view follows the shape:
   *  about 90 degrees across on a landscape screen, at most 90 degrees high on a portrait one. */
  resize(width:number, height:number) {
    this.renderer.setSize(width, height, false)
    this.aspect = width / Math.max(height, 1)
    const tanX = 1                                   // 90 degrees across
    this.tanY = Math.min(Math.max(tanX / this.aspect, Math.tan(27.5 * Math.PI / 180)), 1)
    this.material.uniforms.uPixel!.value = Math.max(1, Math.round(this.renderer.getPixelRatio()))
  }

  /** Make a GPU texture of a decoded panorama now, so the first frame that shows it does not stall. */
  upload(image:ImageBitmap | HTMLImageElement):Texture {
    const texture = new Texture(image)
    texture.colorSpace = NoColorSpace                // the image's own bytes, shown as they are
    texture.flipY = false                            // row 0 is the zenith, as the shader reads it
    texture.wrapS = RepeatWrapping
    texture.wrapT = ClampToEdgeWrapping
    texture.magFilter = LinearFilter
    texture.minFilter = LinearMipmapLinearFilter
    texture.generateMipmaps = true
    texture.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy())
    texture.needsUpdate = true
    this.renderer.initTexture(texture)
    return texture
  }

  private set(which:'A' | 'B', layer:Layer) {
    const u = this.material.uniforms
    u[`uTex${which}`]!.value = layer.texture
    // camera to panorama: turn by yaw about the vertical (right positive), then tilt by pitch
    const cy = Math.cos(layer.yaw), sy = Math.sin(layer.yaw), cp = Math.cos(layer.pitch), sp = Math.sin(layer.pitch)
    ;(u[`uRot${which}`]!.value as Matrix3).set(
      cy, -sy * sp, -sy * cp,
      0, cp, -sp,
      sy, cy * sp, cy * cp,
    )
    const tanY = this.tanY * layer.zoom
    ;(u[`uTan${which}`]!.value as Vector2).set(tanY * this.aspect, tanY)
  }

  draw(frame:Frame) {
    this.set('A', frame.a)
    if (frame.b && frame.mix > 0) this.set('B', frame.b)
    const u = this.material.uniforms
    u.uMix!.value = frame.b ? frame.mix : 0
    u.uTime!.value = frame.time
    u.uGrain!.value = frame.grain
    this.renderer.render(this.scene, this.camera)
  }

  /** Where a direction of a panorama (yaw right positive, pitch up) falls on the screen, in CSS
   *  pixels, or null when it is behind the viewer. */
  project(layer:Layer, yaw:number, pitch:number):{ x:number, y:number, depth:number } | null {
    const d = [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)] as const
    const cy = Math.cos(layer.yaw), sy = Math.sin(layer.yaw), cp = Math.cos(layer.pitch), sp = Math.sin(layer.pitch)
    // the transpose of the rotation in set(): panorama to camera
    const x = cy * d[0] + sy * d[2]
    const y = -sy * sp * d[0] + cp * d[1] + cy * sp * d[2]
    const z = -sy * cp * d[0] - sp * d[1] + cy * cp * d[2]
    if (z > -0.05) return null
    const tanY = this.tanY * layer.zoom
    const nx = x / -z / (tanY * this.aspect), ny = y / -z / tanY
    this.renderer.getSize(this.size)
    return { x:(nx + 1) / 2 * this.size.x, y:(1 - ny) / 2 * this.size.y, depth:-z }
  }

  /** The colour of one drawn pixel, at a fraction of the width and height from the top left. */
  pixel(fx:number, fy:number):[number, number, number] {
    const gl = this.renderer.getContext()
    const x = Math.min(gl.drawingBufferWidth - 1, Math.floor(fx * gl.drawingBufferWidth))
    const y = Math.min(gl.drawingBufferHeight - 1, Math.floor((1 - fy) * gl.drawingBufferHeight))
    const out = new Uint8Array(4)
    gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, out)
    return [out[0]!, out[1]!, out[2]!]
  }

  /** Mean and spread of the drawn picture's luminance, for tests. */
  sample():{ mean:number, deviation:number } {
    const gl = this.renderer.getContext()
    const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight
    const pixels = new Uint8Array(w * h * 4)
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
    let sum = 0, square = 0
    const n = w * h
    for (let i = 0; i < pixels.length; i += 4) {
      const l = 0.2126 * pixels[i]! + 0.7152 * pixels[i + 1]! + 0.0722 * pixels[i + 2]!
      sum += l
      square += l * l
    }
    const mean = sum / n
    return { mean, deviation:Math.sqrt(Math.max(0, square / n - mean * mean)) }
  }
}
