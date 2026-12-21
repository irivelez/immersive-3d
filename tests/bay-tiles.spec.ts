import { deflateSync } from 'node:zlib'
import { expect, test } from '@playwright/test'
import { unpackTile } from '../apps/web/src/bay/tiles'

function tile(payload: number[]) {
  const header = Buffer.from([65, 88, 84, 49, 2, 0, 0, 0])
  return new Uint8Array(Buffer.concat([header, deflateSync(Buffer.from(payload))])).buffer
}

test('paired surface pages decode with independent rows and channels in UV order', async () => {
  const channels = Array.from({ length: 8 }, (_, i) => [i, 1, i + 10, 255])
  const result = await unpackTile(tile(channels.flat()))
  expect([result.width, result.height]).toEqual([2, 4])
  expect([...result.data]).toEqual([
    0, 1, 2, 3, 1, 2, 3, 4, 10, 11, 12, 13, 9, 10, 11, 12,
    4, 5, 6, 7, 5, 6, 7, 8, 14, 15, 16, 17, 13, 14, 15, 16,
  ])
})

test('a malformed surface page cannot replace a valid preview', async () => {
  await expect(unpackTile(new ArrayBuffer(8))).rejects.toThrow(/Unknown/)
  await expect(unpackTile(tile([1, 2, 3]))).rejects.toThrow(/Incomplete/)
  await expect(unpackTile(tile(new Array<number>(33).fill(255)))).rejects.toThrow(/Oversized/)
})
