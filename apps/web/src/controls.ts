import './touch.css'
import type { Actions, Motion } from './world'

const walking = ['w','s','a','d','arrowup','arrowdown']
const movement = [...walking,'arrowleft','arrowright','pageup','pagedown']
type Gesture = {
  id:number; x:number; y:number; dragged:boolean; dial:boolean; touch:boolean; size:number
  place?:()=>void
}

export function createControls(canvas:HTMLElement, actions:Actions) {
  const stick = document.getElementById('stick')
  const thumb = stick?.querySelector('span')
  const listeners = new AbortController()
  const options = { signal:listeners.signal }
  const keys = new Set<string>(), pending = new Set<string>()
  let tappedWalk = false
  let onset:number | undefined, idleLead=0
  let walk:Gesture | undefined, view:Gesture | undefined
  let stickRight = 0, stickForward = 0
  const axes:Motion = { forward:0, right:0, turn:0, tilt:0 }
  const held = (key:string) => keys.has(key)
  function angular(positive:string, negative:string, pulse:number) {
    const source = pulse && !held(positive) && !held(negative) ? pending : keys
    return (Number(source.has(positive)) - Number(source.has(negative))) * (source === pending ? pulse : 1)
  }
  const along = (source:Set<string>) => stickForward + Number(source.has('w') || source.has('arrowup'))
    - Number(source.has('s') || source.has('arrowdown'))
  const across = (source:Set<string>) => stickRight + Number(source.has('d')) - Number(source.has('a'))
  function startMotion(event:Event) {
    // Releasing a key or centring a stick can end a standstill too.
    // Test the combined axes before changing either source.
    if (!along(keys) && !across(keys) && !angular('arrowright','arrowleft',0) && !angular('pageup','pagedown',0))
      onset=event.timeStamp
  }
  function sample(dt?:number, frameTime?:number):Motion {
    // A long render can end just as a finger crosses the stick threshold.
    // Keep the first held command out of the earlier part of that frame.
    // rAF may predate delivery, so give a fresh hold one simulation step.
    idleLead=0
    if(onset!==undefined && dt && frameTime!==undefined && (keys.size || stickForward || stickRight)){
      idleLead=Math.max(0,dt-Math.max(1/60,(frameTime-onset)/1000))
    }
    onset=undefined
    // A complete key press can land between two slow frames. Give it at
    // most 1/30 s of input on the next step. A held control always wins.
    const pulse = pending.size && dt && dt > 0 ? Math.min(1, (1/30) / dt) : 0
    const source = pulse && !walk && !walking.some(held) ? pending : keys
    const forward = along(source), right = across(source)
    const scale = Math.max(1, Math.hypot(forward,right))
    const strength = source === pending ? pulse : 1
    axes.forward = strength * forward / scale
    axes.right = strength * right / scale
    axes.turn = angular('arrowright','arrowleft',pulse)
    axes.tilt = angular('pageup','pagedown',pulse)
    tappedWalk = source === pending && !!(forward || right)
    if (dt === undefined || dt > 0) pending.clear()
    return axes
  }

  // Forget the owner before releasing capture. Normal releases must leave
  // the other thumb and the keyboard alone, even on lostpointercapture.
  function release(g:Gesture) {
    const surface = g === walk ? stick! : canvas
    if (g === walk) {
      walk = undefined
      stickRight = stickForward = 0
      if (thumb) thumb.style.transform = ''
      surface.removeAttribute('data-held')
    } else view = undefined
    if (surface.hasPointerCapture(g.id)) surface.releasePointerCapture(g.id)
  }
  function clear() {
    keys.clear()
    pending.clear()
    tappedWalk = false
    onset=undefined
    idleLead=0
    if (walk) release(walk)
    if (view) release(view)
  }
  function interrupt() {
    clear()
    actions.stop()
  }

  window.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.isComposing || event.metaKey || event.ctrlKey || event.altKey) return
    const key = event.key.toLowerCase()
    if (key === 'escape') {
      event.preventDefault()
      if (!event.repeat) {
        interrupt()
        actions.escape()
      }
      return
    }
    // Closing an encounter restores its button for keyboard users. Give
    // explicit movement back to the walk, preserving Enter, Space and Tab.
    if (event.target instanceof HTMLButtonElement && ['discover','openRoll','go'].includes(event.target.id)
      && movement.includes(key) && actions.canWalk() && !event.repeat) {
      canvas.focus({preventScroll:true})
    }
    // Leave other focused controls, editors and reading surfaces native.
    else if (event.target !== canvas && (event.target !== document.body || document.body.isContentEditable)) return
    if (key === ' ' || key === 'enter' || key === 'e') {
      event.preventDefault()
      if (!event.repeat) actions.action(key)
      return
    }
    if (!actions.canWalk() || !(key === 'home' || movement.includes(key))) return
    event.preventDefault()
    if (event.repeat) return
    actions.engage()
    if (key === 'home') {
      pending.delete('pageup')
      pending.delete('pagedown')
      actions.level()
    } else {
      startMotion(event)
      pending.add(key)
      keys.add(key)
    }
  }, options)
  window.addEventListener('keyup', event => {
    const key = event.key.toLowerCase()
    if (held(key)) startMotion(event)
    keys.delete(key)
  }, options)
  document.addEventListener('focusin', event => {
    if (event.target !== canvas && (walk || view || keys.size || pending.size)) interrupt()
  }, options)
  canvas.addEventListener('blur', interrupt, options)

  function start(event:PointerEvent) {
    const pad = event.currentTarget === stick
    // A second finger on the picture belongs to browser zoom. Neither
    // finger should complete a tap or pull the dial as the pinch begins.
    // The thumbstick has its own surface, so stick plus look stays live.
    if (!pad && view?.touch && event.pointerType==='touch') {
      release(view)
      return
    }
    const dial = !pad && actions.canScrub()
    if (event.button !== 0 || (pad ? walk : view) || (!dial && !actions.canWalk())) return
    const surface = pad ? stick! : canvas
    event.preventDefault()
    if (!dial) canvas.focus({ preventScroll:true })
    surface.setPointerCapture(event.pointerId)
    const g:Gesture = {
      id:event.pointerId, x:event.clientX, y:event.clientY, dragged:false, dial,
      touch:event.pointerType === 'touch', size:Math.max(1, Math.min(surface.clientWidth, surface.clientHeight))
    }
    if (dial) g.place = actions.placeOnTap(g.x,g.y)
    if (pad) {
      walk = g
      surface.setAttribute('data-held','')
    } else view = g
  }
  function gesture(event:PointerEvent) {
    return event.pointerId === walk?.id ? walk : event.pointerId === view?.id ? view : undefined
  }
  function drag(event:PointerEvent) {
    const g = gesture(event)
    if (!g) return
    if (!(g.dial ? actions.canScrub() : actions.canWalk())) return interrupt()
    if (event.pointerType === 'mouse' && event.type === 'pointermove' && !(event.buttons & 1)) return interrupt()
    const dx = event.clientX - g.x, dy = event.clientY - g.y
    const distance = Math.hypot(dx,dy)
    const threshold = g.touch ? 6 : 3
    // Only a press on the rule competes with a drag. Keep the original
    // contact until the gesture is clear so a drag gets its full travel.
    if (g.place) {
      if (distance <= threshold) return
      g.place = undefined
    }
    if (!g.dial && !g.dragged) {
      if (distance <= threshold) return
      actions.engage()
      if (g !== gesture(event)) return
      g.dragged = true
    }
    if (g === walk) {
      // Start at the actual contact so a misplaced thumb cannot move the body.
      const amount = Math.max(0, Math.min(1, (distance - threshold) / (.34 * g.size - threshold)))
      // Forgive a few degrees of drift on a long, straight walk.
      const right = Math.sign(dx) * Math.max(0, Math.abs(dx) - .08 * distance)
      const up = -Math.sign(dy) * Math.max(0, Math.abs(dy) - .08 * distance)
      const length = Math.hypot(right,up) || 1
      startMotion(event)
      stickRight = amount * right / length
      stickForward = amount * up / length
      const travel = .28 * g.size
      if (thumb) thumb.style.transform = 'translate(' + stickRight*travel + 'px,' + -stickForward*travel + 'px)'
    } else {
      g.x = event.clientX
      g.y = event.clientY
      if (g.dial) {
        if (dx) {
          actions.scrub(dx,!g.dragged)
          g.dragged=true
        }
      } else if (distance) {
        // A comfortable three-quarter swipe on a phone looks a quarter
        // turn to the side. Keep a linear response for aiming at a tag.
        actions.look((g.touch ? 2.1 : 2.4) * dx / g.size, -(g.touch ? 1.55 : 1.8) * dy / g.size)
      }
    }
  }
  function end(event:PointerEvent) {
    drag(event)
    const g = gesture(event)
    if (!g) return
    const tap = g === view && !g.dragged && !g.dial
    if (g === walk) startMotion(event)
    release(g)
    g.place?.()
    if (tap) actions.tap(event.clientX,event.clientY)
  }
  function cancel(event:PointerEvent) {
    if (gesture(event)) interrupt()
  }
  for (const surface of [canvas,stick]) {
    if (!surface) continue
    surface.addEventListener('pointerdown', start, options)
    surface.addEventListener('pointermove', drag, options)
    surface.addEventListener('pointerup', end, options)
    surface.addEventListener('pointercancel', cancel, options)
    surface.addEventListener('lostpointercapture', cancel, options)
  }
  window.addEventListener('blur', interrupt, options)
  window.addEventListener('pagehide', interrupt, options)
  window.addEventListener('resize', interrupt, options)
  screen.orientation?.addEventListener('change', interrupt, options)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) interrupt()
  }, options)

  return {
    sample, clear,
    // A centred stick or opposing keys can resume without a new press.
    get inUse() { return !!(walk || view || keys.size || pending.size) },
    get looking() { return !!view?.dragged && !view.dial },
    get idleLead() { return idleLead },
    get tappedWalk() { return tappedWalk },
    dispose() {
      listeners.abort()
      interrupt()
    }
  }
}
