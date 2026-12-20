import dimensions from '../../../../studio/dimensions.json' with { type: 'json' }
import type { Point } from '../world'

const { hall, visitor } = dimensions
const radius = visitor.body_radius
const axis = hall.nave_width / 2
const wall = axis + hall.aisle_width - radius
const halfBase = hall.column.plinth_side / 2
const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x))

// Sweep a visitor disc past square plinths. Short steps keep its centre
// outside the unexpanded base, so the nearest point supplies a slide normal.
// The two colonnades and adjacent rows are farther apart than a padded base.
export function slide(position: Point, dx: number, dz: number) {
  const steps = Math.ceil(Math.hypot(dx, dz) / (radius * .25))
  for (let i = 0; i < steps; i++) {
    position.x = clamp(position.x + dx / steps, -wall, wall)
    position.z = clamp(position.z + dz / steps, -hall.length + radius, -radius)

    const row = Math.round(-position.z / hall.bay)
    if (row < 1 || row >= hall.bays) continue
    const x = position.x - (position.x < 0 ? -axis : axis)
    const z = position.z + row * hall.bay
    const nx = x - clamp(x, -halfBase, halfBase)
    const nz = z - clamp(z, -halfBase, halfBase)
    const distance = Math.hypot(nx, nz)
    if (distance > 0 && distance < radius) {
      position.x += nx * (radius / distance - 1)
      position.z += nz * (radius / distance - 1)
    }
  }
}
