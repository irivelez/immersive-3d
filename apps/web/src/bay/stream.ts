import { DataTexture, HalfFloatType, LinearFilter, LinearSRGBColorSpace, RGBAFormat, UnsignedByteType } from 'three'
import dimensions from '../../../../studio/dimensions.json' with { type: 'json' }
import type { Asset } from './lighting'

export interface Page {
  start: number
  end: number
  atlas?: { size: number, density?: number }
  marble?: { size: number }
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

// Limit simultaneous transfers, mesh decoders and EXR workers even for a
// bake with a separate page for every bay. Preserve the manifest order.
export async function loadPages<T>(pages: Page[], mobile: boolean, load: (page: Page) => Promise<T>) {
  const result = new Array<T>(pages.length)
  let index = 0
  async function next() {
    while (index < pages.length) {
      const i = index++
      result[i] = await load(pages[i]!)
    }
  }
  await Promise.all(mobile ? [next()] : [next(), next()])
  return result
}

async function fetchMap(asset: Asset) {
  const url = './bake/' + asset.file + '?v=' + asset.sha256
  const response = await fetch(url, { cache: 'force-cache', signal: AbortSignal.timeout(90_000) })
  if (!response.ok) throw new Error('Could not load ' + asset.file)
  return response.arrayBuffer()
}

// Each walk has one serial loader and a fixed refinement allowance. Keep
// only those compressed maps, even after their textures leave GPU memory.
// The decoder worker takes ownership of its input, so give it a copy.
export async function mapForWorker(asset: Asset, cache?: Map<Asset, ArrayBuffer>, read = fetchMap) {
  let encoded = cache?.get(asset)
  if (!encoded) {
    encoded = await read(asset)
    if (encoded.byteLength !== asset.bytes) throw new Error('Incomplete ' + asset.file)
    cache?.set(asset, encoded)
  }
  return cache ? encoded.slice(0) : encoded
}

export async function decode(asset: Asset, cache?: Map<Asset, ArrayBuffer>) {
  const encoded = await mapForWorker(asset, cache)
  const worker = new Worker(new URL('./decode.worker.ts', import.meta.url), { type: 'module' })
  try {
    return await new Promise<DataTexture>((resolve, reject) => {
      worker.onerror = event => reject(new Error(event.message || 'Lightmap decoder failed'))
      worker.onmessage = ({ data: { data, width, height, error } }) => {
        if (error) return reject(new Error(error))
        const type = data instanceof Uint8Array ? UnsignedByteType : HalfFloatType
        const texture = new DataTexture(data, width, height, RGBAFormat, type)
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

// Select a fixed set of files for the whole walk. A per-frame texture limit
// alone would download the full desktop hall one slab at a time on a phone.
// Reserve 1 MB for the bundled viewer, then prioritise the high-density focal
// bay, entrance and remaining refinements. Never change quality on revisits.
export function refinements(assets: Record<string, Asset>, pages: Page[], mobile: boolean, startup: number) {
  let bytes = (mobile ? 59 : 149) * 1_000_000 - startup
  const allowed = new Set<string>()
  const priority = (page: Page) => page.atlas?.density ?? 0
  const focus = pages.reduce((best, page) => priority(page) > priority(best) ? page : best, pages[0]!)
  for (const page of [focus, ...pages]) {
    if (!page?.preview || !page.atlas || allowed.has(page.light)) continue
    const cost = assets[page.light]!.bytes
    if (cost > bytes || (mobile && (cost > 12_000_000 || page.atlas.size > 2048))) continue
    allowed.add(page.light)
    bytes -= cost
  }
  return allowed
}

export function stream(assets: Record<string, Asset>, pages: Resident[], redraw: () => void, mobile: boolean,
                       load = decode, onIdle?: () => void, startup = 0) {
  const allowed = refinements(assets, pages.map(item => item.page), mobile, startup)
  const cache = new Map<Asset, ArrayBuffer>()
  const bay = dimensions.hall.bay
  let busy = false
  let desired = new Set<Resident>()
  // The base set stays resident. Only the optional promotions are capped.
  // RGBA16F and the paired RGBA8 layers both cost eight bytes per texel.
  function select(y: number) {
    let remaining = (mobile ? 32 : 96) * 1024 * 1024
    const selected = new Set<Resident>()
    const sorted = pages.map(item => ({ item, distance: distanceTo(item.page, y) }))
      .sort((a, b) => a.distance - b.distance)
    for (const { item, distance } of sorted) {
      const { page, uniform, coarse } = item
      if (item.failed || !page.preview || !page.atlas) continue
      if (distance > (uniform.value === coarse ? 2 : 3) * bay) continue
      if (!allowed.has(page.light)) continue
      const cost = 8 * page.atlas.size ** 2
      if (cost > remaining) continue
      remaining -= cost
      selected.add(item)
    }
    return selected
  }
  function refresh(y: number) {
    desired = select(y)
    let changed = false
    for (const item of pages) {
      if (item.uniform.value === item.coarse || desired.has(item)) continue
      item.uniform.value.dispose()
      item.uniform.value = item.coarse
      changed = true
    }
    if (changed) redraw()
    pump()
  }
  function pump() {
    if (busy) return
    const next = [...desired].find(item => !item.failed && item.uniform.value === item.coarse)
    if (!next) {
      onIdle?.()
      return
    }
    busy = true
    load(assets[next.page.light]!, cache).then(texture => {
      if (!desired.has(next)) texture.dispose()
      else {
        next.uniform.value = texture
        redraw()
      }
    }).catch(error => {
      next.failed = true
      console.warn('Keeping preview lighting.', error)
    }).finally(() => {
      busy = false
      pump()
    })
  }
  return refresh
}
