import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, realpathSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, relative } from 'node:path'
import { gzipSync } from 'node:zlib'

const prefix = '/museum/visit/'
const types = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.webp': 'image/webp', '.woff': 'font/woff', '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml', '.json': 'application/json', '.txt': 'text/plain',
}

export const sha256 = bytes => createHash('sha256').update(bytes).digest('hex')

export function kitData(kit) {
  const hashes = new Map(readFileSync(join(kit, 'SHA256SUMS'), 'utf8').trim().split('\n')
    .map(line => [line.slice(66), line.slice(0, 64)]))
  const fixtures = readFileSync(join(kit, 'fixtures.json'))
  assert.equal(sha256(fixtures), hashes.get('fixtures.json'))
  return { hashes, ...JSON.parse(fixtures) }
}

export function prepare(root, build, hashes) {
  const routes = new Map(), manifest = {}
  root = realpathSync(root)
  for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
    assert(!entry.isSymbolicLink(), 'Use a standalone Web directory')
    if (!entry.isFile() || entry.name === 'Alejandria.html') continue
    const path = join(entry.parentPath, entry.name)
    const name = relative(root, path)
    const ext = extname(name)
    const raw = readFileSync(path)
    const gzip = ['.html', '.css', '.js', '.json', '.svg'].includes(ext)
    const body = gzip ? gzipSync(raw, { level: 9 }) : raw
    const hash = sha256(raw)
    if (build === 'baseline') assert.equal(hash, hashes.get('baseline/Web/' + name), name)
    if (build === 'candidate' && name === 'index.html') {
      assert.notEqual(hash, hashes.get('baseline/Web/index.html'), 'Candidate is the archived site')
      assert.match(raw.toString(), /id=["']tour["']/, 'Missing guided entry on candidate')
    }
    manifest[name] = { hash, rawBytes: raw.length, bodyBytes: body.length, gzip }
    routes.set(prefix + name, { name, body, gzip, type: types[ext] ?? 'application/octet-stream' })
  }
  const index = routes.get(prefix + 'index.html')
  assert(index, 'Missing Web/index.html')
  routes.set(prefix, index)
  return { routes, manifest }
}

// Loopback only. Both builds use the same nested path, compression policy and
// cache controls. Every timed response is matched to the preloaded bytes.
export async function serve(site) {
  const served = []
  const server = createServer((req, res) => {
    const path = new URL(req.url, 'http://127.0.0.1').pathname
    const route = site.routes.get(path)
    if (!route || req.method !== 'GET') {
      res.writeHead(404).end()
      return
    }
    const headers = { 'Content-Type': route.type, 'Content-Length': route.body.length, 'Cache-Control': 'no-store' }
    if (route.gzip) headers['Content-Encoding'] = 'gzip'
    served.push({ path, bytes: route.body.length })
    res.writeHead(200, headers).end(route.body)
  })
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve))
  const origin = 'http://127.0.0.1:' + server.address().port
  return { origin, url: origin + prefix, served, close: () => server.close() }
}
