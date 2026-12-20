// This function is injected by Playwright before parsing. It never ships in Web.
// The application remains responsible for input, simulation, RAF and rendering.
export function installProbe({ scenario, entry }) {
  const detail = scenario === 'detail'
  const byId = id => document.getElementById(id)
  const now = () => performance.now()
  const trace = window.__hallTrace = {
    frames: [], events: [], signals: [], images: [], tasks: [], resources: {},
  }
  const signal = (action, focus) => {
    if (focus) byId(focus).focus({ preventScroll: true })
    trace.signals.push({ action, ms: now(), focus: document.activeElement?.id })
    window.__hallAction(action)
  }
  const observe = (type, callback) => {
    const observer = new PerformanceObserver(list => list.getEntries().forEach(callback))
    observer.observe({ type, buffered: true })
  }
  observe('longtask', e => trace.tasks.push({ start: e.startTime, duration: e.duration }))
  observe('element', e => trace.images.push({
    name: e.identifier, start: e.startTime, render: e.renderTime, load: e.loadTime,
    file: new URL(e.url, location.href).pathname,
  }))
  if (scenario === 'skip') {
    observe('mark', e => {
      if (e.name === 'alex:shell') signal('enter', 'direct')
    })
  }
  for (const type of ['click', 'pointerdown', 'pointerup', 'keydown', 'keyup']) {
    window.addEventListener(type, event => {
      trace.events.push({
        type, time: event.timeStamp, seen: now(), key: event.key, pointer: event.pointerType,
        target: event.target.id, focus: document.activeElement?.id,
        focused: document.hasFocus(), trusted: event.isTrusted,
        phase: byId('visit')?.dataset.phase, frames: trace.frames.length,
      })
    }, true)
  }

  // Recover the rigid inverse view transform from uniforms actually used by a
  // screen draw. Test-only matrices must be copied because Three reuses arrays.
  const viewLocations = new WeakMap()
  const views = new WeakMap()
  let program, offscreen = false
  const gl2 = WebGL2RenderingContext.prototype
  function wrap(method, after) {
    const original = gl2[method]
    gl2[method] = function (...args) {
      const value = original.apply(this, args)
      if (this.canvas.id === 'view') after(this, args, value)
      return value
    }
  }
  wrap('getUniformLocation', (_, [owner, name], location) => {
    if (location && name === 'viewMatrix') viewLocations.set(location, owner)
  })
  wrap('useProgram', (_, [active]) => { program = active })
  wrap('bindFramebuffer', (gl, [target, buffer]) => {
    if (target !== gl.READ_FRAMEBUFFER) offscreen = !!buffer
  })
  wrap('uniformMatrix4fv', (_, [location, , data, offset = 0]) => {
    const owner = viewLocations.get(location)
    if (!owner) return
    const matrix = views.get(owner) ?? new Float32Array(16)
    for (let i = 0; i < 16; i++) matrix[i] = data[i + offset]
    views.set(owner, matrix)
  })
  function pose(m) {
    const origin = i => -(m[i] * m[12] + m[i+1] * m[13] + m[i+2] * m[14])
    const x = origin(0), y = origin(4), z = origin(8)
    return {
      x, y, z, yaw: Math.atan2(-m[2], m[10]), pitch: Math.asin(-m[6]),
      tableMetres: Math.hypot(x, z + 19.15),
    }
  }

  let rafStart = null
  let textures = []
  if (detail) {
    const raf = window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame = callback => raf(t => {
      rafStart = now()
      try { callback(t) } finally { rafStart = null }
    })
    for (const kind of ['Buffer', 'Program', 'Texture', 'VertexArray']) {
      const count = trace.resources[kind] = { created: 0, deleted: 0 }
      wrap('create' + kind, (_, args, result) => { if (result) count.created++ })
      wrap('delete' + kind, (_, [obj]) => { if (obj) count.deleted++ })
    }
    for (const method of ['texImage2D', 'texStorage2D', 'texSubImage2D']) {
      wrap(method, (_, args) => {
        const source = args.at(-1)
        const start = method === 'texSubImage2D' ? 4 : 3
        const w = source?.width ?? args[start]
        const h = source?.height ?? args[start + 1]
        if (w >= 256 && h >= 256) textures.push({ method, w, h, end: now() })
      })
    }
  }

  // One default-framebuffer render per application callback. The microtask
  // runs after every draw in the task, before Chromium discards the buffer.
  let batch, firstPose, finished = false
  for (const method of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) {
    const indexed = method.startsWith('drawElements')
    const instanced = method.endsWith('Instanced')
    wrap(method, (gl, args) => {
      if (offscreen || finished) return
      if (!batch) {
        batch = { firstDraw: now(), rafStart, draws: 0, triangles: 0, viewDraws: 0 }
        queueMicrotask(() => finishFrame(gl))
      }
      batch.draws++
      if (args[0] === gl.TRIANGLES) {
        batch.triangles += args[indexed ? 1 : 2] / 3 * (instanced ? args.at(-1) : 1)
      }
      const m = views.get(program)
      if (m) {
        batch.viewDraws++
        if (batch.viewDraws === 1) batch.camera = pose(m)
        if (batch.viewDraws === 2) batch.check = pose(m)
      }
    })
  }
  function readRow(gl, frame) {
    const [width, height] = frame.buffer
    const row = new Uint8Array(width * 4)
    const start = now()
    gl.readPixels(0, height >> 1, width, 1, gl.RGBA, gl.UNSIGNED_BYTE, row)
    const end = now()
    frame.row = { start, end, colours: new Set(new Uint32Array(row.buffer)).size }
  }
  function finishFrame(gl) {
    const submit = now()
    const frame = batch
    batch = null
    frame.submit = submit
    frame.buffer = [gl.drawingBufferWidth, gl.drawingBufferHeight]
    frame.phase = byId('visit').dataset.phase
    if (textures.length) {
      frame.textures = textures
      textures = []
    }
    trace.frames.push(frame)
    if (!frame.camera) throw Error('No viewMatrix found on screen draws')
    if (!firstPose) {
      firstPose = frame.camera
      if (scenario === 'skip' || detail) readRow(gl, frame)
      if (scenario === 'skip') {
        finished = true
        signal('done')
      } else if (scenario === 'explore' && entry === 'pointer') {
        const box = byId('go').getBoundingClientRect()
        signal(['click', box.x + box.width / 2, box.y + box.height / 2].join(' '))
      } else if (scenario === 'explore') signal('enter', 'go')
      else if (detail) signal('align', 'view')
      else signal('walk', 'view')
      return
    }
    if (detail) {
      if (!trace.arrived && frame.camera.tableMetres < 1.35) {
        trace.arrived = submit
        signal('arrived')
      }
      return
    }
    if (scenario === 'explore' && frame.phase === 'explore' && !trace.entered) {
      trace.entered = submit
      signal('walk', 'view')
      return
    }
    if (frame.camera.z < firstPose.z - .00001) {
      readRow(gl, frame)
      finished = true
      signal('done')
    }
  }
}

// Keep times in the same navigation-relative, high-resolution time domain.
export function snapshot() {
  const gl = document.getElementById('view').getContext('webgl2')
  const debug = gl?.getExtension('WEBGL_debug_renderer_info')
  const entries = type => performance.getEntriesByType(type)
  return {
    ...window.__hallTrace,
    date: new Date(performance.timeOrigin).toISOString(),
    renderer: debug && gl.getParameter(debug.UNMASKED_RENDERER_WEBGL),
    live: !!gl && !gl.isContextLost() && document.getElementById('flat').hidden,
    viewport: [innerWidth, innerHeight, devicePixelRatio],
    marks: entries('mark').filter(e => e.name.startsWith('alex:')).map(e =>
      ({ name: e.name, time: e.startTime, detail: e.detail })),
    paint: entries('paint').map(e => ({ name: e.name, time: e.startTime })),
    requests: [...entries('navigation'), ...entries('resource')]
      .filter(e => e.name.startsWith(location.origin + '/'))
      .map(e => ({ path: new URL(e.name).pathname, bytes: e.encodedBodySize, end: e.responseEnd })),
  }
}
