import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping } from 'three'
import { readAsset } from './asset'
import type { Asset } from './lighting'

const side = 512
const materials = ['AX_marble_white', 'AX_paving_marble', 'AX_limestone_ashlar', 'AX_cedar']
export type GrainKit = Record<string, [channel: number, tileMetres: number, contrast: number]>
// One RGBA8 texture, from the base level down to a single texel.
export const grainBytes = 4 * (4 * side ** 2 - 1) / 3

export async function loadGrain(asset?: Asset, kit?: GrainKit): Promise<DataTexture | null> {
  if (!asset && !kit) return null
  if (!asset || !kit || Object.keys(kit).length !== materials.length ||
    !materials.every((name, index) => {
      const spec = kit[name]
      return Array.isArray(spec) && spec.length === 3 && spec[0] === index &&
        Number.isFinite(spec[1]) && spec[1] > 0 && Number.isFinite(spec[2]) && spec[2] >= 0 && spec[2] <= 1
    })) throw new Error('Invalid scan grain metadata')
  const values = new Uint8Array(await readAsset(asset))
  if (values.length !== 4 * side ** 2) throw new Error('Invalid scan grain texture')
  const texture = new DataTexture(values, side, side)
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.magFilter = LinearFilter
  texture.minFilter = LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
  return texture
}
