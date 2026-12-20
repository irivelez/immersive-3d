// The whole route as data: harbour quay, the stair up from the quay, the
// colonnaded walk, the forecourt, the podium steps, the porch and the great
// hall. Every shared number comes from studio/dimensions.json, the file the
// Blender modules read. Everything here is in the studio frame (Z up, +Y down
// the nave, see frame.ts) and is plain data, so Node tests can walk it.
//
// The same solid boxes and column positions generate the meshes in scene.ts
// and the collision footprints below, so the walk and the picture cannot
// disagree. Numbers that are not in dimensions.json are greybox decisions,
// named in GREYBOX below and listed in docs/production/m0/README.md.
import dimensions from '../../../../studio/dimensions.json' with { type: 'json' }
import type { Footprint } from '../layout'

export type Dimensions = typeof dimensions
export const D:Dimensions = dimensions

// Two constants that live in config.py, not dimensions.json.
const CONFIG = {
  landing: 2.0,     // top of the podium steps to the porch column axis
  quayDepth: 40.0,  // quay edge to the north end of the walk
}

// Mirrors studio/alexandria/config.py stations(): the Y coordinates of the
// places along the approach, derived from D. Keep the two in step.
export function stations(d:Dimensions = D) {
  const { hall, approach, walk } = d
  const porchFront = -(hall.wall_thickness + hall.entrance.porch_depth)
  const risers = Math.round(approach.podium_height / approach.step_rise)
  const stepsFoot = porchFront - CONFIG.landing - risers * approach.step_tread
  const forecourtFar = stepsFoot - approach.forecourt.depth
  const walkFar = forecourtFar - walk.length
  return {
    porchFront, stepsFoot, forecourtFar, walkFar,
    quay: walkFar - CONFIG.quayDepth, ground: -approach.podium_height,
  }
}

// Greybox decisions where neither dimensions.json nor the studio stubs give a
// number. Each is a stand-in for a module another session is building.
export const GREYBOX = {
  stoaDepth: 6.0,        // column axis to the back wall of each walk stoa (as the approach stub's paving)
  backWall: 0.8,         // walk stoa back walls
  courtWall: 1.2,        // forecourt enclosure walls
  courtWallHeight: 8.0,
  cheek: 1.2,            // solid cheeks beside both stairs and along the podium
  parapet: 1.0,          // cheek height above the upper floor
  quayHalf: 48.0,        // the walkable quay runs 96 m along the harbour
  kerb: 0.45,            // mooring kerb along the quay edge
  galleryParapet: 1.0,
}

export type Tone = 'stone' | 'paving' | 'ground' | 'quay' | 'sea' | 'timber' | 'dark' | 'lattice' | 'city'
export type Box = {
  name:string, tone:Tone, solid:boolean
  x0:number, x1:number, y0:number, y1:number, z0:number, z1:number
}
export type Order = 'ionic' | 'doric'
export type Column = { order:Order, x:number, y:number, z:number }
export type Figure = { x:number, y:number, z:number, where:string }
export type StationId = 'quay' | 'walk' | 'forecourt' | 'threshold' | 'mid-hall'
export type Station = { id:StationId, label:string, x:number, y:number, yaw:number, pitch:number }
export type Niche = { side:number, x:number, y0:number, y1:number, z0:number, z1:number }

const { atan2, hypot, max, min, abs, round, PI } = Math
const rad = (degrees:number) => degrees * PI / 180
const clamp = (v:number, lo:number, hi:number) => max(lo, min(hi, v))

