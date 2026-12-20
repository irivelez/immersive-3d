// The M0 greybox page (monumental.html) builds on its own. It never shares a
// bundle with the visit in index.html, whose offline package expects exactly
// one entry chunk (offline.mjs), and it copies no public assets.
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('.', import.meta.url))

export default {
  root,
  base: './',
  publicDir: false,
  build: {
    outDir: 'dist-monumental',
    emptyOutDir: true,
    modulePreload: false,
    // Three is most of the bundle; the greybox has no other weight.
    chunkSizeWarningLimit: 800,
    rolldownOptions: { input: { monumental: fileURLToPath(new URL('monumental.html', import.meta.url)) } },
  },
}
