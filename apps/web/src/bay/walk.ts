import type { PerspectiveCamera } from 'three'
import dimensions from '../../../../studio/dimensions.json' with { type: 'json' }
import { createControls } from '../controls'
import { slide, type Footprint } from './slide'

const { visitor, hall } = dimensions

// Preserve the shot's initial pitch and yaw until the visitor moves.
export function attachWalk(camera: PerspectiveCamera, canvas: HTMLCanvasElement, obstacles?: readonly Footprint[]) {
  const position = camera.position
  position.y = hall.floor_level + visitor.eye_height
  const orientation = camera.rotation.clone().reorder('YXZ')
  let turned = false
  function look(dx: number, dy: number) {
    const pitch = Math.max(-1.48, Math.min(1.48, orientation.x + dy))
    if (!dx && pitch === orientation.x) return
    orientation.set(pitch, orientation.y - dx, orientation.z)
    turned = true
  }

  const controls = createControls(canvas, {
    canWalk: () => true, canScrub: () => false,
    look, level: () => look(0, -orientation.x),
    engage() {}, tap() {}, action() {}, escape() {}, stop() {}, scrub() {},
    placeOnTap: () => undefined,
  })

  return (dtSeconds: number): boolean => {
    const dt = Math.min(dtSeconds, .1)
    const input = controls.sample(dt, performance.now())
    const elapsed = dt - controls.idleLead
    look(input.turn * 1.58 * elapsed, input.tilt * 1.2 * elapsed)
    const rotated = turned
    if (turned) {
      camera.rotation.copy(orientation)
      turned = false
    }

    if (!input.forward && !input.right) return rotated
    const { x, z } = position
    const stride = visitor.walk_speed * elapsed
    const s = Math.sin(orientation.y), c = Math.cos(orientation.y)
    slide(position, stride * (c * input.right - s * input.forward),
      stride * (-s * input.right - c * input.forward), obstacles)
    return rotated || x !== position.x || z !== position.z
  }
}
