// Performance tiers shared by every entry: the visit, the greybox, the bay and
// the tour. Call selectTier() once before creating a renderer and read every
// quality setting from the tier it returns. ?tier=<id> overrides the probe.
//
// The probe reads only what the browser reports, in one short-lived WebGL 2
// context. It runs no benchmark, so it is cheap and its choice is a starting
// point: the M4 device test (docs/production/m4) checks it on real hardware.
// Payload ceilings come from the brief (150 MB desktop, 60 MB phone) and are
// decimal megabytes. Revise them with measurements, not here alone.

export const TIER_IDS = ['desktop-high', 'desktop', 'phone', 'illustrated'] as const
export type TierId = typeof TIER_IDS[number]

export interface Effects {
  /** Planar floor reflection: a second pass over the whole scene. */
  reflection: boolean
  /** Haze, light shafts and dust: a per-pixel march through the air. */
  air: boolean
  /** Lens finish before AgX: glow, halation, fringe, vignette and grain. */
  finish: boolean
  /** Multisampled default framebuffer. */
  antialias: boolean
}

export interface Textures {
  /**
   * all: after the first frame, refine every page and keep it resident.
   * near: refine the pages around the visitor and release distant ones.
   * none: no 3D textures (the illustrated route).
   */
  mode: 'all' | 'near' | 'none'
  /** Largest atlas or texture edge, in texels, that a refinement may have. */
  maxAtlas: number
  /** Largest single refinement file, in bytes. */
  maxFileBytes: number
  /** GPU memory for optional refinements, in bytes. Base pages stay outside it. */
  gpuBytes: number
}

export interface Tier {
  id: TierId
  summary: string
  /** Largest drawing buffer, in device pixels. 0 means no WebGL view. */
  maxPixels: number
  /** devicePixelRatio cap, applied before maxPixels. */
  maxPixelRatio: number
  /** Edge of the real-time sun's shadow map in texels. 0 means baked shadows only. */
  shadowMapSize: number
  effects: Effects
  textures: Textures
  /** Bytes a whole visit may transfer: shell, first frame and every refinement. */
  payloadCeiling: number
  /** Frame rate to hold on a physical device of this class. */
  targetFps: number
  /** Time to the first composed frame, from navigation, on that device. */
  firstFrameMs: number
}

const MiB = 1024 * 1024

export const TIERS: Readonly<Record<TierId, Readonly<Tier>>> = deepFreeze({
  'desktop-high': {
    id: 'desktop-high',
    summary: 'Discrete or high-end laptop GPU: up to 2560 × 1440, 4096 shadows, every effect, all refinements resident',
    maxPixels: 2560 * 1440, maxPixelRatio: 2, shadowMapSize: 4096,
    effects: { reflection: true, air: true, finish: true, antialias: true },
    textures: { mode: 'all', maxAtlas: 8192, maxFileBytes: 150_000_000, gpuBytes: 256 * MiB },
    payloadCeiling: 150_000_000, targetFps: 60, firstFrameMs: 2500,
  },
  desktop: {
    id: 'desktop',
    summary: 'Laptop or desktop GPU: up to 1920 × 1080, 2048 shadows, every effect, refinements near the visitor',
    maxPixels: 1920 * 1080, maxPixelRatio: 2, shadowMapSize: 2048,
    effects: { reflection: true, air: true, finish: true, antialias: true },
    textures: { mode: 'near', maxAtlas: 4096, maxFileBytes: 150_000_000, gpuBytes: 96 * MiB },
    payloadCeiling: 150_000_000, targetFps: 60, firstFrameMs: 2500,
  },
  phone: {
    id: 'phone',
    summary: 'Phone or tablet: about 1 megapixel, 1024 shadows, air and finish without the floor reflection',
    maxPixels: 1280 * 800, maxPixelRatio: 2, shadowMapSize: 1024,
    effects: { reflection: false, air: true, finish: true, antialias: false },
    textures: { mode: 'near', maxAtlas: 2048, maxFileBytes: 12_000_000, gpuBytes: 32 * MiB },
    payloadCeiling: 60_000_000, targetFps: 30, firstFrameMs: 3500,
  },
  illustrated: {
    id: 'illustrated',
    summary: 'No usable WebGL 2 or a software renderer: the illustrated route, no 3D view',
    maxPixels: 0, maxPixelRatio: 0, shadowMapSize: 0,
    effects: { reflection: false, air: false, finish: false, antialias: false },
    textures: { mode: 'none', maxAtlas: 0, maxFileBytes: 0, gpuBytes: 0 },
    payloadCeiling: 2_000_000, targetFps: 30, firstFrameMs: 2500,
  },
})

