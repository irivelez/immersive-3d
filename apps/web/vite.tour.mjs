// The look-around tour (tour.html) builds on its own, like the M0 greybox: a static folder
// with a relative base, so it opens from any directory or host. Its panoramas are not in
// git: apps/web/scripts/tour-panos.mjs gathers the farm's renders into
// .scratch/tour/public/panos/ (or TOUR_PUBLIC/panos/), which is copied in beside the page.
//   npm run build:tour -w @immersive-3d/web                     -> .scratch/tour-dist/index.html
//   npm run build:tour -w @immersive-3d/web -- --outDir DIR
import { existsSync, renameSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('.', import.meta.url))
const repo = fileURLToPath(new URL('../..', import.meta.url))

export default {
  root,
  base: './',
  publicDir: process.env.TOUR_PUBLIC ?? join(repo, '.scratch/tour/public'),
  build: {
    outDir: join(repo, '.scratch/tour-dist'),
    emptyOutDir: true,
    modulePreload: false,
    chunkSizeWarningLimit: 800,
    rolldownOptions: { input: { tour: fileURLToPath(new URL('tour.html', import.meta.url)) } },
  },
  plugins: [{
    // the folder is the tour: its page is index.html
    name: 'tour-index',
    apply: 'build',
    writeBundle(options) {
      const dir = options.dir
      if (dir && existsSync(join(dir, 'tour.html'))) renameSync(join(dir, 'tour.html'), join(dir, 'index.html'))
    },
  }],
}
