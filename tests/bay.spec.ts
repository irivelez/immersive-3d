import { expect, test } from '@playwright/test'
import { build, createServer } from 'vite'
import { DataTexture } from 'three'
import { distanceTo, loadPages, mapForWorker, refinements, stream, type Resident } from '../apps/web/src/bay/stream'
import type { Asset } from '../apps/web/src/bay/lighting'

const configFile = 'apps/web/vite.bay.config.mjs'

test('the bay has an isolated HTML entry and bundled decoder worker', async () => {
  const buildResult = await build({ configFile, logLevel: 'error', build: { write: false } })
  if (!('output' in buildResult)) throw new Error('Expected a single isolated bay build')
  const files = buildResult.output.map(file => file.fileName)
  expect(files.filter(name => name.endsWith('.html'))).toEqual(['bay.html'])
  expect(files.some(name => /^assets\/decode\.worker-.*\.js$/.test(name))).toBe(true)
  expect(files).not.toContain('bake/log.txt')
})

function resident(index: number): Resident {
  const coarse = new DataTexture()
  return {
    page: { start: index * 9, end: (index + 1) * 9, mesh: 'mesh', light: String(index), preview: 'small',
      atlas: { size: 512 } },
    uniform: { value: coarse }, coarse,
  }
}

const assets = Object.fromEntries([0, 1, 2, 3].map(i =>
  [String(i), { file: i + '.exr', bytes: i === 3 ? 20_000_000 : 1_000_000, sha256: '' }]))
const settle = () => new Promise(resolve => setImmediate(resolve))

test('bound simultaneous page decoders and preserve order', async () => {
  const pages = [0, 1, 2, 3].map(i => resident(i).page)
  for (const mobile of [true, false]) {
    let active = 0, peak = 0
    const result = await loadPages(pages, mobile, async page => {
      peak = Math.max(peak, ++active)
      await settle()
      active--
      return page.light
    })
    expect(result).toEqual(['0', '1', '2', '3'])
    expect(peak).toBe(mobile ? 1 : 2)
  }
})

test('a small EXR still pays its full decoded cost when a closer page takes priority', async () => {
  const pages = [resident(0), resident(1), resident(2)]
  for (const { page } of pages) page.atlas = { size: 2048 } // 32 MiB each
  const requests: string[] = []
  const refresh = stream(assets, pages, () => {}, true, async asset => {
    requests.push(asset.file)
    return new DataTexture()
  })
  refresh(7)
  await settle()
  expect(requests).toEqual(['0.exr'])
  refresh(11)
  await settle()
  expect(requests).toEqual(['0.exr', '1.exr'])
  expect(pages[0]!.uniform.value === pages[0]!.coarse).toBe(true)
})

test('load nearest first, retain previews, evict distant light and limit mobile transfer', async () => {
  const pages = [resident(1), resident(0), resident(2), resident(3)]
  const order: string[] = []
  const request = async (asset: Asset) => { order.push(asset.file); return new DataTexture() }
  const completed: number[] = []
  const refresh = stream(assets, pages, () => {}, true, request, () => completed.push(order.length))
  const first = pages[1]!
  expect(distanceTo(first.page, 4)).toBe(0)
  refresh(4)
  expect(completed).toEqual([])
  await settle()
  expect(order).toEqual(['0.exr', '1.exr'])
  expect(completed).toEqual([2])
  let freed = false
  first.uniform.value.addEventListener('dispose', () => { freed = true })
  refresh(21)
  expect(freed).toBe(false)
  refresh(30)
  await settle()
  expect(order).toEqual(['0.exr', '1.exr', '2.exr'])
  expect(freed).toBe(true)
  expect(first.uniform.value === first.coarse).toBe(true)
  expect(pages[3]!.uniform.value === pages[3]!.coarse).toBe(true)
})

