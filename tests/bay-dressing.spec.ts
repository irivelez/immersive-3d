import { deflateSync } from 'node:zlib'
import { expect, test } from '@playwright/test'
import { slide } from '../apps/web/src/bay/slide'
import dimensions from '../studio/dimensions.json' with { type: 'json' }
import { unpackDressing } from '../apps/web/src/bay/dressing-codec'

function fixture(index = 2, card = 0, oak?: { size: number, metres: number }) {
  const wood = oak ? 127 : 0
  const data = [
    new Uint32Array([1, 1, 4, 4, 1]), // prototypes, cards, atlas width, tile, gutter
    new Uint32Array([3, 3, 2]),
    new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]),
    new Int8Array([0, 0, 127, wood, 0, 0, 127, wood, 0, 0, 127, wood]),
    new Uint8Array(12).fill(128),
    new Uint32Array([0, 1, index]),
    new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 5, 81, 0, 1,
      1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -5, 81, 0, 1]),
    new Float32Array([-16, 81, 2, card, 0, -.4, 0, 0, 0, .4]),
    new Uint8Array(16).fill(100),
    ...(oak ? [new Uint32Array([oak.size]), new Float32Array([oak.metres]),
      new Uint8Array([0, 64, 128, 255])] : []),
  ]
  const raw = Buffer.concat(data.map(a => Buffer.from(a.buffer)))
  const header = Buffer.from(oak ? 'AXD2xxxx' : 'AXD1xxxx')
  header.writeUInt32LE(raw.byteLength, 4)
  return new Uint8Array(Buffer.concat([header, deflateSync(raw)])).buffer
}

test('dressing prototypes share one vertex buffer and preserve studio matrix translation', async () => {
  const { models, cards, stats, oak } = await unpackDressing(fixture())
  expect(oak).toBeUndefined()
  expect(models[0]!.transforms.slice(12, 16)).toEqual(new Float32Array([5, 81, 0, 1]))
  expect(models[0]!.transforms[28]).toBe(-5)
  expect(cards[0]).toBe(-16)
  expect(stats).toEqual({
    prototypes: 1, instances: 2, piles: 1, triangles: 4,
    geometryBytes: 3 * 20 + 3 * 4 + 2 * 64 + 40 + 60, textureBytes: 16,
  })
})

test('AXD2 shares one calibrated oak tile, reusing the padding byte on oak faces', async () => {
  const { models, oak, sheet, stats } = await unpackDressing(fixture(2, 0, { size: 2, metres: 1.83 }))
  expect(oak!.metres).toBeCloseTo(1.83)
  expect(oak!.data).toEqual(new Uint8Array([0, 64, 128, 255]))
  expect(models[0]!.normals.slice(0, 4)).toEqual(new Int8Array([0, 0, 127, 127]))
  expect(sheet).toEqual(new Uint8Array(16).fill(100))
  expect(stats.textureBytes).toBe(16 + 4 + 1) // shelf + oak + 1×1 mip
  expect(stats.geometryBytes).toBe((await unpackDressing(fixture())).stats.geometryBytes)
})

test('reject a malformed or incomplete oak tile', async () => {
  await expect(unpackDressing(fixture(2, 0, { size: 3, metres: 1.83 }))).rejects.toThrow(/oak tile/)
  await expect(unpackDressing(fixture(2, 0, { size: 2, metres: NaN }))).rejects.toThrow(/oak tile/)
  await expect(unpackDressing(fixture(2, 0, { size: 4, metres: 1.83 }))).rejects.toThrow(/Incomplete/)
})

test('reject invalid furniture indices, missing shelf cells and non-finite coordinates', async () => {
  await expect(unpackDressing(fixture(3))).rejects.toThrow(/index/)
  await expect(unpackDressing(fixture(2, 1))).rejects.toThrow(/variant/)
  await expect(unpackDressing(fixture(2, NaN))).rejects.toThrow(/Non-finite/)
})

test('a table blocks a long crossing, permits sliding along the apron and releases on reversal', () => {
  const radius = dimensions.visitor.body_radius
  const table = [{ minX: 5.1, maxX: 6, minZ: -85, maxZ: -82.6 }]
  const p = { x: 0, z: -84 }
  slide(p, 7, 0, table)
  expect(p.x).toBeCloseTo(5.1 - radius)
  slide(p, 1, .6, table)
  expect(p.x).toBeCloseTo(5.1 - radius)
  expect(p.z).toBeCloseTo(-83.4)
  slide(p, -1, 0, table)
  expect(p.x).toBeCloseTo(4.1 - radius)
})
