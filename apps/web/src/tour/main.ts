// The look-around tour: ten Cycles panoramas along the visitor's route. Look around by
// dragging, touch, the arrow keys or (on a phone) by turning the phone; step to the next or
// previous point with the rings on the floor. Each step turns towards where it goes, pushes
// forward a little and crossfades into the next panorama.
import './tour.css'
import type { Texture } from 'three'
import { Images } from './images'
import { Look } from './look'
import { type Hotspot, type Level, type Point, route } from './points'
import { type Layer, PanoramaView } from './view'

const canvas = document.querySelector<HTMLCanvasElement>('#view')!
const spots = document.querySelector<HTMLDivElement>('#spots')!
const status = document.querySelector<HTMLParagraphElement>('#status')!
const notice = document.querySelector<HTMLParagraphElement>('#notice')!
const gyroButton = document.querySelector<HTMLButtonElement>('#gyro')!
const count = document.querySelector<HTMLSpanElement>('#count')!

const wrap = (a:number) => Math.atan2(Math.sin(a), Math.cos(a))
const smooth = (t:number) => t * t * (3 - 2 * t)
const easeInOut = (t:number) => t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2
const clamp01 = (t:number) => Math.min(1, Math.max(0, t))

interface Move {
  from:Point
  to:Point
  fromTexture:Texture
  toTexture:Texture
  start:number
  duration:number
  yaw0:number
  yaw1:number
  pitch0:number
  pitch1:number
  push:boolean
}

interface Blend { point:Point, from:Texture, start:number, duration:number }

/** panos/index.json, written by apps/web/scripts/tour-panos.mjs: the points this build has
 *  panoramas for and their widths. Without it the page expects every point at every width. */
interface Manifest { points:Record<string, { levels:number[] }> }

async function manifest():Promise<Manifest | null> {
  try {
    const response = await fetch('panos/index.json', { cache:'no-cache' })
    if (!response.ok) return null
    const data = await response.json() as Partial<Manifest>
    return data.points && typeof data.points === 'object' ? data as Manifest : null
  } catch {
    return null
  }
}

const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve']

function fail(message:string) {
  notice.textContent = message
  notice.hidden = false
  document.body.dataset.failed = ''
}

