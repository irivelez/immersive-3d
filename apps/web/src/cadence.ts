import { readerFoot, readerTiming } from './gait'
import type { Contact, Owner, Pose } from './world'

const {first, last, step, touchA, touchB} = readerTiming
const plants = Math.round((last - first) / step) + 1
const epsilon = 1e-9

/** Two independent clocks. One integrates metres after collision, the other
 * crosses the actual character's heel and fingertip keys, including yields.
 * Both return seconds on the simulation clock, even within a long frame. */
export function createCadence() {
  let remaining = .31, stride = 0
  let x = NaN, z = NaN
  function reset() {
    remaining = .31
    stride = 0
    x = z = NaN
  }

  function advance(time:number, dt:number, body:Pose, travel:number, owner:Owner,
    previousReader:number, readerTime:number):Contact[] {
    const contacts:Contact[] = []
    if (dt > 0 && travel > 0 && owner !== 'still') {
      while (remaining <= travel + epsilon) {
        const back = Math.max(0, 1 - remaining / travel)
        const side = stride % 2 ? .095 : -.095
        contacts.push({
          time: time - dt * back, owner:'visitor', foot:side > 0 ? 'right' : 'left', reason:owner,
          x:body.x + (Number.isFinite(x) ? (x - body.x) * back : 0) + side * Math.cos(body.yaw),
          z:body.z + (Number.isFinite(z) ? (z - body.z) * back : 0) + side * Math.sin(body.yaw),
        })
        stride++
        remaining += .734 + .013 * Math.sin(stride * 1.22) + (side > 0 ? .006 : -.006)
      }
      remaining -= travel
    }
    x = body.x
    z = body.z

    if (dt > 0 && readerTime > previousReader && previousReader < touchB) {
      // Half-open (previous, current]. A held key and a continuous handhold
      // each have exactly one attack, even after a pause or guide takeover.
      const at = (t:number) => time - dt * Math.max(0, readerTime - t) / (readerTime - previousReader)
      const begin = Math.max(0, Math.floor((previousReader + epsilon - first) / step) + 1)
      for (let i = begin; i < plants; i++) {
        const key = first + i * step
        if (key > readerTime + epsilon) break
        const foot = i % 2 ? 'left' : 'right'
        contacts.push({time:at(key), owner:'reader', foot, reason:'gait', ...readerFoot(key, foot)})
      }
      if (readerTime + epsilon >= touchA) {
        for (const key of [touchA, touchB]) {
          if (previousReader + epsilon < key && key <= readerTime + epsilon) {
            contacts.push({time:at(key), owner:'reader', foot:'hand', reason:'tag',
              x:4.54, z:key === touchA ? -13.96675 : -14.13475})
          }
        }
      }
    }
    return contacts.length > 1 ? contacts.sort((a,b) => a.time - b.time) : contacts
  }
  return {reset, advance}
}
