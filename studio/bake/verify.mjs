/**
 * node studio/bake/verify.mjs studio/out/farm/JOB
 *
 * Decode with the same loaders as bay.html. Accessor bounds and index counts
 * alone cannot detect geometry snapped to a coarse grid by an encoder.
 */
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { inflateSync } from 'node:zlib'
import { Box3, DataUtils, LoadingManager, Vector3 } from 'three'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { EXRLoader } from 'three/addons/loaders/EXRLoader.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { unpackAsset } from '../../apps/web/src/bay/asset.ts'
import { unpackDressing } from '../../apps/web/src/bay/dressing-codec.ts'
import { refinements } from '../../apps/web/src/bay/stream.ts'
import { tileEncoding, unpackTile } from '../../apps/web/src/bay/tiles.ts'
import dimensions from '../dimensions.json' with { type: 'json' }

const { hall } = dimensions
const warnings = [], errors = []

function requireValid(ok, message) {
  if (!ok) throw new Error(message)
}

function halfFloatPeak(data, stride) {
  let peak = 0
  for (let i = 0; i < data.length; i++) {
    const bits = data[i]
    if ((bits & 0x7c00) === 0x7c00) throw new Error('Non-finite half-float sample')
    if (bits < 0x8000 && i % stride !== 3 && bits > peak) peak = bits
  }
  return DataUtils.fromHalfFloat(peak)
}

async function verifyTexture(key, buffer, bake, atlas) {
  if (key === 'grain') {
    requireValid(buffer.byteLength === 512 * 512 * 4, 'Bad mineral and timber grain atlas')
    const channels = ['marble_white', 'paving_marble', 'limestone_ashlar', 'cedar']
    for (const [i, name] of channels.entries()) {
      const entry = bake.grain?.['AX_' + name]
      requireValid(entry?.length === 3 && entry[0] === i && entry.every(Number.isFinite)
        && entry[1] > 0 && entry[2] > 0, 'Missing or invalid grain recipe for ' + name)
    }
    return { width: 512, height: 512, bytes: 1398100 }
  }
  if (key === 'marble') {
    const width = bake.pages.find(page => page.marble).marble.size
    requireValid(Number.isInteger(width) && width >= 512 && width <= 4096, 'Bad marble size')
    const values = inflateSync(new Uint8Array(buffer), { maxOutputLength: width ** 2 })
    requireValid(values.length === width ** 2 && values.reduce((n, v) => n + Number(v > 0), 0) >= values.length * .05,
      'Missing marble detail')
    return { width, height: width, bytes: values.length }
  }
  if ((key === 'light' || key === 'preview') && bake.encoding) {
    requireValid(tileEncoding(buffer) === bake.encoding, 'Surface map and manifest encoding differ')
    const { data, width, height } = await unpackTile(buffer)
    requireValid(key === 'light' ? width === atlas.size : width < atlas.size &&
      atlas.size % width === 0 && atlas.size / width <= atlas.margin, 'Bad material map dimensions or padding')
    const n = width * width * 4
    let peak = 0, colour = 0, gloss = 0, metal = 0
    for (let i = 0; i < n; i += 4) {
      peak = Math.max(peak, data[i], data[i + 1], data[i + 2])
      metal = Math.max(metal, data[i + 3])
      colour = Math.max(colour, data[n + i], data[n + i + 1], data[n + i + 2])
      gloss = Math.max(gloss, data[n + i + 3])
    }
    requireValid(peak > 0 && colour > 0 && gloss > 0, 'Missing light, colour or roughness')
    return { width, height, peak: (2 ** (19 * peak / 255) - 1) / 4096,
      maxColour: (colour / 255) ** 2, maxRoughness: gloss / 255, maxMetallic: metal / 255, bytes: data.byteLength }
  }
  if (key === 'light' || key === 'preview' || key === 'sky') {
    const { width, height, data } = new EXRLoader().parse(buffer)
    requireValid(data instanceof Uint16Array && data.length === width * height * 4, `${key}: expected RGBA16F`)
    if (key === 'light') {
      requireValid(width === atlas.size && height === width, 'EXR dimensions do not match light atlas')
    } else if (key === 'preview') {
      requireValid(width <= atlas.size && height === width, 'Invalid preview atlas dimensions')
    }
    const peak = halfFloatPeak(data, 4)
    requireValid(peak > 0, `${key}: black EXR`)
    return { width, height, peak, bytes: data.byteLength }
  }
  const bytes = buffer.byteLength
  if (key === 'lut') {
    requireValid(bytes === 4 * bake.lut.size ** 3, 'Incorrect RGBA8 LUT size')
  } else if (key === 'ambient' || key === 'visibility' || key === 'density') {
    const ambient = key === 'ambient'
    const size = ambient || key === 'density' ? bake.volume.gridSize : bake.volume.shadowSize
    const stride = ambient ? 4 : 1
    const bands = ambient ? bake.volume.bands ?? 1 : 1
    requireValid(bytes === size.reduce((a, b) => a * b) * stride * 2 * bands, `${key}: grid size mismatch`)
    const peak = halfFloatPeak(new Uint16Array(buffer), stride)
    if (ambient || key === 'density') requireValid(peak > 0, 'Empty probe field')
  } else {
    warnings.push(`${key}: verified hash only, omitted from texture budget`)
    return { bytes: 0 }
  }
  return { bytes }
}

