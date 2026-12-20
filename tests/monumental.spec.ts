import { expect, test } from '@playwright/test'
import dimensions from '../studio/dimensions.json' with { type: 'json' }
import { createNavigation } from '../apps/web/src/navigation'
import { planFromWeb, planToWeb, toWeb } from '../apps/web/src/monumental/frame'
import { createWalker } from '../apps/web/src/monumental/visitor'
import { createWorld, stations, type Box } from '../apps/web/src/monumental/world'
import { idle } from '../apps/web/src/simulation'

// The M0 greybox: the world is generated from studio/dimensions.json, and the
// visitor walks it with the page's own solver and walker.
const D = dimensions
const world = createWorld()
const { hall, approach, walk, visitor, site } = D
const nave = hall.nave_width / 2
const inner = nave + hall.aisle_width
const named = (name:string) => world.boxes.filter(b => b.name === name)
const close = (a:number, b:number, digits = 6) => expect(a).toBeCloseTo(b, digits)

test('stations mirror studio/alexandria/config.py', () => {
  const at = stations()
  const porchFront = -(hall.wall_thickness + hall.entrance.porch_depth)
  const stepsFoot = porchFront - 2.0 - Math.round(approach.podium_height / approach.step_rise) * approach.step_tread
  close(at.porchFront, porchFront)
  close(at.stepsFoot, stepsFoot)
  close(at.forecourtFar, stepsFoot - approach.forecourt.depth)
  close(at.walkFar, at.forecourtFar - walk.length)
  close(at.quay, at.walkFar - 40.0)
  close(at.ground, -approach.podium_height)
  // The values the studio sessions quote (about -239 for the quay).
  close(at.quay, -239.12, 9)
  close(at.porchFront, -16.4, 9)
})

test('the frame converts once: studio Z up, +Y down the nave, to web Y up, looking along -Z', () => {
  expect(toWeb(1, 2, 3)).toEqual([1, 3, -2])
  expect(planToWeb(4, 5)).toEqual({ x:4, z:-5 })
  expect(planFromWeb({ x:4, z:-5 })).toEqual({ x:4, y:5 })
  // The hall's far wall is far down -Z; the quay is behind the visitor at +Z.
  expect(toWeb(0, hall.length, 0)[2]).toBeLessThan(0)
  expect(toWeb(0, stations().quay, 0)[2]).toBeGreaterThan(0)
})

test('the hall is built to dimensions.json', () => {
  expect(hall.bays * hall.bay).toBeCloseTo(hall.length, 9)
  const ionic = world.columns.filter(c => c.order === 'ionic' && c.y > 0 && c.y < hall.length)
  expect(ionic).toHaveLength(2 * (hall.bays - 1))
  for (const c of ionic) {
    close(Math.abs(c.x), nave)
    close(c.y / hall.bay, Math.round(c.y / hall.bay))
    close(c.z, hall.floor_level)
  }
  // Entablature on the columns, clerestory above, ceiling at the clear height.
  for (const b of named('nave entablature')) {
    close(b.z0, hall.column.height)
    close(b.z1, hall.entablature.top)
  }
  close(Math.min(...named('ceiling beam').map(b => b.z0)), hall.ceiling.clear_height)
  // Thirty clerestory openings a side: the gaps between the piers, splayed
  // on the inner half of the wall.
  const cl = hall.clerestory
  for (const side of [-1, 1]) for (const [name, width] of [
    ['clerestory pier', cl.opening_width], ['clerestory reveal', cl.opening_width + 2 * cl.reveal_splay],
  ] as const) {
    const piers = named(name).filter(b => Math.sign(b.x0 + b.x1) === side).sort((a, b) => a.y0 - b.y0)
    const gaps = piers.slice(1).map((b, i) => [piers[i]!.y1, b.y0] as const)
    expect(gaps).toHaveLength(hall.bays)
    gaps.forEach(([y0, y1], k) => {
      close(y1 - y0, width)
      close((y0 + y1) / 2, (k + 0.5) * hall.bay)
    })
    for (const p of piers) { close(p.z0, cl.sill); close(p.z1, cl.head) }
    close(Math.max(...piers.map(p => Math.abs(p.x0) > Math.abs(p.x1) ? Math.abs(p.x0) : Math.abs(p.x1))) - Math.min(...piers.map(p => Math.min(Math.abs(p.x0), Math.abs(p.x1)))), cl.pier_depth / 2)
  }
  // Galleries at their levels along both aisle walls.
  for (const side of [-1, 1]) {
    const galleries = named('gallery').filter(b => Math.sign(b.x0 + b.x1) === side)
    expect(galleries.map(b => b.z1).sort((a, b) => a - b)).toEqual(hall.aisle.gallery_levels)
    for (const b of galleries) close(b.x1 - b.x0, hall.aisle.gallery_depth)
  }
  // Aisle walls: inner faces 8.5 m beyond the nave column axes.
  const walls = named('aisle wall')
  expect(walls.map(b => Math.min(Math.abs(b.x0), Math.abs(b.x1))).every(x => Math.abs(x - inner) < 1e-9)).toBe(true)
  // The great door and the far wall's opening.
  const door = named('entrance wall').map(b => Math.min(Math.abs(b.x0), Math.abs(b.x1)))
  expect(door.every(x => Math.abs(x - hall.entrance.door_width / 2) < 1e-9)).toBe(true)
  close(named('door head')[0]!.z0, hall.entrance.door_height)
  const far = named('far wall')
  close(Math.min(...far.map(b => b.y0)), hall.length)
  close(far.find(b => b.x0 === -hall.far_end.window_width / 2 && b.z0 === 0)!.z1, hall.far_end.window_sill)
  close(far.find(b => b.x0 === -hall.far_end.window_width / 2 && b.z0 > 0)!.z0, hall.far_end.window_head)
})

