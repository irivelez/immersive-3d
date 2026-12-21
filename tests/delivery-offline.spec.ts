import { expect, test } from '@playwright/test'
import { execFile, spawn, type ChildProcess } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { build } from 'vite'

// The greybox needs WebGL 2; the package needs its service worker.
test.use({
  serviceWorkers: 'allow', viewport: { width: 960, height: 540 },
  launchOptions: { args: ['--enable-unsafe-swiftshader'] },
})

// The offline packager (apps/web/offline.mjs), through its command line.
const run = promisify(execFile)
const offline = async (...args: string[]) => (await run(process.execPath, ['apps/web/offline.mjs', ...args])).stdout

type Row = {
  id: string, bytes: number, firstFrame: number, ceiling: number, fits: boolean,
  refinements: string[], omitted: { file: string, reason: string }[]
}

test('bake files per tier follow the bay: focus first, file and atlas caps, then the ceiling', async () => {
  const MB = 1_000_000
  const asset = (file: string, megabytes: number) => ({ file, bytes: Math.round(megabytes * MB), sha256: '' })
  const page = (name: string, start: number, light: number, size: number, density: number) => ({
    start, end: start + 10, mesh: 'mesh-' + name, light: 'light-' + name, preview: 'preview-' + name,
    atlas: { size, density },
  })
  // Manifest order differs from priority: a is the focus page.
  const pages = [page('c', 0, 13, 1024, 8), page('a', 10, 11, 2048, 12), page('b', 20, 9, 4096, 10), page('d', 30, 90, 4096, 5)]
  const lights: Record<string, number> = { a: 11, b: 9, c: 13, d: 90 }
  const assets: Record<string, ReturnType<typeof asset>> = {
    lut: asset('agx.bin', 1), ambient: asset('ambient.bin', 1), visibility: asset('visibility.bin', 1),
    sky: asset('sky.exr', 1), density: asset('density.bin', .1), dressing: asset('dressing.bin', 3),
  }
  for (const name of Object.keys(lights)) {
    assets['mesh-' + name] = asset('hall-' + name + '.glb', 2)
    assets['preview-' + name] = asset('preview-' + name + '.bin', 4)
    assets['light-' + name] = asset('light-' + name + '.bin', lights[name]!)
  }
  const work = mkdtempSync(join(tmpdir(), 'alexandria-plan-'))
  try {
    writeFileSync(join(work, 'bay.json'), JSON.stringify({ schema: 1, pages, assets }))
    const report = JSON.parse(await offline('sizes', '--bake', join(work, 'bay.json'), '--json'))
    const tier = (id: string): Row => report.tiers.find((row: Row) => row.id === id)
    for (const row of report.tiers as Row[]) {
      expect(row.fits).toBe(true)
      expect(row.bytes).toBeLessThanOrEqual(row.ceiling)
    }
    expect(tier('phone').refinements).toEqual(['bake/light-a.bin'])
    expect(tier('phone').omitted.map(item => [item.file, item.reason.split(' ')[0]])).toEqual([
      ['light-c.bin', 'file'], ['light-b.bin', 'atlas'], ['light-d.bin', 'file'],
    ])
    for (const id of ['desktop', 'desktop-high']) {
      expect(tier(id).refinements).toEqual(['bake/light-a.bin', 'bake/light-c.bin', 'bake/light-b.bin'])
      expect(tier(id).omitted).toEqual([expect.objectContaining({ file: 'light-d.bin', reason: 'over the 150 MB ceiling' })])
    }
    // Same first frame everywhere the bay draws; the illustrated route carries no bake.
    expect(tier('phone').firstFrame).toBe(tier('desktop').firstFrame)
    expect(tier('illustrated').refinements).toEqual([])
    expect(tier('illustrated').bytes).toBe(report.shell.bytes)
    expect(tier('phone').bytes - tier('illustrated').bytes).toBeGreaterThan(42 * MB)
  } finally {
    rmSync(work, { recursive: true, force: true })
  }
})

test.describe('a packaged entry', () => {
  test('saves itself and reopens from its service worker after the server stops', async ({ page, context }) => {
    test.setTimeout(90_000)
    const work = mkdtempSync(join(tmpdir(), 'alexandria-offline-'))
    let server: ChildProcess | undefined
    try {
      await build({
        configFile: 'apps/web/vite.monumental.mjs', logLevel: 'error',
        build: { outDir: join(work, 'build'), emptyOutDir: true },
      })
      await offline('package', '--dir', join(work, 'build'), '--tier', 'desktop', '--out', join(work, 'package'))
      server = spawn(process.execPath, [join(work, 'package', 'serve.mjs'), '--port', '0'], { stdio: ['ignore', 'pipe', 'inherit'] })
      const started = server
      const url = await new Promise<string>((resolve, reject) => {
        let printed = ''
        started.stdout!.on('data', chunk => {
          printed += chunk
          const match = printed.match(/http:\/\/127\.0\.0\.1:\d+\/monumental\.html/)
          if (match) resolve(match[0])
        })
        started.once('exit', code => reject(new Error('serve.mjs exited with ' + code)))
      })

      // Headless Chromium draws with SwiftShader, which the probe sends to the illustrated tier.
      await page.goto(url + '?tier=desktop&offline')
      const root = page.locator('html')
      await expect(root).toHaveAttribute('data-tier', 'desktop')
      await expect(root).toHaveAttribute('data-offline', 'ready', { timeout: 30_000 })
      server.kill()
      await context.setOffline(true)
      await page.reload()
      await expect(page.locator('body')).toHaveAttribute('data-ready', '', { timeout: 30_000 })
      expect(await page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true)
    } finally {
      server?.kill()
      rmSync(work, { recursive: true, force: true })
    }
  })
})
