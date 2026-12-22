#!/usr/bin/env node
// Screenshots of a built tour in headless Chromium, for reviews and pull requests.
//   node apps/web/scripts/tour-capture.mjs DIST OUTDIR [--size 1440x810] POINT[:YAW:PITCH] ...
// DIST is a folder from `npm run build:tour -w apps/web` with its panoramas. Each POINT opens
// in a fresh page at its start view, turned by YAW and PITCH degrees when given, and is
// saved as OUTDIR/POINT.png once its sharpest image shows. OUTDIR/capture.json records the
// browser, the WebGL renderer (SwiftShader means software rendering), the drawing-buffer
// size and the commit, which a caption should repeat.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { extname, join, resolve } from 'node:path'
import { chromium } from '@playwright/test'

const args = process.argv.slice(2)
const sizeAt = args.indexOf('--size')
const [width, height] = (sizeAt >= 0 ? args.splice(sizeAt, 2)[1] : '1440x810').split('x').map(Number)
const [dist, outDir, ...shots] = args
if (!dist || !outDir || !shots.length) {
  console.error('usage: tour-capture.mjs DIST OUTDIR [--size WxH] POINT[:YAW:PITCH] ...')
  process.exit(2)
}
mkdirSync(outDir, { recursive:true })
const origin = 'https://tour.test/'
const types = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.jpg':'image/jpeg', '.json':'application/json' }
const listed = existsSync(join(dist, 'panos/index.json')) ? JSON.parse(readFileSync(join(dist, 'panos/index.json'), 'utf8')) : null
let commit = 'unknown'
try { commit = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { encoding:'utf8' }).trim() } catch {}

const browser = await chromium.launch({ args:['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] })
const record = { browser:`Chromium ${browser.version()} (headless)`, viewport:[width, height], deviceScaleFactor:1, commit, captures:[] }
for (const shot of shots) {
  const [id, yaw = '0', pitch = '0'] = shot.split(':')
  const page = await browser.newPage({ viewport:{ width, height }, deviceScaleFactor:1 })
  const problems = []
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') problems.push(m.text()) })
  page.on('pageerror', e => problems.push(String(e)))
  await page.route('**/*', route => {
    const file = resolve(dist, decodeURIComponent(new URL(route.request().url()).pathname).slice(1) || 'index.html')
    if (!file.startsWith(resolve(dist)) || !existsSync(file)) return route.fulfill({ status:404 })
    return route.fulfill({ body:readFileSync(file), contentType:types[extname(file)] ?? 'application/octet-stream' })
  })
  const started = Date.now()
  await page.goto(`${origin}index.html#${id}`, { waitUntil:'domcontentloaded' })
  await page.waitForSelector('body[data-ready]', { timeout:120_000 })
  const ready = Date.now() - started
  const top = Math.max(...(listed?.points[id]?.levels ?? [4096]))
  await page.waitForFunction(level => window.tour.state().level >= level, top, { timeout:180_000 }).catch(() => {})
  await page.evaluate(([dy, dp]) => {
    const s = window.tour.state()
    window.tour.look(s.yaw + dy * Math.PI / 180, s.pitch + dp * Math.PI / 180)
  }, [Number(yaw), Number(pitch)])
  await page.waitForTimeout(1200)
  const gl = await page.evaluate(() => {
    const context = document.querySelector('#view').getContext('webgl2')
    const info = context.getExtension('WEBGL_debug_renderer_info')
    return { renderer:context.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : context.RENDERER),
      drawingBuffer:[context.drawingBufferWidth, context.drawingBufferHeight] }
  })
  const state = await page.evaluate(() => window.tour.state())
  const file = join(outDir, `${id}.png`)
  await page.screenshot({ path:file })
  const capture = { id, file, readyMs:ready, level:state.level, software:/swiftshader/i.test(gl.renderer), ...gl, problems }
  record.captures.push(capture)
  console.log(JSON.stringify(capture))
  await page.close()
}
writeFileSync(join(outDir, 'capture.json'), `${JSON.stringify(record, null, 1)}\n`)
await browser.close()
