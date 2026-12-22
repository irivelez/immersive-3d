/**
 * Run at the repo root with the pinned Node after ./scripts/setup.
 *
 *   BAY_ASSETS=/absolute/bake node studio/bake/compare.mjs auto path/to/S5_reveal.jpg studio/out/compare
 *   BAY_ASSETS=/absolute/bake node studio/bake/compare.mjs 'auto?tier=auto' path/to/views-directory studio/out/compare
 *   node studio/bake/compare.mjs 'http://localhost:5173/bay.html' path/to/S5_reveal.jpg studio/out/compare
 *
 * "auto" builds and serves a temporary static bay. Append a query (auto?...) for
 * variants. A capture always uses the authored shot, 1920 × 1080, DPR 1.
 * Only the JPEGs are sized for Git. Keep the lossless images and JSON local.
 */
import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { checkMatched, measure, regions } from './compare-metrics.mjs'
import { chromium } from '@playwright/test'
import { build, preview as serve } from 'vite'

const [target, source, output] = process.argv.slice(2)
if (!target || !source || !output) {
  throw new Error('Usage: node studio/bake/compare.mjs auto|URL S5_reveal.jpg|VIEWS_DIR OUTPUT_DIR')
}
const pair = (await stat(source)).isDirectory()
  ? JSON.parse(await readFile(join(source, 'views.json'), 'utf8')) : null
const touch = process.env.BAY_TOUCH === '1'
const reviewOnly = process.env.BAY_REVIEW_ONLY === '1'
const viewport = { width: 1920, height: 1080 }
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex')

async function launch() {
  const args = ['--enable-unsafe-swiftshader', '--force-color-profile=srgb']
  if (process.env.BAY_CHROMIUM) {
    return chromium.launch({ executablePath: process.env.BAY_CHROMIUM, args: [...args, '--use-angle=swiftshader'] })
  }
  try {
    return await chromium.launch({ args })
  } catch (shellError) {
    try {
      return await chromium.launch({ channel: 'chrome', args })
    } catch (chromeError) {
      throw new AggregateError([shellError, chromeError], 'Cannot start the Playwright shell or Chrome')
    }
  }
}

async function capture(page, url) {
  const errors = []
  const manifestURL = new URL('./bake/bay.json', url).href
  let manifest
  page.on('response', response => {
    // Save this small response before large streamed assets can evict its body.
    if (response.url() === manifestURL) manifest = response.body().catch(() => null)
  })
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text())
  })
  const response = await page.goto(url.href, { waitUntil: 'domcontentloaded' })
  if (!response?.ok()) throw new Error(`Could not load bay.html (HTTP ${response?.status()})`)
  try {
    await page.waitForFunction(() => window.__bay?.ready, null, { timeout: 120_000 })
  } catch (error) {
    throw new Error(`Bay did not render. ${errors.join('\n')} ${await page.locator('body').innerText()}`, { cause: error })
  }
  const metrics = await page.evaluate(async () => {
    // Allow the compositor to present the final frame, even with an on-demand renderer.
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    const gl = document.querySelector('canvas')?.getContext('webgl2')
    if (!gl || gl.isContextLost()) throw new Error('No active WebGL 2 context')
    if (window.__bay.failed) throw new Error('One or more lightmap refinements failed')
    const ext = gl.getExtension('WEBGL_debug_renderer_info')
    return {
      bay: window.__bay, coarsePointer: matchMedia('(pointer:coarse)').matches,
      settledMs: performance.now(),
      renderer: gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER),
      width: gl.drawingBufferWidth,
      height: gl.drawingBufferHeight,
      resources: performance.getEntries().filter(r => ['resource', 'navigation'].includes(r.entryType)).map(r => ({
        path: new URL(r.name).pathname, bodyBytes: r.encodedBodySize, transferBytes: r.transferSize,
      })),
    }
  })
  if (metrics.width !== viewport.width || metrics.height !== viewport.height) {
    throw new Error(`Expected a 1920 × 1080 drawing buffer, got ${metrics.width} × ${metrics.height}`)
  }
  if (metrics.coarsePointer !== touch) throw new Error('Unexpected pointer capabilities during capture')
  const frame = await page.screenshot({ type: 'png', timeout: 240_000 })
  if (errors.length) throw new Error(errors.join('\n'))
  return { frame, metrics, manifest: await manifest }
}

