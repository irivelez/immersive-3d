// Where the visitor looks: a world yaw (turning right is positive), a pitch and a zoom,
// driven by dragging (mouse or one finger) with inertia, pinching or the wheel, the arrow
// keys, and on phones the device's own orientation. With reduced motion nothing coasts.
import { Euler, Quaternion, Vector3 } from 'three'

const PITCH_LIMIT = 85 * Math.PI / 180
const ZOOM_MIN = 0.42, ZOOM_MAX = 1.3
const COAST = 0.32           // seconds for a released drag to lose two thirds of its speed
const KEY_YAW = 75 * Math.PI / 180, KEY_PITCH = 50 * Math.PI / 180     // per second

const wrap = (a:number) => Math.atan2(Math.sin(a), Math.cos(a))
const clamp = (v:number, lo:number, hi:number) => Math.min(hi, Math.max(lo, v))

interface Pointer { x:number, y:number }

export class Look {
  yaw = 0
  pitch = 0
  zoom = 1
  /** While true (during a move between points) input is ignored. */
  locked = false
  reduced = false
  /** Radians per CSS pixel at the middle of the screen, from the field of view. */
  perPixel = 0.002
  private vyaw = 0
  private vpitch = 0
  private readonly pointers = new Map<number, Pointer>()
  private lastMove = 0
  private readonly keys = new Set<string>()
  private gyro:{ yaw:number, pitch:number, offset:number, fresh:boolean } | null = null
  private readonly onOrientation = (e:DeviceOrientationEvent) => this.orientation(e)
  /** Called when the visitor starts to interact (to cancel an automatic turn). */
  onInput:() => void = () => {}

  constructor(private readonly surface:HTMLElement) {
    surface.addEventListener('pointerdown', e => this.down(e))
    surface.addEventListener('pointermove', e => this.move(e))
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
      surface.addEventListener(type, e => this.up(e))
    surface.addEventListener('wheel', e => {
      e.preventDefault()
      if (this.locked) return
      this.zoom = clamp(this.zoom * Math.exp(e.deltaY * (e.deltaMode === 1 ? 0.04 : 0.0012)), ZOOM_MIN, ZOOM_MAX)
    }, { passive:false })
    window.addEventListener('keydown', e => {
      if (e.altKey || e.ctrlKey || e.metaKey) return
      if (e.key.startsWith('Arrow')) {
        e.preventDefault()
        this.keys.add(e.key)
        this.onInput()
      } else if (e.key === '+' || e.key === '=') {
        this.zoom = clamp(this.zoom / 1.15, ZOOM_MIN, ZOOM_MAX)
      } else if (e.key === '-' || e.key === '_') {
        this.zoom = clamp(this.zoom * 1.15, ZOOM_MIN, ZOOM_MAX)
      }
    })
    window.addEventListener('keyup', e => this.keys.delete(e.key))
    window.addEventListener('blur', () => this.keys.clear())
  }

  set(yaw:number, pitch:number) {
    this.yaw = wrap(yaw)
    this.pitch = clamp(pitch, -PITCH_LIMIT, PITCH_LIMIT)
    this.stop()
    if (this.gyro) this.gyro.fresh = true
  }

  stop() {
    this.vyaw = this.vpitch = 0
  }

  private down(e:PointerEvent) {
    if (e.button !== 0 && e.pointerType === 'mouse') return
    this.surface.setPointerCapture(e.pointerId)
    this.pointers.set(e.pointerId, { x:e.clientX, y:e.clientY })
    this.stop()
    this.lastMove = performance.now()
    this.onInput()
  }

  private move(e:PointerEvent) {
    const last = this.pointers.get(e.pointerId)
    if (!last) return
    const now = performance.now()
    if (this.pointers.size === 2) {
      const [a, b] = [...this.pointers.values()] as [Pointer, Pointer]
      const before = Math.hypot(a.x - b.x, a.y - b.y)
      last.x = e.clientX
      last.y = e.clientY
      const after = Math.hypot(a.x - b.x, a.y - b.y)
      if (!this.locked && before > 10 && after > 10) this.zoom = clamp(this.zoom * before / after, ZOOM_MIN, ZOOM_MAX)
      return
    }
    const dx = e.clientX - last.x, dy = e.clientY - last.y
    last.x = e.clientX
    last.y = e.clientY
    if (this.locked) return
    // grab the picture: it follows the finger
    const k = this.perPixel * this.zoom
    const dyaw = -dx * k, dpitch = dy * k
    if (this.gyro) this.gyro.offset = wrap(this.gyro.offset + dyaw)
    else {
      this.yaw = wrap(this.yaw + dyaw)
      this.pitch = clamp(this.pitch + dpitch, -PITCH_LIMIT, PITCH_LIMIT)
    }
    const dt = Math.max((now - this.lastMove) / 1000, 1 / 240)
    const blend = Math.min(1, dt / 0.05)
    this.vyaw += (dyaw / dt - this.vyaw) * blend
    this.vpitch += (dpitch / dt - this.vpitch) * blend
    this.lastMove = now
  }

