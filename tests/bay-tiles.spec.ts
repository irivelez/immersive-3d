import { deflateSync } from 'node:zlib'
import { expect, test } from '@playwright/test'
import { tileEncoding, unpackTile } from '../apps/web/src/bay/tiles'

function tile(payload: number[]) {
  const header = Buffer.from([65, 88, 84, 49, 2, 0, 0, 0])
  return new Uint8Array(Buffer.concat([header, deflateSync(Buffer.from(payload))])).buffer
}

test('paired surface pages decode with independent rows and channels in UV order', async () => {
  const channels = Array.from({ length: 8 }, (_, i) => [i, 1, i + 10, 255])
  const file = tile(channels.flat())
  expect(tileEncoding(file)).toBe('AXT1')
  const result = await unpackTile(file)
  expect([result.width, result.height]).toEqual([2, 4])
  expect([...result.data]).toEqual([
    0, 1, 2, 3, 1, 2, 3, 4, 10, 11, 12, 13, 9, 10, 11, 12,
    4, 5, 6, 7, 5, 6, 7, 8, 14, 15, 16, 17, 13, 14, 15, 16,
  ])
})

test('AXT2 restores the Python encoder’s two colour layers and both scalar factors exactly', async () => {
  // Produced by studio/bake/tiles.py using inverse transfer functions on these
  // byte codes. Include both signs of R−G and B−G as well as wraparound.
  const fixture = 'QVhUMgIAAAB4nGP895/1P2NjLdMxRsZ/bBwXGuoZPepbGX41Xr1kyCAm/gIA4EINXA=='
  const file = new Uint8Array(Buffer.from(fixture, 'base64')).buffer
  expect(tileEncoding(file)).toBe('AXT2')
  const result = await unpackTile(file)
  expect([result.width, result.height]).toEqual([2, 4])
  expect([...result.data]).toEqual([
    0, 255, 1, 254, 255, 0, 200, 4, 128, 129, 130, 8, 2, 254, 0, 216,
    255, 127, 0, 0, 3, 4, 90, 22, 1, 0, 210, 23, 67, 250, 253, 255,
  ])
})

test('AXT2 row prediction carries across deflate chunks without bleeding between layers', async () => {
  const size = 257 // a row does not divide typical 16 KiB decompression blocks
  const pixels = size * size
  const expected = Buffer.alloc(8 * pixels)
  const planes = Buffer.alloc(8 * pixels)
  for (let i = 0; i < expected.length; i++) expected[i] = (i * 41) ^ (i >> 9)
  for (let c = 0; c < 8; c++) {
    let prev = 0
    for (let i = 0; i < pixels; i++) {
      const base = ((c >> 2) * pixels + i) * 4
      const value = expected[base + c % 4]! - (c % 2 === 0 ? expected[base + 1]! : 0)
      planes[c * pixels + i] = value - (i % size === 0 ? 0 : prev)
      prev = value
    }
  }
  const header = Buffer.from('AXT2....')
  header.writeUInt32LE(size, 4)
  const file = new Uint8Array(Buffer.concat([header, deflateSync(planes)])).buffer
  const result = await unpackTile(file)
  expect(Buffer.compare(expected, result.data)).toBe(0)
})

test('a malformed surface page cannot replace a valid preview', async () => {
  await expect(unpackTile(new ArrayBuffer(3))).rejects.toThrow(/Unknown/)
  await expect(unpackTile(new ArrayBuffer(8))).rejects.toThrow(/Unknown/)
  await expect(unpackTile(tile([1, 2, 3]))).rejects.toThrow(/Incomplete/)
  await expect(unpackTile(tile(new Array<number>(33).fill(255)))).rejects.toThrow(/Oversized/)
})