test('the approach is built to dimensions.json', () => {
  const at = stations()
  // Porch: eight colossal columns whose middle opening clears the door.
  const porch = world.columns.filter(c => c.y === at.porchFront).map(c => c.x).sort((a, b) => a - b)
  expect(porch).toHaveLength(approach.porch_columns)
  const middle = porch[approach.porch_columns / 2]! - porch[approach.porch_columns / 2 - 1]!
  expect(middle - hall.column.plinth_side).toBeGreaterThanOrEqual(hall.entrance.door_width)
  // Podium steps: 16 risers of 0.15 m up to the hall floor.
  const steps = named('podium step')
  expect(steps).toHaveLength(Math.round(approach.podium_height / approach.step_rise) - 1)
  close(Math.max(...steps.map(b => b.z1)), hall.floor_level - approach.step_rise)
  for (const b of steps) close(b.y1 - b.y0, approach.step_tread)
  // Forecourt 64 by 48.
  const court = named('forecourt paving')[0]!
  close(court.x1 - court.x0, approach.forecourt.width)
  close(court.y1 - court.y0, approach.forecourt.depth)
  // Walk: Doric columns 9.6 m apart across, on 3.6 m bays, over 126 m.
  const doric = world.columns.filter(c => c.order === 'doric')
  const ys = [...new Set(doric.map(c => c.y))].sort((a, b) => a - b)
  close(ys[ys.length - 1]! - ys[0]!, walk.length)
  close(ys[1]! - ys[0]!, walk.bay)
  expect([...new Set(doric.map(c => c.x))].sort((a, b) => a - b)).toEqual([-walk.width / 2, walk.width / 2])
  for (const b of named('walk entablature')) close(b.z0, at.ground + walk.column.height)
})

test('a visitor walks from the quay to the far wall of the hall through the solver', () => {
  const start = world.stations.find(s => s.id === 'quay')!
  const nav = createNavigation({ footprints:world.footprints, inside:world.inside, home:planToWeb(start.x, start.y) })
  const walker = createWalker(nav, visitor.walk_speed, { ...planToWeb(start.x, start.y), yaw:0, pitch:0 })
  const forward = { ...idle, forward:1 }
  const dt = 1 / 30
  let time = 0, walked = 0, distance = 0, highest = -Infinity, steepest = 0
  let previous = { ...planFromWeb(walker.pose), z:world.floorAt(start.x, start.y) }
  const floors:number[] = [previous.z]
  // Hold forward down the axis until the far wall stops the body.
  for (let still = 0; still < 30 && time < 600; time += dt) {
    const moved = walker.advance(forward, dt)
    distance += moved
    if (moved > 1e-9) walked = time + dt
    still = moved < 1e-9 ? still + 1 : 0
    const p = planFromWeb(walker.pose)
    const z = world.floorAt(p.x, p.y)
    if (p.y - previous.y > 1e-6) steepest = Math.max(steepest, (z - previous.z) / (p.y - previous.y))
    highest = Math.max(highest, z)
    if (Math.abs(z - floors[floors.length - 1]!) > 1e-9) floors.push(z)
    previous = { ...p, z }
  }
  const end = planFromWeb(walker.pose)
  // Stopped by the far wall, one body radius from its face, on the axis.
  close(end.y, hall.length - visitor.body_radius, 3)
  close(end.x, start.x, 6)
  close(distance, end.y - start.y, 3)
  // At 1.25 m/s the walk takes more than five minutes; the jump control exists for that.
  expect(walked).toBeGreaterThan(distance / visitor.walk_speed)
  expect(walked).toBeLessThan(distance / visitor.walk_speed + .5)
  expect(walked).toBeGreaterThan(300)
  // Quay, the stair up to the walk, then the podium steps up to the hall floor.
  close(floors[0]!, site.quay_level)
  expect(floors).toContain(-approach.podium_height)
  close(floors[floors.length - 1]!, hall.floor_level)
  close(highest, hall.floor_level)
  expect(floors.every((z, i) => i === 0 || z >= floors[i - 1]! - 1e-9)).toBe(true)
  // The stairs are ramps through their nosings, never steeper than one step.
  expect(steepest).toBeLessThanOrEqual(approach.step_rise / approach.step_tread + 1e-9)
})

test('the footprints that draw the architecture also stop the visitor', () => {
  const nav = createNavigation({ footprints:world.footprints, inside:world.inside, home:{ x:0, z:0 } })
  const r = visitor.body_radius
  // Walk straight at a nave column, an aisle wall, a walk column and the quay edge.
  const tries:[string, number, number, number, number, (p:{x:number,y:number}) => boolean][] = [
    ['nave column', nave, 40, 0, 1, p => p.y <= 5.4 * 8 - hall.column.plinth_side / 2 - r + 1e-6],
    ['aisle wall', 12, 50, 1, 0, p => p.x <= inner - r + 1e-6],
    ['walk column', walk.width / 2, stations().walkFar + 20, 0, 1, p => p.y <= stations().walkFar + 21.6 - walk.column.lower_diameter / 2 - r + 1e-6],
    ['quay edge', 0, stations().quay + 3, 0, -1, p => p.y >= stations().quay + 0.6 + r - 1e-6],
  ]
  for (const [what, x, y, dx, dy, ok] of tries) {
    let p = planToWeb(x, y)
    for (let i = 0; i < 400; i++) p = { ...nav.move(p, dx * .05, -dy * .05) }
    expect(ok(planFromWeb(p)), what).toBe(true)
  }
  // Every solid box became a footprint, in the web frame.
  const solids = world.boxes.filter((b:Box) => b.solid)
  expect(world.footprints.length).toBe(solids.length + world.columns.length)
})
