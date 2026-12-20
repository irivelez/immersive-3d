import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'

const median = numbers => {
  const sorted = numbers.toSorted((a, b) => a - b), mid = sorted.length >> 1
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}
const size = frame => frame.buffer.join('×')
const spread = values => ({ min: Math.min(...values), median: median(values), max: Math.max(...values) })

function walkStats(trace, key, memory) {
  const frames = trace.frames
  const end = frames.findIndex(f => f.submit === trace.arrived)
  const active = frames.slice(key.frames, end + 1)
  assert(active.length > 20 && active.at(-1).camera.tableMetres < 1.35, 'Incomplete manual traversal')
  const gap = i => active[i] && active[i-1] ? active[i].submit - active[i-1].submit : null
  const gaps = active.map((_, i) => gap(i)).slice(1)
  const describe = i => {
    const f = active[i]
    if (!f) return null
    return {
      frame: i + key.frames, metres: f.camera.tableMetres, buffer: size(f),
      incoming: gap(i), following: gap(i+1), callback: f.rafStart == null ? null : f.submit - f.rafStart,
    }
  }
  const levels = [[13, 1536], [9, 768], [6, 1024]].map(([threshold, pixels]) => {
    const crossing = active.findIndex(f => f.camera.tableMetres < threshold)
    assert(crossing > 0, 'Missing threshold at ' + threshold + ' m')
    const upload = active.findIndex(f => f.textures?.some(tex => tex.w === pixels && tex.h === pixels))
    return { threshold, pixels, crossing: describe(crossing), upload: describe(upload) }
  })
  const changes = frames.flatMap((f, i) => !i || size(frames[i-1]) !== size(f)
    ? [{ frame: i, phase: f.phase, buffer: size(f), ms: f.submit }] : [])
  return {
    activeFrames: active.length, levels, changes, gaps: spread(gaps),
    p95: gaps.toSorted((a, b) => a - b)[Math.ceil(gaps.length * .95)-1],
    over50: gaps.filter(x => x > 50).length, over100: gaps.filter(x => x > 100).length,
    slowest: describe(gaps.indexOf(Math.max(...gaps)) + 1),
    firstMovement: active.find(f => f.camera.z < 3 - .00001).submit,
    inspection: size(frames.find(f => f.phase === 'measure')),
    stopped: size(frames[memory[0].frame]),
    minimum: size(active.reduce((a, b) => a.buffer[0] < b.buffer[0] ? a : b)),
  }
}

