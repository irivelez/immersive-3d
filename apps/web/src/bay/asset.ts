import type { Asset } from './lighting'

// Reverse only the optional transport wrapper. Keep the size on the wire
// separate from the bytes needed by GLTFLoader or the lighting textures.
export async function unpackAsset(asset: Asset, bytes: ArrayBuffer): Promise<ArrayBuffer> {
  if (bytes.byteLength !== asset.bytes) throw new Error('Incomplete ' + asset.file)
  if (asset.compression === undefined && asset.rawBytes === undefined) return bytes
  const size = asset.rawBytes
  if (asset.compression !== 'deflate' || !size || !Number.isSafeInteger(size) || size <= asset.bytes) {
    throw new Error('Invalid transfer metadata for ' + asset.file)
  }
  const input = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'))
  const reader = input.getReader()
  const output = new Uint8Array(size)
  let offset = 0
  for (;;) {
    const { value, done } = await reader.read()
    if (done) break
    if (offset + value.length > size) {
      await reader.cancel()
      throw new Error('Oversized ' + asset.file)
    }
    output.set(value, offset)
    offset += value.length
  }
  if (offset !== size) throw new Error('Incomplete decoded ' + asset.file)
  return output.buffer
}

export async function readAsset(asset: Asset): Promise<ArrayBuffer> {
  const url = './bake/' + asset.file + '?v=' + asset.sha256
  const response = await fetch(url, { cache: 'force-cache', signal: AbortSignal.timeout(90_000) })
  if (!response.ok) throw new Error('Could not load ' + asset.file)
  return unpackAsset(asset, await response.arrayBuffer())
}
