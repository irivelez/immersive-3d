// Measure one entry for M4: time to the first composed frame, frame times
// over a scripted walk, bytes transferred and the GPU renderer. See
// "Measuring an entry" in README.md. One cold browser per run.
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, readdirSync, realpathSync, writeFileSync } from 'node:fs'
import { cpus, platform, release, totalmem } from 'node:os'
import { dirname, extname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { gzipSync } from 'node:zlib'
import { chromium } from 'playwright'
import { kitData, serve } from './site.mjs'
import { installMeter } from '../../apps/web/src/delivery/meter.ts'
import { SOFTWARE_RENDERER, isTierId } from '../../apps/web/src/delivery/tiers.ts'

const root = fileURLToPath(new URL('../..', import.meta.url))
// site.mjs serves every route under this nested path.
const PREFIX = '/museum/visit/'
const TEXT = ['.html', '.css', '.js', '.mjs', '.json', '.svg', '.txt']
const TYPES = {
  '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.txt': 'text/plain', '.webp': 'image/webp',
  '.jpg': 'image/jpeg', '.png': 'image/png', '.woff': 'font/woff', '.woff2': 'font/woff2',
  '.glb': 'model/gltf-binary', '.wasm': 'application/wasm', '.ktx2': 'image/ktx2',
}
// How each known entry signals its first composed frame, and what a visitor
// does before walking. A delivery:composed mark always wins when present.
const PRESETS = {
  'bay.html': { ready: 'bay' },
  'index.html': { ready: 'alex', start: '#go', started: '#visit[data-phase="explore"]' },
  'monumental.html': { ready: 'greybox' },
}
// Fractions of the walk. Turns and strafes cancel, so the visitor ends up
// further down the same axis and the entry keeps drawing every frame.
const CHOREOGRAPHY = [
  ['w', .30], ['ArrowLeft', .08], ['w', .12], ['drag', .10], ['ArrowRight', .08],
  ['a', .07], ['d', .07], ['s', .08], ['w', .10],
]

// Same compression policy as site.mjs, for any built folder. site.mjs's
// prepare() also checks the archived baseline and requires index.html.
function load(dir) {
  const routes = new Map()
  const base = realpathSync(dir)
  for (const entry of readdirSync(base, { recursive: true, withFileTypes: true })) {
    assert(!entry.isSymbolicLink(), 'Use a standalone folder: ' + entry.name)
    if (!entry.isFile()) continue
    const path = join(entry.parentPath, entry.name)
    const name = relative(base, path).split(sep).join('/')
    const raw = readFileSync(path)
    const ext = extname(name)
    const gzip = TEXT.includes(ext)
    routes.set(PREFIX + name, {
      name, gzip, body: gzip ? gzipSync(raw, { level: 9 }) : raw, type: TYPES[ext] ?? 'application/octet-stream',
    })
  }
  return { routes }
}

const sum = (list, key) => list.reduce((total, item) => total + (item[key] ?? 0), 0)

export async function measure(o) {
  const { profiles } = kitData(join(root, 'docs/production'))
  const profile = profiles.find(p => p.name === o.profile)
  assert(profile, 'Unknown --profile ' + o.profile)
  assert(['none', 'profile'].includes(o.network), 'Use --network none or profile')
  assert(o.walk > 0 && o.timeout > 0 && o.settle >= 0)
  let server, target
  if (o.url) target = new URL(o.url)
  else {
    assert(o.dir && o.page, 'Give --dir and --page, or --url')
    server = await serve(load(o.dir))
    assert.equal(new URL(server.url).pathname, PREFIX)
    target = new URL(o.page, server.url)
  }
  if (o.tier) target.searchParams.set('tier', o.tier)
  for (const pair of o.query) {
    const at = pair.indexOf('=')
    target.searchParams.set(at < 0 ? pair : pair.slice(0, at), at < 0 ? '' : pair.slice(at + 1))
  }
  const page = target.pathname.split('/').at(-1) || 'index.html'
  const preset = { ...PRESETS[page], ...(o.ready && { ready: o.ready }), ...(o.start && { start: o.start, started: null }) }
  const ready = preset.ready ?? 'draw'
  assert(['mark', 'bay', 'alex', 'greybox', 'draw'].includes(ready), 'Unknown --ready ' + ready)
  const result = {
    schema: 1, started: new Date().toISOString(), entry: page, url: target.href,
    tier: { requested: o.tier ?? null, known: o.tier ? isTierId(o.tier) : null, page: null },
    profile, network: o.network === 'profile' ? { latencyMs: profile.latencyMs, mbps: profile.mbps } : 'loopback, unthrottled',
    walkSeconds: o.walk, ready,
    host: { platform: platform(), release: release(), cpu: cpus()[0]?.model, cores: cpus().length, memoryGB: Math.round(totalmem() / 2 ** 30) },
    browser: null, gpu: null, label: null, composed: null, frames: null, payload: null, app: null, errors: [],
  }

  const headless = !o.headed
  // Keep a headed window measuring at full rate while another window covers it.
  const args = ['--disable-background-networking', '--disable-renderer-backgrounding',
    '--disable-backgrounding-occluded-windows', '--disable-background-timer-throttling']
  if (!o.channel) args.push('--enable-unsafe-swiftshader')
  const browser = await chromium.launch({ headless, channel: o.channel, args })
  result.browser = { name: 'chromium', version: browser.version(), channel: o.channel ?? 'bundled', headless }
  const errors = result.errors
  try {
    const phone = profile.name === 'phone'
    const context = await browser.newContext({
      viewport: { width: profile.size[0], height: profile.size[1] }, deviceScaleFactor: profile.dpr,
      isMobile: phone, hasTouch: phone, serviceWorkers: 'block', reducedMotion: 'no-preference',
    })
    await context.route('**/*', route => {
      const url = new URL(route.request().url())
      if (url.origin === target.origin || ['data:', 'blob:'].includes(url.protocol)) return route.continue()
      errors.push('Blocked request outside the measured origin: ' + url.origin)
      return route.abort()
    })
    const tab = await context.newPage()
    tab.on('pageerror', error => errors.push('Page error: ' + error.message))
    tab.on('crash', () => errors.push('Renderer crashed'))
    tab.on('response', response => {
      if (response.status() >= 400 && !response.url().endsWith('/favicon.ico'))
        errors.push('HTTP ' + response.status() + ' ' + new URL(response.url()).pathname)
    })

    // Bytes on the wire per request, headers included, from the browser itself.
    const cdp = await context.newCDPSession(tab)
    const wire = new Map()
    cdp.on('Network.requestWillBeSent', e => wire.set(e.requestId, { url: e.request.url, type: e.type }))
    cdp.on('Network.responseReceived', e => {
      const r = wire.get(e.requestId)
      if (r) Object.assign(r, { status: e.response.status, serviceWorker: e.response.fromServiceWorker })
    })
    cdp.on('Network.loadingFinished', e => { const r = wire.get(e.requestId); if (r) r.bytes = e.encodedDataLength })
    cdp.on('Network.loadingFailed', e => { const r = wire.get(e.requestId); if (r) r.failed = e.errorText })
    await cdp.send('Network.enable')
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true })
    if (o.network === 'profile') {
      await cdp.send('Network.emulateNetworkConditions', {
        offline: false, latency: profile.latencyMs, downloadThroughput: profile.mbps * 1e6 / 8, uploadThroughput: 1e6,
      })
    }

    await tab.addInitScript(installMeter, { softwareSource: SOFTWARE_RENDERER.source })
    await tab.goto(target.href, { waitUntil: 'commit' })
    // Without a composed frame there is no walk, but the GPU, the signals
    // seen and the bytes so far still explain the failure.
    const composed = await tab.waitForFunction(ready => {
      const signals = window.__meter?.signals() ?? {}
      return signals.mark !== undefined || signals[ready] !== undefined
    }, ready, { timeout: o.timeout * 1000, polling: 50 }).then(() => true, () => false)
    if (!composed) errors.push('No first composed frame (' + ready + ') within ' + o.timeout + ' s')
    else {
      if (preset.start) {
        await tab.click(preset.start)
        if (preset.started) await tab.waitForSelector(preset.started, { timeout: 30_000 })
      }
      await tab.waitForTimeout(o.settle)
      await walk(tab, profile, o.walk)
    }
    const snapshot = await tab.evaluate(() => window.__meter.snapshot())
    result.app = await tab.evaluate(() => ({
      tier: document.documentElement.dataset.tier ?? null,
      delivery: window.__delivery ?? null,
      bay: window.__bay ?? null,
    }))
    result.tier.page = result.app.tier
    result.gpu = snapshot.gpu
    result.composed = snapshot.composed
    result.signals = snapshot.signals
    result.frames = snapshot.frames
    const files = [...wire.values()].filter(r => r.url.startsWith(target.origin + '/')).map(r => ({
      path: new URL(r.url).pathname, bytes: r.bytes ?? null, status: r.status ?? null,
      ...(r.failed && { failed: r.failed }), ...(r.serviceWorker && { serviceWorker: true }),
    }))
    // A dedicated worker's script arrives on the worker's own target, so the
    // page session sees the request but not its bytes. Resource Timing has them.
    const unique = files.filter((f, i) => files.findIndex(other => other.path === f.path) === i)
    result.payload = {
      cdp: {
        requests: files.length, bytes: sum(files, 'bytes'),
        unfinished: files.filter(f => f.bytes === null && !f.failed).length,
        unique: { requests: unique.length, bytes: sum(unique, 'bytes') }, files,
      },
      resourceTiming: snapshot.payload,
    }
    await context.close()
  } catch (error) {
    errors.push(error.message)
  } finally {
    await browser.close()
    server?.close()
  }
  result.label = !result.gpu ? 'no renderer recorded'
    : result.gpu.software ? 'software-rendered: not a device measurement'
    : 'hardware-rendered: ' + result.gpu.renderer
  return result
}