export function createWorld(d:Dimensions = D) {
  const { hall, approach, walk, site, visitor } = d
  const at = stations(d)
  const G = GREYBOX
  const t = hall.wall_thickness
  const nave = hall.nave_width / 2                 // x of the nave column axes
  const inner = nave + hall.aisle_width             // inner face of the aisle walls
  const outer = inner + t                           // outer face of the hall
  const length = hall.length
  const floor = hall.floor_level
  const roofTop = hall.ceiling.clear_height + hall.ceiling.beam_depth
  const ground = at.ground
  const quayZ = site.quay_level
  const podiumFront = at.porchFront - CONFIG.landing
  const rise = approach.step_rise, tread = approach.step_tread
  // The quay stair climbs from the quay to the walk on the podium's treads,
  // with no riser taller than the podium's; its top edge is the walk's north
  // end (harbour brief).
  const quayRisers = Math.ceil((ground - quayZ) / rise - 1e-9)
  const quayRise = (ground - quayZ) / quayRisers
  const quayRun = quayRisers * tread
  const stairHalf = walk.width / 2 + G.stoaDepth
  const walkWallOuter = stairHalf + G.backWall
  // The podium reaches past the porch's corner plinths.
  const podiumHalf = outer + hall.column.plinth_side / 2 + 0.025
  const halfCourt = approach.forecourt.width / 2

  const boxes:Box[] = []
  // Corners may come in either order; a box with no volume is skipped.
  const add = (name:string, tone:Tone, x0:number, x1:number, y0:number, y1:number, z0:number, z1:number, solid=false) => {
    if (z1 - z0 <= 1e-9 || abs(x1 - x0) <= 1e-9 || abs(y1 - y0) <= 1e-9) return
    boxes.push({ name, tone, solid, x0:min(x0,x1), x1:max(x0,x1), y0:min(y0,y1), y1:max(y0,y1), z0, z1 })
  }
  const pair = (name:string, tone:Tone, a:number, b:number, y0:number, y1:number, z0:number, z1:number, solid=false) => {
    add(name, tone, -b, -a, y0, y1, z0, z1, solid)
    add(name, tone, a, b, y0, y1, z0, z1, solid)
  }
  const columns:Column[] = []

  // Harbour: the sea, the quay with its kerb, and the broad stair up to the walk.
  add('sea', 'sea', -3000, 3000, at.quay - 3000, at.quay, site.sea_level - 1, site.sea_level)
  add('quay', 'quay', -G.quayHalf - 1, G.quayHalf + 1, at.quay, at.walkFar, site.sea_level - 1, quayZ)
  add('kerb', 'stone', -G.quayHalf - 1, G.quayHalf + 1, at.quay, at.quay + 0.6, quayZ, quayZ + G.kerb, true)
  pair('quay end', 'stone', G.quayHalf, G.quayHalf + 1, at.quay, at.walkFar, quayZ, quayZ + G.parapet, true)
  pair('terrace face', 'stone', stairHalf + G.cheek, G.quayHalf + 1, at.walkFar, at.walkFar + 1, quayZ, ground + G.parapet, true)
  pair('quay stair cheek', 'stone', stairHalf, stairHalf + G.cheek, at.walkFar - quayRun, at.walkFar + 1, quayZ, ground + G.parapet, true)
  for (let i = 0; i < quayRisers; i++) {
    const y1 = at.walkFar - i * tread
    add('quay step', 'paving', -stairHalf, stairHalf, y1 - tread, y1, quayZ - 0.3, ground - (i + 1) * quayRise)
  }
  // The city's ground at the level of the walk; its north face is the terrace.
  // It stops at the paved walk and forecourt, so no two floors share a plane
  // (two coplanar floors flicker and hide the paving joints at a distance).
  const earth = (x0:number, x1:number, y0:number, y1:number) => add('ground', 'ground', x0, x1, y0, y1, quayZ - 0.5, ground)
  for (const side of [-1, 1]) {
    earth(side * halfCourt, side * 900, at.walkFar, 900)
    earth(side * stairHalf, side * halfCourt, at.walkFar, at.forecourtFar)
  }
  earth(-halfCourt, halfCourt, at.stepsFoot, 900)

  // The colonnaded walk: two Doric stoas with an open middle.
  const walkBays = round(walk.length / walk.bay)
  const doricTop = ground + walk.column.height
  const walkEnt = walk.entablature.architrave + walk.entablature.frieze + walk.entablature.cornice
  add('walk paving', 'paving', -stairHalf, stairHalf, at.walkFar, at.forecourtFar, ground - 0.3, ground)
  for (const side of [-1, 1]) {
    const x = side * walk.width / 2
    for (let k = 0; k <= walkBays; k++) columns.push({ order:'doric', x, y:at.walkFar + k * walk.bay, z:ground })
    const half = walk.column.upper_diameter * 0.6
    add('walk entablature', 'stone', x - half, x + half, at.walkFar - 0.8, at.forecourtFar, doricTop, doricTop + walkEnt)
    const near = side * (walk.width / 2 + half), far = side * walkWallOuter
    add('stoa ceiling', 'timber', near, far, at.walkFar - 0.8, at.forecourtFar, ground + walk.ceiling_height, ground + walk.ceiling_height + 0.3)
    add('stoa roof', 'stone', side * (walk.width / 2 - half), far, at.walkFar - 0.8, at.forecourtFar, doricTop + walkEnt, doricTop + walkEnt + 0.5)
  }
  pair('stoa back wall', 'stone', stairHalf, walkWallOuter, at.walkFar, at.forecourtFar, ground, doricTop + walkEnt, true)
  // A few doors in the back walls, for a human measure.
  for (let k = 1; k < 6; k++) {
    const y = at.walkFar + k * walk.length / 6
    pair('stoa door', 'dark', stairHalf - 0.02, stairHalf, y - 1.2, y + 1.2, ground, ground + 4.2)
  }

  // The forecourt, walled on three sides.
  add('forecourt paving', 'paving', -halfCourt, halfCourt, at.forecourtFar, at.stepsFoot, ground - 0.3, ground)
  const courtTop = ground + G.courtWallHeight
  pair('forecourt wall', 'stone', walkWallOuter, halfCourt + G.courtWall, at.forecourtFar - G.courtWall, at.forecourtFar, ground, courtTop, true)
  pair('forecourt wall', 'stone', halfCourt, halfCourt + G.courtWall, at.forecourtFar - G.courtWall, at.stepsFoot + G.courtWall, ground, courtTop, true)
  pair('forecourt wall', 'stone', podiumHalf + G.cheek, halfCourt + G.courtWall, at.stepsFoot, at.stepsFoot + G.courtWall, ground, courtTop, true)

  // Podium, steps and the colossal porch.
  const risers = round(approach.podium_height / rise)
  add('podium', 'stone', -podiumHalf, podiumHalf, podiumFront, -t, ground, floor)
  for (let i = 0; i < risers; i++) {
    const y1 = podiumFront - i * tread
    add('podium step', 'stone', -podiumHalf, podiumHalf, y1 - tread, y1, ground, floor - (i + 1) * rise)
  }
  pair('podium cheek', 'stone', podiumHalf, podiumHalf + G.cheek, at.stepsFoot, 0, ground, floor + G.parapet, true)
  pair('podium return', 'stone', outer, podiumHalf, -t, 0, ground, floor + G.parapet, true)
  // Eight columns with a middle bay twice the others, so the middle opening
  // clears the 6.2 m door between the plinths (the approach brief's rule).
  const porchCount = approach.porch_columns
  const porchBay = 2 * outer / porchCount
  for (let k = 0; k < porchCount; k++) {
    const half = porchCount / 2
    const x = k < half ? -outer + k * porchBay : outer - (porchCount - 1 - k) * porchBay
    columns.push({ order:'ionic', x, y:at.porchFront, z:floor })
  }
  const ent = hall.entablature
  const entHalf = hall.column.upper_diameter * 0.55
  add('porch entablature', 'stone', -outer - 1, outer + 1, at.porchFront - entHalf, at.porchFront + entHalf, hall.column.height, ent.top)
  add('porch ceiling', 'stone', -outer - 1, outer + 1, at.porchFront - entHalf, -t, ent.top - 0.6, ent.top + 0.8)
  // A low pediment, stepped so it needs no sloped geometry.
  const pitch = Math.tan(rad(13))
  for (let k = 0; k < 6; k++) {
    const w = (outer + 1) * (1 - k / 6)
    const h = (outer + 1) * pitch / 6
    add('pediment', 'stone', -w, w, at.porchFront - entHalf, -t, ent.top + 0.8 + k * h, ent.top + 0.8 + (k + 1) * h)
  }

  // The great hall.
  add('hall floor', 'paving', -outer, outer, -t, length + t, floor - 0.6, floor)
  pair('aisle wall', 'stone', inner, outer, -t, length + t, floor, hall.aisle.clear_height + 2.0, true)
  const door = hall.entrance
  pair('entrance wall', 'stone', door.door_width / 2, outer, -t, 0, floor, roofTop, true)
  add('door head', 'stone', -door.door_width / 2, door.door_width / 2, -t, 0, door.door_height, roofTop)
  const far = hall.far_end
  const win = far.window_width / 2
  pair('far wall', 'stone', win, outer, length, length + t, floor, roofTop, true)
  add('far wall', 'stone', -win, win, length, length + t, floor, far.window_sill, true)
  add('far wall', 'stone', -win, win, length, length + t, far.window_head, roofTop)
  // The bronze lattice of the great opening.
  for (let k = -2; k <= 2; k++) add('lattice', 'lattice', k * win / 2.5 - 0.12, k * win / 2.5 + 0.12, length + t / 2 - 0.1, length + t / 2 + 0.1, far.window_sill, far.window_head)
  for (let z = far.window_sill + 1.5; z < far.window_head; z += 1.5) add('lattice', 'lattice', -win, win, length + t / 2 - 0.1, length + t / 2 + 0.1, z - 0.1, z + 0.1)

  // Nave colonnades on the bay lines, antae at both ends.
  for (const side of [-1, 1]) {
    const x = side * nave
    for (let k = 1; k < hall.bays; k++) columns.push({ order:'ionic', x, y:k * hall.bay, z:floor })
    add('anta', 'stone', x - 1, x + 1, 0, 1, floor, hall.column.height, true)
    add('anta', 'stone', x - 1, x + 1, length - 1, length, floor, hall.column.height, true)
    add('nave entablature', 'stone', x - entHalf, x + entHalf, 0, length, hall.column.height, ent.top)
    // Clerestory: one opening per bay, centred between the columns.
    const cl = hall.clerestory
    const x0 = x - cl.pier_depth / 2, x1 = x + cl.pier_depth / 2
    add('clerestory', 'stone', x0, x1, 0, length, ent.top, cl.sill)
    add('clerestory', 'stone', x0, x1, -t, length + t, cl.head, roofTop)
    // The outer half of each pier holds the opening's width; the inner half
    // is cut back by the reveal splay, a stepped stand-in for the slope.
    const mid = x, inward = side > 0 ? x0 : x1, outward = side > 0 ? x1 : x0
    for (const [name, a, b, open] of [
      ['clerestory pier', mid, outward, cl.opening_width],
      ['clerestory reveal', inward, mid, cl.opening_width + 2 * cl.reveal_splay],
    ] as const) for (let k = 0; k <= hall.bays; k++) {
      const y0 = k === 0 ? 0 : (k - 0.5) * hall.bay + open / 2
      const y1 = k === hall.bays ? length : (k + 0.5) * hall.bay - open / 2
      add(name, 'stone', a, b, y0, y1, cl.sill, cl.head)
    }
    // Aisle roof from the clerestory wall to the outer wall.
    add('aisle roof', 'timber', side * (nave - cl.pier_depth / 2), side * outer, 0, length, hall.aisle.clear_height, hall.aisle.clear_height + 0.6)
    add('aisle roof', 'stone', side * (nave + cl.pier_depth / 2), side * outer, -t, length + t, hall.aisle.clear_height + 2.0, hall.aisle.clear_height + 2.6)
    // Galleries with a parapet, at both levels.
    for (const level of hall.aisle.gallery_levels) {
      const edge = side * (inner - hall.aisle.gallery_depth)
      add('gallery', 'timber', edge, side * inner, 0, length, level - 0.3, level)
      add('gallery parapet', 'timber', edge - 0.1, edge + 0.1, 0, length, level, level + G.galleryParapet)
    }
  }
  // Coffered cedar ceiling at the clear height, as the shell stub lays it out.
  const halfPier = hall.clerestory.pier_depth / 2
  add('ceiling', 'timber', -nave - halfPier, nave + halfPier, -t, length + t, roofTop, roofTop + 0.4)
  const coffers = round(length / hall.ceiling.coffer_module)
  for (let i = 0; i <= coffers; i++) {
    const y = i * length / coffers
    add('ceiling beam', 'timber', -nave + halfPier, nave - halfPier, y - 0.35, y + 0.35, hall.ceiling.clear_height, roofTop)
  }
  for (let k = -2; k <= 2; k++) {
    const x = k * hall.ceiling.coffer_module
    add('ceiling beam', 'timber', x - 0.3, x + 0.3, 0, length, hall.ceiling.clear_height + 0.45, roofTop)
  }

  // Roll cupboards: config.py niches(), one per bay, tier and storey.
  const niches:Niche[] = []
  const nicheSpec = hall.aisle.niche
  const storeys = [floor, ...hall.aisle.gallery_levels]
  for (const side of [-1, 1]) for (let bay = 0; bay < hall.bays; bay++) {
    const centre = (bay + 0.5) * hall.bay
    for (const level of storeys) for (let tier = 0; tier < 2; tier++) {
      const z0 = level + nicheSpec.first_sill + tier * nicheSpec.tier_height
      niches.push({ side, x:side * inner, y0:centre - nicheSpec.bay_width / 2, y1:centre + nicheSpec.bay_width / 2, z0, z1:z0 + nicheSpec.tier_height })
    }
  }

  // The city as plain masses, so the hall rises out of streets and not out
  // of a plain: warehouses facing the quay, blocks beside the walk and around
  // the precinct. Our invention (the harbour session builds the real city).
  // Unreachable, so never solid. Heights 6 to 15 m from a fixed hash.
  const hash = (i:number, j:number) => {
    const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453
    return v - Math.floor(v)
  }
  const block = (x0:number, x1:number, y0:number, y1:number, i:number, j:number) => {
    const h = 6 + 9 * hash(i, j)
    add('city', 'city', x0, x1, y0, y1, ground, ground + h)
  }
  const precinct = { x:halfCourt + G.courtWall + 10, y0:at.forecourtFar - G.courtWall, y1:length + t + 24 }
  for (let i = 0; i < 6; i++) for (const side of [-1, 1]) {
    const x0 = stairHalf + G.cheek + 6 + i * 24
    block(side * x0, side * (x0 + 18), at.walkFar + 1.5, at.walkFar + 19, i, side)
  }
  for (let j = 0; ; j++) {
    const y0 = at.walkFar + 25 + j * 22
    if (y0 + 16 > length + t + 110) break
    for (let i = 0; i < 6; i++) for (const side of [-1, 1]) {
      const x0 = walkWallOuter + 5 + i * 26
      const y1 = y0 + 16
      // Leave the precinct of the forecourt and hall open.
      if (y1 > precinct.y0 && y0 < precinct.y1 && x0 < precinct.x) continue
      block(side * x0, side * (x0 + 20), y0, y1, i + 10 * j, side * 7)
    }
  }

  // Walking surfaces. The solver is flat; the eye follows these heights. Each
  // flight is a ramp through its step nosings, and solid cheeks stop anyone
  // walking off a raised floor sideways.
  function floorAt(x:number, y:number) {
    if (y >= podiumFront) return floor
    if (y >= at.stepsFoot) return clamp(floor + (y - podiumFront) * rise / tread, ground, floor)
    if (y >= at.walkFar) return ground
    if (abs(x) <= stairHalf) return clamp(ground + (y - at.walkFar) * quayRise / tread, quayZ, ground)
    return quayZ
  }

  // Footprints for navigation.ts, in the web frame (x, z = -y).
  const footprints:Footprint[] = []
  for (const b of boxes) if (b.solid) footprints.push({
    kind:b.name, x:(b.x0 + b.x1) / 2, z:-(b.y0 + b.y1) / 2, width:b.x1 - b.x0, depth:b.y1 - b.y0, angle:0, rim:0,
  })
  for (const c of columns) footprints.push(c.order === 'ionic'
    ? { kind:'ionic', x:c.x, z:-c.y, width:hall.column.plinth_side, depth:hall.column.plinth_side, angle:0, rim:0 }
    : { kind:'doric', x:c.x, z:-c.y, width:0, depth:0, angle:0, rim:walk.column.lower_diameter / 2 })

  // Places to stand. Yaw 0 looks down the route; positive turns right.
  const look = (id:StationId, label:string, x:number, y:number, tx:number, ty:number, tz:number):Station => {
    const eye = floorAt(x, y) + visitor.eye_height
    return { id, label, x, y, yaw:atan2(tx - x, ty - y), pitch:atan2(tz - eye, hypot(tx - x, ty - y)) }
  }
  const midHall = length / 2
  const list:Station[] = [
    look('quay', 'Quay', 0, at.quay + 6, 0, 0, door.door_height / 2),
    look('walk', 'Walk', 1.2, at.walkFar + 9, 0, at.forecourtFar, ground + walk.column.height / 2),
    look('forecourt', 'Forecourt', -14, at.forecourtFar + 7, 0, -t, door.door_height),
    look('threshold', 'Threshold', 0.6, -t / 2, 0, midHall, door.door_height * 0.6),
    look('mid-hall', 'Mid-hall', 0, midHall, 0, length, hall.column.height * 0.45),
  ]

  // Flat 1.68 m figures for scale: down the nave, on the galleries, in the
  // forecourt, and a few along the way.
  const figures:Figure[] = []
  const person = (x:number, y:number, where:string, z = floorAt(x, y)) => figures.push({ x, y, z, where })
  for (let k = 0; k < 7; k++) person(k % 2 ? 3.2 : -2.6, hall.bay * (3 + 4 * k) + 1.3, 'nave')
  for (const [x, y] of [[-12.5, 30], [12, 52], [-11, 96], [12.8, 128]] as const) person(x, y, 'aisle')
  // Gallery figures stand at the parapet, where the nave floor can see them.
  hall.aisle.gallery_levels.forEach((level, i) => {
    for (let k = 0; k < 4; k++) {
      const side = (k + i) % 2 ? 1 : -1
      person(side * (inner - hall.aisle.gallery_depth + 0.45), 18 + 36 * k + 9 * i, 'gallery', level)
    }
  })
  for (const [x, y] of [[-8, 20], [6, 31], [18, 12], [-22, 38], [2, 44]] as const) person(x, at.forecourtFar + y, 'forecourt')
  person(-6.6, at.porchFront + 1.8, 'porch')
  person(4, podiumFront - 3 * tread, 'steps')
  for (const [x, y] of [[-3, 30], [2.5, 70], [-1.5, 108]] as const) person(x, at.walkFar + y, 'walk')
  for (const [x, y] of [[-7, 14], [9, 21], [-16, 29]] as const) person(x, at.quay + y, 'quay')

  // The sun along the route: arrival on the quay, walk, forecourt, then the
  // hall sun from the top of the podium inwards. Blend across each stair or
  // threshold so walking never pops the light.
  const S = d.sun
  const keys:[number, { elevation:number, azimuth:number }][] = [
    [at.walkFar - quayRun, S.arrival], [at.walkFar + 4, S.walk],
    [at.forecourtFar - 4, S.walk], [at.forecourtFar + 4, S.forecourt],
    [at.stepsFoot, S.forecourt], [podiumFront, S.hall],
  ]
  function sunAt(y:number) {
    let a = keys[0]![1], b = a, f = 0
    if (y >= keys[keys.length - 1]![0]) a = b = keys[keys.length - 1]![1]
    else for (let i = 1; i < keys.length; i++) {
      const [y1, s1] = keys[i]!, [y0, s0] = keys[i - 1]!
      if (y < y1) {
        a = s0; b = s1; f = y <= y0 ? 0 : (y - y0) / (y1 - y0)
        break
      }
    }
    const elevation = a.elevation + (b.elevation - a.elevation) * f
    const azimuth = a.azimuth + (b.azimuth - a.azimuth) * f
    // Hall-local azimuth: clockwise from +Y, the way the visitor walks.
    return { elevation:rad(elevation), azimuth:rad(azimuth - site.hall_axis_azimuth) }
  }

  // A generous region for the solver; the solids above are the real bounds.
  const bounds = { x0:-G.quayHalf - 2, x1:G.quayHalf + 2, y0:at.quay - 1, y1:length + t + 1 }
  const inside = (p:{ x:number, z:number }) => p.x >= bounds.x0 && p.x <= bounds.x1 && -p.z >= bounds.y0 && -p.z <= bounds.y1

  return {
    d, at, boxes, columns, niches, figures, footprints, stations:list, floorAt, sunAt, inside, bounds,
    measures:{ t, nave, inner, outer, length, roofTop, ground, quayZ, podiumFront, podiumHalf, porchBay, quayRisers, quayRise, quayRun, stairHalf, walkBays },
  }
}

export type World = ReturnType<typeof createWorld>
