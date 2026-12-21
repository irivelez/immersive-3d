// Mirrors studio/bake/tiles.py. A single RGBA8 texture keeps the light and
// material maps together across streaming upgrades, eviction and failed loads.
export async function unpackTile(encoded: ArrayBuffer) {
  const header = new DataView(encoded)
  if (header.byteLength < 8 || header.getUint32(0) !== 0x41585431) throw new Error('Unknown surface map')
  const size = header.getUint32(4, true)
  if (size < 1 || size > 4096) throw new Error('Invalid surface dimensions')
  const input = new Blob([encoded.slice(8)]).stream().pipeThrough(new DecompressionStream('deflate'))
  const reader = input.getReader()
  const pixels = size * size
  const data = new Uint8Array(pixels * 8)
  let index = 0, prev = 0
  for (;;) {
    const { value, done } = await reader.read()
    if (done) break
    if (index + value.length > data.length) throw new Error('Oversized surface map')
    for (const delta of value) {
      const channel = Math.floor(index / pixels)
      if (index % size === 0) prev = 0
      prev = (prev + delta) & 255
      data[(channel >= 4 ? pixels * 4 : 0) + (index % pixels) * 4 + (channel % 4)] = prev
      index++
    }
  }
  if (index !== data.length) throw new Error('Incomplete surface map')
  return { data, width: size, height: 2 * size }
}