async function walk(tab, profile, seconds) {
  await tab.evaluate(() => {
    const view = document.getElementById('view') ?? document.querySelector('canvas')
    ;(view ?? document.body).focus({ preventScroll: true })
    window.__meter.startWalk()
  })
  // Pace every step by the clock. A slow frame delays each input, and the
  // walk must still last the requested time on a software renderer.
  const [width, height] = profile.size
  const begin = performance.now()
  let done = 0
  for (const [step, fraction] of CHOREOGRAPHY) {
    const end = begin + (done += fraction) * seconds * 1000
    if (step === 'drag') {
      // Look a quarter of the width to the right and back, as a real drag.
      const x = width / 2, y = height / 2, from = performance.now()
      await tab.mouse.move(x, y)
      await tab.mouse.down()
      for (let t = from; t < end; t = performance.now()) {
        const phase = (t - from) / (end - from)
        await tab.mouse.move(x + width / 4 * (1 - Math.abs(2 * phase - 1)), y)
        await tab.waitForTimeout(Math.max(0, Math.min(40, end - performance.now())))
      }
      await tab.mouse.move(x, y)
      await tab.mouse.up()
    } else {
      await tab.keyboard.down(step)
      await tab.waitForTimeout(Math.max(0, end - performance.now()))
      await tab.keyboard.up(step)
    }
  }
  await tab.evaluate(() => window.__meter.stopWalk())
}

