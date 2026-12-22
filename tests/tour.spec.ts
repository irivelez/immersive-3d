import { extname } from 'node:path'
import { crc32, deflateSync } from 'node:zlib'
import { expect, test } from '@playwright/test'
import { build } from 'vite'

test.use({ launchOptions:{ args:['--enable-unsafe-swiftshader'] }, viewport:{ width:960, height:540 } })

// The look-around tour, built in memory from its own Vite configuration and served through
// the router as tests/monumental-page.spec.ts serves the greybox. Its panoramas are renders
// kept out of git, so the test serves one generated panorama for every point and level: a
// red mark straight ahead (the middle of the image), green 90 degrees to the right, blue
// behind, sky above and ground below, with a stripe every 30 degrees.
const entry = 'https://alejandria.test/tour.html'
const files = new Map<string, { body:string | Buffer, contentType:string }>()
const types:Record<string, string> = { '.html':'text/html', '.css':'text/css', '.js':'text/javascript' }

function png(width:number, height:number, colour:(lon:number, lat:number) => [number, number, number]):Buffer {
  const raw = Buffer.alloc((width * 3 + 1) * height)
  let o = 0
  for (let y = 0; y < height; y++) {
    raw[o++] = 0
    for (let x = 0; x < width; x++) {
      const [r, g, b] = colour(((x + 0.5) / width - 0.5) * 360, (0.5 - (y + 0.5) / height) * 180)
      raw[o++] = r; raw[o++] = g; raw[o++] = b
    }
  }
  const chunk = (type:string, data:Buffer) => {
    const body = Buffer.concat([Buffer.from(type, 'ascii'), data])
    const out = Buffer.alloc(body.length + 8)
    out.writeUInt32BE(data.length, 0)
    body.copy(out, 4)
    out.writeUInt32BE(crc32(body), body.length + 4)
    return out
  }
  const header = Buffer.alloc(13)
  header.writeUInt32BE(width, 0)
  header.writeUInt32BE(height, 4)
  header[8] = 8; header[9] = 2                      // 8-bit RGB
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))])
}

const near = (lon:number, lat:number, at:number) => Math.abs(((lon - at + 540) % 360) - 180) < 9 && Math.abs(lat) < 9
const panorama = png(1024, 512, (lon, lat) => {
  if (near(lon, lat, 0)) return [225, 30, 30]
  if (near(lon, lat, 90)) return [30, 205, 40]
  if (near(lon, lat, 180)) return [35, 60, 225]
  const stripe = Math.floor((lon + 360) / 30) % 2 ? 18 : -18
  return lat > 0 ? [150 + stripe, 175 + stripe, 205] : [120 + stripe, 96 + stripe, 74]
})

const IDS = ['P01_deck', 'P02_quay', 'P03_walk', 'P04_forecourt', 'P05_porch', 'P06_inside', 'P07_nave', 'P08_stacks',
  'P09_gallery', 'P10_shrine']
/** panos/index.json as apps/web/scripts/tour-panos.mjs writes it. */
const manifest = (levels:Record<string, number[]>) =>
  ({ points:Object.fromEntries(Object.entries(levels).map(([id, widths]) => [id, { levels:widths }])) })
const everything = manifest(Object.fromEntries(IDS.map(id => [id, [512, 2048, 4096]])))

test.beforeAll(async () => {
  const result = await build({ configFile:'apps/web/vite.tour.mjs', publicDir:false, logLevel:'error',
    build:{ write:false } })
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
  expect([...files.keys()].filter(f => f.endsWith('.js'))).toHaveLength(1)
})

interface State { id:string, index:number, yaw:number, pitch:number, zoom:number, level:number, moving:boolean }

