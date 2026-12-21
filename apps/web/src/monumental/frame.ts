// The one place where the studio frame becomes the web frame.
//
// Studio (studio/dimensions.json, studio/README.md): metres, right-handed, Z up.
// The origin is the centre of the great hall's entrance threshold on the
// finished floor. +Y runs down the nave, the way a visitor looks on entering,
// and +X is the visitor's right. The approach lies at negative Y.
//
// Web (apps/web, Three.js): metres, right-handed, Y up. The visitor looks
// along -Z and +X is still the visitor's right. The 2D solver in
// navigation.ts works on the floor plane (x, z) of this frame.
//
//   web.x =  studio.x
//   web.y =  studio.z
//   web.z = -studio.y
//
// That is a rotation of -90 degrees about X, so lengths, angles and
// handedness survive. A visitor's yaw is the same number in both frames:
// 0 looks down the nave (studio +Y, web -Z) and positive turns right.
// Everything in world.ts is written in the studio frame, like the Blender
// modules, and converted here when it becomes a mesh, a camera or a plan.

export type Vec3 = readonly [number, number, number]

export const toWeb = (x:number, y:number, z:number):[number, number, number] => [x, z, -y]

// A point on the studio floor plan as a point on the solver's plane.
export const planToWeb = (x:number, y:number) => ({ x, z: -y })
export const planFromWeb = (p:{ x:number, z:number }) => ({ x: p.x, y: -p.z })

// A studio direction given by compass-style angles: azimuth clockwise from
// studio +Y (seen from above), elevation above the horizontal.
export function directionToWeb(azimuth:number, elevation:number):[number, number, number] {
  const c = Math.cos(elevation)
  return toWeb(c * Math.sin(azimuth), c * Math.cos(azimuth), Math.sin(elevation))
}
