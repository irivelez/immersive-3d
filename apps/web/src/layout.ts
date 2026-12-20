import { hall, type Point } from './world'

// Plan shared by the visible joinery, occupants and the walking surface.
// Rotations are in Three's local +Y convention. Units are metres.
export const stations: readonly [number, number, number][] = [
  [-2.80, -6.52, 1.69], [3.15, -8.45, -1.25], [-2.92, -12.97, 1.16],
  [3.22, -19.08, -1.88], [-2.85, -17.20, 1.51], [-2.67, -23.50, 1.31],
]
export const observer: Point = { x: 2.32, z: -17.35 }
export const observerAngle = 1.92
export const ladderZ = [-5, -16.6, -24.5]
export const columns: Point[] = Array.from({length: 7}, (_, i) => ({x: -4.42, z: -2.6 - 4*i}))
columns.push({ x: 3.65, z: -26.6 })
export const baseSize = 1.17
export const barrierZ = -27.91
export const barrierDepth = .18

// Solids before adding the visitor's radius. Width and depth describe the
// rectangular core. A zero-size core with a rim is a post or a circular table.
export type Footprint = Point & {
  kind: string
  width: number
  depth: number
  angle: number
  rim: number
}
export const footprints: Footprint[] = []
function block(kind:string, x:number, z:number, width:number, depth:number, angle=0, rim=0) {
  footprints.push({kind, x, z, width, depth, angle, rim})
}

block('garden', 0, barrierZ, 11, barrierDepth)
block('sea', -5, -14.8, .394, 26.4)
block('wall', 5.34, -14.8, .44, 26.4)
block('back', 0, 3.92, 10.3, .16)
for (const side of [-1, 1]) {
  block('vestibule', side*3.62, 1.4, 3, 6.2)
  block('jamb', side*2.12, -1.61, .22, .51)
  block('trim', side*1.995, -1.56, .035, .06)
  block('leaf', side*.82, 3.70, 1.635, .28)
  block('boss', side*.82, 3.54, .46, .16)
  block('handle', side*.16, 3.52, .20, .31)
}
block('rail', -1.59, -1.275, 0, 3.45, 0, .078)
for (const col of columns) block('base', col.x, col.z, baseSize, baseSize)
block('stacks', hall.shelfX+.23, -15, .70, 25.166)
for (const z of ladderZ) block('ladder', hall.shelfX-.525, z, .81, .52)
block('bronze', 0, hall.tableZ, 0, 0, 0, hall.radius+.01)

stations.forEach(([x,z,a], i) => {
  const local = (kind:string, u:number, v:number, width:number, depth:number) =>
    block(kind, x+u*Math.cos(a)+v*Math.sin(a), z-u*Math.sin(a)+v*Math.cos(a), width, depth, a)
  local('desk', 0, 0, 1.256, .796)
  local('seat', 0, -.62, .66, .46)
  if (i===0 || i===5) local('listener', .04, .61, .64, .44)
})
block('observer', observer.x, observer.z, 0, 0, 0, .303)
block('scroll', observer.x+.363*Math.sin(observerAngle), observer.z+.363*Math.cos(observerAngle),
  .43, .21, observerAngle)

// The elder's hand crosses the papyrus at this phase of the exchange.
// Both the gesture and its sound use simulation time, including after pause.
export function exchangeTime(time:number) {
  return (time+.64*Math.sin(.6*time)+1.15*Math.sin(.23*time))%15
}
