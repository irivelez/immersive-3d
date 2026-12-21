import { expect, test } from '@playwright/test'
import { execFile } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { SOFTWARE_RENDERER, isSoftwareRenderer } from '../apps/web/src/delivery/tiers'

const run = promisify(execFile)
type Meter = {
  isSoftware(renderer: string): boolean
  composed(): { ms: number, source: string } | null
}

// A page with the shape of an entry: a payload before the first frame, a
// WebGL 2 view that draws every frame, and the delivery:composed mark.
const fixture = `<!doctype html><meta charset="utf-8"><title>Measure fixture</title>
<canvas id="view" tabindex="0" width="640" height="360"></canvas>
<script type="module">
const gl = document.getElementById('view').getContext('webgl2')
const shader = (type, source) => {
  const s = gl.createShader(type)
  gl.shaderSource(s, '#version 300 es\\nprecision mediump float;\\n' + source)
  gl.compileShader(s)
  return s
}
const program = gl.createProgram()
gl.attachShader(program, shader(gl.VERTEX_SHADER,
  'void main() { vec2 p[3] = vec2[](vec2(-1, -1), vec2(3, -1), vec2(-1, 3)); gl_Position = vec4(p[gl_VertexID], 0, 1); }'))
gl.attachShader(program, shader(gl.FRAGMENT_SHADER,
  'uniform float t; out vec4 c; void main() { c = vec4(.5 + .5 * sin(t), .4, .3, 1); }'))
gl.linkProgram(program)
const time = gl.getUniformLocation(program, 't')
await fetch('./data.bin').then(r => r.arrayBuffer())
let first = true
requestAnimationFrame(function frame(now) {
  gl.useProgram(program)
  gl.uniform1f(time, now / 1000)
  gl.drawArrays(gl.TRIANGLES, 0, 3)
  if (first) performance.mark('delivery:composed')
  first = false
  requestAnimationFrame(frame)
})
</script>`

test('the harness measures an entry and labels SwiftShader runs as software', async () => {
  // One cold browser and a two-second walk. Allow for a busy machine.
  test.setTimeout(120_000)
  const dir = mkdtempSync(join(tmpdir(), 'measure-'))
  try {
    mkdirSync(join(dir, 'web'))
    writeFileSync(join(dir, 'web/fixture.html'), fixture)
    writeFileSync(join(dir, 'web/data.bin'), randomBytes(200_000))
    const out = join(dir, 'result.json')
    await run(process.execPath, ['scripts/benchmark/measure.mjs', '--dir', join(dir, 'web'),
      '--page', 'fixture.html', '--tier', 'phone', '--walk', '2', '--settle', '0', '--out', out], { timeout: 110_000 })
    const r = JSON.parse(readFileSync(out, 'utf8'))
    expect(r.errors).toEqual([])
    expect(new URL(r.url).searchParams.get('tier')).toBe('phone')
    expect(r.composed.source).toBe('mark')
    expect(r.composed.ms).toBeGreaterThan(0)
    expect(r.signals.draw).toBeGreaterThan(0)
    // Headless Chromium draws with SwiftShader, the case the label exists for.
    expect(r.gpu.renderer).toMatch(/SwiftShader/)
    expect(r.gpu).toMatchObject({ software: true, source: 'page' })
    expect(r.label).toBe('software-rendered: not a device measurement')
    expect(r.frames.windowMs).toBeGreaterThanOrEqual(2000)
    expect(r.frames.drawnFrames).toBeGreaterThan(0)
    expect(r.frames.intervals.count).toBe(r.frames.samplesMs.length)
    const { cdp, resourceTiming } = r.payload
    expect(cdp.requests).toBe(resourceTiming.total.requests)
    expect(Math.abs(cdp.bytes - resourceTiming.total.transfer)).toBeLessThan(.02 * cdp.bytes)
    expect(resourceTiming.beforeComposed.encoded).toBeGreaterThan(200_000)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('the meter labels renderers like the tier probe and its card times a walk from the first input', async ({ page }) => {
  // Install exactly what the harness serialises: Node's type-stripped source.
  const { stdout: source } = await run(process.execPath, ['--input-type=module', '-e',
    "const { installMeter } = await import('./apps/web/src/delivery/meter.ts'); process.stdout.write(String(installMeter))"])
  await page.setContent('<!doctype html><title>Meter</title><body></body>')
  await page.evaluate(([source, softwareSource]) => {
    (0, eval)('(' + source + ')')({ softwareSource, overlay: true, walkSeconds: .3 })
  }, [source, SOFTWARE_RENDERER.source])
  const renderers = [
    'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)',
    'llvmpipe (LLVM 15.0.7, 256 bits)', 'Microsoft Basic Render Driver',
    'ANGLE (Apple, ANGLE Metal Renderer: Apple M2 Max, Unspecified Version)', 'Apple GPU',
    'ANGLE (NVIDIA, NVIDIA GeForce RTX 4070 Direct3D11 vs_5_0 ps_5_0, D3D11)', 'Mali-G78', 'Adreno (TM) 740',
  ]
  const labels = await page.evaluate(list => {
    const meter = (window as unknown as { __meter: Meter }).__meter
    return list.map(renderer => meter.isSoftware(renderer))
  }, renderers)
  expect(labels).toEqual(renderers.map(isSoftwareRenderer))
  expect(labels.filter(Boolean)).toHaveLength(3)

  const card = page.locator('aside')
  await expect(card).toContainText('loading')
  await page.evaluate(() => performance.mark('delivery:composed'))
  await expect.poll(() => page.evaluate(() =>
    (window as unknown as { __meter: Meter }).__meter.composed()?.source)).toBe('mark')
  await page.keyboard.press('w')
  await expect(card.locator('textarea')).toHaveValue(/"schema":1/)
  const result = JSON.parse(await card.locator('textarea').inputValue())
  expect(result.frames.windowMs).toBeGreaterThanOrEqual(300)
  expect(result.composed.source).toBe('mark')
})
