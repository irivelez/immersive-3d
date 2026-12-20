import type { createNavigation } from '../navigation'
import type { Motion, Pose } from '../world'

type Navigation = ReturnType<typeof createNavigation>

// The visitor's body on the solver's plane: the reading room's acceleration
// and braking (simulation.ts), at the pace in dimensions.json. No DOM, so
// tests drive exactly the code the page runs.
export function createWalker(nav:Navigation, speed:number, pose:Pose) {
  let vx = 0, vz = 0
  const clamp = (v:number, lo:number, hi:number) => Math.max(lo, Math.min(hi, v))
  function look(yaw:number, pitch:number) {
    pose.yaw = (pose.yaw + yaw) % (Math.PI * 2)
    pose.pitch = clamp(pose.pitch + pitch, -1.48, 1.46)
  }
  // Advance by dt seconds in 1/60 s substeps; returns the distance walked.
  function advance(input:Motion, dt:number) {
    if (input.turn || input.tilt) look(input.turn * 1.58 * dt, input.tilt * 1.2 * dt)
    let travel = 0
    const n = Math.ceil(dt * 60)
    for (let i = 0; i < n; i++) {
      const step = dt / n
      const scale = speed / Math.max(1, Math.hypot(input.forward, input.right))
      const s = Math.sin(pose.yaw), c = Math.cos(pose.yaw)
      const dx = scale * (s * input.forward + c * input.right) - vx
      const dz = scale * (s * input.right - c * input.forward) - vz
      const a = Math.min(1, ((input.forward || input.right) ? 8 : 13) * step / (Math.hypot(dx, dz) || 1))
      vx += dx * a
      vz += dz * a
      if (Math.abs(vx) + Math.abs(vz) < 1e-6) { vx = vz = 0; continue }
      const next = nav.move(pose, vx * step, vz * step)
      travel += next.travel
      pose.x = next.x
      pose.z = next.z
    }
    return travel
  }
  return {
    pose, look, advance,
    get moving() { return vx !== 0 || vz !== 0 },
    stop() { vx = vz = 0 },
  }
}