async function start() {
  let view:PanoramaView
  try {
    view = new PanoramaView(canvas)
  } catch (error) {
    console.warn('[tour] WebGL is not available:', error)
    fail('This tour needs WebGL 2, which this browser does not offer.')
    return
  }

  const reducedQuery = matchMedia('(prefers-reduced-motion: reduce)')
  const look = new Look(canvas)
  look.reduced = reducedQuery.matches
  reducedQuery.addEventListener('change', () => { look.reduced = reducedQuery.matches })

  // Phones, small or data-saving screens and GPUs without 4096-pixel textures stop at 2048.
  const connection = (navigator as unknown as { connection?:{ saveData?:boolean } }).connection
  const small = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 900
  const sharpest:Level = small || connection?.saveData || view.maxTexture < 4096 ? 2048 : 4096
  const ladder:Level[] = sharpest === 4096 ? [512, 2048, 4096] : [512, 2048]

  const listed = await manifest()
  const points = route(listed ? new Set(Object.keys(listed.points)) : undefined)
  if (!points.length) {
    fail('The panoramas are missing from this build (panos/index.json lists none).')
    return
  }
  count.textContent = `${WORDS[points.length] ?? points.length} point${points.length === 1 ? '' : 's'}`
  /** The widths to load for a point, smallest first. */
  const levelsOf = (point:Point) => ladder.filter(l => !listed || listed.points[point.id]?.levels.includes(l))

  const images = new Images(view, points)
  const fromHash = points.findIndex(p => `#${p.id}` === location.hash)
  let current = points[Math.max(0, fromHash)]!
  let move:Move | null = null
  let blend:Blend | null = null
  let turn:{ yaw0:number, yaw1:number, pitch0:number, pitch1:number, start:number, duration:number } | null = null
  let shown = false
  let lastMove:{ duration:number, push:boolean } | null = null
  look.set(current.yaw0 + current.start.yaw, current.start.pitch)
  look.onInput = () => { turn = null }

  images.onSharper = (point, _level, previous) => {
    if (!previous) return
    const isShown = point === current && !move
    if (isShown && !look.reduced && shown) blend = { point, from:previous, start:performance.now(), duration:350 }
    else images.retire(previous)
  }

  // -- the rings on the floor -------------------------------------------------------------
  const buttons = new Map<Hotspot, HTMLButtonElement>()
  function buildSpots(point:Point) {
    spots.replaceChildren()
    buttons.clear()
    for (const spot of point.hotspots) {
      const target = points[spot.target]!
      const button = document.createElement('button')
      button.type = 'button'
      button.className = 'spot'
      const name = `${spot.target > point.index ? 'Walk to' : 'Back to'} ${target.label}`
      button.setAttribute('aria-label', name)
      button.innerHTML = '<span class="ring"></span><span class="name"></span>'
      button.querySelector('.name')!.textContent = name
      button.addEventListener('click', () => go(target, spot))
      button.addEventListener('focus', () => {
        // a ring reached with the keyboard that is out of sight turns the view towards it
        if (button.dataset.visible === undefined) aim(point.yaw0 + spot.yaw, Math.max(spot.pitch, -0.35))
      })
      spots.append(button)
      buttons.set(spot, button)
    }
  }

  function placeSpots(layer:Layer) {
    const width = canvas.clientWidth, height = canvas.clientHeight
    for (const [spot, button] of buttons) {
      const at = move ? null : view.project(layer, spot.yaw, spot.pitch)
      if (!at || at.x < -60 || at.x > width + 60 || at.y < -60 || at.y > height + 60) {
        button.style.transform = 'translate(-9999px, 0)'
        delete button.dataset.visible
        continue
      }
      // a ring about 1.1 m across, drawn in perspective but never too small or too flat to use
      const across = 1.1 / spot.distance / (2 * view.tanY * layer.zoom) * height
      const size = Math.min(150, Math.max(46, across))
      const flat = spot.floor ? Math.min(1, Math.max(0.36, Math.sin(-spot.pitch))) : 1
      button.style.transform = `translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px) translate(-50%, -50%)`
      button.style.setProperty('--size', `${size.toFixed(0)}px`)
      button.style.setProperty('--flat', flat.toFixed(3))
      button.dataset.visible = ''
    }
  }

  // -- moving between points ----------------------------------------------------------------
  function announce(point:Point) {
    status.textContent = `${point.title}. Point ${point.index + 1} of ${points.length}.`
    canvas.setAttribute('aria-label', `Panorama: ${point.title}. Drag or use the arrow keys to look around.`)
    history.replaceState(null, '', `#${point.id}`)
  }

  function neighbours(point:Point) {
    return [points[point.index + 1], points[point.index - 1]].filter((p):p is Point => !!p)
  }

  async function sharpen(point:Point) {
    await images.ladder(point, levelsOf(point))
    if (point !== current) return
    // then what the visitor may want next: the neighbours, small first, then sharper
    for (const next of neighbours(point)) await images.load(next, 512)
    for (const next of neighbours(point)) {
      const level = levelsOf(next)[1]
      if (level) await images.load(next, level)
    }
    for (const other of points) await images.load(other, 512)
  }

  let going = false
  async function go(target:Point, via?:Hotspot) {
    if (move || going || target === current) return
    const from = current
    const fromTexture = images.best(from)?.texture
    going = true
    const held = images.best(target) ?? await images.load(target, 512)
    going = false
    if (!fromTexture || !held || move || current !== from) return
    look.stop()
    turn = null
    blend = null
    const heading = via ? via.heading : look.yaw
    const push = !look.reduced
    move = {
      from, to:target, fromTexture, toTexture:held.texture, start:performance.now(), duration:push ? 1150 : 420,
      yaw0:look.yaw, yaw1:push ? look.yaw + wrap(heading - look.yaw) : look.yaw,
      pitch0:look.pitch, pitch1:push ? look.pitch * 0.35 : look.pitch, push,
    }
    look.locked = true
    lastMove = { duration:move.duration, push }
    current = target
    buildSpots(target)
    announce(target)
    void sharpen(target)
  }

  /** Turn the view smoothly towards a world direction (a ring found with the keyboard). */
  function aim(yaw:number, pitch:number) {
    if (move) return
    if (look.reduced) { look.set(yaw, pitch); return }
    turn = { yaw0:look.yaw, yaw1:look.yaw + wrap(yaw - look.yaw), pitch0:look.pitch, pitch1:pitch,
      start:performance.now(), duration:650 }
  }

  // -- the frame ----------------------------------------------------------------------------
  function resize() {
    const width = canvas.clientWidth, height = canvas.clientHeight
    view.resize(width, height)
    look.perPixel = 2 * view.tanY / Math.max(height, 1)
  }
  new ResizeObserver(resize).observe(canvas)
  resize()

  let last = performance.now()
  let clock = 0
  function frame(now:number) {
    requestAnimationFrame(frame)
    render(now)
  }

  function render(now:number) {
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000))
    last = now
    if (!look.reduced) clock += dt
    look.update(dt)
    if (turn) {
      const t = clamp01((now - turn.start) / turn.duration), e = easeInOut(t)
      look.yaw = wrap(turn.yaw0 + (turn.yaw1 - turn.yaw0) * e)
      look.pitch = turn.pitch0 + (turn.pitch1 - turn.pitch0) * e
      if (t >= 1) turn = null
    }

    let a:Layer | null = null, b:Layer | null = null, mix = 0
    if (move) {
      const t = clamp01((now - move.start) / move.duration)
      const swing = move.push ? easeInOut(clamp01(t / 0.6)) : 0
      const yaw = move.yaw0 + (move.yaw1 - move.yaw0) * swing
      const pitch = move.pitch0 + (move.pitch1 - move.pitch0) * swing
      const forward = move.push ? easeInOut(t) : 0
      a = { texture:move.fromTexture, yaw:wrap(yaw - move.from.yaw0), pitch, zoom:look.zoom * (1 - 0.3 * forward) }
      b = { texture:images.best(move.to)?.texture ?? move.toTexture, yaw:wrap(yaw - move.to.yaw0), pitch,
        zoom:look.zoom * (1 + 0.12 * (1 - forward)) }
      mix = move.push ? smooth(clamp01((t - 0.3) / 0.6)) : smooth(t)
      if (t >= 1) {
        look.set(yaw, pitch)
        look.locked = false
        a = b
        b = null
        mix = 0
        move = null
        images.collect(new Set([current.index, ...neighbours(current).map(p => p.index)]))
      }
    }
    const held = images.best(current)
    if (!a) {
      if (!held) return
      a = { texture:held.texture, yaw:wrap(look.yaw - current.yaw0), pitch:look.pitch, zoom:look.zoom }
      if (blend) {
        const t = clamp01((now - blend.start) / blend.duration)
        b = a
        a = { ...a, texture:blend.from }
        mix = smooth(t)
        if (t >= 1 || blend.point !== current) {
          images.retire(blend.from)
          blend = null
        }
      }
    }
    view.draw({ a, b, mix, time:clock, grain:0.028 })
    placeSpots(b && mix >= 1 ? b : a)
    if (!shown) {
      shown = true
      document.body.dataset.ready = ''
    }
  }

  // -- start --------------------------------------------------------------------------------
  buildSpots(current)
  announce(current)
  images.load(current, 512).then(held => {
    if (!held) {
      fail('The panoramas are missing from this build (expected panos/POINT-512.jpg next to this page).')
      return
    }
    requestAnimationFrame(frame)
    void sharpen(current)
  })

  if (Look.canUseOrientation()) {
    gyroButton.hidden = false
    gyroButton.addEventListener('click', async () => {
      const on = await look.useOrientation(!look.usingOrientation)
      gyroButton.setAttribute('aria-pressed', String(on))
    })
  }

  // For tests and for a person at the console.
  Object.assign(window, {
    tour:{
      points:points.map(p => ({ id:p.id, yaw0:p.yaw0 })),
      state:() => ({ id:current.id, index:current.index, yaw:look.yaw, pitch:look.pitch, zoom:look.zoom,
        level:images.best(current)?.level ?? 0, moving:!!move || going, reduced:look.reduced, failures:images.failures,
        lastMove }),
      go:(index:number) => { const target = points[index]; if (target) void go(target, current.hotspots.find(h => h.target === index)) },
      look:(yaw:number, pitch:number) => look.set(yaw, pitch),
      /** Draw now and read the picture back: mean and spread of luminance, or one pixel's
       *  colour at a fraction of the width and height (0, 0 is the top left). */
      sample:() => { render(performance.now()); return view.sample() },
      pixel:(fx:number, fy:number) => { render(performance.now()); return view.pixel(fx, fy) },
      spots:() => [...buttons.values()].map(b => ({ name:b.getAttribute('aria-label'), visible:b.dataset.visible !== undefined })),
    },
  })
}

void start()
