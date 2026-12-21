// Service worker of an offline package (apps/web/offline.mjs package). The
// packager prepends the precache list as __PRECACHE__, so a new list is a new
// worker script, which the browser installs as an update.

interface Precache {
  /** Hash of the list. A new list gets a new cache. */
  name: string
  files: { path: string, bytes: number, sha256: string }[]
}
declare const __PRECACHE__: Precache

// The DOM library has no worker scope. Declare the little this file uses.
interface ExtendableEvent extends Event { waitUntil(promise: Promise<unknown>): void }
interface FetchEvent extends ExtendableEvent {
  readonly request: Request
  respondWith(response: Promise<Response>): void
}
interface Scope {
  readonly registration: ServiceWorkerRegistration
  readonly clients: {
    claim(): Promise<void>
    matchAll(options: { includeUncontrolled: boolean, type: 'window' }): Promise<readonly { postMessage(message: unknown): void }[]>
  }
  addEventListener(type: 'install' | 'activate', listener: (event: ExtendableEvent) => void): void
  addEventListener(type: 'fetch', listener: (event: FetchEvent) => void): void
}

const worker = self as unknown as Scope
const scope = new URL(worker.registration.scope)
// One app per scope: two packages served from one origin keep separate caches.
const prefix = 'alexandria-offline:' + scope.pathname + ':'
const current = prefix + __PRECACHE__.name
const { files } = __PRECACHE__
const total = files.reduce((sum, file) => sum + file.bytes, 0)

async function tell(message: Record<string, unknown>) {
  const clients = await worker.clients.matchAll({ includeUncontrolled: true, type: 'window' })
  for (const client of clients) client.postMessage({ source: 'alexandria-offline', files: files.length, total, ...message })
}

const hex = (buffer: ArrayBuffer) => Array.from(new Uint8Array(buffer), byte => byte.toString(16).padStart(2, '0')).join('')

// Every file or none: a partial copy would fail later, offline, where nobody
// can fix it. Each response must match the package manifest's size and digest.
async function precache() {
  const cache = await caches.open(current)
  const queue = [...files]
  let done = 0, bytes = 0
  async function next(): Promise<void> {
    for (let file = queue.shift(); file; file = queue.shift()) {
      const url = new URL(file.path, scope).href
      if (!await cache.match(url)) {
        // Revalidate, so files the page already fetched cost a 304, not a second download.
        const response = await fetch(url, { cache: 'no-cache' })
        if (!response.ok) throw new Error(file.path + ': HTTP ' + response.status)
        const body = await response.arrayBuffer()
        if (body.byteLength !== file.bytes || hex(await crypto.subtle.digest('SHA-256', body)) !== file.sha256) {
          throw new Error(file.path + ' differs from the package manifest')
        }
        // Only the type travels: the body is already decoded.
        const type = response.headers.get('Content-Type') ?? 'application/octet-stream'
        await cache.put(url, new Response(body, { headers: { 'Content-Type': type } }))
      }
      done++
      bytes += file.bytes
      void tell({ type: 'progress', done, bytes })
    }
  }
  // Three transfers at a time: fast on a LAN, gentle on a phone's memory.
  await Promise.all([next(), next(), next()])
}

worker.addEventListener('install', event => {
  event.waitUntil(precache().catch(async error => {
    await tell({ type: 'error', message: error instanceof Error ? error.message : String(error) })
    throw error
  }))
})

worker.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key.startsWith(prefix) && key !== current) await caches.delete(key)
    await worker.clients.claim()
    await tell({ type: 'ready', bytes: total })
  })())
})

worker.addEventListener('fetch', event => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return
  event.respondWith(respond(request, url))
})

// The package holds one copy of each file. The bay asks for ./bake/<file>?v=<digest>
// and entries carry ?tier=, so match without the query.
async function respond(request: Request, url: URL) {
  const cache = await caches.open(current)
  const key = url.pathname.endsWith('/') ? new URL('index.html', url).href : request
  return await cache.match(key, { ignoreSearch: true }) ?? fetch(request)
}

export {}
