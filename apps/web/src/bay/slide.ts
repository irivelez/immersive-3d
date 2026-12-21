import dimensions from '../../../../studio/dimensions.json' with { type: 'json' }
import type { Point } from '../world'

const { hall, visitor } = dimensions
const radius = visitor.body_radius
const axis = hall.nave_width / 2
const wall = axis + hall.aisle_width - radius
const halfBase = hall.column.plinth_side / 2
const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x))

export type Footprint = { minX: number, maxX: number, minZ: number, maxZ: number }

function avoid(position: Point, x0: number, x1: number, z0: number, z1: number) {
  if (position.x < x0 - radius || position.x > x1 + radius ||
      position.z < z0 - radius || position.z > z1 + radius) return
  const nx = position.x - clamp(position.x, x0, x1)
  const nz = position.z - clamp(position.z, z0, z1)
  const distance = Math.hypot(nx, nz)
  if (distance > 0 && distance < radius) {
    position.x += nx * (radius / distance - 1)
    position.z += nz * (radius / distance - 1)
  }
}

// Sweep a visitor disc in short steps so its centre stays outside each
// unexpanded footprint. The nearest point then supplies a slide normal.
export function slide(position: Point, dx: number, dz: number, obstacles: readonly Footprint[] = []) {
  const steps = Math.ceil(Math.hypot(dx, dz) / (radius * .25))
  for (let i = 0; i < steps; i++) {
    position.x = clamp(position.x + dx / steps, -wall, wall)
    position.z = clamp(position.z + dz / steps, -hall.length + radius, -radius)
    for (const b of obstacles) avoid(position, b.minX, b.maxX, b.minZ, b.maxZ)
    const row = Math.round(-position.z / hall.bay)
    if (row < 1 || row >= hall.bays) continue
    const x = position.x < 0 ? -axis : axis
    const z = -row * hall.bay
    avoid(position, x - halfBase, x + halfBase, z - halfBase, z + halfBase)
  }
}
