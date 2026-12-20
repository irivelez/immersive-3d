import { extname } from 'node:path'
import { expect, test, type Page } from '@playwright/test'
import { build } from 'vite'

test.use({ launchOptions: { args: ['--enable-unsafe-swiftshader'] } })

// Exercise the production entry point and hashed assets without writing dist or opening a port.
const entry = 'https://alejandria.test/index.html'
const files = new Map<string, { body: string | Buffer, contentType: string }>()
const types: Record<string, string> = {
  '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.woff': 'font/woff',
}

test.beforeAll(async () => {
  const result = await build({
    root: 'apps/web', base: './', configFile: false, logLevel: 'error',
    build: { write: false },
  })
  for (const bundle of Array.isArray(result) ? result : [result]) {
    if (!('output' in bundle)) throw new Error('Expected Vite build output')
    for (const file of bundle.output) {
      const data = file.type === 'chunk' ? file.code : file.source
      files.set(new URL(file.fileName, entry).href, {
        body: typeof data === 'string' ? data : Buffer.from(data),
        contentType: types[extname(file.fileName)] ?? 'application/octet-stream',
      })
    }
  }
})

async function enter(page: Page) {
  await page.route('**/*', route => route.fulfill(files.get(route.request().url()) ?? { status: 404 }))
  await page.goto(entry)
  await expect(page.locator('#loading')).toBeHidden({ timeout: 60_000 })
}

test.afterEach(async ({ page }) => {
  expect(await page.pageErrors()).toEqual([])
})

test.describe('Reduced motion on desktop', () => {
  test.use({ viewport: { width: 800, height: 550 }, reducedMotion: 'reduce' })

  test('the engraved scale accepts a click and preserves a relative drag', async ({ page }) => {
    await page.setViewportSize({ width: 1344, height: 840 })
    await enter(page)
    await expect(page.locator('#flat')).toBeHidden()
    await page.locator('#go').click()
    await page.locator('#go').click()
    const length = page.locator('#length')
    const mouse = page.mouse
    // The tip pressed twice during the independent desktop visit.
    await mouse.click(474, 341)
    await expect(length).toHaveText('31.58')
    await expect(page.locator('#degrees')).toHaveText('7.20°')
    await mouse.click(569, 324)
    await expect(length).toHaveText('60.00')
    await mouse.click(469, 326)
    const halfway = await length.innerText()
    expect(Number(halfway)).toBeCloseTo(30, 0)
    await expect(page.locator('#compareBtn')).toBeDisabled()
    await mouse.click(659, 341)
    await mouse.click(474, 219)
    await mouse.move(474, 341)
    await mouse.down()
    await page.keyboard.press('Tab')
    await expect(page.locator('#plus')).toBeFocused()
    await mouse.up()
    await expect(length).toHaveText(halfway)
    await page.locator('#reset').click()
    await mouse.move(474, 341)
    await mouse.down()
    await mouse.move(508, 341, { steps: 8 })
    await mouse.up()
    expect(Number(await length.innerText())).toBeCloseTo(10, 0)
    await mouse.click(474, 341)
    await expect(length).toHaveText('31.58')
    await page.keyboard.press('Enter')
    await expect(page.locator('#comparison')).toBeVisible()
    await mouse.click(469, 326)
    await page.keyboard.press('Escape')
    await expect(length).toHaveText('31.58')
  })

  test('renders the hall, measures by keyboard and explores the difference in accounts', async ({ page }) => {
    test.setTimeout(120_000) // SwiftShader may take several seconds per frame.
    await enter(page)
    await expect(page.locator('#flat')).toBeHidden()
    const view = page.locator('#view')
    // Request a fresh frame and sample it before the browser clears the WebGL drawing buffer.
    const colours = await view.evaluate(async (canvas: HTMLCanvasElement) => {
      const gl = canvas.getContext('webgl2')!
      window.dispatchEvent(new Event('resize'))
      await new Promise(requestAnimationFrame)
      const row = new Uint8Array(gl.drawingBufferWidth * 4)
      gl.readPixels(0, Math.floor(gl.drawingBufferHeight / 2), gl.drawingBufferWidth, 1,
        gl.RGBA, gl.UNSIGNED_BYTE, row)
      return new Set(new Uint32Array(row.buffer)).size
    })
    expect(colours).toBeGreaterThan(10)

    await view.press('Enter')
    await expect(page.locator('#landing')).toBeVisible()
    await page.keyboard.press('Enter')
    const dial = page.getByRole('slider', { name: /shadow/i })
    const compare = page.getByRole('button', { name: /compare/i })
    await expect(dial).toBeFocused()
    // At 800 × 550 the blue jewel starts near (215, 293) and the tip
    // is 71 CSS pixels away. A direct drag must stay under the pointer.
    await page.mouse.move(215, 293)
    await page.mouse.down()
    await page.mouse.move(286, 293)
    await page.mouse.up()
    await expect(page.locator('#length')).toHaveText('31.58')
    await page.locator('#reset').click()
    await expect(dial).toHaveValue('0')
    await dial.fill('30')
    await expect(compare).toBeDisabled()
    await dial.press('ArrowRight')
    await expect(page.locator('#length')).toHaveText('31.58')
    await expect(page.locator('#degrees')).toHaveText('7.20°')
    await expect(compare).toBeEnabled()
    await dial.press('Enter')
    await expect(page.locator('#diagram')).toBeVisible()
    await expect(page.locator('#answer')).toHaveText('250,000')
    await expect(page.locator('#record')).toHaveText('252,000')

    // Pull the actual red pointer at the north rim about seven CSS pixels.
    // Its signed angle and the enlarged reading move on the very same input.
    await page.mouse.move(251, 137)
    await page.mouse.down()
    await page.mouse.move(258, 137, { steps: 7 })
    await page.mouse.up()
    await expect(page.locator('#distance')).toBeVisible()
    await expect(page.locator('#arc')).toHaveValue('5040')
    await expect(page.locator('#model')).toContainText('+2.88°')
    await page.getByRole('button', { name:'Geometry' }).click()
    await page.locator('#inspect').click()
    const arc = page.getByRole('slider', { name: /distance/i })
    await expect(arc).toBeFocused()
    const gap=page.locator('#gap svg')
    await gap.scrollIntoViewIfNeeded()
    const band=(await gap.boundingBox())!
    const move=(x:number)=>page.mouse.move(band.x+x*band.width/340,band.y+band.height/2)
    await move(222)
    await page.mouse.down()
    await move(165)
    await move(118)
    await page.mouse.up()
    await expect(page.locator('#result')).toContainText('250,000')
    await expect(arc).toBeFocused()
    await move(222)
    await page.mouse.down()
    await page.mouse.up()
    await expect(arc).toHaveValue('5040')
    await arc.fill('5039')
    await arc.press('ArrowRight')
    await expect(page.locator('#result')).toContainText('252,000')
    await page.keyboard.press('Escape')
    await expect(dial).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(page.locator('#landing')).toBeVisible()
    await page.locator('#back').click()
    await expect(page.locator('#intro')).toBeVisible()
  })
})