function floorMetres(floor) {
  const extent = floor.getSize(new Vector3())
  const clearWidth = hall.nave_width + 2 * hall.aisle_width
  return {
    width: extent.x, length: extent.z, clearWidth, clearLength: hall.length,
    outerWidth: clearWidth + 2 * hall.wall_thickness, outerLength: hall.length + 2 * hall.wall_thickness,
  }
}

async function verifyGeometry(buffer, page, assembledFloor, file, hasMarble) {
  const { geometry: expected, marble } = page
  const detail = marble ? { triangles: 0, leftArea: 0, rightArea: 0 } : undefined
  const header = new DataView(buffer)
  requireValid(header.getUint32(0, true) === 0x46546c67 && header.getUint32(4, true) === 2 &&
    header.getUint32(8, true) === buffer.byteLength, 'Expected a complete glTF 2.0 binary')
  const manager = new LoadingManager().setURLModifier(() => { throw new Error('Expected a self-contained GLB') })
  const gltf = await new GLTFLoader(manager).setMeshoptDecoder(MeshoptDecoder).parseAsync(buffer, '')
  const primitives = gltf.parser.json.meshes.flatMap(m => m.primitives)
  requireValid(primitives.length > 0 && primitives.length === expected.primitives, 'GLB primitive count mismatch')
  requireValid(primitives.every(p => (p.mode ?? 4) === 4), 'Expected triangle lists')
  gltf.scene.updateMatrixWorld()
  const materials = [], buffers = new Set(), floor = new Box3()
  let triangles = 0, collapsed = 0, inverted = 0, collapsedUV = 0, maxBoundsError = 0
  let uvMin = Infinity, uvMax = -Infinity
  gltf.scene.traverse(mesh => {
    if (!mesh.isMesh) return
    const name = mesh.material.name
    requireValid(name && mesh.material.isMeshStandardMaterial, 'Expected named PBR material')
    const geo = mesh.geometry
    const { position, normal, uv, uv1 } = geo.attributes
    for (const [attr, size] of Object.entries({ position: 3, normal: 3, uv: 2, uv1: 2 })) {
      const a = geo.getAttribute(attr)
      requireValid(a?.itemSize === size && a.count === position.count, `${name}: missing or malformed ${attr}`)
    }
    const index = geo.index
    requireValid(index?.count > 0 && index.count % 3 === 0 && index.itemSize === 1, `${name}: malformed indices`)
    for (const attr of [...Object.values(geo.attributes), index]) {
      // WebGLAttributes creates a single GPU buffer for interleaved channels.
      const storage = attr.isInterleavedBufferAttribute ? attr.data : attr
      if (buffers.has(storage)) continue
      requireValid(storage.array.every(Number.isFinite), `${name}: non-finite attribute`)
      buffers.add(storage)
    }
    requireValid(mesh.matrixWorld.elements.every(Number.isFinite) && mesh.matrixWorld.determinant() !== 0,
      `${name}: invalid transform`)
    const bounds = new Box3().setFromBufferAttribute(position)
    if (geo.boundingBox) {
      for (const side of ['min', 'max']) {
        maxBoundsError = Math.max(maxBoundsError, bounds[side].distanceTo(geo.boundingBox[side]))
      }
    }
    const a = new Vector3(), b = new Vector3(), c = new Vector3()
    const face = new Vector3(), scratch = new Vector3()
    for (let v = 0; v < position.count; v++) {
      requireValid(scratch.fromBufferAttribute(normal, v).lengthSq() > 0, `${name}: zero-length normal`)
      uvMin = Math.min(uvMin, uv1.getX(v), uv1.getY(v))
      uvMax = Math.max(uvMax, uv1.getX(v), uv1.getY(v))
    }
    const result = { name, vertices: position.count, triangles: index.count / 3, collapsed: 0, inverted: 0, collapsedUV: 0 }
    for (let t = 0; t < index.count; t += 3) {
      const i = index.getX(t), j = index.getX(t + 1), k = index.getX(t + 2)
      requireValid(Math.min(i, j, k) >= 0 && Math.max(i, j, k) < position.count, `${name}: invalid vertex index`)
      const u = uv1.getX(i), v = uv1.getY(i)
      if ((uv1.getX(j) - u) * (uv1.getY(k) - v) === (uv1.getX(k) - u) * (uv1.getY(j) - v)) result.collapsedUV++
      a.fromBufferAttribute(position, i)
      b.fromBufferAttribute(position, j)
      c.fromBufferAttribute(position, k)
      face.subVectors(b, a).cross(scratch.subVectors(c, a))
      if (face.lengthSq() === 0) {
        result.collapsed++
        continue
      }
      // Low agreement can be deliberate with custom shading normals. Report
      // reversed winding separately from triangles that no longer rasterize.
      const agreement = face.dot(scratch.fromBufferAttribute(normal, i)) +
        face.dot(scratch.fromBufferAttribute(normal, j)) + face.dot(scratch.fromBufferAttribute(normal, k))
      if (agreement < 0) result.inverted++
      a.applyMatrix4(mesh.matrixWorld)
      b.applyMatrix4(mesh.matrixWorld)
      c.applyMatrix4(mesh.matrixWorld)
      if (hasMarble && name === 'AX_marble_white') {
        // The shader uses U = 0 to disable the close map. A triangle must
        // be wholly inactive or have three valid coordinates on a low shaft.
        const x = uv.getX(i), y = uv.getX(j), z = uv.getX(k)
        if (x || y || z) {
          const s = uv.getY(i), t = uv.getY(j), r = uv.getY(k)
          const area = Math.abs((y - x) * (r - s) - (z - x) * (t - s)) / 2
          requireValid(detail && Math.min(x, y, z) > 0 && Math.min(s, t, r) >= 0 &&
            Math.max(x, y, z, s, t, r) <= 1 && area > 0, `${file}: invalid marble TEXCOORD_0`)
          // Mirror detail.py's patch selection in the exported Y-up frame.
          const reach = hall.column.lower_diameter + .001
          const station = (page.start + page.end) / 2
          requireValid([a, b, c].every(p => p.y < 5.001 && Math.abs(p.z + station) < reach &&
            Math.abs(Math.abs(p.x) - hall.nave_width / 2) < reach), `${file}: misplaced marble patch`)
          detail.triangles++
          if (a.x < 0) detail.leftArea += area
          else detail.rightArea += area
        }
      }
      if (Math.abs(a.y - hall.floor_level) < .05 && a.y === b.y && a.y === c.y) {
        floor.expandByPoint(a).expandByPoint(b).expandByPoint(c)
      }
    }
    materials.push(result)
    triangles += result.triangles
    collapsed += result.collapsed
    inverted += result.inverted
    collapsedUV += result.collapsedUV
  })
  requireValid(materials.length === primitives.length && triangles === expected.triangles,
    'Decoded scene differs from the exported primitive or triangle count')
  if (detail) {
    // Export triangulates polygons. Check both shafts and the area of
    // their UV triangles against the pre-export atlas, allowing rounding.
    const area = detail.leftArea + detail.rightArea
    requireValid(Number.isInteger(marble.faces) && marble.faces > 0 && detail.triangles >= marble.faces &&
      detail.leftArea > 0 && detail.rightArea > 0 && Number.isFinite(marble.occupancy) &&
      Math.abs(area - marble.occupancy) <= .01 * marble.occupancy, `${file}: missing or incomplete marble UV coverage`)
  }
  if (collapsed) errors.push(`${file}: ${collapsed} zero-area triangles after decoding`)
  if (collapsedUV) errors.push(`${file}: ${collapsedUV} collapsed lightmap triangles`)
  if (inverted) warnings.push(`${file}: ${inverted} triangles oppose their averaged vertex normal`)
  if (uvMin < 0 || uvMax > 1) errors.push(`${file}: TEXCOORD_1 falls outside [0,1]`)
  if (maxBoundsError > .001) warnings.push(`${file}: decoded positions differ from accessor bounds by more than 1 mm`)
  assembledFloor.union(floor)
  return {
    materials, triangles, collapsed, inverted, collapsedUV, uvMin, uvMax, maxBoundsError, detail,
    floorMetres: floorMetres(floor),
    bytes: [...buffers].reduce((sum, attr) => sum + attr.array.byteLength, 0),
  }
}