test('the tour loads, looks around, and walks to the next point and back', async ({ page }) => {
  test.setTimeout(120_000)
  const messages:string[] = []
  page.on('console', m => {
    if ((m.type() === 'error' || m.type() === 'warning') && !m.text().includes('GPU stall due to ReadPixels')) messages.push(m.text())
  })
  const requested:string[] = []
  await page.route('**/*', route => {
    const url = route.request().url()
    if (url.endsWith('/panos/index.json')) return route.fulfill({ json:everything })
    if (/\/panos\/P\d\d_[a-z]+-(512|2048|4096)\.jpg$/.test(url)) {
      requested.push(url.split('/').pop()!)
      return route.fulfill({ body:panorama, contentType:'image/png' })
    }
    return route.fulfill(files.get(url) ?? { status:404 })
  })
  await page.goto(entry)
  await expect(page.locator('body')).toHaveAttribute('data-ready', '', { timeout:60_000 })
  await expect(page.getByText('Rendered in Cycles · look around at ten points · free walking comes with the real-time build'))
    .toBeVisible()
  const call = <R>(body:string) => page.evaluate(`(t => ${body})(window.tour)`) as Promise<R>
  const state = () => call<State>('t.state()')

  // Ten points; it opens on the first, small image first, then the sharp one.
  const points = await call<{ id:string, yaw0:number }[]>('t.points')
  expect(points.map(p => p.id)).toEqual(IDS)
  expect((await state()).id).toBe('P01_deck')
  expect(requested[0]).toBe('P01_deck-512.jpg')
  await expect.poll(async () => (await state()).level, { timeout:30_000 }).toBe(4096)
  const fps = await page.evaluate(() => new Promise<number>(resolve => { let n = 0; const t0 = performance.now(); const f = () => { if (++n === 10) resolve(10000 / (performance.now() - t0)); else requestAnimationFrame(f) }; requestAnimationFrame(f) }))
  console.log(`software rendering (SwiftShader), 960 x 540, 4096 panorama: ${fps.toFixed(1)} frames per second`)

  // The middle of the panorama is straight ahead along the camera's heading; right is right.
  const deck = points[0]!
  await call(`t.look(${deck.yaw0}, 0)`)
  const ahead = await call<number[]>('t.pixel(0.5, 0.5)')
  expect(ahead[0]).toBeGreaterThan(150)
  expect(ahead[1]).toBeLessThan(90)
  await call(`t.look(${deck.yaw0 + Math.PI / 2}, 0)`)
  const right = await call<number[]>('t.pixel(0.5, 0.5)')
  expect(right[1]).toBeGreaterThan(140)
  expect(right[0]).toBeLessThan(90)
  const picture = await call<{ mean:number, deviation:number }>('t.sample()')
  expect(picture.mean).toBeGreaterThan(40)
  expect(picture.deviation).toBeGreaterThan(8)

  // The arrow keys turn the view; a drag turns it the other way, as if grabbing the picture.
  await call(`t.look(${deck.yaw0}, 0)`)
  await page.locator('#view').focus()
  await page.keyboard.down('ArrowRight')
  await page.waitForTimeout(600)
  await page.keyboard.up('ArrowRight')
  await page.waitForTimeout(900)
  const turned = (await state()).yaw - deck.yaw0
  expect(turned).toBeGreaterThan(0.25)
  expect(turned).toBeLessThan(1.6)
  const before = (await state()).yaw
  await page.mouse.move(600, 300)
  await page.mouse.down()
  for (let i = 1; i <= 10; i++) await page.mouse.move(600 + i * 15, 300)
  await page.mouse.up()
  expect((await state()).yaw).toBeLessThan(before - 0.15)

  // A ring on the floor leads on. Reached with the keyboard, it turns the view to itself.
  await page.keyboard.press('Tab')
  const spot = page.getByRole('button', { name:'Walk to the quay' })
  await expect(spot).toBeFocused()
  await expect.poll(async () => (await call<{ name:string, visible:boolean }[]>('t.spots()'))
    .find(s => s.name === 'Walk to the quay')?.visible, { timeout:5_000 }).toBe(true)
  await page.keyboard.press('Enter')
  await expect.poll(async () => (await state()).moving).toBe(true)
  await expect.poll(async () => { const s = await state(); return `${s.id} ${s.moving}` }, { timeout:10_000 })
    .toBe('P02_quay false')
  expect(page.url()).toContain('#P02_quay')
  await expect(page.getByRole('button', { name:'Back to the ship' })).toBeAttached()
  await expect(page.getByRole('button', { name:'Walk to the colonnaded walk' })).toBeAttached()

  // And back again, by a click on the ring.
  const quay = points[1]!
  await call(`t.look(${quay.yaw0 + Math.PI}, -0.3)`)
  await expect.poll(async () => (await call<{ name:string, visible:boolean }[]>('t.spots()'))
    .find(s => s.name === 'Back to the ship')?.visible, { timeout:5_000 }).toBe(true)
  await page.getByRole('button', { name:'Back to the ship' }).click()
  await expect.poll(async () => { const s = await state(); return `${s.id} ${s.moving}` }, { timeout:10_000 })
    .toBe('P01_deck false')

  expect(await page.pageErrors()).toEqual([])
  expect(messages).toEqual([])
})

