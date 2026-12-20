#!/usr/bin/env node
// Render the M0 scale-test captures of the greybox page at 1920 x 1080.
//
//   node scripts/greybox/capture.mjs            # SwiftShader, writes docs/production/m0/
//   node scripts/greybox/capture.mjs --gpu      # the machine's GPU instead
//   node scripts/greybox/capture.mjs --out DIR  # somewhere else (no README update)
//   node scripts/greybox/capture.mjs --only=quay,mid-hall  # some views (no README update)
//
// Run it from a clean checkout so the README names the commit it rendered.
// The page is built in memory with apps/web/vite.monumental.mjs and served
// through Playwright's router, as tests/visit.spec.ts does: no server, no dist.
// Each PNG is encoded here from the drawing buffer. The greybox is neutral
// grey, so a capture whose channels agree is stored as 8-bit greyscale.
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { crc32, deflateSync } from 'node:zlib'
import { chromium } from '@playwright/test'
import { build } from 'vite'

const root = resolve(fileURLToPath(new URL('../..', import.meta.url)))
const args = process.argv.slice(2)
const gpu = args.includes('--gpu')
const outArg = args.indexOf('--out')
const out = outArg >= 0 ? resolve(args[outArg + 1]) : join(root, 'docs/production/m0')
const only = args.find(a => a.startsWith('--only='))?.slice(7).split(',')
const LIMIT = 400_000

// Five fixed viewpoints, all at the visitor's eye height of 1.60 m.
export const views = [
  { file:'1-quay.png', station:'quay', title:'Quay, looking down the route' },
  { file:'2-walk.png', station:'walk', title:'Colonnaded walk' },
  { file:'3-forecourt.png', station:'forecourt', title:'Forecourt, facing the porch' },
  { file:'4-threshold.png', station:'threshold', title:'Threshold, looking into the hall' },
  { file:'5-mid-hall.png', station:'mid-hall', title:'Mid-hall at eye height' },
]

const entry = 'https://alejandria.test/monumental.html?capture'
const types = { '.html':'text/html', '.css':'text/css', '.js':'text/javascript' }

async function serve() {
  const files = new Map()
  const result = await build({
    configFile:join(root, 'apps/web/vite.monumental.mjs'), logLevel:'error', build:{ write:false },
  })
  for (const bundle of Array.isArray(result) ? result : [result]) {
    for (const file of bundle.output) {
      const data = file.type === 'chunk' ? file.code : file.source
      files.set(new URL(file.fileName, entry).href.replace(/\?.*$/, ''), {
        body:typeof data === 'string' ? data : Buffer.from(data),
        contentType:types[extname(file.fileName)] ?? 'application/octet-stream',
      })
    }
  }
  return files
}

// Minimal PNG: adaptive per-row filters, maximum deflate.
function encode(width, height, channels, pixel) {
  const stride = width * channels
  const raw = Buffer.alloc((stride + 1) * height)
  let previous = Buffer.alloc(stride)
  const row = Buffer.alloc(stride), candidate = Buffer.alloc(stride), best = Buffer.alloc(stride)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) for (let c = 0; c < channels; c++) row[x * channels + c] = pixel(x, y, c)
    let bestType = 0, bestScore = Infinity
    for (let type = 0; type < 5; type++) {
      let score = 0
      for (let i = 0; i < stride; i++) {
        const a = i >= channels ? row[i - channels] : 0, b = previous[i], cc = i >= channels ? previous[i - channels] : 0
        let p = 0
        if (type === 1) p = a
        else if (type === 2) p = b
        else if (type === 3) p = (a + b) >> 1
        else if (type === 4) {
          const q = a + b - cc, pa = Math.abs(q - a), pb = Math.abs(q - b), pc = Math.abs(q - cc)
          p = pa <= pb && pa <= pc ? a : pb <= pc ? b : cc
        }
        const v = (row[i] - p) & 255
        candidate[i] = v
        score += v < 128 ? v : 256 - v
      }
      if (score < bestScore) { bestScore = score; bestType = type; candidate.copy(best) }
    }
    raw[y * (stride + 1)] = bestType
    best.copy(raw, y * (stride + 1) + 1)
    previous = Buffer.from(row)
  }
  const chunk = (type, data) => {
    const length = Buffer.alloc(4); length.writeUInt32BE(data.length)
    const body = Buffer.concat([Buffer.from(type), data])
    const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body) >>> 0)
    return Buffer.concat([length, body, crc])
  }
  const header = Buffer.alloc(13)
  header.writeUInt32BE(width, 0); header.writeUInt32BE(height, 4)
  header[8] = 8; header[9] = channels === 1 ? 0 : 2
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw, { level:9, memLevel:9 })), chunk('IEND', Buffer.alloc(0)),
  ])
}

function save(shot) {
  const { width, height } = shot
  const rgba = Buffer.from(shot.rgba, 'base64')
  // readPixels rows run bottom to top.
  const at = (x, y, c) => rgba[((height - 1 - y) * width + x) * 4 + c]
  let spread = 0
  for (let i = 0; i < rgba.length; i += 4) spread = Math.max(spread, Math.abs(rgba[i] - rgba[i + 1]), Math.abs(rgba[i + 1] - rgba[i + 2]))
  const grey = spread <= 2
  let levels = 256, png
  // Halve the grey levels until the file fits; record how many were kept.
  for (;;) {
    const step = 256 / levels
    const quant = v => levels === 256 ? v : Math.min(255, Math.round(Math.floor(v / step) * step + step / 2))
    png = grey ? encode(width, height, 1, (x, y) => quant(at(x, y, 1))) : encode(width, height, 3, (x, y, c) => quant(at(x, y, c)))
    if (png.length <= LIMIT || levels <= 32) break
    levels /= 2
  }
  return { png, grey, levels }
}

