// Run from the prepared checkout. See README.md for the serial lock and options.
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { cpus } from 'node:os'
import { createRequire } from 'node:module'
import { parseArgs } from 'node:util'
import { chromium } from 'playwright'
import { installProbe, snapshot } from './probe.mjs'
import { kitData, prepare, serve, sha256 } from './site.mjs'
import { walkStraight, repeatVisits } from './detail.mjs'
import { analyse, writeReport } from './report.mjs'

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    only: { type: 'string', default: 'entrance,explore,skip,detail' },
    runs: { type: 'string', default: '3' }, cycles: { type: 'string', default: '4' },
    entry: { type: 'string', default: 'keyboard' },
    build: { type: 'string', default: 'both' }, profile: { type: 'string', default: 'both' },
  },
})
assert.equal(positionals.length, 3, 'Expected KIT, candidate Web directory and a new output directory')
const [kit, web, out] = positionals.map(arg => resolve(arg))
const { profiles, source, hashes } = kitData(kit)
const runs = Number(values.runs), cycles = Number(values.cycles)
assert(Number.isSafeInteger(runs) && runs > 0 && Number.isSafeInteger(cycles) && cycles > 1)
assert(['keyboard', 'pointer'].includes(values.entry))
const only = values.only.split(',')
assert(only.every(s => ['entrance', 'explore', 'skip', 'detail'].includes(s)))
const builds = ['baseline', 'candidate'].filter(b => values.build === 'both' || values.build === b)
const selected = profiles.filter(p => values.profile === 'both' || values.profile === p.name)
assert(builds.length && selected.length, 'Unknown --build or --profile')
const sites = Object.fromEntries(builds.map(b =>
  [b, prepare(b === 'baseline' ? join(kit, 'baseline/Web') : web, b, hashes)]))
const jobs = []
// Adjacent same-action pairs, alternating build and profile order across rounds.
for (let i = 0; i < runs; i++) {
  for (const p of i % 2 ? selected.toReversed() : selected) {
    for (const scenario of only.filter(s => s !== 'detail')) {
      const reverse = (i + profiles.indexOf(p)) % 2
      for (const build of reverse ? builds.toReversed() : builds) {
        if (scenario !== 'explore' || build === 'candidate')
          jobs.push({ build, profile: p.name, scenario, round: i + 1, entry: scenario === 'explore' ? values.entry : 'keyboard' })
      }
    }
  }
}
if (only.includes('detail')) for (const p of selected) for (const build of builds)
  jobs.push({ build, profile: p.name, scenario: 'detail', round: 1 })
assert(jobs.length, 'The baseline has no stationary Explore button')
const digest = file => sha256(readFileSync(new URL(file, import.meta.url)))
const cgroup = name => {
  try { return readFileSync('/sys/fs/cgroup/' + name, 'utf8').trim() } catch { return null }
}
const metadata = {
  schema: 1, started: new Date().toISOString(), node: process.version, platform: process.platform,
  playwright: createRequire(import.meta.url)('playwright/package.json').version,
  cpu: cpus()[0]?.model, cpuMax: cgroup('cpu.max'), memoryMax: cgroup('memory.max'), settings: values,
  baseline: source, fixtureHash: hashes.get('fixtures.json'), profiles, jobs,
  scripts: Object.fromEntries(['run', 'probe', 'site', 'detail', 'report'].map(s => [s + '.mjs', digest(s + '.mjs')])),
  inputs: Object.fromEntries(builds.map(b => [b, sites[b].manifest])),
}
mkdirSync(out)
const save = (name, value) => writeFileSync(join(out, name + '.json'), JSON.stringify(value, null, 2) + '\n', { flag: 'wx' })
save('method', metadata)

async function measure(job, server, browser, partial) {
  const profile = profiles.find(p => p.name === job.profile)
  const { size: [width, height], dpr, latencyMs, mbps } = profile
  const phone = profile.name === 'phone'
  const context = await browser.newContext({
    viewport: { width, height }, deviceScaleFactor: dpr, isMobile: phone,
    hasTouch: phone, serviceWorkers: 'block', reducedMotion: 'no-preference',
  })
  const page = await context.newPage()
  page.setDefaultTimeout(40_000)
  await context.route('**/*', route => {
    const url = new URL(route.request().url())
    if (url.origin === server.origin || ['data:', 'blob:'].includes(url.protocol)) return route.continue()
    partial.errors.push('Blocked request outside the local server')
    return route.abort()
  })
  page.on('response', r => { if (r.status() >= 400) partial.errors.push('HTTP ' + r.status()) })
  page.on('pageerror', e => partial.errors.push(e.message))
  const cdp = await context.newCDPSession(page)
  await cdp.send('Network.enable')
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true })
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false, latency: latencyMs, downloadThroughput: mbps * 1e6 / 8, uploadThroughput: 1e6,
  })

  // A one-way CDP binding lets the page request genuine Playwright keyboard
  // input immediately after a draw. There is no synthetic KeyboardEvent.
  const done = Promise.withResolvers()
  let pending = Promise.resolve()
  await cdp.send('Runtime.enable')
  await cdp.send('Runtime.addBinding', { name: '__hallAction' })
  cdp.on('Runtime.bindingCalled', ({ name, payload }) => {
    if (name !== '__hallAction') return
    pending = pending.then(async () => {
      const [action, x, y] = payload.split(' ')
      switch (action) {
        case 'click': return page.mouse.click(Number(x), Number(y))
        case 'enter': return page.keyboard.press('Enter')
        case 'walk': return page.keyboard.down('w')
        case 'align': return walkStraight(page, job.build, profile)
        case 'arrived':
        case 'done':
          if (job.scenario !== 'skip') await page.keyboard.up('w')
          done.resolve()
          return
        default: throw Error('Unknown action ' + payload)
      }
    }).catch(done.reject)
  })
  page.on('pageerror', done.reject)
  page.on('crash', () => done.reject(Error('Renderer crashed')))
  await page.addInitScript(installProbe, job)
  const deadline = setTimeout(() => done.reject(Error('Timed out awaiting verified motion or skip')),
    job.scenario === 'detail' ? 180_000 : 60_000)
  try {
    await Promise.all([page.goto(server.url, { waitUntil: 'commit' }), done.promise])
    clearTimeout(deadline)
    if (job.scenario === 'detail')
      partial.memory = await repeatVisits(page, cdp, browser, cycles)
    partial.trace = await page.evaluate(snapshot)
  } catch (error) {
    partial.trace = await page.evaluate(snapshot).catch(() => null)
    throw error
  } finally {
    clearTimeout(deadline)
    await context.close()
  }
}

const results = []
for (const [i, job] of jobs.entries()) {
  const id = [String(i + 1).padStart(2, '0'), job.scenario, job.profile, job.build, job.round].join('-')
  console.log('Starting', id)
  const server = await serve(sites[job.build])
  const result = { id, ...job, served: server.served, errors: [] }
  let browser
  try {
    browser = await chromium.launch({ headless: true, args: ['--enable-unsafe-swiftshader', '--disable-background-networking'] })
    result.browser = browser.version()
    await measure(job, server, browser, result)
    result.metrics = analyse(result, metadata)
    results.push(result)
    console.log('Verified', id, Math.round(result.metrics.sample), 'ms to row,', result.metrics.bytes, 'body bytes')
  } catch (error) {
    result.failure = error.message
    throw error
  } finally {
    try { save(id, result) } finally {
      server.close()
      await browser?.close()
    }
  }
}
writeReport(out, metadata, results)
