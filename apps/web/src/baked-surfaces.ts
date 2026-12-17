import * as T from 'three'
import { surfaces } from './surfaces'

type Surface = keyof typeof surfaces
const decoded = new Map<Surface, HTMLImageElement>()
let pending: Promise<void> | undefined

// Start both decodes while the entry shell paints. If a policy blocks data
// images or a decoder stalls, construct the original seeded maps instead.
export function prepareSurfaces(): Promise<void> {
  return pending ??= Promise.all((['lime', 'paving'] as const).map(async name => {
    const image = new Image()
    const size = name === 'lime' ? 512 : 576
    let timer: number | undefined
    try {
      image.src = surfaces[name]
      const ok = await Promise.race([
        image.decode().then(() => true),
        new Promise<boolean>(resolve => { timer = window.setTimeout(() => resolve(false), 500) }),
      ])
      if (ok && image.naturalWidth === size && image.naturalHeight === size) decoded.set(name, image)
    } catch {
      // No network retry. Undecoded textures keep their procedural fallback.
    } finally {
      clearTimeout(timer)
    }
  })).then(() => {})
}

export function bakedSurface(name: Surface) {
  const image = decoded.get(name)
  if (!image) return null
  const map = new T.Texture(image)
  // Paving was generated in DataTexture row order. Lime came from CanvasTexture.
  map.flipY = name === 'lime'
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.colorSpace = T.SRGBColorSpace
  map.needsUpdate = true
  return map
}
