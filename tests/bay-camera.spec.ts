import { expect, test } from '@playwright/test'
import { PerspectiveCamera, Vector3 } from 'three'
import { frame, mirrorProjection } from '../apps/web/src/bay/camera'
import mid from '../studio/bake/mid.json' with { type: 'json' }
import shots from '../studio/shots/shots.json' with { type: 'json' }
import dimensions from '../studio/dimensions.json' with { type: 'json' }

const width = 1920, height = 1080

test('S5 and the mid-hall camera project the studio horizon and horizontal gate', () => {
  const camera = new PerspectiveCamera()
  for (const lens of [shots.S5_reveal.camera, mid]) {
    expect(lens.pos[2]).toBeCloseTo(dimensions.visitor.eye_height)
    frame(camera, lens, width, height)
    const centre = new Vector3(0, 0, -lens.focal).project(camera)
    expect((1 - centre.y) * height / 2).toBeCloseTo(height / 2 + width * lens.shift_y)
    expect(new Vector3(18, 0, -lens.focal).project(camera).x).toBeCloseTo(1)
  }
  expect(Math.round(mid.pos[1]! / dimensions.hall.bay)).toBe(15)
  // The unshifted clerestory view is still available after a shifted resize.
  frame(camera, shots.S6_looking_up.camera, width, height)
  expect(new Vector3(0, 0, -1).project(camera).y).toBeCloseTo(0)
})

test('the reflected projection reverses sensor shift and retains its inverse', () => {
  const camera = new PerspectiveCamera(), mirror = new PerspectiveCamera()
  frame(camera, shots.S5_reveal.camera, width, height)
  mirrorProjection(camera, mirror)
  const world = new Vector3(3, -1.6, -17)
  const direct = world.clone().project(camera)
  const reflected = world.clone().setY(-world.y).project(mirror)
  expect(reflected.x).toBeCloseTo(direct.x)
  expect(reflected.y).toBeCloseTo(-direct.y)
  expect(reflected.unproject(mirror).y).toBeCloseTo(-world.y)
})