test('discard a late page without replacing the visible preview', async () => {
  const page = resident(0)
  const late = new DataTexture()
  let discarded = false
  late.addEventListener('dispose', () => { discarded = true })
  const refresh = stream(assets, [page], () => {}, false, async () => late)
  refresh(1)
  refresh(60)
  await settle()
  expect(discarded).toBe(true)
  expect(page.uniform.value === page.coarse).toBe(true)
})

test('a full walk cannot silently download desktop detail on a phone', async () => {
  const pages = [0, 1, 2, 3].map(resident)
  const maps = Object.fromEntries(pages.map(({ page }) =>
    [page.light, { file: page.light, sha256: '', bytes: 10_000_000 }]))
  pages[2]!.page.atlas = { size: 1536, density: 35 }
  const firstFrame = 38_900_000
  const plan = pages.map(p => p.page)
  expect([...refinements(maps, plan, true, firstFrame)]).toEqual(['2', '0'])
  expect(refinements(maps, plan, false, firstFrame).size).toBe(4)
  const loaded: string[] = [], decoded: number[] = []
  let retained = 0, transferred = firstFrame
  const refresh = stream(maps, pages, () => {}, true, async (asset, cache) => {
    const encoded = await mapForWorker(asset, cache, async request => {
      // No HTTP cache. Count every body, including repeated downloads.
      loaded.push(request.file)
      transferred += request.bytes
      return new ArrayBuffer(request.bytes)
    })
    const worker = structuredClone(encoded, { transfer: [encoded] })
    decoded.push(worker.byteLength)
    retained = [...cache!.values()].reduce((sum, bytes) => sum + bytes.byteLength, 0)
    return new DataTexture()
  }, undefined, firstFrame)
  for (const y of [0, 10, 20, 30, 162, 30, 20, 10, 0]) {
    refresh(y)
    await settle()
  }
  expect(loaded).toEqual(['0', '2'])
  expect(decoded).toEqual(Array(4).fill(10_000_000))
  expect(retained).toBe(20_000_000)
  expect(pages[0]!.uniform.value === pages[0]!.coarse).toBe(false)
  expect(transferred).toBe(58_900_000)
})

// With an actual bake, also exercise worker delivery, on-demand drawing,
// held movement, reflection capability and shader compilation in Chromium.
if (process.env.BAY_ASSETS) {
  test.use({ launchOptions: { args: ['--enable-unsafe-swiftshader'] } })
  test('walk the streamed bay with the real export', async ({ page }) => {
    test.setTimeout(150_000)
    const server = await createServer({ configFile, logLevel: 'error', server: { host: '127.0.0.1', port: 0 } })
    const errors: string[] = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()) })
    try {
      await server.listen()
      await page.setViewportSize({ width: 640, height: 360 })
      await page.goto(new URL('bay.html', server.resolvedUrls!.local[0]!).href)
      await page.waitForFunction(() => window.__bay, null, { timeout: 90_000 })
      const start = await page.evaluate(() => window.__bay!)
      expect(start.tier).toBe('auto')
      expect(start.calls).toBeGreaterThan(1)
      const [x, eye, z] = start.position as [number, number, number]
      expect(eye).toBeCloseTo(1.6)
      await page.keyboard.down('w')
      await page.waitForFunction(initial => (window.__bay!.position as number[])[2]! < initial, z)
      await page.keyboard.up('w')
      await page.waitForFunction(() => window.__bay?.ready, null, { timeout: 60_000 })
      const end = await page.evaluate(() => window.__bay!)
      expect((end.position as number[])[0]).toBeCloseTo(x)
      expect(end.failed).toEqual(0)
      expect(end.residentAssetBytes).toBeGreaterThanOrEqual(Number(start.firstFrameAssetBytes))
      const manifest = await page.evaluate(async () => (await fetch('./bake/bay.json')).json())
      if (manifest.pages?.some((section: Resident['page']) => section.preview && distanceTo(section, -z) < 10)) {
        await page.waitForFunction(() => Number(window.__bay?.refined) > 0)
      }
      expect(errors).toEqual([])
    } finally {
      await server.close()
    }
  })
}