export function isTierId(value: unknown): value is TierId {
  return typeof value === 'string' && (TIER_IDS as readonly string[]).includes(value)
}

/** What the browser reports about this device. Nothing here is measured. */
export interface Capabilities {
  webgl2: boolean
  /** The browser refused a context with failIfMajorPerformanceCaveat but allowed one without. */
  performanceCaveat: boolean
  vendor: string
  renderer: string
  /** SwiftShader, llvmpipe and similar: frame times from these say nothing about a device. */
  software: boolean
  maxTextureSize: number
  /** EXT_color_buffer_float: half-float render targets for the finish and reflection. */
  floatTargets: boolean
  /** Compressed texture families the GPU samples directly (KTX2 transcode targets). */
  compressed: string[]
  /** Primary pointer is coarse and no fine pointer exists. */
  touch: boolean
  mobile: boolean
  pixelRatio: number
  /** Screen area in device pixels. */
  screenPixels: number
  cores: number | null
  memoryGB: number | null
  saveData: boolean
  /** navigator.gpu exists. No adapter is requested. */
  webgpu: boolean
}

/** Renderer strings of CPU rasterizers. The meter and the harness label runs with the same rule. */
export const SOFTWARE_RENDERER = /swiftshader|llvmpipe|lavapipe|softpipe|software rasteri[sz]er|basic render driver|\bwarp\b/i
// Classes of GPU that hold 60 fps at 2560 × 1440 with every effect. A guess to
// check against the device test: Safari reports every Apple GPU as "Apple GPU".
const HIGH_END = /nvidia|geforce|quadro|\brtx\b|radeon\s*(rx|pro)|apple m\d+\s*(pro|max|ultra)|intel\(r\) arc/i

export function isSoftwareRenderer(renderer: string) {
  return SOFTWARE_RENDERER.test(renderer)
}

type Browser = Navigator & {
  deviceMemory?: number
  connection?: { saveData?: boolean }
  userAgentData?: { mobile?: boolean }
  gpu?: unknown
}