async function verify(dir) {
  requireValid(dir, 'Usage: node studio/bake/verify.mjs BAKED_DIRECTORY')
  const manifest = await readFile(join(dir, 'bay.json'))
  const bake = JSON.parse(manifest)
  requireValid(bake.schema === 1 && bake.assets, 'Unknown or incomplete bay manifest')
  const pages = bake.pages ?? [{ mesh: 'mesh', light: 'light', atlas: bake.atlas, geometry: bake.geometry }]
  requireValid(Array.isArray(pages) && pages.length, 'No lightmap pages')
  if (bake.encoding) {
    requireValid(['AXT1', 'AXT2'].includes(bake.encoding) && bake.assets.density, 'Bad surface encoding or missing haze')
    requireValid(bake.clearHeight === hall.ceiling.clear_height, 'Bake and hall dimensions differ')
    for (const material of ['marble_white', 'paving_marble', 'limestone_ashlar', 'cedar']) {
      const scan = bake.scans?.[material]
      requireValid(scan?.source && scan.license === 'CC0-1.0' && scan.id, 'Missing scan attribution for ' + material)
    }
  }
  if (bake.volume.reveal) {
    const { size: [w, h], rgb } = bake.volume.reveal
    requireValid([w, h].every(n => Number.isInteger(n) && n > 0 && n <= 256) &&
      rgb.length === 18 * w * h && rgb.some(v => v > 0) &&
      rgb.every(v => Number.isFinite(v) && v >= 0 && v <= 65504), 'Invalid far grille light probes')
  }
  if (bake.reading) {
    const { objects, obstacles } = bake.reading
    requireValid(Number.isInteger(objects) && objects >= 0 && Array.isArray(obstacles) &&
      obstacles.length <= objects && obstacles.every(({ minX, maxX, minZ, maxZ }) =>
        [minX, maxX, minZ, maxZ].every(Number.isFinite) && minX < maxX && minZ < maxZ),
    'Invalid reading set or floor bounds')
  }
  const roles = new Map()
  let cursor = 0
  for (const page of pages) {
    if (bake.pages) {
      requireValid(Number.isFinite(page.start) && Number.isFinite(page.end) && page.start < page.end,
        'Invalid lightmap page interval')
      requireValid(Math.abs(page.start - cursor) < .001, 'Gap or overlap between lightmap pages')
      cursor = page.end
    }
    for (const role of ['mesh', 'light', 'preview']) {
      const key = page[role]
      if (role === 'preview' && key == null) continue
      requireValid(typeof key === 'string' && Object.hasOwn(bake.assets, key), `Missing page ${role} asset: ${key}`)
      requireValid(!roles.has(key), `Duplicate page asset: ${key}`)
      roles.set(key, { page, role })
    }
  }
  if (bake.pages) requireValid(Math.abs(cursor - hall.length) < .001, 'Pages do not cover the hall')
  for (const key of ['sky', 'lut', 'ambient', 'visibility']) {
    requireValid(bake.assets[key], `Missing ${key} asset required by the full viewer`)
  }
  let sharedDownloadBytes = manifest.byteLength, sharedTextureBytes = 0
  let dressing
  requireValid(!!bake.dressing === !!bake.assets.dressing, 'Missing dressing data or metadata')
  requireValid(!!bake.grain === !!bake.assets.grain, 'Expected matching grain atlas and recipes')
  requireValid(pages.filter(page => page.marble).length === (bake.assets.marble ? 1 : 0),
    'Close-range marble needs both one declared page and one texture asset')
  const textures = {}, meshes = new Map(), floor = new Box3()
  if (bake.volume.reveal) {
    const [width, height] = bake.volume.reveal.size
    textures.reveal = { width, height: height * 6, bytes: width * height * 6 * 8 }
    sharedTextureBytes += textures.reveal.bytes
  }
  // Decode one asset at a time. Keep only counts, bounds and byte sizes.
  for (const [key, asset] of Object.entries(bake.assets)) {
    requireValid(/^[a-z0-9-]+\.(glb|exr|bin)$/.test(asset.file), `${key}: invalid file name`)
    requireValid(asset.source && asset.license, `${key}: missing asset source or license`)
    const bytes = await readFile(join(dir, asset.file))
    requireValid(bytes.byteLength === asset.bytes, `${asset.file}: byte count mismatch`)
    requireValid(createHash('sha256').update(bytes).digest('hex') === asset.sha256, `${asset.file}: SHA-256 mismatch`)
    const ref = roles.get(key)
    requireValid(!asset.compression || ref?.role === 'mesh' || ['lut', 'ambient', 'visibility', 'density'].includes(key),
      `${key}: unexpected transfer wrapper`)
    const data = await unpackAsset(asset, bytes.buffer.byteLength === bytes.byteLength ? bytes.buffer :
      bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength))
    if (key === 'dressing') {
      dressing = (await unpackDressing(data)).stats
      for (const [prop, value] of Object.entries(dressing)) {
        requireValid(bake.dressing[prop] === value, 'Dressing count differs for ' + prop)
      }
      sharedDownloadBytes += bytes.byteLength
      sharedTextureBytes += dressing.textureBytes
    } else if (ref?.role === 'mesh') {
      meshes.set(key, await verifyGeometry(data, ref.page, floor, asset.file, !!bake.assets.marble))
    } else {
      textures[key] = await verifyTexture(ref?.role ?? key, data, bake, ref?.page.atlas)
      if (!ref) {
        sharedDownloadBytes += bytes.byteLength
        sharedTextureBytes += textures[key].bytes
      }
    }
  }
  // Direct-to-full skips previews. Walking keeps all previews for fallback
  // and adds only nearby full maps. The all-resident value is an upper bound.
  const reports = pages.map(({ start, end, mesh, light, preview }) => {
    const model = bake.assets[mesh].bytes
    const fullDownloadBytes = model + bake.assets[light].bytes
    return {
      start, end, mesh, light, preview, geometry: meshes.get(mesh),
      firstFrameDownloadBytes: model + bake.assets[preview ?? light].bytes,
      fullDownloadBytes, downloadBytes: fullDownloadBytes + (preview ? bake.assets[preview].bytes : 0),
      coarseTextureBytes: textures[preview ?? light].bytes, textureBytes: textures[light].bytes,
    }
  })
  const sum = key => reports.reduce((n, page) => n + page[key], 0)
  const meshSum = key => reports.reduce((n, page) => n + page.geometry[key], 0)
  const geometry = !bake.pages ? reports[0].geometry : {
    triangles: meshSum('triangles'), collapsed: meshSum('collapsed'), inverted: meshSum('inverted'),
    collapsedUV: meshSum('collapsedUV'), bytes: meshSum('bytes'), floorMetres: floorMetres(floor),
  }
  if (dressing) {
    geometry.bytes += dressing.geometryBytes
    geometry.triangles += dressing.triangles
  }
  const extent = geometry.floorMetres
  if (extent.width < extent.clearWidth - .05 || extent.length < hall.length - .05) {
    warnings.push('Check floor coverage of the walkable hall')
  }
  const textureBytes = sharedTextureBytes + sum('textureBytes')
  const coarseTextureBytes = sharedTextureBytes + sum('coarseTextureBytes')
  const firstFrameDownloadBytes = sharedDownloadBytes + sum('firstFrameDownloadBytes')
  function walk(mobile) {
    const allowed = [...refinements(bake.assets, pages, mobile, firstFrameDownloadBytes)]
    const bytes = allowed.map(key => bake.assets[key].bytes)
    const downloadBytes = bytes.reduce((a, b) => a + b, firstFrameDownloadBytes)
    const limit = (mobile ? 59 : 149) * 1_000_000
    if (downloadBytes > limit) errors.push('First frame exceeds the walk transfer budget')
    // One retained compressed body per upgrade, plus at most one transient
    // copy of the largest map while the serial worker owns its input.
    return { downloadBytes, refinements: allowed, compressedCacheBytes: downloadBytes - firstFrameDownloadBytes,
      largestUpgradeBytes: Math.max(0, ...bytes) }
  }
  const previews = reports.filter(page => page.preview).reduce((n, page) => n + page.coarseTextureBytes, 0)
  return {
    geometry, dressing, textures, pages: bake.pages ? reports : undefined, manifestBytes: manifest.byteLength,
    firstFrameDownloadBytes, desktop: walk(false), phone: walk(true),
    fullDownloadBytes: sharedDownloadBytes + sum('fullDownloadBytes'),
    downloadBytes: sharedDownloadBytes + sum('downloadBytes'),
    coarseTextureBytes, textureBytes, coarseAssetGpuBytes: geometry.bytes + coarseTextureBytes,
    assetGpuBytes: geometry.bytes + textureBytes,
    allResidentAssetGpuBytes: geometry.bytes + textureBytes + previews, warnings, errors,
  }
}

try {
  console.log(JSON.stringify(await verify(process.argv[2]), null, 2))
  if (errors.length) process.exitCode = 1
} catch (error) {
  console.error(`Cannot verify bake: ${error.message}`)
  process.exitCode = 1
}