function summary(r) {
  const f = r.frames
  return [
    r.label,
    'composed ' + (r.composed ? r.composed.ms + ' ms (' + r.composed.source + ')' : 'none'),
    f ? f.fps + ' fps over ' + f.windowMs + ' ms, p50 ' + f.intervals.p50 + ' p90 ' + f.intervals.p90 +
      ' p99 ' + f.intervals.p99 + ' ms, >50 ms ' + f.intervals.over50 : 'no walk',
    r.payload?.cdp ? (r.payload.cdp.bytes / 1e6).toFixed(2) + ' MB on the wire, ' + r.payload.cdp.requests + ' requests' : 'no payload',
    ...r.errors.map(e => 'error: ' + e),
  ].join('\n')
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({
    options: {
      dir: { type: 'string' }, page: { type: 'string' }, url: { type: 'string' },
      tier: { type: 'string' }, query: { type: 'string', multiple: true, default: [] },
      profile: { type: 'string', default: 'desktop' }, network: { type: 'string', default: 'none' },
      walk: { type: 'string', default: '30' }, settle: { type: 'string', default: '1000' },
      timeout: { type: 'string', default: '180' }, ready: { type: 'string' }, start: { type: 'string' },
      out: { type: 'string' }, headed: { type: 'boolean', default: false }, channel: { type: 'string' },
    },
  })
  assert(values.out, 'Give --out <file.json>')
  if (values.tier && !isTierId(values.tier))
    console.warn('Note: --tier ' + values.tier + ' is not a delivery tier. It is passed through as ?tier=.')
  const out = resolve(values.out)
  mkdirSync(dirname(out), { recursive: true })
  // Claim the file first: a run never overwrites an earlier result.
  writeFileSync(out, '', { flag: 'wx' })
  let result
  try {
    result = await measure({
      ...values, dir: values.dir && resolve(values.dir), walk: Number(values.walk),
      settle: Number(values.settle), timeout: Number(values.timeout),
    })
  } catch (error) {
    result = { schema: 1, started: new Date().toISOString(), label: 'not measured', errors: [error.message] }
  }
  writeFileSync(out, JSON.stringify(result, null, 2) + '\n')
  console.log(summary(result) + '\nWrote ' + out)
  process.exitCode = result.errors.length || !result.composed ? 1 : 0
}
