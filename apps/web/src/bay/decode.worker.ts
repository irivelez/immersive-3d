import { EXRLoader } from 'three/addons/loaders/EXRLoader.js'
import { unpackTile } from './tiles'

// Keep the original EXR studies playable alongside the new material pages.
async function decode(encoded: ArrayBuffer) {
  if (new DataView(encoded).getUint32(0) === 0x41585431) return unpackTile(encoded)
  const { data, width, height } = new EXRLoader().parse(encoded)
  if (!(data instanceof Uint16Array)) throw new Error('Expected a half-float EXR')
  return { data, width, height }
}

self.onmessage = ({ data: encoded }: MessageEvent<ArrayBuffer>) => {
  decode(encoded).then(result => {
    self.postMessage(result, { transfer: [result.data.buffer] })
  }).catch(error => self.postMessage({ error: String(error) }))
}
