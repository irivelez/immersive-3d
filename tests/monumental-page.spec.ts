import { extname } from 'node:path'
import { expect, test } from '@playwright/test'
import { build } from 'vite'

test.use({ launchOptions:{ args:['--enable-unsafe-swiftshader'] }, viewport:{ width:960, height:540 } })

// The M0 greybox page, built in memory from its own Vite configuration and
// served through the router, as tests/visit.spec.ts serves the visit.
const entry = 'https://alejandria.test/monumental.html'
const files = new Map<string, { body:string | Buffer, contentType:string }>()
const types:Record<string, string> = { '.html':'text/html', '.css':'text/css', '.js':'text/javascript' }

test.beforeAll(async () => {
  const result = await build({ configFile:'apps/web/vite.monumental.mjs', logLevel:'error', build:{ write:false } })
  for (const bundle of Array.isArray(result) ? result : [result]) {
    if (!('output' in bundle)) throw new Error('Expected Vite build output')
    for (const file of bundle.output) {
      const data = file.type === 'chunk' ? file.code : file.source
      files.set(new URL(file.fileName, entry).href, {
        body:typeof data === 'string' ? data : Buffer.from(data),
        contentType:types[extname(file.fileName)] ?? 'application/octet-stream',
      })
    }
  }
  // One entry chunk, no public assets: the visit's packaging stays untouched.
  expect([...files.keys()].filter(f => f.endsWith('.js'))).toHaveLength(1)
})

test('the greybox loads, walks and jumps to the threshold and mid-hall without errors', async ({ page }) => {
  const messages:string[] = []
  // Errors and warnings fail the test, except the driver's note that the
  // test's own pixel reads stall the GPU.
  page.on('console', m => {
    if ((m.type() === 'error' || m.type() === 'warning') && !m.text().includes('GPU stall due to ReadPixels')) messages.push(m.text())
  })
  await page.route('**/*', route => route.fulfill(files.get(route.request().url()) ?? { status:404 }))
  await page.goto(entry)
  await expect(page.locator('body')).toHaveAttribute('data-ready', '', { timeout:60_000 })
  const call = <R>(body:string) => page.evaluate(`(g => ${body})(window.greybox)`) as Promise<R>

  // It starts on the quay, about 239 m north of the hall, at eye height.
  const start = await call<{ x:number, y:number, eye:number }>('g.pose()')
  expect(start.y).toBeLessThan(-230)
  expect(start.eye).toBeCloseTo(-3.5 + 1.6, 6)

  // Walk forward for a second with the keyboard.
  await page.locator('#view').focus()
  await page.keyboard.down('w')
  await page.waitForTimeout(1000)
  await page.keyboard.up('w')
  await page.waitForTimeout(300)
  const walked = await call<{ y:number }>('g.pose()')
  expect(walked.y - start.y).toBeGreaterThan(.3)
  expect(walked.y - start.y).toBeLessThan(2.5)

  for (const [label, id, y] of [['4 Threshold', 'threshold', -1.2], ['5 Mid-hall', 'mid-hall', 81]] as const) {
    await page.getByRole('button', { name:label }).click()
    await expect(page.getByRole('button', { name:label })).toHaveAttribute('aria-pressed', 'true')
    const pose = await call<{ y:number, eye:number }>('g.pose()')
    expect(pose.y, id).toBeCloseTo(y, 1)
    expect(pose.eye, id).toBeCloseTo(1.6, 6)
    // A drawn picture, not a blank or uniform buffer.
    const picture = await call<{ mean:number, deviation:number }>('g.sample()')
    expect(picture.mean, id).toBeGreaterThan(20)
    expect(picture.mean, id).toBeLessThan(235)
    expect(picture.deviation, id).toBeGreaterThan(12)
  }
  expect(await page.pageErrors()).toEqual([])
  expect(messages).toEqual([])
})