export function probe(win: Window = window): Capabilities {
  const nav = win.navigator as Browser
  const media = (query: string) => win.matchMedia?.(query).matches ?? false
  const touch = media('(pointer: coarse)') && !media('(any-pointer: fine)')
  const pixelRatio = win.devicePixelRatio || 1
  const caps: Capabilities = {
    webgl2: false, performanceCaveat: false, vendor: '', renderer: '', software: false,
    maxTextureSize: 0, floatTargets: false, compressed: [], touch,
    mobile: touch || nav.userAgentData?.mobile === true, pixelRatio,
    screenPixels: Math.round((win.screen?.width ?? 0) * (win.screen?.height ?? 0) * pixelRatio ** 2),
    cores: nav.hardwareConcurrency || null, memoryGB: nav.deviceMemory ?? null,
    saveData: nav.connection?.saveData === true, webgpu: 'gpu' in nav && !!nav.gpu,
  }
  const context = (strict: boolean) => {
    try {
      return win.document.createElement('canvas').getContext('webgl2', {
        failIfMajorPerformanceCaveat: strict, powerPreference: 'high-performance',
      })
    } catch {
      return null
    }
  }
  let gl = context(true)
  if (!gl) {
    gl = context(false)
    caps.performanceCaveat = !!gl
  }
  if (!gl) return caps
  try {
    const debug = gl.getExtension('WEBGL_debug_renderer_info')
    caps.webgl2 = true
    caps.vendor = String(gl.getParameter(debug ? debug.UNMASKED_VENDOR_WEBGL : gl.VENDOR) ?? '')
    caps.renderer = String(gl.getParameter(debug ? debug.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? '')
    caps.software = isSoftwareRenderer(caps.renderer)
    caps.maxTextureSize = Number(gl.getParameter(gl.MAX_TEXTURE_SIZE)) || 0
    const extensions = gl.getSupportedExtensions() ?? []
    caps.floatTargets = extensions.includes('EXT_color_buffer_float')
    const families: [string, string][] = [
      ['astc', 'WEBGL_compressed_texture_astc'], ['etc', 'WEBGL_compressed_texture_etc'],
      ['s3tc', 'WEBGL_compressed_texture_s3tc'], ['bptc', 'EXT_texture_compression_bptc'],
      ['rgtc', 'EXT_texture_compression_rgtc'],
    ]
    caps.compressed = families.filter(([, name]) => extensions.includes(name)).map(([family]) => family)
  } finally {
    gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
  return caps
}

/** The tier this device should start in, and why. Pure, so tests can feed it any device. */
export function chooseTier(caps: Capabilities): { id: TierId, reason: string } {
  if (!caps.webgl2) return { id: 'illustrated', reason: 'WebGL 2 is unavailable' }
  if (caps.software) return { id: 'illustrated', reason: 'Software renderer: ' + caps.renderer }
  if (caps.performanceCaveat) return { id: 'illustrated', reason: 'The browser reports a major performance caveat' }
  if (caps.mobile) return { id: 'phone', reason: 'Touch-only or mobile device' }
  if (caps.saveData) return { id: 'phone', reason: 'Data saver is on' }
  if (HIGH_END.test(caps.renderer) && (caps.cores ?? 8) >= 8 && (caps.memoryGB ?? 8) >= 8
    && caps.maxTextureSize >= 16384) {
    return { id: 'desktop-high', reason: 'High-end GPU: ' + caps.renderer }
  }
  return { id: 'desktop', reason: 'Desktop GPU: ' + (caps.renderer || 'unnamed') }
}

export interface Selection {
  tier: Readonly<Tier>
  /** query: ?tier= named it. probe: chooseTier() picked it. */
  source: 'query' | 'probe'
  reason: string
  /** A ?tier= value that names no tier. The probe decided instead. */
  ignored?: string
  /** Present when the probe ran. */
  capabilities?: Capabilities
}

declare global {
  interface Window { __delivery?: Selection & { search: string } }
}

/**
 * Select the tier for this page once. Later calls with the same query return
 * the same selection, so an injected boot script and the entry agree and the
 * probe's context is created only once. ?tier=auto, or none, runs the probe.
 */
export function selectTier(options: { win?: Window, probe?: (win: Window) => Capabilities } = {}): Selection {
  const win = options.win ?? window
  const search = win.location.search
  const previous = win.__delivery
  if (previous?.search === search) return previous
  const raw = new URLSearchParams(search).get('tier')
  const value = raw?.trim().toLowerCase()
  let selection: Selection
  if (isTierId(value)) {
    selection = { tier: TIERS[value], source: 'query', reason: '?tier=' + value }
  } else {
    const capabilities = (options.probe ?? probe)(win)
    const { id, reason } = chooseTier(capabilities)
    selection = { tier: TIERS[id], source: 'probe', reason, capabilities }
    if (raw !== null && value !== 'auto' && value !== '') selection.ignored = raw
  }
  const published = win.__delivery = { ...selection, search }
  win.document.documentElement.dataset.tier = selection.tier.id
  mark(win, 'delivery:tier', { id: selection.tier.id, source: selection.source, reason: selection.reason })
  return published
}

/**
 * Drawing-buffer pixel ratio for a canvas of cssWidth × cssHeight CSS pixels.
 * Pass it to renderer.setPixelRatio(), or multiply the CSS size by it.
 */
export function pixelRatio(tier: Readonly<Tier>, cssWidth: number, cssHeight: number, devicePixelRatio = 1) {
  if (!tier.maxPixels || cssWidth <= 0 || cssHeight <= 0) return 0
  return Math.min(devicePixelRatio, tier.maxPixelRatio, Math.sqrt(tier.maxPixels / (cssWidth * cssHeight)))
}

/**
 * Call once, immediately after drawing the first frame that shows the
 * composed scene rather than a loading plate. The measurement harness and the
 * on-device meter time the first composed frame from this mark.
 */
export function markComposed(detail: Record<string, unknown> = {}, win: Window = window) {
  if (win.performance.getEntriesByName('delivery:composed', 'mark').length) return
  mark(win, 'delivery:composed', { tier: win.document.documentElement.dataset.tier, ...detail })
}

function mark(win: Window, name: string, detail: Record<string, unknown>) {
  try {
    win.performance.mark(name, { detail })
  } catch {
    win.performance.mark(name)
  }
}

function deepFreeze<T extends object>(value: T): T {
  for (const child of Object.values(value)) if (child && typeof child === 'object') deepFreeze(child)
  return Object.freeze(value)
}