test.describe('Touch phone at twice the CSS resolution', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
    deviceScaleFactor: 2, reducedMotion: 'reduce' })

  test('tap the shadow on the bronze and on the illustration after graphics loss', async ({ page }) => {
    await enter(page)
    await expect(page.locator('#flat')).toBeHidden()
    await page.locator('#go').tap()
    await page.locator('#go').tap()
    const length = page.locator('#length')
    const cdp = await page.context().newCDPSession(page)
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ id: 1, x: 231, y: 207 }] })
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] })
    await expect(length).toHaveText('0.00')
    await page.touchscreen.tap(231, 207)
    await expect(length).toHaveText('31.58')
    await page.locator('#view').evaluate((canvas: HTMLCanvasElement) => {
      canvas.getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext()
    })
    const flat = page.locator('#flatDial')
    await expect(flat).toBeVisible()
    await expect(length).toHaveText('31.58')
    const b = (await flat.boundingBox())!
    const mark = (mm: number) => page.touchscreen.tap(b.x + b.width * (.5 + mm / 218), b.y + b.height / 2)
    await mark(30)
    expect(Number(await length.innerText())).toBeCloseTo(30, 0)
    await mark(31.58)
    await expect(length).toHaveText('31.58')
    await expect(page.locator('#degrees')).toHaveText('7.20°')
  })
})

test.describe('Touch phone without WebGL 2', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })

  test('keeps the illustrated dial, questions and retry available', async ({ page }) => {
    await page.addInitScript(() => {
      HTMLCanvasElement.prototype.getContext = new Proxy(HTMLCanvasElement.prototype.getContext, {
        apply(target, canvas, args) {
          return args[0] === 'webgl2' ? null : Reflect.apply(target, canvas, args)
        },
      })
    })
    await enter(page)
    await expect(page.locator('#flatSky')).toBeVisible()
    await page.locator('#go').tap()
    await expect(page.locator('#flatDial')).toBeVisible()
    await page.locator('#go').tap()
    const dial = page.getByRole('slider', { name: /shadow/i })
    await dial.fill('30')
    await page.getByRole('button', { name: /increase/i }).tap()
    await expect(page.locator('#degrees')).toHaveText('7.20°')
    await page.getByRole('button', { name: /compare/i }).tap()

    const question = page.getByRole('textbox')
    const reply = page.locator('#reply')
    await question.fill('Did the original survive?')
    await page.getByRole('button', { name: 'Ask' }).tap()
    await expect(reply).toContainText(/lost/i)
    await expect(page.locator('#sources').getByRole('link', { name: /Strabo/i })).toBeVisible()
    await question.fill('Why the difference?')
    await question.press('Enter')
    await expect(reply).toContainText('2,000')
    await expect(page.locator('#distance')).toBeVisible()
    const wheel=(await page.locator('#flatDial').boundingBox())!
    const cdp=await page.context().newCDPSession(page)
    const rim=(type:'touchStart'|'touchMove'|'touchEnd',delta=0)=>cdp.send('Input.dispatchTouchEvent',{
      type,touchPoints:type==='touchEnd'?[]:[{id:1,x:wheel.x+(.5+delta)*wheel.width,y:wheel.y+wheel.height*.13}]
    })
    await rim('touchStart')
    await rim('touchMove',.017)
    await rim('touchEnd')
    await expect(page.locator('#arc')).toHaveValue('5040')
    await expect(page.locator('#result')).toContainText('252,000')
    await question.fill('Why is the floor red?')
    await question.press('Enter')
    await expect(reply).toContainText('house')
    const source=reply.locator('a')
    await expect(source).toHaveAttribute('href',/^https:\/\/www\.cealex\.org\//)
    await expect(source).toHaveAttribute('rel','noreferrer')
    await expect(page.locator('#arc')).toHaveValue('5040')
    await question.fill('Who is the woman in blue?')
    await question.press('Enter')
    await expect(reply).toContainText('imagined reader')
    await expect(source).toHaveCount(0)
    await page.locator('#again').tap()
    await expect(dial).toHaveValue('0')
    await expect(page.getByRole('button', { name: /compare/i })).toBeDisabled()
  })
})
