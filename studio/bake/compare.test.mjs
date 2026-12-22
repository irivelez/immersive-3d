import { deepEqual, equal, throws } from 'node:assert/strict'
import { test } from 'node:test'
import { checkMatched, measure } from './compare-metrics.mjs'

test('a paired comparison needs one S5 scene, an unchanged meter and the selected lens', () => {
  const scene = { shot: 'S5_reveal', clearHeight: 36, detail: 1, only: null, look: 'AgX',
    whiteBalance: 8200, finish: { glow: .035 }, exposure: -.75 }
  const bake = { ...scene, camera: { focal: 24, shift_y: .13 } }
  const camera = { focal: 23, shift_y: .075 }
  const actual = { camera, exposure: scene.exposure }
  const reference = { ...scene, views: { s5: { camera: bake.camera }, mid: { camera } } }
  checkMatched(bake, reference, 'mid', actual)
  throws(() => checkMatched({ ...bake, studioRevision: 'changed' }, reference, 'mid', actual), /studio/)
  throws(() => checkMatched({ ...bake, clearHeight: 30 }, reference, 'mid', actual), /clearHeight/)
  throws(() => checkMatched({ ...bake, only: 'hall' }, reference, 'mid', actual), /only/)
  throws(() => checkMatched(bake, reference, 's5', actual), /cameras/)
  throws(() => checkMatched(bake, reference, 'mid', { ...actual, exposure: -.7 }), /Exposure/)
})

test('measure RGB bytes before gain, ignoring alpha and separating bias from absolute error', () => {
  const a = [100, 60, 70, 99, 30, 160, 80, 0]
  const b = [110, 70, 90, 0, 20, 150, 60, 255]
  const diff = new Uint8ClampedArray(8)
  const stats = measure(a, b, 2, 1, { right: [1, 0, 2, 1] }, diff)
  equal(stats.mae, 40 / 3)
  equal(stats.meanWebGLMinusCycles, 0)
  equal(stats.rmse, Math.sqrt(200))
  equal(stats.regions.right.meanWebGLMinusCycles, -40 / 3)
  deepEqual([...diff], [10, 10, 20, 255, 10, 10, 20, 255])
})

test('reject an incomplete frame or an out-of-bounds sample', () => {
  const data = new Uint8ClampedArray(8)
  throws(() => measure(data, [], 2, 1, {}, data), /RGBA/)
  throws(() => measure(data, data, 2, 1, { outside: [0, 1, 2, 2] }, data), /rectangle/)
})
