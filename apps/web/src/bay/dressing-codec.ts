// Shared with the command-line verifier. The farm packs each prototype once,
// followed by its object-to-studio transforms and the pile cutouts.
export async function unpackDressing(encoded: ArrayBuffer) {
  const header = new DataView(encoded)
  if (header.byteLength < 8) throw new Error('Unknown dressing map')
  const version = header.getUint32(0)
  if (version !== 0x41584431 && version !== 0x41584432) throw new Error('Unknown dressing map')
  const size = header.getUint32(4, true)
  if (size < 20 || size > 16 * 1024 * 1024) throw new Error('Invalid dressing size')
  const bytes = new Uint8Array(size)
  const reader = new Blob([encoded.slice(8)]).stream().pipeThrough(new DecompressionStream('deflate')).getReader()
  let cursor = 0
  while (true) {
    const { value, done } = await reader.read()
    if (done) break
    if (cursor + value.length > size) throw new Error('Oversized dressing data')
    bytes.set(value, cursor)
    cursor += value.length
  }
  if (cursor !== size) throw new Error('Incomplete dressing data')
  cursor = 0
  const raw = bytes.buffer
  const view = new DataView(raw)
  function take(length: number) {
    const begin = cursor
    cursor += length
    if (cursor > size) throw new Error('Incomplete dressing section')
    return begin
  }
  const count = () => view.getUint32(take(4), true)
  function floats(n: number) {
    const data = new Float32Array(raw, take(n * 4), n)
    if (!data.every(Number.isFinite)) throw new Error('Non-finite dressing attribute')
    return data
  }
  const prototypes = count(), piles = count(), width = count(), tile = count(), gutter = count()
  if (width > 2048 || tile <= 2 * gutter || width % tile || (!!piles !== !!width)) {
    throw new Error('Invalid shelf atlas')
  }
  const models = []
  let instances = 0, triangles = 2 * piles, geometryBytes = piles ? 4 * 3 * 4 + 6 * 2 : 0
  for (let i = 0; i < prototypes; i++) {
    const nv = count(), ni = count(), n = count()
    if (!nv || !ni || ni % 3 || !n) throw new Error('Invalid dressing prototype counts')
    const start = cursor
    const positions = floats(nv * 3)
    const normals = new Int8Array(raw, take(nv * 4), nv * 4)
    const colours = new Uint8Array(raw, take(nv * 4), nv * 4)
    const indices = new Uint32Array(raw, take(ni * 4), ni)
    if (!indices.every(index => index < nv)) throw new Error('Invalid dressing index')
    const transforms = floats(n * 16)
    models.push({ positions, normals, colours, indices, transforms })
    instances += n
    triangles += n * (ni / 3)
    geometryBytes += cursor - start
  }
  const cards = floats(piles * 10)
  for (let i = 3; i < cards.length; i += 10) {
    const id = cards[i]!
    if (!Number.isInteger(id) || id < 0 || id >= (width / tile) ** 2) throw new Error('Invalid shelf variant')
  }
  geometryBytes += cards.byteLength
  const sheet = new Uint8Array(raw, take(width * width), width * width)
  let textureBytes = sheet.byteLength
  let oak
  if (version === 0x41584432) {
    const size = count(), metres = view.getFloat32(take(4), true)
    if (!size || size > 1024 || (size & (size - 1)) || !Number.isFinite(metres) || metres <= 0) {
      throw new Error('Invalid oak tile')
    }
    oak = { size, metres, data: new Uint8Array(raw, take(size * size), size * size) }
    textureBytes += (4 * size * size - 1) / 3 // full R8 mip chain
  }
  if (cursor !== size) throw new Error('Unexpected trailing dressing data')
  const stats = { prototypes, instances, piles, triangles, geometryBytes, textureBytes }
  return { models, cards, sheet, width, tile, gutter, stats, oak }
}
