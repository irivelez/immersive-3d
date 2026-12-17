interface Actions {
  canWalk(): boolean
  move(direction: number): void
  toggleWalk(x:number,y:number): void
  look(dx: number, dy: number): void
  action(): void
  escape(): void
  stop(): void
  scrub(pixels: number): void
  canScrub(): boolean
}

const navigation = ['w', 's', 'a', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright']
const ownsKeys = (target: EventTarget | null) =>
  target instanceof HTMLElement && (target.isContentEditable ||
  !!target.closest('input, select, textarea, button, a[href], summary, [role="slider"], [role="button"]'))

export function createControls(canvas: HTMLElement, actions: Actions) {
  const keys = new Set<string>()
  const listeners = new AbortController()
  const options = { signal: listeners.signal }
  const previousTouchAction = canvas.style.touchAction
  canvas.style.touchAction = 'none'

  let motion = 0
  const held = (key: string, arrow: string) => Number(keys.has(key) || keys.has(arrow))
  function sendMotion() {
    const direction = held('w', 'arrowup') - held('s', 'arrowdown')
    if (motion !== direction) {
      motion = direction
      actions.move(direction)
    }
  }
  function releaseKeys() {
    keys.clear()
    sendMotion()
  }
  window.addEventListener('keydown', event => {
    if (event.isComposing || event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return
    const key = event.key.toLowerCase()
    if (key === 'escape') {
      if (!event.repeat) {
        releaseKeys()
        actions.escape()
      }
      return
    }
    if (ownsKeys(event.target)) return
    if (key === ' ' || key === 'enter') {
      event.preventDefault()
      if (!event.repeat) actions.action()
      return
    }
    if (!actions.canWalk() || !navigation.includes(key)) return
    event.preventDefault()
    if (event.repeat) return
    keys.add(key)
    sendMotion()
  }, options)
  window.addEventListener('keyup', event => {
    if (keys.delete(event.key.toLowerCase())) sendMotion()
  }, options)
  document.addEventListener('focusin', event => {
    if (ownsKeys(event.target)) releaseKeys()
  }, options)

  // One pointer owns a gesture. Crossing a phase boundary cancels it.
  type Gesture = { id: number; x: number; y: number; dragged: boolean; dial: boolean }
  let drag: Gesture | undefined
  function releasePointer() {
    const id = drag?.id
    drag = undefined
    if (id !== undefined && canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id)
  }
  canvas.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || drag) return
    const dial = actions.canScrub()
    if (!dial && !actions.canWalk()) return
    canvas.setPointerCapture(event.pointerId)
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, dragged: false, dial }
  }, options)
  function movePointer(event: PointerEvent) {
    if (!drag || event.pointerId !== drag.id) return
    if (!(drag.dial ? actions.canScrub() : actions.canWalk())) return releasePointer()
    const dx = event.clientX - drag.x
    const dy = event.clientY - drag.y
    if (dx === 0 && dy === 0) return
    if (!drag.dragged && Math.hypot(dx, dy) < (event.pointerType === 'touch' ? 7 : 3)) return
    const side = Math.max(1, Math.min(canvas.clientWidth, canvas.clientHeight))
    drag.dragged = true
    drag.x = event.clientX
    drag.y = event.clientY
    if (drag.dial) {
      if (dx) actions.scrub(dx)
    } else {
      actions.look(2.4 * dx / side, -1.8 * dy / side)
    }
  }
  canvas.addEventListener('pointermove', movePointer, options)
  canvas.addEventListener('pointerup', event => {
    if (drag?.id !== event.pointerId) return
    movePointer(event)
    const walk = drag && !drag.dragged && !drag.dial && actions.canWalk()
    releasePointer()
    if (walk) actions.toggleWalk(event.clientX,event.clientY)
  }, options)
  const cancel = (event: PointerEvent) => {
    if (event.pointerId === drag?.id) releasePointer()
  }
  canvas.addEventListener('pointercancel', cancel, options)
  canvas.addEventListener('lostpointercapture', cancel, options)
  function interrupt() {
    releasePointer()
    releaseKeys()
    actions.stop()
  }
  window.addEventListener('blur', interrupt, options)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) interrupt()
  }, options)

  return {
    update(dt: number) {
      if (!actions.canWalk()) {
        if (keys.size) releaseKeys()
        return
      }
      const pan = held('d', 'arrowright') - held('a', 'arrowleft')
      if (pan) actions.look(pan * 1.55 * dt, 0)
    },
    dispose() {
      listeners.abort()
      interrupt()
      canvas.style.touchAction = previousTouchAction
    },
  }
}
