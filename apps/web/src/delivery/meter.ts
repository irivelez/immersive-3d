// On-page measurement for M4: the first composed frame, frame times over a
// walk, bytes transferred and the GPU. scripts/benchmark/measure.mjs injects
// it before any page script; on a physical phone a build can run it with a
// small corner card instead. installMeter is serialised into the page, so it
// must stay self-contained: no imports and nothing from module scope.

export interface MeterOptions {
  /** SOFTWARE_RENDERER.source from tiers.ts, so the label follows one rule. */
  softwareSource: string
  /** Length of the on-device walk window. */
  walkSeconds?: number
  /** Show the corner card and time a walk from the first input after the composed frame. */
  overlay?: boolean
}

export function installMeter(options: MeterOptions) {
  type Signal = 'mark' | 'bay' | 'alex' | 'greybox' | 'draw'
  type Timing = PerformanceResourceTiming
  const w = window as typeof window & { __meter?: unknown, __bay?: unknown }
  if (w.__meter) return
  // A later signal in this list is only a proxy for the one before it.
  const order: Signal[] = ['mark', 'bay', 'alex', 'greybox', 'draw']
  const now = () => performance.now()
  const round = (ms: number) => Math.round(ms * 10) / 10
  const software = new RegExp(options.softwareSource, 'i')
  const signals: Partial<Record<Signal, number>> = {}
  const seen = (signal: Signal, ms: number) => { if (signals[signal] === undefined) signals[signal] = ms }
  const gpu = { vendor: '', renderer: '', software: false, source: '' }
  performance.setResourceTimingBufferSize?.(5000)

  // The bay publishes window.__bay from inside its first draw.
  let bay: unknown
  try {
    Object.defineProperty(w, '__bay', {
      configurable: true, enumerable: true, get: () => bay,
      set: (value: unknown) => { bay = value; if (value !== undefined) seen('bay', now()) },
    })
  } catch { /* An entry already owns it. */ }

  function readGpu(gl: WebGL2RenderingContext, source: string) {
    try {
      const debug = gl.getExtension('WEBGL_debug_renderer_info')
      gpu.vendor = String(gl.getParameter(debug ? debug.UNMASKED_VENDOR_WEBGL : gl.VENDOR) ?? '')
      gpu.renderer = String(gl.getParameter(debug ? debug.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? '')
      gpu.software = software.test(gpu.renderer)
      gpu.source = source
    } catch { /* A lost context reports nothing. */ }
  }

  // Count frames that draw triangles into the default framebuffer: one batch
  // per task, flushed in a microtask before the browser presents it.
  let drawnFrames = 0, batch = false
  const offscreen = new WeakMap<object, boolean>()
  const proto = w.WebGL2RenderingContext?.prototype
  if (proto) {
    const bind = proto.bindFramebuffer
    proto.bindFramebuffer = function (this: WebGL2RenderingContext, target: number, buffer: WebGLFramebuffer | null) {
      if (target !== this.READ_FRAMEBUFFER) offscreen.set(this, !!buffer)
      return bind.call(this, target, buffer)
    }
    // Index of the vertex count, and of the instance count when there is one.
    const draws: [string, number, number][] = [
      ['drawArrays', 2, -1], ['drawElements', 1, -1], ['drawRangeElements', 3, -1],
      ['drawArraysInstanced', 2, 3], ['drawElementsInstanced', 1, 4],
    ]
    const methods = proto as unknown as Record<string, (...args: unknown[]) => unknown>
    for (const [name, count, instances] of draws) {
      const original = methods[name]
      if (!original) continue
      methods[name] = function (this: WebGL2RenderingContext, ...args: unknown[]) {
        const result = original.apply(this, args)
        const mode = args[0] as number
        if (!offscreen.get(this) && mode >= this.TRIANGLES && mode <= this.TRIANGLE_FAN
          && (args[count] as number) >= 3 && (instances < 0 || (args[instances] as number) > 0) && !batch) {
          batch = true
          const gl = this
          queueMicrotask(() => {
            batch = false
            drawnFrames++
            const ms = now()
            seen('draw', ms)
            if (document.body?.dataset.ready !== undefined) seen('greybox', ms)
            if (!gpu.source) readGpu(gl, 'page')
          })
        }
        return result
      }
    }
  }

  function composed() {
    for (const mark of performance.getEntriesByType('mark')) {
      if (mark.name === 'delivery:composed') seen('mark', mark.startTime)
      else if (mark.name === 'alex:interactive' || mark.name === 'alex:illustrated') seen('alex', mark.startTime)
    }
    const source = order.find(signal => signals[signal] !== undefined)
    return source ? { ms: round(signals[source]!), source } : null
  }

  // Our callback is registered first, so it opens every frame. A frame drew
  // when the page flushed a batch between two of our callbacks.
  const raf = w.requestAnimationFrame.bind(w)
  let walk: { start: number, end: number | null } | null = null
  let ticks: number[] = [], drew: boolean[] = [], recent: number[] = [], drawnAtTick = 0
  function tick(t: number) {
    if (walk && walk.end === null) {
      ticks.push(t)
      drew.push(drawnFrames > drawnAtTick)
    }
    drawnAtTick = drawnFrames
    recent.push(t)
    while (recent.length && recent[0]! < t - 1000) recent.shift()
    raf(tick)
  }
  raf(tick)
  const longTasks: { start: number, duration: number }[] = []
  try {
    new PerformanceObserver(list => {
      for (const e of list.getEntries()) longTasks.push({ start: e.startTime, duration: e.duration })
    }).observe({ type: 'longtask', buffered: true })
  } catch { /* Chromium only. */ }

  function stats(values: number[]) {
    const sorted = [...values].sort((a, b) => a - b)
    const pick = (p: number) => sorted.length ? round(sorted[Math.ceil(p * sorted.length) - 1]!) : null
    const total = values.reduce((sum, v) => sum + v, 0)
    return {
      count: values.length, mean: values.length ? round(total / values.length) : null,
      p50: pick(.5), p90: pick(.9), p99: pick(.99), max: pick(1),
      over33: values.filter(v => v > 1000 / 30).length, over50: values.filter(v => v > 50).length,
    }
  }

  function requests() {
    const entries = [...performance.getEntriesByType('navigation'), ...performance.getEntriesByType('resource')] as Timing[]
    return entries.filter(e => e.name.startsWith(location.origin + '/')).map(e => ({
      path: new URL(e.name).pathname, type: e.initiatorType, transfer: e.transferSize,
      encoded: e.encodedBodySize, decoded: e.decodedBodySize, end: round(e.responseEnd),
    }))
  }
  type Request = ReturnType<typeof requests>[number]
  const totals = (list: Request[]) => ({
    requests: list.length, transfer: list.reduce((s, r) => s + r.transfer, 0),
    encoded: list.reduce((s, r) => s + r.encoded, 0), decoded: list.reduce((s, r) => s + r.decoded, 0),
  })

  function snapshot() {
    if (!gpu.source) {
      const gl = document.createElement('canvas').getContext('webgl2')
      if (gl) {
        readGpu(gl, 'probe')
        gl.getExtension('WEBGL_lose_context')?.loseContext()
      }
    }
    const first = composed()
    const intervals = ticks.slice(1).map((t, i) => t - ticks[i]!)
    const elapsed = intervals.reduce((sum, v) => sum + v, 0)
    const list = requests()
    const inWalk = walk ? longTasks.filter(e => e.start >= walk!.start && (walk!.end === null || e.start <= walk!.end)) : []
    // The path, not the address: a phone on the LAN would record a private IP.
    const delivery = (w as { __delivery?: Record<string, unknown> }).__delivery
    return JSON.parse(JSON.stringify({
      schema: 1, page: location.pathname + location.search, tier: document.documentElement.dataset.tier ?? null,
      probe: delivery ? { source: delivery.source, reason: delivery.reason, ignored: delivery.ignored,
        capabilities: delivery.capabilities } : null,
      viewport: [innerWidth, innerHeight, devicePixelRatio], gpu, composed: first,
      signals: Object.fromEntries(Object.entries(signals).map(([k, v]) => [k, round(v!)])),
      // delivery:tier lands when the probe ends, so it shows what probing cost before the entry ran.
      marks: performance.getEntriesByType('mark').filter(e => /^(delivery|alex):/.test(e.name))
        .map(e => ({ name: e.name, ms: round(e.startTime) })),
      frames: walk && {
        windowMs: round((walk.end ?? now()) - walk.start), drawnFrames: drew.filter(Boolean).length,
        fps: elapsed ? round(intervals.length / elapsed * 1000) : null,
        intervals: stats(intervals), drawn: stats(intervals.filter((_, i) => drew[i + 1])),
        longTasks: { count: inWalk.length, maxMs: round(Math.max(0, ...inWalk.map(e => e.duration))) },
        samplesMs: intervals.map(round),
      },
      payload: {
        total: totals(list),
        // The cache is disabled under the harness, so a file fetched twice counts twice.
        unique: totals(list.filter((r, i) => list.findIndex(other => other.path === r.path) === i)),
        beforeComposed: first ? totals(list.filter(r => r.end <= first.ms)) : null,
        requests: list,
      },
    }))
  }

  const meter = {
    startWalk() { walk = { start: now(), end: null }; ticks = []; drew = [] },
    stopWalk() { if (walk && walk.end === null) walk.end = now() },
    snapshot, composed, isSoftware: (renderer: string) => software.test(renderer),
    signals: () => (composed(), { ...signals }),
  }
  w.__meter = meter
  if (options.overlay) {
    const show = () => card(options.walkSeconds ?? 30)
    if (document.readyState === 'loading') addEventListener('DOMContentLoaded', show)
    else show()
  }

  // A corner card for a phone, where no harness can drive the walk.
  function card(seconds: number) {
    const box = document.createElement('aside')
    box.setAttribute('aria-live', 'off')
    box.style.cssText = 'position:fixed;z-index:2147483647;top:max(8px,env(safe-area-inset-top));right:8px;' +
      'max-width:min(92vw,360px);padding:6px 8px;border-radius:6px;background:rgba(0,0,0,.62);color:#fff;' +
      'font:11px/1.4 ui-monospace,Menlo,monospace;pointer-events:none;white-space:pre-wrap;overflow-wrap:anywhere'
    document.body.append(box)
    let timer = 0, done = false
    const begin = () => {
      if (walk || !composed()) return
      meter.startWalk()
      timer = w.setTimeout(finish, seconds * 1000)
    }
    for (const type of ['pointerdown', 'keydown', 'touchstart']) addEventListener(type, begin, { capture: true, passive: true })
    const mb = (bytes: number) => (bytes / 1e6).toFixed(1) + ' MB'
    function finish() {
      meter.stopWalk()
      done = true
      w.clearTimeout(timer)
      const s = snapshot()
      box.style.pointerEvents = 'auto'
      box.textContent = [
        (s.gpu.software ? 'SOFTWARE-RENDERED: not a device measurement\n' : '') + 'tier ' + s.tier,
        'gpu ' + s.gpu.renderer, 'first composed frame ' + (s.composed ? s.composed.ms + ' ms (' + s.composed.source + ')' : 'none'),
        'walk ' + s.frames.windowMs + ' ms, ' + s.frames.fps + ' fps, p50 ' + s.frames.intervals.p50 + ' ms, p90 ' +
          s.frames.intervals.p90 + ' ms, p99 ' + s.frames.intervals.p99 + ' ms, >50 ms ' + s.frames.intervals.over50,
        'transferred ' + mb(s.payload.total.transfer) + ' (' + s.payload.total.requests + ' requests)',
      ].join('\n')
      const text = document.createElement('textarea')
      text.readOnly = true
      text.rows = 6
      text.value = JSON.stringify(s)
      text.style.cssText = 'display:block;width:100%;margin-top:6px;font:inherit'
      text.onfocus = () => text.select()
      box.append(text)
      if (navigator.clipboard) {
        const copy = document.createElement('button')
        copy.textContent = 'Copy JSON'
        copy.onclick = () => navigator.clipboard.writeText(text.value).then(() => { copy.textContent = 'Copied' })
        box.append(copy)
      }
    }
    const update = () => {
      if (done) return
      const first = composed()
      const fps = recent.length > 1 ? Math.round((recent.length - 1) * 1000 / (recent.at(-1)! - recent[0]!)) : 0
      box.textContent = 'tier ' + (document.documentElement.dataset.tier ?? 'unset') + ' · ' + fps + ' fps\n' +
        (gpu.renderer ? 'gpu ' + gpu.renderer + '\n' : '') +
        (!first ? 'loading…' : 'first composed frame ' + first.ms + ' ms\n' + (walk
          ? 'measuring… ' + Math.max(0, Math.ceil(seconds - (now() - walk.start) / 1000)) + ' s'
          : 'walk or look around to start a ' + seconds + ' s measurement'))
      w.setTimeout(update, 500)
    }
    update()
  }
}
