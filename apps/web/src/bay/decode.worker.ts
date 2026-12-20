import { EXRLoader } from 'three/addons/loaders/EXRLoader.js'

// ZIP and half-float reconstruction for a large atlas can take longer than a
// frame. Transfer the decoded buffer once and let the main thread upload it.
self.onmessage = ({ data: encoded }: MessageEvent<ArrayBuffer>) => {
  const { data, width, height } = new EXRLoader().parse(encoded)
  if (!(data instanceof Uint16Array)) throw new Error('Expected a half-float EXR')
  self.postMessage({ data, width, height }, { transfer: [data.buffer] })
}
