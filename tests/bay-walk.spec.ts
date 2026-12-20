import { expect, test } from '@playwright/test'
import dimensions from '../studio/dimensions.json' with { type: 'json' }
import { slide } from '../apps/web/src/bay/slide'

const { hall, visitor } = dimensions
const axis = hall.nave_width / 2
const radius = visitor.body_radius
const half = hall.column.plinth_side / 2

test('a visitor can traverse the nave and enter either aisle between plinths', () => {
  const p = { x: 0, z: -radius }
  slide(p, 0, -2 * hall.length)
  expect(p.z).toBeCloseTo(-hall.length + radius)
  slide(p, 0, 2 * hall.length)
  expect(p.z).toBeCloseTo(-radius)
  p.z = -1.5 * hall.bay
  for (const side of [-1, 1]) {
    slide(p, side * 5 * axis, 0)
    expect(p.x).toBeCloseTo(side * (axis + hall.aisle_width - radius))
    expect(p.z).toBeCloseTo(-1.5 * hall.bay)
  }
})

test('each plinth blocks a long move, allows sliding and releases on reversal', () => {
  for (const side of [-1, 1]) {
    for (let i = 1; i < hall.bays; i++) {
      const p = { x: 0, z: -i * hall.bay }
      slide(p, side * 2 * axis, 0)
      const face = side * (axis - half - radius)
      expect(p.x).toBeCloseTo(face)
      slide(p, side, -.5)
      expect(p.x).toBeCloseTo(face)
      expect(p.z).toBeCloseTo(-i * hall.bay - .5)
      slide(p, -side, 0)
      expect(p.x).toBeCloseTo(face - side)
    }
  }
})

test('diagonal motion keeps a body radius around the plinth corner', () => {
  const x = axis - half, z = -hall.bay + half
  const p = { x: x - .5, z: z + .5 }
  slide(p, .5, -.5)
  expect(Math.hypot(p.x - x, p.z - z)).toBeCloseTo(radius)
  expect(x - p.x).toBeCloseTo(p.z - z)
})
