// Streams the panoramas: a small image first (512 wide, tens of kilobytes) so a point shows
// at once, then the sharp one (2048 on phones, 4096 on larger screens), decoded off the main
// thread and uploaded to the GPU before it is shown. Only the points next to the visitor
// keep their sharp images on the GPU.
import type { Texture } from 'three'
import { type Level, type Point, imageUrl } from './points'
import type { PanoramaView } from './view'

interface Held { level:Level, texture:Texture }

export class Images {
  private readonly held:(Held | null)[]
  private readonly pending = new Map<string, Promise<Held | null>>()
  private readonly retired:Texture[] = []
  /** Called when a point gets a sharper image than it had. */
  onSharper:(point:Point, level:Level, previous:Texture | null) => void = () => {}
  failures = 0

  constructor(private readonly view:PanoramaView, private readonly points:readonly Point[]) {
    this.held = points.map(() => null)
  }

  best(point:Point):Held | null {
    return this.held[point.index] ?? null
  }

  /** Load a point's image at this level unless it already has one as sharp. */
  load(point:Point, level:Level):Promise<Held | null> {
    const have = this.held[point.index]
    if (have && have.level >= level) return Promise.resolve(have)
    const key = `${point.id}@${level}`
    let job = this.pending.get(key)
    if (!job) {
      job = this.fetch(point, level).finally(() => this.pending.delete(key))
      this.pending.set(key, job)
    }
    return job
  }

  /** Load the levels up to `level` in turn, each as soon as the one before it is shown. */
  async ladder(point:Point, levels:readonly Level[]) {
    for (const level of levels) await this.load(point, level)
  }

  private async fetch(point:Point, level:Level):Promise<Held | null> {
    let image:ImageBitmap | HTMLImageElement
    try {
      const response = await fetch(imageUrl(point, level))
      if (!response.ok) throw new Error(`${response.status} ${response.url}`)
      const blob = await response.blob()
      image = typeof createImageBitmap === 'function'
        ? await createImageBitmap(blob, { colorSpaceConversion:'none', premultiplyAlpha:'none' })
        : await decodeElement(blob)
    } catch (error) {
      this.failures++
      console.warn(`[tour] could not load ${imageUrl(point, level)}:`, error)
      return null
    }
    const have = this.held[point.index]
    if (have && have.level >= level) {             // a sharper one arrived first
      if ('close' in image) image.close()
      return have
    }
    const held = { level, texture:this.view.upload(image) }
    this.held[point.index] = held
    this.onSharper(point, level, have?.texture ?? null)
    return held
  }

  /** Forget a superseded texture once nothing draws it any more. */
  retire(texture:Texture | null) {
    if (texture) this.retired.push(texture)
  }

  /** Free the GPU memory of retired textures and of the sharp images of points far from
   *  `keep` (they fall back to their small image, reloaded from the browser's cache). */
  collect(keep:ReadonlySet<number>) {
    for (const texture of this.retired.splice(0)) release(texture)
    this.held.forEach((held, index) => {
      if (held && held.level > 512 && !keep.has(index)) {
        release(held.texture)
        this.held[index] = null
      }
    })
  }
}

function release(texture:Texture) {
  const image = texture.image as { close?:() => void } | undefined
  texture.dispose()
  image?.close?.()
}

function decodeElement(blob:Blob):Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    const url = URL.createObjectURL(blob)
    image.onload = () => { URL.revokeObjectURL(url); resolve(image) }
    image.onerror = () => { URL.revokeObjectURL(url); reject(new Error('decode failed')) }
    image.src = url
  })
}
