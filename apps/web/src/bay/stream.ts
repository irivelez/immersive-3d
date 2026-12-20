import { DataTexture, HalfFloatType, LinearFilter, LinearSRGBColorSpace, RGBAFormat } from 'three'
import dimensions from '../../../../studio/dimensions.json' with { type: 'json' }
import type { Asset } from './lighting'

export interface Page {
  start: number
  end: number
  mesh: string
  light: string
  preview?: string
}

export type Resident = {
  page: Page
  coarse: DataTexture
  uniform: { value: DataTexture }
  failed?: boolean
}

export async function decode(asset: Asset) {
  const response = await fetch('./bake/' + asset.file)
  if (!response.ok) throw new Error('Could not load ' + asset.file)
  const encoded = await response.arrayBuffer()
  if (encoded.byteLength !== asset.bytes) throw new Error('Incomplete ' + asset.file)
  const worker = new Worker(new URL('./decode.worker.ts', import.meta.url), { type: 'module' })
  try {
    return await new Promise<DataTexture>((resolve, reject) => {
      worker.onerror = event => reject(new Error(event.message || 'Lightmap decoder failed'))
      worker.onmessage = ({ data: { data, width, height } }) => {
        const texture = new DataTexture(data, width, height, RGBAFormat, HalfFloatType)
        texture.colorSpace = LinearSRGBColorSpace
        texture.minFilter = texture.magFilter = LinearFilter
        texture.needsUpdate = true
        resolve(texture)
      }
      worker.postMessage(encoded, [encoded])
    })
  } finally {
    worker.terminate()
  }
}

// Distance from the visitor to the closest point in this longitudinal slab.
export function distanceTo(page: Page, y: number) {
  return Math.max(0, page.start - y, y - page.end)
}

export function stream(assets: Record<string, Asset>, pages: Resident[], redraw: () => void, mobile: boolean, load = decode) {
  const bay = dimensions.hall.bay
  let busy = false
  let position = 0
  function refresh(y: number) {
    position = y
    let candidate: Resident | undefined
    for (const item of pages) {
      const { page, uniform, coarse } = item
      if (item.failed || !page.preview) continue
      const distance = distanceTo(page, y)
      // The extra bay is hysteresis. Keep the coarse surroundings resident.
      if (distance > 3 * bay && uniform.value !== coarse) {
        uniform.value.dispose()
        uniform.value = coarse
        redraw()
      }
      if (busy || uniform.value !== coarse || distance > 2 * bay) continue
      if (mobile && assets[page.light]!.bytes > 12_000_000) continue
      if (!candidate || distance < distanceTo(candidate.page, y)) candidate = item
    }
    if (!candidate) return
    const next = candidate
    busy = true
    load(assets[next.page.light]!).then(texture => {
      if (distanceTo(next.page, position) > 3 * bay) texture.dispose()
      else {
        next.uniform.value = texture
        redraw()
      }
    }).catch(error => {
      next.failed = true
      console.warn('Keeping preview lighting.', error)
    }).finally(() => {
      busy = false
      refresh(position)
    })
  }
  return refresh
}
