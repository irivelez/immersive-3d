import { expect, test } from '@playwright/test'
import { build } from 'vite'
import {
  TIERS, TIER_IDS, chooseTier, pixelRatio, type Capabilities, type Effects,
} from '../apps/web/src/delivery/tiers'

test.use({ launchOptions: { args: ['--enable-unsafe-swiftshader'] } })

// The bundle's global inside the page. Callbacks run there, so each looks it up itself.
type Paged = { Tiers: typeof import('../apps/web/src/delivery/tiers') }

// A 14-inch Apple laptop in Chrome. Each case changes what matters to it.
const device = (change: Partial<Capabilities> = {}): Capabilities => ({
  webgl2: true, performanceCaveat: false, vendor: 'Google Inc. (Apple)',
  renderer: 'ANGLE (Apple, ANGLE Metal Renderer: Apple M2, Unspecified Version)', software: false,
  maxTextureSize: 16384, floatTargets: true, compressed: ['astc', 'etc'], touch: false, mobile: false,
  pixelRatio: 2, screenPixels: 3024 * 1964, cores: 8, memoryGB: 8, saveData: false, webgpu: true, ...change,
})

test('the tier table keeps the brief’s ceilings and never asks more of a lower tier', () => {
  expect(TIER_IDS).toEqual(['desktop-high', 'desktop', 'phone', 'illustrated'])
  expect(TIERS['desktop-high'].payloadCeiling).toBeLessThanOrEqual(150_000_000)
  expect(TIERS.desktop.payloadCeiling).toBeLessThanOrEqual(150_000_000)
  expect(TIERS.phone.payloadCeiling).toBeLessThanOrEqual(60_000_000)
  for (let i = 1; i < TIER_IDS.length; i++) {
    const above = TIERS[TIER_IDS[i - 1]!], below = TIERS[TIER_IDS[i]!]
    expect(below.maxPixels).toBeLessThanOrEqual(above.maxPixels)
    expect(below.shadowMapSize).toBeLessThanOrEqual(above.shadowMapSize)
    expect(below.textures.gpuBytes).toBeLessThanOrEqual(above.textures.gpuBytes)
    expect(below.textures.maxAtlas).toBeLessThanOrEqual(above.textures.maxAtlas)
    expect(below.payloadCeiling).toBeLessThanOrEqual(above.payloadCeiling)
    for (const effect of Object.keys(below.effects) as (keyof Effects)[]) {
      if (below.effects[effect]) expect(above.effects[effect], effect).toBe(true)
    }
  }
  expect(TIERS.illustrated).toMatchObject({ maxPixels: 0, textures: { mode: 'none' } })
  expect(Object.isFrozen(TIERS.phone.effects)).toBe(true)
})

test('the probe sends each kind of device to its tier', () => {
  const pick = (change?: Partial<Capabilities>) => chooseTier(device(change)).id
  expect(pick({ webgl2: false })).toBe('illustrated')
  expect(pick({ software: true, renderer: 'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)' }))
    .toBe('illustrated')
  expect(pick({ performanceCaveat: true })).toBe('illustrated')
  expect(pick({ mobile: true, touch: true, renderer: 'Apple GPU', cores: 6, memoryGB: null })).toBe('phone')
  expect(pick({ mobile: true, renderer: 'Adreno (TM) 740' })).toBe('phone')
  expect(pick({ saveData: true })).toBe('phone')
  expect(pick({ renderer: 'ANGLE (Apple, ANGLE Metal Renderer: Apple M3 Max, Unspecified Version)', cores: 14 })).toBe('desktop-high')
  expect(pick({ renderer: 'ANGLE (NVIDIA, NVIDIA GeForce RTX 4070 Direct3D11 vs_5_0 ps_5_0, D3D11)', cores: 16 })).toBe('desktop-high')
  // Integrated GPUs, Safari's masked name and a high-end GPU in a small machine stay on desktop.
  expect(pick()).toBe('desktop')
  expect(pick({ renderer: 'Apple GPU' })).toBe('desktop')
  expect(pick({ renderer: 'ANGLE (Intel, Intel(R) Iris(R) Xe Graphics Direct3D11 vs_5_0 ps_5_0, D3D11)' })).toBe('desktop')
  expect(pick({ renderer: 'ANGLE (Apple, ANGLE Metal Renderer: Apple M3 Max, Unspecified Version)', cores: 4 })).toBe('desktop')
})

