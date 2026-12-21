import {
  BackSide, BoxGeometry, Data3DTexture, DataTexture, DataUtils, DoubleSide, FrontSide, HalfFloatType, LinearFilter,
  Mesh, RedFormat, RepeatWrapping, ShaderMaterial, Vector3,
  type Color,
} from 'three'
import { EXRLoader } from 'three/addons/loaders/EXRLoader.js'
import dimensions from '../../../../studio/dimensions.json' with { type: 'json' }
import type { Page } from './stream'
import type { Footprint } from './slide'
import { readAsset } from './asset'
import type { Reflection } from './reflection'
import { loadGrain, grainBytes, type GrainKit } from './grain'
import grainCode from './grain.glsl?raw'
import stone from './stone.glsl?raw'
import joints from './joints.glsl?raw'
import lighting from './lighting.glsl?raw'

type XYZ = [number, number, number]
export type Asset = { file: string, bytes: number, sha256: string, compression?: 'deflate', rawBytes?: number }
export interface Bake {
  schema: number
  grain?: GrainKit
  encoding?: 'AXT1' | 'AXT2'
  finish?: import('./finish').Finish | null
  exposure: number
  sun: XYZ
  camera: { pos: XYZ, look_at: XYZ, focal: number }
  lut: { low: number, high: number, size: number }
  solar: { irradiance: XYZ, angularDiameter: number }
  volume: {
    minimum: XYZ, maximum: XYZ, low: [number, number], span: [number, number],
    reveal?: { size: [number, number], rgb: number[] }
    shadowSize: [number, number], gridSize: XYZ, bands?: 3,
  }
  haze: { density: number, anisotropy: number, colour: XYZ }
  pages?: Page[]
  reading?: { objects: number, obstacles: Footprint[] }
  assets: Record<string, Asset> & Record<'sky' | 'lut' | 'ambient' | 'visibility', Asset>
}

