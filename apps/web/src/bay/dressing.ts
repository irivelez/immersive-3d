import {
  BufferAttribute, BufferGeometry, DataTexture, Group, InstancedBufferGeometry, InstancedInterleavedBuffer,
  InstancedMesh, InterleavedBufferAttribute, LinearFilter, Matrix4, Mesh, RedFormat, ShaderMaterial, type IUniform,
} from 'three'
import { unpackDressing } from './dressing-codec'
import type { Footprint } from './slide'
import type { Asset } from './lighting'
import lighting from './lighting.glsl?raw'
import stone from './stone.glsl?raw'

const varying = `
  varying vec3 p;
  varying vec3 outward;
  #ifdef SHELF
    varying vec2 atlasUV;
  #else
    varying vec4 swatch;
  #endif
`
const vertexShader = varying + `
  #ifdef SHELF
    attribute vec4 originTile;
    attribute vec3 along;
    attribute vec3 up;
    uniform vec3 atlas;
  #else
    attribute vec4 pigment;
  #endif
  void main() {
    #ifdef SHELF
      p = originTile.xyz + position.x * along + position.y * up;
      outward = normalize(cross(up, along));
      float columns = atlas.x / atlas.y;
      vec2 cell = vec2(mod(originTile.w, columns), floor(originTile.w / columns));
      atlasUV = (cell * atlas.y + atlas.z + position.xy * (atlas.y - 2. * atlas.z)) / atlas.x;
    #else
      p = (instanceMatrix * vec4(position, 1.)).xyz;
      mat3 m = mat3(instanceMatrix);
      vec3 scale2 = vec3(dot(m[0], m[0]), dot(m[1], m[1]), dot(m[2], m[2]));
      outward = normalize(m * (normal / scale2));
      swatch = pigment;
    #endif
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
  }
`

const fragmentShader = lighting + stone + varying + `
  uniform sampler2D rolls;
  void main() {
    if (mirrored && p.z < planeHeight) discard;
    #ifdef SHELF
      float paper = texture(rolls, atlasUV).r;
      if (paper < .04) discard;
      vec3 base = paper * vec3(1.27, 1., .65);
      float metal = 0., width = .8;
    #else
      vec3 base = swatch.rgb * swatch.rgb;
      float metal = step(.999, swatch.a);
      float width = mix(swatch.a, .4, metal);
    #endif
    vec3 n = normalize(outward);
    vec3 eye = studio(cameraPosition);
    vec3 ray = normalize(p - eye);
    // A cosine lobe convolves the first directional moment by 2/3.
    vec3 grid = (p - minimum) / (maximum - minimum);
    vec3 energy = incident(grid + halfCell * n, (2. / 3.) * n, false);
    vec2 footprint = (p.xy - p.z * sun.xy / sun.z - low) / span;
    if (p.z > texture(shadowHeight, footprint).r) {
      float distanceToTop = (maximum.z - p.z) / sun.z;
      energy += max(0., dot(n, sun)) * solarIrradiance * exp(-extinction * distanceToTop) / pi;
    }
    vec3 lit = width == 0. ? base * 40. : stoneResponse(energy, base, width, metal, p, ray, n);
    gl_FragColor = vec4(display(aerial(lit, eye, ray, distance(eye, p))), 1.);
  }
`

export async function loadDressing(asset: Asset, shared: Record<string, IUniform>) {
  const response = await fetch('./bake/' + asset.file)
  if (!response.ok) throw new Error('Could not load ' + asset.file)
  const encoded = await response.arrayBuffer()
  if (encoded.byteLength !== asset.bytes) throw new Error('Incomplete ' + asset.file)
  const { models, cards, width, tile, gutter, sheet, stats } = await unpackDressing(encoded)
  const scene = new Group()
  scene.rotation.x = -Math.PI / 2 // studio +Z becomes browser +Y
  const uniforms = { ...shared, dfgLUT: { value: null } }
  const obstacles: Footprint[] = []
  const transform = new Matrix4()
  const furniture = new ShaderMaterial({ uniforms, vertexShader, fragmentShader })
  for (const { positions, indices, normals, colours, transforms } of models) {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new BufferAttribute(positions, 3))
    geometry.setAttribute('normal', new BufferAttribute(normals, 4, true))
    geometry.setAttribute('pigment', new BufferAttribute(colours, 4, true))
    geometry.setIndex(new BufferAttribute(indices, 1))
    const mesh = new InstancedMesh(geometry, furniture, transforms.length / 16)
    mesh.instanceMatrix.array.set(transforms)
    mesh.instanceMatrix.needsUpdate = true
    // Reuse the actual poses for tables, seats and other floor-standing
    // furniture. Geometry stays in the studio's Z-up frame until this group.
    geometry.computeBoundingBox()
    for (let i = 0; i < mesh.count; ++i) {
      mesh.getMatrixAt(i, transform)
      const { min, max } = geometry.boundingBox!.clone().applyMatrix4(transform)
      if (min.z < .15 && max.z > .25) {
        obstacles.push({ minX: min.x, maxX: max.x, minZ: -max.y, maxZ: -min.y })
      }
    }
    scene.add(mesh)
  }
  if (stats.piles) {
    const texture = new DataTexture(sheet, width, width, RedFormat)
    texture.minFilter = texture.magFilter = LinearFilter
    texture.needsUpdate = true
    const material = new ShaderMaterial({
      uniforms: { ...uniforms, rolls: { value: texture }, atlas: { value: [width, tile, gutter] } },
      defines: { SHELF: 1 }, vertexShader, fragmentShader,
    })
    const geometry = new InstancedBufferGeometry()
    geometry.setAttribute('position', new BufferAttribute(new Float32Array([
      0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0,
    ]), 3))
    geometry.setIndex([0, 2, 1, 0, 3, 2])
    const frames = new InstancedInterleavedBuffer(cards, 10)
    geometry.setAttribute('originTile', new InterleavedBufferAttribute(frames, 4, 0))
    geometry.setAttribute('along', new InterleavedBufferAttribute(frames, 3, 4))
    geometry.setAttribute('up', new InterleavedBufferAttribute(frames, 3, 7))
    geometry.instanceCount = stats.piles
    const mesh = new Mesh(geometry, material)
    // The unit square does not bound the transformed scatter points.
    mesh.frustumCulled = false
    scene.add(mesh)
  }
  return { scene, obstacles, geometryBytes: stats.geometryBytes, textureBytes: stats.textureBytes }
}
