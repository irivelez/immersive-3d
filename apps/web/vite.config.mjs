// One local entry, no imports to preload. Keep Three r187's compact WebGL
// shaders, but let Vite tree-shake the core modules at file granularity.
// This also skips the unused keyframe classes and their prototype writes.
export default {
  build: { modulePreload: false },
  plugins: [{
    name: 'three-core-modules',
    apply: 'build',
    transform(code, id) {
      // Keep Three's version check and developer tools registration.
      if (id.endsWith('/three/src/Three.Core.js') || id.endsWith('/three/build/three.core.js'))
        return { code, moduleSideEffects: true }
    },
    load(id) {
      if (id.endsWith('/three/build/three.core.js')) return `
        export * from '../src/Three.Core.js'
        export * from '../src/renderers/shaders/UniformsUtils.js'
        export { getByteLength } from '../src/extras/TextureUtils.js'
        export { RAD2DEG, floorPowerOfTwo } from '../src/math/MathUtils.js'
        export { ReversedDepthFuncs, createElementNS, probeAsync } from '../src/utils.js'
      `
    },
  }],
}