// Decode both images with the same browser and compare the display-referred
// sRGB bytes at native resolution. No balancing, registration or cropping.
async function compare({ cycles, browser, width, height, title, boxes, reviewOnly }) {
  function context(w, h) {
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    return canvas.getContext('2d', { alpha: false, colorSpace: 'srgb' })
  }
  const pixels = context(width, height)
  async function decode(src) {
    const image = new Image()
    image.src = src
    await image.decode()
    if (image.naturalWidth !== width || image.naturalHeight !== height) {
      throw new Error(`Expected ${width} × ${height}, got ${image.naturalWidth} × ${image.naturalHeight}`)
    }
    pixels.drawImage(image, 0, 0)
    return { image, rgba: pixels.getImageData(0, 0, width, height).data }
  }
  const a = await decode(cycles)
  const b = await decode(browser)
  const review = compact(pixels.canvas)
  const diff = pixels.createImageData(width, height)
  const stats = window.measure(a.rgba, b.rgba, width, height, boxes, diff.data)
  pixels.putImageData(diff, 0, 0)
  const difference = reviewOnly ? null : pixels.canvas.toDataURL('image/png')
  // Gain is only for the third panel. Keep the archived difference at 1×.
  for (let i = 0; i < diff.data.length; i++) diff.data[i] *= 3
  pixels.putImageData(diff, 0, 0)
  const panels = [
    ['Cycles  /  ' + title, a.image], ['WebGL 2  /  ' + title, b.image],
    ['Absolute RGB difference × 3    MAE ' + stats.mae.toFixed(2), pixels.canvas],
  ]
  const w = 768, h = 432, gutter = 16, header = 58
  const strip = context(w * 3 + gutter * 4, h + header + gutter)
  strip.fillStyle = '#15171a'
  strip.fillRect(0, 0, strip.canvas.width, strip.canvas.height)
  strip.imageSmoothingQuality = 'high'
  strip.fillStyle = '#f6f3ef'
  strip.font = 'bold 27px sans-serif'
  panels.forEach(([label, image], index) => {
    const x = gutter + (w + gutter) * index
    strip.fillText(label, x, header - 18)
    strip.drawImage(image, x, header, w, h)
  })
  function compact(canvas) {
    for (let quality = 94; quality >= 18; quality -= 4) {
      const result = canvas.toDataURL('image/jpeg', quality / 100)
      if (atob(result.split(',')[1]).length <= 295_000) return result
    }
    throw new Error('Review JPEG exceeds the preview budget')
  }
  return { stats, difference, preview: compact(strip.canvas), review }
}

async function run(browser, base, pose) {
  const url = new URL(base)
  const view = pair?.views[pose]
  if (pair) {
    if (pose === 's5') url.searchParams.delete('view')
    else url.searchParams.set('view', pose)
  }
  const title = { s5: 'S5 entrance', mid: 'Bay 15', up: 'Clerestory',
    ashlar: 'Entrance and door', courses: 'Limestone courses', paving: 'Paving', grille: 'Bronze grille' }[pose] ?? 'Diagnostic'
  const reference = await readFile(pair ? join(source, view.file) : source)
  const hashes = { cycles: sha256(reference) }
  if (pair && hashes.cycles !== view.sha256) throw new Error('Cycles review file does not match views.json')
  const page = await browser.newPage({ viewport, hasTouch: touch, deviceScaleFactor: 1, serviceWorkers: 'block' })
  try {
    const { frame, metrics, manifest } = await capture(page, url)
    hashes['browser.png'] = sha256(frame)
    if (pair) {
      if (!manifest) throw new Error('Could not verify the manifest served to the viewer')
      hashes.manifest = sha256(manifest)
      checkMatched(JSON.parse(manifest.toString()), pair, pose, metrics.bay)
    }
    await page.goto('about:blank')
    // Install the same pure measurement function exercised by the Node tests.
    await page.addScriptTag({ content: 'window.measure = ' + measure.toString() })
    const { stats, difference, preview, review } = await page.evaluate(compare, {
      cycles: 'data:image/jpeg;base64,' + reference.toString('base64'),
      browser: 'data:image/png;base64,' + frame.toString('base64'),
      title, boxes: pair ? regions[pose] ?? {} : {}, reviewOnly, ...viewport,
    })
    const fromUrl = data => Buffer.from(data.split(',')[1], 'base64')
    const files = { 'comparison.jpg': fromUrl(preview), 'browser.jpg': fromUrl(review) }
    if (!reviewOnly) Object.assign(files, { 'browser.png': frame, 'difference.png': fromUrl(difference) })
    const prefix = pair ? pose + '-' : ''
    for (const [name, data] of Object.entries(files)) {
      await writeFile(join(output, prefix + name), data)
      hashes[name] = sha256(data)
    }
    const report = { browser: browser.version(), query: url.search, ...metrics, reference: pair, stats, sha256: hashes }
    await writeFile(join(output, prefix + 'metrics.json'), JSON.stringify(report, null, 2) + '\n')
    console.log({ pose, output, renderer: metrics.renderer, stats, sha256: hashes })
  } finally {
    await page.close()
  }
}

let server, browser, temporary
try {
  let url
  if (target === 'auto' || target.startsWith('auto?')) {
    temporary = await mkdtemp(join(tmpdir(), 'bay-static-'))
    const config = {
      configFile: 'apps/web/vite.bay.config.mjs', logLevel: 'error',
      build: { outDir: temporary },
      preview: { host: '127.0.0.1', port: 0, open: false },
    }
    await build(config)
    server = await serve(config)
    url = new URL('bay.html' + target.slice(4), server.resolvedUrls.local[0])
  } else {
    url = new URL(target)
  }
  url.searchParams.set('capture', '1')
  browser = await launch()
  await mkdir(output, { recursive: true })
  const poses = pair ? Object.keys(pair.views) : [url.searchParams.get('view') ?? 's5']
  if (pair && !(['s5', 'mid'].every(name => poses.includes(name)) ||
                ['ashlar', 'paving', 'grille'].every(name => poses.includes(name)))) {
    throw new Error('The matched set must include both primary views or all three material details')
  }
  for (const pose of poses) {
    await run(browser, url, pose)
  }
} finally {
  await browser?.close()
  await server?.close()
  if (temporary) await rm(temporary, { recursive: true, force: true })
}