test('the drawing buffer stays within the tier and the device', () => {
  // A 390 × 844 phone at 3x lands on the phone's pixel budget.
  const phone = pixelRatio(TIERS.phone, 390, 844, 3)
  expect(390 * 844 * phone ** 2).toBeCloseTo(TIERS.phone.maxPixels, -1)
  expect(pixelRatio(TIERS.desktop, 1152, 720, 2)).toBeCloseTo(Math.sqrt(1920 * 1080 / (1152 * 720)))
  expect(pixelRatio(TIERS['desktop-high'], 800, 600, 1)).toBe(1)
  expect(pixelRatio(TIERS['desktop-high'], 400, 300, 3)).toBe(2)
  expect(pixelRatio(TIERS.illustrated, 800, 600, 2)).toBe(0)
  expect(pixelRatio(TIERS.desktop, 0, 600, 2)).toBe(0)
})

test('in a page, ?tier= decides without probing, the probe decides otherwise and both are published', async ({ page }) => {
  const result = await build({
    configFile: false, logLevel: 'error',
    build: { write: false, lib: { entry: 'apps/web/src/delivery/tiers.ts', name: 'Tiers', formats: ['iife'] } },
  })
  const bundle = Array.isArray(result) ? result[0] : result
  if (!bundle || !('output' in bundle)) throw new Error('Expected Vite build output')
  const script = bundle.output.find(file => file.type === 'chunk' && file.isEntry)
  if (script?.type !== 'chunk') throw new Error('Missing the tiers bundle')
  await page.route('https://tiers.test/**', route => route.fulfill({
    contentType: 'text/html', body: '<!doctype html><title>Tiers</title><script>' + script.code + '</script>',
  }))

  await page.goto('https://tiers.test/?tier=Phone')
  const forced = await page.evaluate(() => {
    const { Tiers } = window as unknown as Paged
    const selection = Tiers.selectTier()
    return {
      id: selection.tier.id, source: selection.source, probed: 'capabilities' in selection,
      same: Tiers.selectTier() === selection, data: document.documentElement.dataset.tier,
      mark: (performance.getEntriesByName('delivery:tier')[0] as PerformanceMark | undefined)?.detail,
    }
  })
  expect(forced).toEqual({
    id: 'phone', source: 'query', probed: false, same: true, data: 'phone',
    mark: { id: 'phone', source: 'query', reason: '?tier=phone' },
  })

  // Headless Chromium draws with SwiftShader: a real probe must send it to the illustrated route.
  await page.goto('https://tiers.test/?tier=full')
  const probed = await page.evaluate(() => {
    const { Tiers } = window as unknown as Paged
    const { tier, source, ignored, capabilities } = Tiers.selectTier()
    Tiers.markComposed({ bytes: 1 })
    Tiers.markComposed({ bytes: 2 })
    const composed = performance.getEntriesByName('delivery:composed').map(entry => (entry as PerformanceMark).detail)
    return { id: tier.id, source, ignored, capabilities, composed }
  })
  expect(probed).toMatchObject({
    id: 'illustrated', source: 'probe', ignored: 'full',
    capabilities: { webgl2: true, software: true, mobile: false },
    composed: [{ tier: 'illustrated', bytes: 1 }],
  })
  expect(probed.capabilities?.renderer).toMatch(/SwiftShader/)
  expect(probed.capabilities?.maxTextureSize).toBeGreaterThanOrEqual(4096)
})
