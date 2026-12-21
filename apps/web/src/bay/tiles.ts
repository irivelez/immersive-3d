// Mirrors studio/bake/tiles.py. A single RGBA8 texture keeps the light and
// material maps together across streaming upgrades, eviction and failed loads.
export function tileEncoding(encoded: ArrayBuffer) {
  if (encoded.byteLength < 4) return
  switch (new DataView(encoded).getUint32(0)) {
    case 0x41585431: return 'AXT1'
    case 0x41585432: return 'AXT2'
  }
}

export async function unpackTile(encoded: ArrayBuffer) {
  const encoding = tileEncoding(encoded)
  const header = new DataView(encoded)
  if (header.byteLength < 8 || !encoding) throw new Error('Unknown surface map')
  const size = header.getUint32(4, true)
  if (size < 1 || size > 4096) throw new Error('Invalid surface dimensions')
  const input = new Blob([new Uint8Array(encoded, 8)]).stream().pipeThrough(new DecompressionStream('deflate'))
  const reader = input.getReader()
  const pixels = size * size
  const data = new Uint8Array(pixels * 8)
  let index = 0, prev = 0
  for (;;) {
    const { value, done } = await reader.read()
    if (done) break
    if (index + value.length > data.length) throw new Error('Oversized surface map')
    // Process whole row spans between arbitrary decompressor chunk boundaries.
    // Compute the planar-to-interleaved offset just once per span.
    let cursor = 0
    while (cursor < value.length) {
      const channel = Math.floor(index / pixels)
      const column = index % size
      const count = Math.min(size - column, value.length - cursor)
      let offset = (channel >= 4 ? pixels * 4 : 0) + (index % pixels) * 4 + (channel % 4)
      if (column === 0) prev = 0
      for (let end = cursor + count; cursor < end; cursor++, offset += 4) {
        prev = (prev + value[cursor]!) & 255
        data[offset] = prev
      }
      index += count
    }
  }
  if (index !== data.length) throw new Error('Incomplete surface map')
  if (encoding === 'AXT2') {
    // Uint8Array stores the low byte of each sum, reversing both colour
    // differences in place without allocating another full-size atlas.
    for (let i = 0; i < data.length; i += 4) {
      data[i] = data[i]! + data[i + 1]!
      data[i + 2] = data[i + 2]! + data[i + 1]!
    }
  }
  return { data, width: size, height: 2 * size }
}
