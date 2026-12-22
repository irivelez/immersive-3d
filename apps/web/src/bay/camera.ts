import type { PerspectiveCamera } from 'three'

export type Lens = {
  pos: number[], look_at: number[], focal: number, shift_x?: number, shift_y?: number,
}

// Blender uses a 36 mm horizontal gate. Both shifts are fractions of its
// width, even when vertical. A positive Y shift lowers the horizon without
// tilting the architecture. Retain the study's vertical field on phones.
export function frame(camera: PerspectiveCamera, lens: Lens, width: number, height: number) {
  const gate = Math.max(width, height * 1.25)
  camera.fov = 360 / Math.PI * Math.atan(18 * height / (lens.focal * gate))
  camera.setViewOffset(width, height, (lens.shift_x ?? 0) * gate, -(lens.shift_y ?? 0) * gate, width, height)
}

// The mirror pass looks through an upside-down sensor to restore handedness.
// Its Y shift must also reverse for the reflected ray to hit the same pixel.
export function mirrorProjection(camera: PerspectiveCamera, mirror: PerspectiveCamera) {
  mirror.projectionMatrix.copy(camera.projectionMatrix)
  mirror.projectionMatrix.elements[9] *= -1
  mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert()
}