// Without panos/index.json (as under `npm run dev:tour`) the page expects every point.
test('with reduced motion a move is a short crossfade without a push, and the view does not coast', async ({ page }) => {
  test.setTimeout(90_000)
  await page.emulateMedia({ reducedMotion:'reduce' })
  await page.route('**/*', route => {
    const url = route.request().url()
    if (url.includes('/panos/')) return route.fulfill({ body:panorama, contentType:'image/png' })
    return route.fulfill(files.get(url) ?? { status:404 })
  })
  await page.goto(`${entry}#P06_inside`)
  await expect(page.locator('body')).toHaveAttribute('data-ready', '', { timeout:60_000 })
  const call = <R>(body:string) => page.evaluate(`(t => ${body})(window.tour)`) as Promise<R>
  const first = await call<State & { reduced:boolean }>('t.state()')
  expect(first.id).toBe('P06_inside')
  expect(first.reduced).toBe(true)

  // a fast drag stops when the finger lifts
  await page.mouse.move(400, 300)
  await page.mouse.down()
  for (let i = 1; i <= 6; i++) await page.mouse.move(400 + i * 30, 300)
  await page.mouse.up()
  const released = (await call<State>('t.state()')).yaw
  await page.waitForTimeout(400)
  expect((await call<State>('t.state()')).yaw).toBeCloseTo(released, 6)

  // the move keeps the direction of view, does not push and is over in under half a second
  await call('t.go(6)')
  await expect.poll(async () => { const s = await call<State>('t.state()'); return `${s.id} ${s.moving}` }, { timeout:10_000 })
    .toBe('P07_nave false')
  const after = await call<State & { lastMove:{ duration:number, push:boolean } }>('t.state()')
  expect(after.lastMove.push).toBe(false)
  expect(after.lastMove.duration).toBeLessThan(500)
  expect(after.yaw).toBeCloseTo(released, 6)
  expect(await page.pageErrors()).toEqual([])
})

test('a build with panoramas for only some points links those and says how many', async ({ page }) => {
  test.setTimeout(90_000)
  const some = manifest({ ...Object.fromEntries(IDS.filter(id => !/P0[678]/.test(id)).map(id => [id, [512, 2048, 4096]])),
    P06_inside:[512, 2048] })
  const requested:string[] = []
  await page.route('**/*', route => {
    const url = route.request().url()
    if (url.endsWith('/panos/index.json')) return route.fulfill({ json:some })
    const image = /\/panos\/(P\d\d_[a-z]+-\d+)\.jpg$/.exec(url)
    if (image) {
      requested.push(image[1]!)
      return route.fulfill({ body:panorama, contentType:'image/png' })
    }
    return route.fulfill(files.get(url) ?? { status:404 })
  })
  await page.goto(`${entry}#P06_inside`)
  await expect(page.locator('body')).toHaveAttribute('data-ready', '', { timeout:60_000 })
  await expect(page.locator('#line'))
    .toHaveText('Rendered in Cycles · look around at eight points · free walking comes with the real-time build')
  const call = <R>(body:string) => page.evaluate(`(t => ${body})(window.tour)`) as Promise<R>
  expect((await call<{ id:string }[]>('t.points')).map(p => p.id)).toEqual(IDS.filter(id => !/P0[78]/.test(id)))
  expect((await call<State>('t.state()')).id).toBe('P06_inside')
  await expect(page.getByRole('button', { name:'Walk to the upper gallery' })).toBeAttached()
  await expect(page.getByRole('button', { name:'Back to the porch' })).toBeAttached()

  // this build has the inside of the door at 2048 only, so the page stops there
  await expect.poll(async () => (await call<State>('t.state()')).level, { timeout:30_000 }).toBe(2048)
  await page.waitForTimeout(1500)
  expect(requested.filter(r => /^P0[78]|P06_inside-4096/.test(r))).toEqual([])
  expect(await page.pageErrors()).toEqual([])
})
