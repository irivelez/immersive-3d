import { expect, test } from '@playwright/test'
import { build } from 'vite'

test.use({ launchOptions: { args: ['--enable-unsafe-swiftshader'] } })

test('Vite bundles Three.js and Chromium can initialize WebGL 2', async ({ browser }) => {
  const result = await build({
    configFile: false,
    build: {
      write: false,
      lib: { entry: 'tests/probe.ts', name: 'Probe', formats: ['iife'] },
    },
  })
  const bundle = Array.isArray(result) ? result[0] : result
  if (!bundle || !('output' in bundle)) throw new Error('Expected Vite build output')
  const script = bundle.output.find(file => file.type === 'chunk' && file.isEntry)
  if (script?.type !== 'chunk') throw new Error('Missing environment probe')

  for (const mobile of [false, true]) {
    const page = await browser.newPage({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 800 },
      isMobile: mobile,
      hasTouch: mobile,
    })
    try {
      await page.addScriptTag({ content: script.code })
      expect(await page.evaluate('Probe.checkWebGL()')).toBe(true)
      expect(await page.evaluate(() => navigator.maxTouchPoints > 0)).toBe(mobile)
    } finally {
      await page.close()
    }
  }
})
