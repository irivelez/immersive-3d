// The points of the tour, read from the same file the studio renders them from
// (studio/shots/tour.json), so the page and the panoramas cannot disagree. A build may
// carry panoramas for only some of them; route() links those in order.
//
// Hall frame (studio/README.md): metres, Z up, +Y down the nave, +X the visitor's right.
// A yaw is measured in the ground plane from +Y towards +X (turning right is positive);
// a pitch is up from the horizon. Each panorama looks along its camera's look_at in its
// middle column, so a world yaw w shows in that panorama at local yaw w - yaw0.
import raw from '../../../../studio/shots/tour.json?raw'

export const EYE = 1.6

type Vec3 = [number, number, number]

interface ShotEntry {
  title:string
  label?:string
  camera:{ projection?:string, pos:Vec3, look_at:Vec3 }
  view?:{ look_at?:Vec3 }
}

export interface Hotspot {
  target:number
  /** Where the marker sits, in the panorama's own frame: yaw (rad, right positive), pitch (rad). */
  yaw:number
  pitch:number
  /** Distance to the marker in metres, which sets its size. */
  distance:number
  /** True when the marker lies on a floor below the eye, so it is drawn flat. */
  floor:boolean
  /** World yaw of the move, which the view turns towards while it travels. */
  heading:number
}

interface Place {
  id:string
  title:string
  label:string
  eye:Vec3
  /** World yaw of the panorama's middle column. */
  yaw0:number
  /** Where the page first looks when the tour opens here, in the panorama's frame. */
  start:{ yaw:number, pitch:number }
}

export interface Point extends Place {
  /** Place on the route, from 0. */
  index:number
  hotspots:Hotspot[]
}

const yawOf = (dx:number, dy:number) => Math.atan2(dx, dy)
const wrap = (a:number) => Math.atan2(Math.sin(a), Math.cos(a))

function direction(from:Vec3, to:Vec3) {
  const dx = to[0] - from[0], dy = to[1] - from[1], dz = to[2] - from[2]
  const ground = Math.hypot(dx, dy)
  return { yaw:yawOf(dx, dy), pitch:Math.atan2(dz, ground), ground, distance:Math.hypot(ground, dz) }
}

/** The marker of a move from one eye to another: on the visitor's own floor towards the
 *  target when the floors are about level (never further than `reach`, so it is near enough
 *  to click, and only 6 m when a step or a few stairs lie between, so it stays on this side
 *  of them), at the target's floor when that lies well below, at its eye when above. */
function hotspot(from:Point, to:Point, reach = 11):Hotspot {
  const floorFrom = from.eye[2] - EYE, floorTo = to.eye[2] - EYE
  const whole = direction(from.eye, to.eye)
  let anchor:Vec3
  let floor = true
  if (Math.abs(floorTo - floorFrom) < 3) {
    const near = Math.abs(floorTo - floorFrom) > 0.3 ? Math.min(reach, 6) : reach
    const t = Math.min(1, near / Math.max(whole.ground, 1e-6))
    anchor = [from.eye[0] + (to.eye[0] - from.eye[0]) * t, from.eye[1] + (to.eye[1] - from.eye[1]) * t,
      t < 1 ? floorFrom : floorTo]
  } else if (floorTo < floorFrom) {
    anchor = [to.eye[0], to.eye[1], floorTo]
  } else {
    anchor = [...to.eye]
    floor = false
  }
  const at = direction(from.eye, anchor)
  return { target:to.index, yaw:wrap(at.yaw - from.yaw0), pitch:at.pitch, distance:at.distance, floor,
    heading:whole.yaw }
}

function parse(text:string):Place[] {
  const shots = JSON.parse(text) as Record<string, ShotEntry | string>
  const places:Place[] = []
  for (const [id, entry] of Object.entries(shots)) {
    if (id.startsWith('_') || typeof entry === 'string' || entry.camera.projection !== 'equirect') continue
    const { pos, look_at } = entry.camera
    const yaw0 = yawOf(look_at[0] - pos[0], look_at[1] - pos[1])
    const look = direction(pos, entry.view?.look_at ?? [look_at[0], look_at[1], pos[2]])
    places.push({ id, title:entry.title, label:entry.label ?? entry.title, eye:pos, yaw0,
      start:{ yaw:wrap(look.yaw - yaw0), pitch:look.pitch } })
  }
  return places
}

const PLACES = parse(raw)

/** Every point the studio renders, in route order. */
export const IDS = PLACES.map(p => p.id)

/** The route through the points in `ids` (all of them when it is left out), in order, each
 *  with rings to the next and the previous. */
export function route(ids?:ReadonlySet<string>):Point[] {
  const points:Point[] = PLACES.filter(p => !ids || ids.has(p.id)).map((p, index) => ({ ...p, index, hotspots:[] }))
  for (const point of points) {
    const before = points[point.index - 1], after = points[point.index + 1]
    if (after) point.hotspots.push(hotspot(point, after))
    if (before) point.hotspots.push(hotspot(point, before))
  }
  return points
}

/** Panorama widths on disk: POINT-512.jpg, POINT-2048.jpg, POINT-4096.jpg. */
export const LEVELS = [512, 2048, 4096] as const
export type Level = typeof LEVELS[number]

export const imageUrl = (point:Point, level:Level) => `panos/${point.id}-${level}.jpg`
