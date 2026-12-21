import { deflateSync } from 'node:zlib'
import { expect, test } from '@playwright/test'
import { unpackDressing } from '../apps/web/src/bay/dressing-codec'

function fixture(index = 2, card = 0) {
  const data = [
    new Uint32Array([1, 1, 4, 4, 1]), // prototypes, cards, atlas width, tile, gutter
    new Uint32Array([3, 3, 2]),
    new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]),
    new Int8Array([0, 0, 127, 0, 0, 0, 127, 0, 0, 0, 127, 0]),
    new Uint8Array(12).fill(128),
    new Uint32Array([0, 1, index]),
    new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 5, 81, 0, 1,
      1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -5, 81, 0, 1]),
    new Float32Array([-16, 81, 2, card, 0, -.4, 0, 0, 0, .4]),
    new Uint8Array(16).fill(100),
  ]
  const raw = Buffer.concat(data.map(a => Buffer.from(a.buffer)))
  const header = Buffer.from('AXD1xxxx')
  header.writeUInt32LE(raw.byteLength, 4)
  return new Uint8Array(Buffer.concat([header, deflateSync(raw)])).buffer
}

test('dressing prototypes share one vertex buffer and preserve studio matrix translation', async () => {
  const { models, cards, stats } = await unpackDressing(fixture())
  expect(models[0]!.transforms.slice(12, 16)).toEqual(new Float32Array([5, 81, 0, 1]))
  expect(models[0]!.transforms[28]).toBe(-5)
  expect(cards[0]).toBe(-16)
  expect(stats).toEqual({
    prototypes: 1, instances: 2, piles: 1, triangles: 4,
    geometryBytes: 3 * 20 + 3 * 4 + 2 * 64 + 40 + 60, textureBytes: 16,
  })
})

test('reject invalid furniture indices, missing shelf cells and non-finite coordinates', async () => {
  await expect(unpackDressing(fixture(3))).rejects.toThrow(/index/)
  await expect(unpackDressing(fixture(2, 1))).rejects.toThrow(/variant/)
  await expect(unpackDressing(fixture(2, NaN))).rejects.toThrow(/Non-finite/)
})