export function analyse(result, method) {
  const { scenario, served, errors, trace: t } = result
  const profile = method.profiles.find(p => p.name === result.profile)
  const { frames } = t
  const first = frames[0]
  const mark = name => t.marks.find(e => e.name === 'alex:' + name)?.time
  const body = rows => rows.map(e => e.path + ' ' + e.bytes).sort()
  assert.deepEqual(errors, [])
  assert.deepEqual(t.viewport, [...profile.size, profile.dpr])
  assert.deepEqual(body(t.requests), body(served), 'Mismatch between served and encoded bodies')
  assert(t.live && /SwiftShader/.test(t.renderer), 'Expected a live SwiftShader context')
  assert(mark('interactive') >= mark('draw') && mark('draw') >= mark('constructed'))
  for (const frame of frames) {
    assert(frame.viewDraws > 1 && frame.draws >= frame.viewDraws)
    for (const axis of ['x', 'y', 'z', 'yaw', 'pitch'])
      assert(Math.abs(frame.camera[axis] - frame.check[axis]) < .001, 'View matrices disagree')
    assert(frame.buffer.every(n => n > 0))
  }
  const image = t.images.find(e => e.name === 'entrance')
  const webp = result.profile === 'desktop' ? 'arrival-wide.webp' : 'arrival-tall.webp'
  assert(t.requests.some(r => r.path.endsWith('/' + webp)))
  if (scenario !== 'skip') assert(image?.start > 0 && image.file.endsWith('/' + webp), 'Missing entrance Element Timing')
  const read = frames.find(f => f.row)
  assert(read && read.row.colours > 20 && read.row.start >= read.submit && read.row.end >= read.row.start,
    'Empty or incomplete row')
  const sample = read.row.end
  const metrics = {
    bytes: t.requests.reduce((total, r) => total + r.bytes, 0),
    bytesAtSample: t.requests.filter(r => r.end <= sample).reduce((total, r) => total + r.bytes, 0),
    still: image?.start ?? null, module: mark('module'), constructed: mark('constructed'),
    draw: mark('draw'), ready: mark('interactive'), submit: first.submit,
    firstBuffer: size(first), draws: first.draws, triangles: first.triangles,
    sample, readback: sample - read.row.start, buffer: size(read),
    longestTaskStartingBeforeReady: Math.max(0, ...t.tasks.filter(e => e.start < mark('interactive')).map(e => e.duration)),
  }
  const down = key => t.events.find(e => e.type === 'keydown' && e.key === key)
  if (scenario === 'explore' || scenario === 'skip') {
    const button = scenario === 'skip' ? 'direct' : 'go'
    const enter = result.entry === 'pointer' ? t.events.find(e => e.type === 'pointerdown') : down('Enter')
    const click = t.events.find(e => e.target === button && e.type === 'click')
    assert(enter?.trusted && enter.target === button && click?.trusted, 'Missing trusted button activation')
    metrics.entry = enter.time
    metrics.entryHandled = click.seen
    metrics.entryQueue = click.seen - enter.time
    metrics.entryToRow = sample - enter.time
    if (scenario === 'skip') {
      assert.equal(t.marks.find(m => m.name === 'alex:queued')?.detail, 'direct')
      assert(mark('queued') < first.submit && mark('queued') < mark('module'), 'Direct was not queued before module')
      assert(first.phase === 'table' && read === first && Math.abs(first.camera.z + 18) < .01)
      return metrics
    }
    assert(t.entered > click.seen && frames.some(f => f.submit === t.entered && f.phase === 'explore'))
    assert(down('w')?.time >= t.entered, 'W sent before entering stationary Explore')
    metrics.entryToExplore = t.entered - enter.time
    metrics.entryToW = down('w').time - enter.time
  }
  const key = down('w')
  const up = t.events.find(e => e.type === 'keyup' && e.key === 'w')
  assert(key?.trusted && key.focused && key.focus === 'view' && key.target === 'view' && up?.trusted)
  if (scenario !== 'detail') assert.equal(key.phase, scenario === 'explore' ? 'explore' : 'arrival')
  assert(key.frames > 0 && key.seen >= metrics.ready)
  for (const f of frames.slice(0, key.frames)) {
    const { x, y, z, yaw, pitch } = f.camera
    if (scenario !== 'detail') assert(Math.hypot(yaw - first.camera.yaw, pitch - first.camera.pitch) < .001,
      'Visitor turned before W')
    assert(Math.hypot(x, y - 1.6, z - 3) < .001, 'Visitor moved before W')
  }
  assert(up.seen >= sample, 'W released before the sample')
  if (scenario === 'detail') {
    assert(up.seen >= t.arrived && read === first)
    metrics.walk = walkStats(t, key, result.memory)
  } else {
    assert(read.submit > key.seen && read.camera.z < first.camera.z - .00001, 'No rendered movement after W')
    metrics.stationarySubmissions = key.frames
    metrics.readyToW = key.time - metrics.ready
    metrics.w = key.time
    metrics.wQueue = key.seen - key.time
    metrics.wToSubmit = read.submit - key.time
    metrics.wToRow = sample - key.time
    metrics.handledToRow = sample - key.seen
    metrics.motion = read.submit
    metrics.forwardMetres = first.camera.z - read.camera.z
  }
  return metrics
}

function number(n) {
  return Number.isFinite(n) ? Math.round(n).toLocaleString('en-US') : '—'
}
function distribution(values) {
  const rows = values.filter(Number.isFinite)
  if (!rows.length) return '—'
  const { min, median: mid, max } = spread(rows)
  return number(mid) + (min === max ? '' : ' (' + number(min) + '–' + number(max) + ')')
}
function processMiB(sample) {
  if (sample.unavailable.length) return '—'
  return (Object.values(sample.pssKiB).reduce((a, b) => a + b, 0) / 1024).toFixed(1)
}
function liveObjects(sample) {
  return ['Texture', 'Buffer', 'Program', 'VertexArray'].map(kind => {
    const count = sample.resources[kind]
    return count.created - count.deleted
  }).join(' / ')
}

