import {
  BufferAttribute, BufferGeometry, DataTexture, Group, InstancedBufferGeometry, InstancedInterleavedBuffer,
  InstancedMesh, InterleavedBuffer, InterleavedBufferAttribute, LinearFilter, LinearMipmapLinearFilter,
  Matrix4, Mesh, RedFormat, RepeatWrapping, ShaderMaterial, type IUniform,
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
  #ifdef OAK
    varying vec4 wood;
    varying vec3 localNormal;
  #endif
`
const vertexShader = varying + `
  #ifdef OAK
    attribute float oakFace;
    uniform float oakMetres;
  #endif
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
      #ifdef OAK
        // A stable cut of the same scan per placement. Work in the model
        // frame so moving or turning a desk carries its grain with it.
        vec3 offset = fract(instanceMatrix[3].yxy * vec3(.75488, .56984, .43851));
        wood = vec4(position / oakMetres + offset, oakFace);
        localNormal = normal;
      #endif
    #endif
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
  }
`

const fragmentShader = lighting + stone + varying + `
  uniform sampler2D rolls;
  #ifdef OAK
    uniform sampler2D oakGrain;
    float grain() {
      // Dominant face of the studio's box projection. Derive the footprint
      // before choosing an axis to avoid wide mips at the turned leg seams.
      vec3 dx = dFdx(wood.xyz), dy = dFdy(wood.xyz);
      if (wood.w < .5) return 1.;
      vec3 a = abs(localNormal);
      vec3 u, v;
      if (a.x > a.y && a.x > a.z) {
        u = vec3(0., sign(localNormal.x), 0.);
        v = vec3(0., 0., 1.);
      } else if (a.y > a.z) {
        u = vec3(-sign(localNormal.y), 0., 0.);
        v = vec3(0., 0., 1.);
      } else {
        u = vec3(0., -sign(localNormal.z), 0.);
        v = vec3(1., 0., 0.);
      }
      mat3x2 project = transpose(mat2x3(u, v));
      return 2. * textureGrad(oakGrain, project * wood.xyz, project * dx, project * dy).r;
    }
  #endif
  void main() {
    if (mirrored && p.z < planeHeight) discard;
    #ifdef SHELF
      float paper = texture(rolls, atlasUV).r;
      if (paper < .04) discard;
      vec3 base = paper * vec3(1.27, 1., .65);
      float metal = 0., width = .8;
    #else
      vec3 base = swatch.rgb * swatch.rgb;
      #ifdef OAK
        base *= grain();
      #endif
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
  const response = await fetch('./bake/' + asset.file + '?v=' + asset.sha256)
  if (!response.ok) throw new Error('Could not load ' + asset.file)
  const encoded = await response.arrayBuffer()
  if (encoded.byteLength !== asset.bytes) throw new Error('Incomplete ' + asset.file)
  const { models, cards, width, tile, gutter, sheet, stats, oak } = await unpackDressing(encoded)
  const scene = new Group()
  scene.rotation.x = -Math.PI / 2 // studio +Z becomes browser +Y
  const uniforms = { ...shared, dfgLUT: { value: null } }
  const obstacles: Footprint[] = []
  const transform = new Matrix4()
  const furniture = new ShaderMaterial({ uniforms, vertexShader, fragmentShader })
  if (oak) {
    const texture = new DataTexture(oak.data, oak.size, oak.size, RedFormat)
    texture.minFilter = LinearMipmapLinearFilter
    texture.magFilter = LinearFilter
    texture.wrapS = texture.wrapT = RepeatWrapping
    texture.generateMipmaps = true
    texture.needsUpdate = true
    furniture.defines.OAK = 1
    furniture.uniforms = { ...uniforms, oakGrain: { value: texture }, oakMetres: { value: oak.metres } }
  }
  for (const { positions, indices, normals, colours, transforms } of models) {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new BufferAttribute(positions, 3))
    const directions = new InterleavedBuffer(normals, 4)
    geometry.setAttribute('normal', new InterleavedBufferAttribute(directions, 3, 0, true))
    if (oak) geometry.setAttribute('oakFace', new InterleavedBufferAttribute(directions, 1, 3, true))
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