  private up(e:PointerEvent) {
    if (!this.pointers.delete(e.pointerId)) return
    if (this.pointers.size > 0 || this.reduced || this.gyro || performance.now() - this.lastMove > 80) this.stop()
    const limit = 4                                  // radians per second
    this.vyaw = clamp(this.vyaw, -limit, limit)
    this.vpitch = clamp(this.vpitch, -limit, limit)
  }

  get dragging() {
    return this.pointers.size > 0
  }

  /** Advance by dt seconds: the keys turn the view, a released drag coasts to a stop. */
  update(dt:number) {
    if (this.locked) {
      this.keys.clear()
      return
    }
    let kyaw = 0, kpitch = 0
    if (this.keys.has('ArrowLeft')) kyaw -= 1
    if (this.keys.has('ArrowRight')) kyaw += 1
    if (this.keys.has('ArrowUp')) kpitch += 1
    if (this.keys.has('ArrowDown')) kpitch -= 1
    const scale = Math.min(1, this.zoom)
    if (kyaw || kpitch) {
      // ease into the key speed, quickly
      const blend = this.reduced ? 1 : Math.min(1, dt / 0.12)
      this.vyaw += (kyaw * KEY_YAW * scale - this.vyaw) * blend
      this.vpitch += (kpitch * KEY_PITCH * scale - this.vpitch) * blend
    } else if (!this.dragging) {
      if (this.reduced) this.stop()
      else {
        const decay = Math.exp(-dt / COAST)
        this.vyaw *= decay
        this.vpitch *= decay
        if (Math.abs(this.vyaw) < 1e-3 && Math.abs(this.vpitch) < 1e-3) this.stop()
      }
    }
    if (!this.dragging && (this.vyaw || this.vpitch)) {
      if (this.gyro) this.gyro.offset = wrap(this.gyro.offset + this.vyaw * dt)
      else {
        this.yaw = wrap(this.yaw + this.vyaw * dt)
        this.pitch = clamp(this.pitch + this.vpitch * dt, -PITCH_LIMIT, PITCH_LIMIT)
        if (Math.abs(this.pitch) >= PITCH_LIMIT) this.vpitch = 0
      }
    }
    if (this.gyro) {
      // follow the phone, with a little smoothing against sensor jitter
      const blend = Math.min(1, dt / 0.06)
      const target = wrap(this.gyro.yaw + this.gyro.offset)
      this.yaw = wrap(this.yaw + wrap(target - this.yaw) * blend)
      this.pitch += (clamp(this.gyro.pitch, -PITCH_LIMIT, PITCH_LIMIT) - this.pitch) * blend
    }
  }

  /** Whether this device can steer by its orientation (phones and tablets). */
  static canUseOrientation() {
    return typeof DeviceOrientationEvent !== 'undefined' && matchMedia('(pointer: coarse)').matches
  }

  get usingOrientation() {
    return this.gyro !== null
  }

  /** Turn steering by the device's orientation on or off. Call from a tap: iOS asks first. */
  async useOrientation(on:boolean):Promise<boolean> {
    if (!on) {
      window.removeEventListener('deviceorientation', this.onOrientation)
      this.gyro = null
      return false
    }
    const ask = (DeviceOrientationEvent as unknown as { requestPermission?:() => Promise<string> }).requestPermission
    if (ask && (await ask().catch(() => 'denied')) !== 'granted') return false
    this.gyro = { yaw:this.yaw, pitch:this.pitch, offset:0, fresh:true }
    window.addEventListener('deviceorientation', this.onOrientation)
    return true
  }

  private readonly euler = new Euler()
  private readonly quaternion = new Quaternion()
  private readonly turn = new Quaternion()
  private readonly back = new Quaternion(-Math.sqrt(0.5), 0, 0, Math.sqrt(0.5))   // look out of the back
  private readonly forward = new Vector3()

  private orientation(e:DeviceOrientationEvent) {
    if (!this.gyro || e.alpha === null || e.beta === null || e.gamma === null) return
    const rad = Math.PI / 180
    const screenAngle = (screen.orientation?.angle ?? (window as unknown as { orientation?:number }).orientation ?? 0) * rad
    // the device's frame to the view's (as three.js's former DeviceOrientationControls did)
    this.euler.set(e.beta * rad, e.alpha * rad, -e.gamma * rad, 'YXZ')
    this.quaternion.setFromEuler(this.euler).multiply(this.back)
      .multiply(this.turn.setFromAxisAngle(new Vector3(0, 0, 1), -screenAngle))
    this.forward.set(0, 0, -1).applyQuaternion(this.quaternion)
    const yaw = Math.atan2(this.forward.x, -this.forward.z)
    const pitch = Math.asin(clamp(this.forward.y, -1, 1))
    if (this.gyro.fresh) {
      // keep looking where the visitor was looking: only the change of the phone counts
      this.gyro.offset = wrap(this.yaw - yaw)
      this.gyro.fresh = false
    }
    this.gyro.yaw = yaw
    this.gyro.pitch = pitch
  }
}