export function writeReport(out, metadata, results) {
  const text = []
  const add = line => text.push(line, '')
  function table(header, rows) {
    const line = columns => '| ' + columns.join(' | ') + ' |'
    text.push(line(header), line(header.map(() => '---')), ...rows.map(line), '')
  }
  const list = (group, key) => group.map(r => r.metrics[key])
  const label = r => r.profile + ' · ' + r.build
  const groupBy = rows => [...Map.groupBy(rows, label).values()]
  const groupsFor = scenario => groupBy(results.filter(r => r.scenario === scenario))
  const entrance = groupsFor('entrance')
  const explore = groupsFor('explore')
  const skip = groupsFor('skip')
  const detail = results.filter(r => r.scenario === 'detail')
  const bytes = Math.max(...results.map(r => r.metrics.bytes))
  const lines = (groups, metrics) => groups.map(g => [
    label(g[0]), g.length, ...metrics.map(key => distribution(list(g, key))),
  ])
  add('# Alejandría browser measurements')
  if ([...entrance, ...explore, ...skip].some(group => group.length < 3))
    add('**Pilot only.** At least one cold scenario has fewer than three fresh launches.')
  add('Each visit uses a fresh Chromium ' + results[0].browser + ' process with SwiftShader software rendering. ' +
    'Network settings come from the kit. These measurements exclude the display, physical input hardware, mobile CPU, radio and public network.')
  table(['Profile', 'CSS viewport', 'DPR', 'Download', 'Added latency'], metadata.profiles
    .filter(p => results.some(r => r.profile === p.name))
    .map(p => [p.name, p.size.join(' × '), p.dpr, p.mbps + ' Mbps', p.latencyMs + ' ms']))
  add('Times are in milliseconds from navigation unless an interval is named. Each cell gives the median and, when different, the observed range. ' +
    'All intervals were calculated within a visit. A dash means no observation. The largest response body total was **' +
    number(bytes) + ' bytes** against the 650,000-byte startup ceiling. Totals include compressed bodies, excluding HTTP headers.')
  if (entrance.length) {
    add('## Held W from the doorway')
    add('The canvas has focus and every camera position before W is checked against the stationary doorway. The code sends W after the first live submission and holds it through the first forward camera change. The old walk button is never used for this comparison.')
    table(['Profile · site', 'n', 'Bytes', 'WebP', 'First draw', 'Ready', 'Draws', 'Triangles', 'First buffer'],
      entrance.map(g => [...lines([g], ['bytes', 'still', 'draw', 'ready', 'draws', 'triangles'])[0], [...new Set(list(g, 'firstBuffer'))].join(', ')]))
    table(['Profile · site', 'n', 'W time', 'Input queue', 'W to motion submit', 'W to readback', 'Navigation to readback', 'Motion buffer'],
      entrance.map(g => [...lines([g], ['w', 'wQueue', 'wToSubmit', 'wToRow', 'sample'])[0], [...new Set(list(g, 'buffer'))].join(', ')]))
    add('The input queue can dominate a cold software-rendered run. Multiple stationary frames can be submitted before Chromium dispatches W. The raw records include each timestamp and the number of such submissions.')
    const deltas = []
    for (const p of metadata.profiles) {
      const runs = results.filter(r => r.scenario === 'entrance' && r.profile === p.name)
      for (const c of runs.filter(r => r.build === 'candidate')) {
        const b = runs.find(r => r.round === c.round && r.build === 'baseline')
        if (b) deltas.push([p.name, c.round, ...['bytes', 'ready', 'wQueue', 'wToRow', 'sample'].map(k => number(c.metrics[k] - b.metrics[k]))])
      }
    }
    if (deltas.length) {
      add('### Candidate minus baseline in each adjacent pair')
      table(['Profile', 'Round', 'Bytes', 'Ready', 'Input queue', 'W to readback', 'Navigation to readback'], deltas)
    }
  }
  if (explore.length) {
    const action = metadata.settings.entry === 'pointer' ? 'mouse press' : 'Enter keydown'
    add('## Explore, then held W')
    add('A trusted ' + action + ' activates the primary button. The test waits for an Explore frame still at the door and for the button input to finish before pressing W. Entry to W includes that deliberate wait and test-driver overhead. The archived button started walking by itself.')
    table(['Profile · site', 'n', 'Entry time', 'Entry to Explore submit', 'Entry to W', 'W to readback', 'Entry to readback', 'Navigation to readback'],
      lines(explore, ['entry', 'entryToExplore', 'entryToW', 'wToRow', 'entryToRow', 'sample']))
  }
  if (skip.length) {
    add('## Direct table while loading')
    add('A trusted Enter key activates the table button before the application module executes. The first live frame must already show the table camera.')
    table(['Profile · site', 'n', 'Entry time', 'First draw', 'Ready', 'Entry to readback', 'Navigation to readback', 'Table buffer'],
      skip.map(g => [...lines([g], ['entry', 'draw', 'ready', 'entryToRow', 'sample'])[0], [...new Set(list(g, 'buffer'))].join(', ')]))
  }
  if (detail.length) {
    add('## Separate entrance and walk diagnostics')
    add('One additional cold process per site and profile samples the stationary first frame. After that readback the test holds W to within 1.35 m of the table centre. A mouse drag first levels the new portrait heading with the aisle. The rail needs no correction. There are no screenshots, forced readbacks or memory samples during movement.')
    table(['Profile · site', 'First live readback', 'Walk frames', 'Median gap', 'p95 gap', 'Max gap', 'Gaps >50 / >100 ms', 'First → smallest → stopped → inspection'],
      detail.map(r => {
        const m = r.metrics, w = m.walk
        return [label(r), number(m.sample), w.activeFrames, number(w.gaps.median), number(w.p95), number(w.gaps.max), w.over50 + ' / ' + w.over100,
          [m.firstBuffer, w.minimum, w.stopped, w.inspection].join(' → ')]
      }))
    add('Gaps are between successive draw submissions during W. The 95th percentile uses nearest rank. Use the raw frame records to inspect resolution changes. A recording frame rate would not give this timing.')
    add('### Dial detail')
    add('The table shows when the camera crosses each distance and when a matching square texture is first submitted during the walk. Callback time includes synchronous browser and graphics waits. An upload may be delayed until a mesh is visible. Neighbouring frame times alone cannot identify the cause of a stall.')
    table(['Profile · site', 'Threshold', 'Texture side', 'Crossing gap', 'Upload at', 'Upload callback', 'Gap into upload', 'Gap after upload', 'Buffer'],
      detail.flatMap(r => r.metrics.walk.levels.map(l => [
        label(r), l.threshold + ' m', l.pixels + ' px', number(l.crossing.incoming), l.upload ? l.upload.metres.toFixed(2) + ' m' : '—',
        number(l.upload?.callback), number(l.upload?.incoming), number(l.upload?.following), l.upload?.buffer ?? '—',
      ])))
    add('### Repeat visits')
    add('Cycle 0 pauses at the end of the walk. Each subsequent cycle starts over, goes directly to the table, opens measurement, returns and pauses. A frame is required at every step. The table includes browser-side instrumentation and follows forced JS garbage collection. Compare equivalent visits from cycle 1 onward.')
    table(['Profile · site', 'Cycle', 'JS heap MiB', 'Backing MiB', 'Browser PSS MiB', 'DOM nodes', 'Listeners', 'Textures / buffers / programs / VAOs'],
      detail.flatMap(r => r.memory.map(s => [
        label(r), s.cycle, (s.heap.usedSize / 1048576).toFixed(2), (s.heap.backingStorageSize / 1048576).toFixed(2),
        processMiB(s), s.dom.nodes, s.dom.jsEventListeners, liveObjects(s),
      ])))
    add('PSS sums proportional resident memory for the processes reported by Chromium. A missing process suppresses the total. The WebGL object counts subtract explicit deletion calls from creations. These snapshots cannot establish peak memory, GPU allocations or long-term leak behaviour.')
  }
  add('## Measurement boundaries')
  add('All HTTP resources are served from a nested loopback path with cache disabled and service workers blocked. Code, HTML and CSS use gzip level 9. Browser-reported encoded sizes are matched to the served bodies. External requests fail the test. The self-contained HTML has a different size and loading path.')
  add('WebP uses Element Timing. First draw and ready are application marks. Queue time runs from the trusted keyboard event timestamp to the capture listener. A change in the rendered view matrix must move the camera forward. The probe reads a centre row of the actual WebGL buffer and checks colour variation. Synchronous readback forces completion and adds work. No compositor or input-to-photon time is measured.')
  add('See [method.json](method.json) for file hashes, trial order and host limits. [summary.json](summary.json) indexes the numbered trial records containing raw inputs, cameras, resources and browser tasks.')
  writeFileSync(join(out, 'report.md'), text.join('\n'))
  writeFileSync(join(out, 'summary.json'), JSON.stringify(results.map(r => ({ id: r.id, ...r.metrics })), null, 2) + '\n')
  if (bytes > 650_000) {
    console.error('Exceeded the 650,000-byte entry budget with', bytes, 'encoded bytes')
    process.exitCode = 1
  }
}
