// Offline copies of the web entries. See docs/production/m4/offline.md.
//
// node offline.mjs
//   Package the locally built, single-entry Vite app as one file for offline review.
//   Keep the font's OFL and Three.js licence with that file.
// node offline.mjs package --dir <built folder> --tier <id> --out <new folder>
//   Copy any built entry (the visit, the greybox, the bay with its bake) at one
//   tier, with a service worker that precaches exactly the tier's files, a
//   manifest, licences and a small server.
// node offline.mjs sizes --dir <built folder> [--bake <bay.json>] [--json]
//   What each tier transfers, from the files or from a bake manifest alone.
import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { readFile,writeFile } from 'node:fs/promises'
import { basename, dirname, join, relative, resolve, sep } from 'node:path'
import { parseArgs } from 'node:util'
import { gzipSync } from 'node:zlib'
import { build } from 'vite'
import { fileURLToPath } from 'node:url'

async function standalone() {
  const asset=name=>readFile(new URL('./dist/'+name,import.meta.url),'utf8')
  const html=await asset('index.html')
  const script=html.match(/<script type="module" crossorigin src="(.+?)"><\/script>/)
  const style=html.match(/<link rel="stylesheet" crossorigin href="(.+?)">/)
  if (!script||!style) throw Error('Expected a single Vite entry and stylesheet')
  // Compile only the standalone startup path in memory, leaving the Web bundle intact.
  const root=fileURLToPath(new URL('.',import.meta.url))
  const {output:bundle}=await build({root,base:'./',mode:'inline',build:{write:false}})
  const chunks=bundle.filter(file=>file.type==='chunk')
  if(chunks.length!==1||!chunks[0].isEntry) throw Error('Expected one standalone entry')
  const js=chunks[0].code
  const css=await asset(style[1])
  const font=css.match(/url\((?:["']?)(\.\/Display-[\w-]+\.woff)/)
  if(!font) throw Error('Missing the bundled display face')
  const face=await readFile(new URL('./dist/assets/'+font[1],import.meta.url))
  const licences=await Promise.all(['src/fonts/OFL.txt','../../node_modules/three/LICENSE'].map(
    file=>readFile(new URL(file,import.meta.url),'utf8')
  ))
  let output=html.replace(style[0],()=>'<style>'+css.replace(font[1],'data:font/woff;base64,'+face.toString('base64'))+'</style>')
    .replace(script[0],()=>'<script type="module">'+js.replace(/<\/script/gi,'<\\/script')+'</script>')
    .replace('</body>',()=>'<script type="text/plain" id="licences">'+licences.join('\n')+'</script></body>')
  for (const name of ['arrival-wide.webp','arrival-tall.webp','arrival-square.webp','arrival-panorama.webp']) {
    const bytes=await readFile(new URL('./dist/'+name,import.meta.url))
    const path=output.includes('./'+name)?'./'+name:name
    if (!output.includes('"'+path+'"')) throw Error('Missing arrival source '+path)
    output=output.replaceAll(path,()=> 'data:image/webp;base64,'+bytes.toString('base64'))
  }
  await writeFile(new URL('./dist/Alejandria.html',import.meta.url),output)
}

// --- Tiered packages ---------------------------------------------------------

const MB = 1_000_000
// The bay keeps 1 MB of each ceiling for its own viewer (refinements() in
// src/bay/stream.ts on web/bake-pipeline). Plan bake files by the same rule,
// so a package holds every file the bay can request at that tier.
const VIEWER_RESERVE = 1_000_000
// Files every package writes at its root. A build that has one would be overwritten.
const RESERVED = ['delivery.js', 'sw.js', 'serve.mjs', 'README.txt']
const TEXT = /\.(html|js|mjs|css|json|svg|txt)$/

const tiers = () => import('./src/delivery/tiers.ts')
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex')
const megabytes = bytes => Number((bytes / MB).toFixed(bytes < 10 * MB ? 2 : 1)) + ' MB'

// Every regular file of a build, in a stable order. The single-file visit and
// source maps stay out: the package already is the visit, maps are for development.
function listBuild(root) {
  const files = []
  for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
    if (entry.isSymbolicLink()) throw Error('Use a standalone build folder without links: ' + entry.name)
    if (!entry.isFile()) continue
    const source = join(entry.parentPath, entry.name)
    const path = relative(root, source).split(sep).join('/')
    if (path === 'Alejandria.html' || path.endsWith('.map') || entry.name === '.DS_Store') continue
    files.push({ path, bytes: statSync(source).size, source })
  }
  return files.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0)
}

// Bake files for one tier, from bay.json alone. Startup is what the bay loads
// before its first frame; refinements are the full light maps it may stream.
function planBake(bake, manifestBytes, tier) {
  const plan = { manifestBytes, startup: [], refinements: [], omitted: [] }
  if (tier.textures.mode === 'none') return plan
  const asset = key => {
    const record = bake.assets?.[key]
    if (!record) throw Error('bay.json names a missing asset: ' + key)
    return { key, file: record.file, bytes: record.bytes, sha256: record.sha256 }
  }
  const pages = bake.pages ?? [{ start: 0, end: 0, mesh: 'mesh', light: 'light' }]
  const startup = new Map()
  for (const key of ['lut', 'ambient', 'visibility', 'sky', 'density', 'dressing']) {
    if (bake.assets?.[key]) startup.set(key, asset(key))
  }
  for (const page of pages) {
    startup.set(page.mesh, asset(page.mesh))
    const map = page.preview ?? page.light
    startup.set(map, asset(map))
  }
  plan.startup = [...startup.values()]
  const startupBytes = manifestBytes + plan.startup.reduce((sum, item) => sum + item.bytes, 0)
  let budget = tier.payloadCeiling - VIEWER_RESERVE - startupBytes
  const priority = page => page.atlas?.density ?? 0
  const focus = pages.reduce((best, page) => priority(page) > priority(best) ? page : best, pages[0])
  const chosen = new Set()
  for (const page of [focus, ...pages]) {
    if (!page?.preview || !page.atlas || chosen.has(page.light)) continue
    const light = asset(page.light)
    const reason = light.bytes > tier.textures.maxFileBytes ? 'file over ' + megabytes(tier.textures.maxFileBytes)
      : page.atlas.size > tier.textures.maxAtlas ? 'atlas ' + page.atlas.size + ' over ' + tier.textures.maxAtlas
      : light.bytes > budget ? 'over the ' + megabytes(tier.payloadCeiling) + ' ceiling' : null
    chosen.add(page.light)
    if (reason) {
      plan.omitted.push({ ...light, reason })
      continue
    }
    plan.refinements.push(light)
    budget -= light.bytes
  }
  return plan
}

// The files of a build at one tier. bakePath sizes a bake manifest without
// its files, for a bake that exists only as a farm record.
function planBuild(tier, { dir, bakePath } = {}) {
  const listed = dir ? listBuild(dir) : []
  if (listed.some(file => file.path === 'offline.json')) {
    throw Error('That folder is already a package. Package the build folder instead.')
  }
  const clash = listed.find(file => RESERVED.includes(file.path))
  if (clash) throw Error('The build already has ' + clash.path + ', which the package writes itself')
  const shell = listed.filter(file => !file.path.startsWith('bake/'))
    .map(file => ({ ...file, group: 'shell' }))
  const manifestPath = bakePath ?? (dir && existsSync(join(dir, 'bake/bay.json')) ? join(dir, 'bake/bay.json') : null)
  const entries = shell.filter(file => !file.path.includes('/') && file.path.endsWith('.html')).map(file => file.path)
  if (!manifestPath) return { entries, files: shell, bake: null }
  const raw = readFileSync(manifestPath)
  const plan = planBake(JSON.parse(raw), raw.length, tier)
  const local = dir ? join(dir, 'bake') : dirname(manifestPath)
  const bakeFile = (item, group) => ({
    path: 'bake/' + item.file, bytes: item.bytes, sha256: item.sha256, group, source: join(local, item.file),
  })
  const files = [...shell]
  if (plan.startup.length) {
    files.push({ path: 'bake/bay.json', bytes: raw.length, group: 'first-frame', source: manifestPath })
    files.push(...plan.startup.map(item => bakeFile(item, 'first-frame')))
    files.push(...plan.refinements.map(item => bakeFile(item, 'refinement')))
  }
  return { entries, files, bake: { manifest: basename(manifestPath), omitted: plan.omitted } }
}

function totals(files) {
  const sum = group => files.filter(file => !group || file.group === group).reduce((s, file) => s + file.bytes, 0)
  return {
    files: files.length, bytes: sum(), shell: sum('shell'), firstFrame: sum('shell') + sum('first-frame'),
    refinements: sum('refinement'),
  }
}

// An IIFE of one delivery source, compiled in memory without the app's config.
async function bundle(entry, name) {
  const result = await build({
    configFile: false, logLevel: 'warn', publicDir: false,
    build: {
      write: false, minify: true,
      lib: { entry: fileURLToPath(new URL(entry, import.meta.url)), name, formats: ['iife'] },
    },
  })
  const output = (Array.isArray(result) ? result[0] : result).output
  const chunk = output.find(file => file.type === 'chunk' && file.isEntry)
  if (!chunk) throw Error('No bundle for ' + entry)
  return chunk.code
}

// The boot script runs before anything in the entry. After <meta charset>,
// which must stay within the first kilobyte, it is the first thing in <head>.
function inject(html, name) {
  const tag = '<script src="./delivery.js"></script>'
  const anchor = html.match(/<meta charset[^>]*>/i) ?? html.match(/<head[^>]*>/i)
  if (!anchor) throw Error('No <head> in ' + name)
  return html.replace(anchor[0], () => anchor[0] + tag)
}

async function packageBuild(args) {
  const { values } = parseArgs({ args, options: { dir: { type: 'string' }, tier: { type: 'string' }, out: { type: 'string' } } })
  const { TIERS, TIER_IDS, isTierId } = await tiers()
  if (!values.dir || !values.out || !isTierId(values.tier)) {
    throw Error('Usage: node offline.mjs package --dir <built folder> --tier <' + TIER_IDS.join('|') + '> --out <new folder>')
  }
  const dir = resolve(values.dir), out = resolve(values.out), tier = TIERS[values.tier]
  const plan = planBuild(tier, { dir })
  if (!plan.entries.length) throw Error('No HTML entry at the top of ' + dir)
  for (const file of plan.files) {
    if (!existsSync(file.source)) throw Error('The build lacks ' + file.path + ', which bay.json lists')
  }
  mkdirSync(dirname(out), { recursive: true })
  mkdirSync(out) // Never write into an earlier package.
  for (const file of plan.files) {
    mkdirSync(dirname(join(out, file.path)), { recursive: true })
    copyFileSync(file.source, join(out, file.path))
  }
  writeFileSync(join(out, 'delivery.js'), await bundle('./src/delivery/boot.ts', 'AlexandriaDelivery'))
  for (const entry of plan.entries) {
    const path = join(out, entry)
    writeFileSync(path, inject(readFileSync(path, 'utf8'), entry))
  }
  // Digest what the package holds, after injection, so the worker can verify every copy.
  const files = [...plan.files, { path: 'delivery.js', group: 'shell' }].map(file => {
    const bytes = readFileSync(join(out, file.path))
    if (file.sha256 && sha256(bytes) !== file.sha256) throw Error(file.path + ' differs from bay.json')
    return { path: file.path, bytes: bytes.length, sha256: sha256(bytes), group: file.group }
  })
  const sum = totals(files)
  const precache = {
    name: sha256(JSON.stringify(files.map(file => [file.path, file.sha256]))).slice(0, 12),
    files: files.map(({ path, bytes, sha256 }) => ({ path, bytes, sha256 })),
  }
  writeFileSync(join(out, 'sw.js'), 'var __PRECACHE__=' + JSON.stringify(precache) + ';\n' +
    await bundle('./src/delivery/sw.ts', 'AlexandriaOffline'))
  const notices = ['Three-LICENSE.txt']
  copyFileSync(new URL('../../node_modules/three/LICENSE', import.meta.url), join(out, 'Three-LICENSE.txt'))
  if (files.some(file => /\.woff2?$/.test(file.path))) {
    copyFileSync(new URL('./src/fonts/OFL.txt', import.meta.url), join(out, 'OFL.txt'))
    notices.push('OFL.txt')
  }
  const manifest = {
    schema: 1, tier: tier.id, entries: plan.entries, ceiling: tier.payloadCeiling,
    within: sum.bytes <= tier.payloadCeiling, cache: precache.name, totals: sum, files,
    bake: plan.bake, notices,
  }
  writeFileSync(join(out, 'offline.json'), JSON.stringify(manifest, null, 2) + '\n')
  writeFileSync(join(out, 'serve.mjs'), SERVER)
  writeFileSync(join(out, 'README.txt'), readme(manifest))
  console.log(`Packaged ${plan.entries.join(', ')} at ${tier.id}: ${sum.files} files, ${megabytes(sum.bytes)}` +
    ` (first frame ${megabytes(sum.firstFrame)}, ceiling ${megabytes(tier.payloadCeiling)})` +
    (manifest.within ? '' : ' OVER THE CEILING'))
  for (const item of plan.bake?.omitted ?? []) console.log(`  left out bake/${item.file} (${megabytes(item.bytes)}): ${item.reason}`)
  console.log(`Run: node ${join(relative(process.cwd(), out) || '.', 'serve.mjs')}`)
}

async function sizes(args) {
  const { values } = parseArgs({ args, options: { dir: { type: 'string' }, bake: { type: 'string' }, json: { type: 'boolean' } } })
  if (!values.dir && !values.bake) throw Error('Usage: node offline.mjs sizes --dir <built folder> [--bake <bay.json>] [--json]')
  const { TIERS, TIER_IDS } = await tiers()
  const { profiles } = JSON.parse(readFileSync(new URL('../../docs/production/fixtures.json', import.meta.url), 'utf8'))
  const dir = values.dir && resolve(values.dir), bakePath = values.bake && resolve(values.bake)
  // The boot script is part of every package's shell.
  const boot = Buffer.from(await bundle('./src/delivery/boot.ts', 'AlexandriaDelivery'))
  const gzip = bytes => gzipSync(bytes, { level: 9 }).length
  const compressed = new Map([['delivery.js', gzip(boot)]])
  // Text travels compressed over HTTP. Baked binaries barely compress: count them whole.
  const transfer = file => {
    if (!TEXT.test(file.path) || !file.source || !existsSync(file.source)) return compressed.get(file.path) ?? file.bytes
    if (!compressed.has(file.path)) compressed.set(file.path, gzip(readFileSync(file.source)))
    return compressed.get(file.path)
  }
  const seconds = (bytes, profile) => +(bytes * 8 / (profile.mbps * 1e6) + profile.latencyMs / 1000).toFixed(1)
  const rows = TIER_IDS.map(id => {
    const tier = TIERS[id]
    const plan = planBuild(tier, { dir, bakePath })
    const files = [...plan.files, { path: 'delivery.js', bytes: boot.length, group: 'shell' }]
    const sum = totals(files)
    const sent = {
      firstFrame: files.filter(file => file.group !== 'refinement').reduce((s, file) => s + transfer(file), 0),
      whole: files.reduce((s, file) => s + transfer(file), 0),
    }
    // Bandwidth plus one round trip: a floor, not a forecast.
    const modelled = Object.fromEntries(profiles.map(profile => [profile.name, {
      mbps: profile.mbps, latencyMs: profile.latencyMs,
      firstFrame: seconds(sent.firstFrame, profile), whole: seconds(sent.whole, profile),
    }]))
    return {
      id, ceiling: tier.payloadCeiling, firstFrameTarget: tier.firstFrameMs / 1000, ...sum, transfer: sent,
      fits: sum.bytes <= tier.payloadCeiling, modelled,
      refinements: files.filter(file => file.group === 'refinement').map(file => file.path),
      omitted: plan.bake?.omitted.map(item => ({ file: item.file, bytes: item.bytes, reason: item.reason })) ?? [],
    }
  })
  const manifest = bakePath ?? (dir && existsSync(join(dir, 'bake/bay.json')) ? join(dir, 'bake/bay.json') : null)
  const report = {
    shell: { measured: dir ? basename(dir) : null, bytes: rows[0].shell },
    bake: manifest ? { computed: basename(manifest) } : null,
    profiles, tiers: rows,
  }
  if (values.json) {
    console.log(JSON.stringify(report, null, 2))
    return
  }
  const widths = [14, 13, 11, 10, 6, 0]
  const line = cells => console.log(cells.map((cell, i) => String(cell).padEnd(widths[i])).join('').trimEnd())
  console.log(`Shell ${dir ? 'measured from ' + report.shell.measured : 'not given (boot script only)'}` +
    (report.bake ? `; bake computed from ${report.bake.computed}` : '') + '. Sizes are file bytes; times use gzip for text.')
  line(['tier', 'first frame', 'whole', 'ceiling', 'fits', 'modelled first frame / whole'])
  for (const row of rows) {
    const profile = row.id.startsWith('desktop') ? 'desktop' : 'phone'
    const m = row.modelled[profile]
    line([row.id, megabytes(row.firstFrame), megabytes(row.bytes), megabytes(row.ceiling), row.fits ? 'yes' : 'NO',
      `${m.firstFrame} s / ${m.whole} s at ${profile} ${m.mbps} Mbps (target ${row.firstFrameTarget} s)`])
    for (const item of row.omitted) console.log(`  leaves out ${item.file} (${megabytes(item.bytes)}): ${item.reason}`)
  }
}

function readme(manifest) {
  const { tier, entries, totals: sum, ceiling } = manifest
  return `Alexandria offline package · tier ${tier}

Entries: ${entries.join(', ')}
Size: ${sum.files} files, ${megabytes(sum.bytes)} (first frame ${megabytes(sum.firstFrame)}; ceiling ${megabytes(ceiling)})

On a laptop
  node serve.mjs            (Node 18 or later, no install)
  Open the 127.0.0.1 address it prints. The first visit saves the package in
  the browser once the scene has loaded; <html data-offline="ready"> confirms
  it. After that, stop the server and reload: the visit still opens.

On a phone
  node serve.mjs --lan      and open the LAN address on a phone on the same Wi-Fi.
  It runs, but a phone cannot save it for offline use from a LAN address:
  browsers allow service workers only on https or localhost. Saving on a phone
  waits for an https host, which the owner decides.

The probe in delivery.js picks each device's tier. Add ?tier=<id> to force
one (desktop-high, desktop, phone, illustrated), ?meter to time the first
frame and a 30 s walk on the device itself, ?offline=0 to skip saving, and
?offline to save under automation.

offline.json lists every file with its size and SHA-256; the service worker
refuses a copy that differs. Licences: ${manifest.notices.join(', ')}${manifest.bake ? ', and bake/bay.json records the source and licence of each baked asset' : ''}.
`
}

// Written beside every package. Node built-ins only, so it runs anywhere.
const SERVER = String.raw`// Serve this offline package: node serve.mjs [--port 8080] [--lan]
// Node built-ins only. 127.0.0.1 unless --lan. Service workers need
// localhost or https, so a phone on the LAN runs the visit but cannot save it.
import { createServer } from 'node:http'
import { createReadStream, readFileSync, readdirSync, statSync } from 'node:fs'
import { networkInterfaces } from 'node:os'
import { extname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(fileURLToPath(new URL('.', import.meta.url)))
const args = process.argv.slice(2)
const option = (name, fallback) => args.includes(name) ? args[args.indexOf(name) + 1] : fallback
const port = Number(option('--port', '8080'))
const lan = args.includes('--lan')
const { tier } = JSON.parse(readFileSync(join(root, 'offline.json'), 'utf8'))
const entries = readdirSync(root).filter(name => name.endsWith('.html')).sort()
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.txt': 'text/plain; charset=utf-8',
  '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.ktx2': 'image/ktx2', '.wasm': 'application/wasm',
  '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff': 'font/woff', '.woff2': 'font/woff2',
  '.exr': 'application/octet-stream', '.bin': 'application/octet-stream',
  '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav',
}

function listing(res) {
  const links = entries.map(name => '<li><a href="./' + name + '">' + name + '</a>').join('')
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' })
  res.end('<!doctype html><meta charset="utf-8"><title>Alexandria offline package</title><ul>' + links + '</ul>')
}

const server = createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return res.writeHead(405).end()
  let path
  try { path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname) } catch { return res.writeHead(400).end() }
  if (path === '/' && !entries.includes('index.html')) return listing(res)
  if (path.endsWith('/')) path += 'index.html'
  const file = resolve(root, '.' + path)
  let stat
  try { stat = file.startsWith(root + sep) && statSync(file) } catch {}
  if (!stat || !stat.isFile()) return res.writeHead(404).end()
  // Revalidation lets the service worker reuse what the page already fetched.
  const etag = '"' + stat.size.toString(16) + '-' + Math.floor(stat.mtimeMs).toString(16) + '"'
  if (req.headers['if-none-match'] === etag) return res.writeHead(304, { ETag: etag, 'Cache-Control': 'no-cache' }).end()
  res.writeHead(200, {
    'Content-Type': types[extname(file)] ?? 'application/octet-stream', 'Content-Length': stat.size,
    'Cache-Control': 'no-cache', ETag: etag,
  })
  if (req.method === 'HEAD') return res.end()
  createReadStream(file).on('error', () => res.destroy()).pipe(res)
})
server.on('error', error => {
  console.error(error.code === 'EADDRINUSE' ? 'Port ' + port + ' is busy. Try --port 8081.' : error.message)
  process.exit(1)
})
server.listen(port, lan ? '0.0.0.0' : '127.0.0.1', () => {
  const hosts = ['127.0.0.1']
  if (lan) {
    for (const list of Object.values(networkInterfaces())) {
      for (const item of list ?? []) if (item.family === 'IPv4' && !item.internal) hosts.push(item.address)
    }
  }
  for (const host of hosts) {
    for (const name of entries) console.log('http://' + host + ':' + server.address().port + '/' + name)
  }
  // The injected probe picks each device's tier. A phone may open a desktop
  // package: it requests only its own, smaller subset.
  console.log('Packaged at ' + tier + '. Add ?tier=<id> to force a tier.')
  if (lan) console.log('A phone on the LAN runs the visit but cannot save it offline: that needs https or localhost.')
  console.log('Ctrl+C stops the server.')
})
`

// Run last: the commands use the constants above.
const [command,...rest]=process.argv.slice(2)
if (!command) await standalone()
else if (command==='package') await packageBuild(rest)
else if (command==='sizes') await sizes(rest)
else throw Error('Unknown command '+command+'. Use package or sizes, or no argument for the single-file visit.')