export async function illumination(bake: Bake, airEnabled: boolean, reflection: Reflection) {
  const { assets, lut, solar, volume, haze } = bake
  const [sky, table, shadow, probes, densities, detail, grain] = await Promise.all([
    new EXRLoader().loadAsync('./bake/' + assets.sky.file + '?v=' + assets.sky.sha256),
    readAsset(assets.lut), readAsset(assets.visibility), readAsset(assets.ambient),
    assets.density ? readAsset(assets.density) : null,
    assets.marble ? readAsset(assets.marble) : null,
    loadGrain(assets.grain, bake.grain),
  ])
  let marble: DataTexture | undefined
  if (detail) {
    const size = bake.pages?.find(page => page.marble)?.marble?.size
    const stream = new Blob([detail]).stream().pipeThrough(new DecompressionStream('deflate'))
    const values = new Uint8Array(await new Response(stream).arrayBuffer())
    if (!size || size > 4096 || values.length !== size * size) throw new Error('Invalid marble detail')
    marble = new DataTexture(values, size, size, RedFormat)
    marble.minFilter = marble.magFilter = LinearFilter
    marble.needsUpdate = true
  }
  const agx = new Data3DTexture(new Uint8Array(table), lut.size, lut.size, lut.size)
  const [nx, ny, nz] = volume.gridSize
  const ambient = new Data3DTexture(new Uint16Array(probes), nx, ny, nz * (volume.bands ?? 1))
  ambient.type = HalfFloatType
  const hazeDensity = densities ? new Data3DTexture(new Uint16Array(densities), nx, ny, nz)
    : new Data3DTexture(new Uint16Array([0x3c00]), 1, 1, 1)
  hazeDensity.format = RedFormat
  hazeDensity.type = HalfFloatType
  let reveal: DataTexture | undefined
  if (volume.reveal) {
    const { size: [w, h], rgb } = volume.reveal
    if (![w, h].every(n => Number.isInteger(n) && n > 0 && n <= 256) || rgb.length !== 18 * w * h) {
      throw new Error('Bad grille probe dimensions')
    }
    const rgba = new Uint16Array(w * h * 6 * 4)
    for (let i = 0; i < rgb.length; i++) rgba[i + Math.floor(i / 3)] = DataUtils.toHalfFloat(rgb[i]!)
    reveal = new DataTexture(rgba, w, h * 6)
    reveal.type = HalfFloatType
    reveal.minFilter = reveal.magFilter = LinearFilter
    reveal.needsUpdate = true
  }
  const shadowHeight = new DataTexture(new Uint16Array(shadow), ...volume.shadowSize, RedFormat, HalfFloatType)
  shadowHeight.needsUpdate = true
  sky.wrapS = RepeatWrapping
  for (const map of [sky, ambient, agx, hazeDensity]) {
    map.magFilter = map.minFilter = LinearFilter
    map.generateMipmaps = false
    map.needsUpdate = true
  }
  const shaftTint = new Vector3(...solar.irradiance).multiply(new Vector3(...haze.colour))
  shaftTint.divideScalar(Math.max(shaftTint.y, 1e-7))
  const shared = {
    shaftTint: { value: shaftTint },
    hazeDensity: { value: hazeDensity },
    halfCell: { value: [.5 / nx, .5 / ny, .5 / nz] },
    probeDepth: { value: volume.bands ? nz : 0 },
    ...reflection.uniforms,
    agx: { value: agx }, ambient: { value: ambient }, sky: { value: sky }, shadowHeight: { value: shadowHeight },
    exposure: { value: 2 ** bake.exposure }, lutRange: { value: [lut.low, lut.high, lut.size] },
    sun: { value: bake.sun }, solarIrradiance: { value: solar.irradiance },
    discRadius: { value: solar.angularDiameter / 2 },
    minimum: { value: volume.minimum }, maximum: { value: volume.maximum },
    low: { value: volume.low }, span: { value: volume.span },
    extinction: { value: new Vector3(...haze.colour).multiplyScalar(haze.density) },
    g: { value: haze.anisotropy }, airEnabled: { value: airEnabled },
  }
  // WebGLRenderer r187 supplies the same 16² RG16F integral used by its
  // physical materials whenever it sees a uniform named dfgLUT.
  const dfgLUT = { value: null }

  const environment = new Mesh(new BoxGeometry(2, 2, 2), new ShaderMaterial({
    side: BackSide, depthWrite: false, uniforms: shared,
    vertexShader: `
      varying vec3 direction;
      void main() {
        direction = position;
        vec4 clip = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.);
        gl_Position = clip.xyww;
      }`,
    fragmentShader: lighting + `
      varying vec3 direction;
      uniform vec2 floorMin;
      uniform vec2 floorMax;
      void main() {
        vec3 ray = studio(normalize(direction));
        if (mirrored) {
          vec3 eye = studio(cameraPosition);
          // The reflected camera sits below the slab. Its rays can miss the
          // base of a wall and see exterior sky through the removed floor.
          // Leave those samples transparent so the gloss filter ignores them.
          if (ray.z <= 0.) discard;
          vec2 hit = eye.xy + ray.xy * ((planeHeight - eye.z) / ray.z);
          if (any(lessThan(hit, floorMin)) || any(greaterThan(hit, floorMax))) discard;
        }
        gl_FragColor = aerial(background(ray), studio(cameraPosition), ray, 500.);
      }`,
  }))
  environment.frustumCulled = false
  environment.renderOrder = 100

  function surface(name: string, colour: Color, roughness: number, floor: boolean, irradiance: { value: DataTexture }) {
    const { wall_thickness: depth, length, entrance } = dimensions.hall
    const { window_width, window_sill, window_head } = dimensions.hall.far_end
    const { ashlar, paving } = dimensions.kit
    const finishGrain = grain && bake.grain?.[name]
    const limestone = name === 'AX_limestone_ashlar'
    const pavingSlab = name === 'AX_paving_marble'
    const grille = name === 'AX_bronze_patina' && !!reveal
    return new ShaderMaterial({
      // The diagonal bars of the original far screen wind inward. Cycles
      // shades either side. Keep the nearest face of each bar in old packs too.
      side: grille ? DoubleSide : FrontSide,
      name, defines: { USE_UV1: 1, ...(floor && { PAVING: 1 }), ...(bake.encoding && { SURFACE_MAP: 1 }),
        ...(name.startsWith('AX_bronze') && { BRONZE: 1 }),
        ...(grille && { REVEAL: 1 }),
        ...(finishGrain && { SCAN_GRAIN: 1 }),
        ...(limestone && { ASHLAR_JOINTS: 1 }), ...(pavingSlab && { PAVING_JOINTS: 1 }),
        ...(marble && name === 'AX_marble_white' && { MARBLE: 1 }) },
      uniforms: { ...shared, dfgLUT, albedo: { value: colour }, roughness: { value: roughness }, irradiance,
        revealProbe: { value: reveal },
        opening: { value: [length, window_width, window_sill, window_head] },
        entrance: { value: [-depth, entrance.door_width / 2, 0, entrance.door_height] },
        jointKit: { value: limestone ? [ashlar.block_length, ashlar.course_height, ashlar.joint, length]
          : [paving.slab, paving.slab, paving.joint, length] },
        scanAtlas: { value: grain }, scanKit: { value: finishGrain },
        marble: { value: marble } },
      vertexShader: `
        varying vec2 detailUV;
        varying vec3 point;
        varying vec3 outward;
        varying vec2 chart;
        void main() {
          vec4 world = modelMatrix * vec4(position, 1.);
          point = world.xyz;
          // Scale is already applied to the exported world-space receivers.
          outward = mat3(modelMatrix) * normal;
          // glTF UVs start at top left, EXRLoader starts at bottom left.
          chart = vec2(uv1.x, 1. - uv1.y);
          detailUV = vec2(uv.x, 1. - uv.y);
          gl_Position = projectionMatrix * viewMatrix * world;
        }`,
      fragmentShader: lighting + stone + joints + grainCode + `
        varying vec2 detailUV;
        uniform sampler2D marble;
        varying vec3 point;
        varying vec3 outward;
        varying vec2 chart;
        uniform vec3 albedo;
        uniform sampler2D irradiance;
        void main() {
          if (mirrored && point.y < planeHeight) discard;
          vec3 path = studio(point - cameraPosition);
          // DIFFUSE without Color is irradiance/pi, already including the sun.
          #ifdef SURFACE_MAP
            vec2 uv = vec2(chart.x, chart.y * .5);
            vec4 light = texture(irradiance, uv);
            vec4 material = texture(irradiance, uv + vec2(0., .5));
            vec3 energy = (exp2(light.rgb * 19.) - 1.) / 4096.;
            vec3 base = material.rgb * material.rgb;
            #ifdef SCAN_GRAIN
              base *= scanGrain(studio(point), studio(normalize(outward)), chart, float(textureSize(irradiance, 0).x));
            #endif
            #ifdef MARBLE
              // Preserve the weathered colour's chroma, sampling the same
              // graph more densely on the two lowest sets of drums.
              vec2 footprint = fwidth(detailUV) * vec2(textureSize(marble, 0));
              float fade = 1. - smoothstep(.8, 2., max(footprint.x, footprint.y));
              fade *= 1. - smoothstep(3., 4., point.y);
              if (detailUV.x > 0. && fade > 0.) {
                float value = texture(marble, detailUV).r;
                float y = dot(base, vec3(.2126, .7152, .0722));
                base *= mix(1., value * value / max(y, .001), fade);
              }
            #endif
            float metal = light.a;
            float width = max(material.a, .04);
            fineJoints(studio(point), studio(normalize(outward)), chart, vec2(float(textureSize(irradiance, 0).x)),
                       base, width);
          #else
            vec3 energy = texture(irradiance, chart).rgb;
            vec3 base = albedo;
            float metal = 0.;
            float width = roughness;
          #endif
          vec3 n = studio(normalize(outward));
          #ifdef REVEAL
            if (!gl_FrontFacing) n = -n;
          #endif
          vec3 lit = stoneResponse(energy, base, width, metal, studio(point), normalize(path), n);
          gl_FragColor = aerial(lit, studio(cameraPosition), normalize(path), length(path));
        }`,
    })
  }
  const textureBytes = sky.image.data!.byteLength + table.byteLength + shadow.byteLength + probes.byteLength
    + (reveal?.image.data?.byteLength ?? 0) + (grain ? grainBytes : 0) + (densities?.byteLength ?? 2) + (marble?.image.data?.byteLength ?? 0) + 16 * 16 * 4
  const display = { shaftTint: shared.shaftTint, agx: shared.agx, exposure: shared.exposure, lutRange: shared.lutRange }
  return { environment, surface, textureBytes, display, shared }
}