const commit = () => {
  try {
    const head = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd:root }).toString().trim()
    const dirty = execFileSync('git', ['status', '--porcelain', '--', 'apps/web', 'studio/dimensions.json'], { cwd:root }).toString().trim()
    return dirty ? head + ' plus uncommitted changes to apps/web' : head
  } catch { return 'unknown' }
}

const files = await serve()
const browser = await chromium.launch({
  headless:true,
  args:gpu ? ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=metal'] : ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
const viewport = { width:1920, height:1080 }
const page = await browser.newPage({ viewport, deviceScaleFactor:1 })
const errors = []
page.on('pageerror', e => errors.push(String(e)))
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
await page.route('**/*', route => route.fulfill(files.get(route.request().url().replace(/\?.*$/, '')) ?? { status:404 }))
await page.goto(entry)
await page.waitForFunction(() => 'ready' in document.body.dataset, null, { timeout:120_000 })
mkdirSync(out, { recursive:true })
const records = []
for (const v of views) {
  if (only && !only.includes(v.station)) continue
  const started = Date.now()
  const shot = await page.evaluate(view => window.greybox.view(view), { station:v.station, fov:v.fov, pitch:v.pitch })
  const pose = await page.evaluate(() => window.greybox.pose())
  const { png, grey, levels } = save(shot)
  writeFileSync(join(out, v.file), png)
  records.push({ ...v, fov:shot.fov, bytes:png.length, grey, levels, buffer:[shot.width, shot.height], renderer:shot.renderer, pose, ms:Date.now() - started })
  console.log(`${v.file}  ${shot.width}x${shot.height}  ${(png.length / 1000).toFixed(0)} kB  ${grey ? 'grey' : 'rgb'} ${levels} levels  ${Date.now() - started} ms`)
}
const browserName = `Chromium ${browser.version()} (Playwright headless shell, ${gpu ? 'GPU' : 'SwiftShader software GL'})`
await browser.close()
if (errors.length) { console.error(errors.join('\n')); process.exitCode = 1 }
const record = { commit:commit(), browser:browserName, viewport, deviceScaleFactor:1, date:new Date().toISOString(), records }
writeFileSync(join(out, 'captures.json'), JSON.stringify(record, null, 2) + '\n')
if (outArg < 0 && !only) writeFileSync(join(out, 'README.md'), readme(record))
console.log(JSON.stringify({ commit:record.commit, browser:browserName }))

// The record a reviewer reads next to the pictures.
function readme({ commit, browser, viewport, deviceScaleFactor, date, records }) {
  const deg = r => (r * 180 / Math.PI).toFixed(1)
  const renderers = [...new Set(records.map(r => r.renderer))]
  return `# M0 greybox captures

Five views of the walkable greybox, \`apps/web/monumental.html\`, at the visitor's eye
height of 1.60 m. They are for one question: standing on the route, does a person
feel small? Neutral grey, flat 1.68 m figures, no textures; the joints on floors
and walls are drawn from the \`kit\` block of \`studio/dimensions.json\`.

Regenerate from the repository root after \`./scripts/setup\`, on a clean checkout, with the
Node version in \`.node-version\`:

    node scripts/greybox/capture.mjs

The script builds the page in memory, opens it in Playwright's Chromium, jumps to
each station, reads the drawing buffer back and writes the PNGs, \`captures.json\`
and this file. \`--gpu\` uses the machine's GPU instead of SwiftShader.

| File | View | Position x, y (m) | Eye z (m) | Yaw, pitch (deg) | Vertical FOV (deg) | Drawing buffer | Viewport (CSS px, DPR) | Browser | Commit | Size |
|---|---|---|---|---|---|---|---|---|---|---|
${records.map(r => `| [${r.file}](${r.file}) | ${r.title} | ${r.pose.x.toFixed(1)}, ${r.pose.y.toFixed(1)} | ${r.pose.eye.toFixed(2)} | ${deg(r.pose.yaw)}, ${deg(r.pose.pitch)} | ${r.fov} | ${r.buffer.join(' x ')} | ${viewport.width} x ${viewport.height}, ${deviceScaleFactor} | ${browser.replace(/ \(.*/, '')} | ${commit} | ${(r.bytes / 1000).toFixed(0)} kB |`).join('\n')}

- Positions and angles are in the studio frame of \`studio/README.md\`: metres from the
  centre of the hall's threshold, +x to the visitor's right, +y down the nave, z up
  from the hall floor. Yaw 0 looks down the route.
- Browser: ${browser}.
- WebGL renderer: ${renderers.join('; ')}.
- Drawing buffer: read back from the WebGL context of each capture, not assumed.
- Rendered ${date}. ${records.every(r => r.grey) ? 'Every capture is 8-bit greyscale' : 'Captures are 8-bit'}${records.some(r => r.levels < 256) ? ', some with fewer grey levels to stay under 400 kB' : ' at full depth, each under 400 kB'}.

These are software renders. They say nothing about frame rate on real hardware,
which has not been measured.
`
}
