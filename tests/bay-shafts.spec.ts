import { expect, test, type Page } from '@playwright/test'
import { createServer } from 'vite'
import { tiers } from '../apps/web/src/bay/shafts-tiers'

test('each tier marches less on phones and averages enough frames to hide its noise', () => {
  const { half, quarter } = tiers
  expect(quarter.factor).toBeGreaterThan(half.factor)
  expect(quarter.intervals * quarter.steps).toBeLessThan(half.intervals * half.steps)
  for (const tier of [half, quarter]) {
    // Shader loops are written for at most 4 x 4 texels per cell.
    expect(tier.factor).toBeLessThanOrEqual(4)
    expect(tier.intervals * tier.steps * tier.frames).toBeGreaterThanOrEqual(192)
    expect(tier.moving).toBeGreaterThan(0)
    expect(tier.moving).toBeLessThan(1)
  }
})

// With an actual bake, compile the passes in Chromium and check how the
// average of a still view settles after the walk stops drawing.
if (process.env.BAY_ASSETS) {
  test.use({ launchOptions: { args: ['--enable-unsafe-swiftshader'] } })
  test('the shafts converge in the walk and in a single capture draw', async ({ page }) => {
    test.setTimeout(400_000)
    const server = await createServer({ configFile: 'apps/web/vite.bay.config.mjs', logLevel: 'error',
      server: { host: '127.0.0.1', port: 0 } })
    const errors: string[] = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()) })
    const open = async (query: string) => {
      await page.goto(new URL('bay.html' + query, server.resolvedUrls!.local[0]!).href)
      await page.waitForFunction(() => window.__bay && window.__shafts, null, { timeout: 120_000 })
    }
    const shafts = (p: Page) => p.evaluate(() => window.__shafts!)
    try {
      await server.listen()
      // Small, so the software renderer settles in reasonable time.
      await page.setViewportSize({ width: 320, height: 180 })
      await open('?tier=preview')
      expect((await shafts(page)).mode).toBe('half')
      await page.waitForFunction(frames => window.__shafts?.accumulated === frames, tiers.half.frames,
        { timeout: 150_000 })
      expect((await shafts(page)).cells).toEqual([160, 90])
      await page.keyboard.down('ArrowLeft')
      await page.waitForFunction(frames => Number(window.__shafts?.accumulated) < frames, tiers.half.frames)
      await page.keyboard.up('ArrowLeft')
      await page.waitForFunction(moving => Number(window.__shafts?.accumulated) > Math.round(1 / moving),
        tiers.half.moving, { timeout: 150_000 })

      await open('?tier=preview&capture=1&shafts=quarter')
      const captured = await shafts(page)
      expect([captured.mode, captured.accumulated]).toEqual(['quarter', tiers.quarter.frames])

      await open('?tier=preview&shafts=fragment')
      expect((await shafts(page)).mode).toBe('fragment')
      expect(errors).toEqual([])
    } finally {
      await server.close()
    }
  })
}
