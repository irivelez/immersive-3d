import { createReadStream, existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

const root = dirname(fileURLToPath(import.meta.url))
const assets = resolve(process.env.BAY_ASSETS || join(root, '../../studio/out/bay'))
const allowed = /^((bay\.json)|([a-z0-9-]+\.(glb|exr|bin)))$/

// A farm job can also contain logs, source images or diagnostics. Only serve
// files named in the manifest, with no surrounding public/ or farm contents.
function files() {
  const path = join(assets, 'bay.json')
  if (!existsSync(path)) return []
  const { assets: records } = JSON.parse(readFileSync(path, 'utf8'))
  const names = ['bay.json', ...Object.values(records).map(record => record.file)]
  if (names.some(name => !allowed.test(name))) throw new Error('Invalid bake file name')
  return names
}

export default defineConfig({
  root,
  base: './',
  publicDir: false,
  build: {
    outDir: '../../studio/out/web-bay',
    emptyOutDir: true,
    rollupOptions: { input: join(root, 'bay.html') },
  },
  plugins: [{
    name: 'bay-files',
    configureServer(server) {
      server.middlewares.use('/bake', (req, res) => {
        const name = req.url.split('?')[0].slice(1)
        if (!allowed.test(name) || !files().includes(name) || !existsSync(join(assets, name))) {
          res.writeHead(404).end()
          return
        }
        res.setHeader('Content-Type', name.endsWith('.json') ? 'application/json' : 'application/octet-stream')
        res.setHeader('Cache-Control', 'no-cache')
        createReadStream(join(assets, name)).on('error', () => res.destroy()).pipe(res)
      })
    },
    generateBundle() {
      const names = files()
      if (!names.length) this.warn('Shell only. Set BAY_ASSETS to the bake directory for a playable build.')
      for (const name of names) {
        this.emitFile({ type: 'asset', fileName: 'bake/' + name, source: readFileSync(join(assets, name)) })
      }
    },
  }],
})
