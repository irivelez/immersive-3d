// Save a packaged build in the browser so it opens without a network. The
// packager (apps/web/offline.mjs package) writes sw.js beside the entry.
//
// <html data-offline> reports installing, ready, unsupported or error, and a
// delivery:offline event on window carries progress. Saving starts only once
// the visit has drawn or the network has gone quiet, so it never competes with
// the first frame. Automated runs measure cold loads: they skip it unless the
// URL has ?offline. ?offline=0 skips it anywhere.

export type OfflineState = 'installing' | 'ready' | 'unsupported' | 'error'

export function registerOffline(win: Window = window) {
  const params = new URLSearchParams(win.location.search)
  const root = win.document.documentElement
  let reported = false
  function set(state: OfflineState, detail: Record<string, unknown> = {}) {
    if (root.dataset.offline === 'error') return
    root.dataset.offline = state
    win.dispatchEvent(new CustomEvent('delivery:offline', { detail: { state, ...detail } }))
    if (state === 'installing' || reported) return
    reported = true
    if (state === 'ready') console.info('Offline copy saved. This visit now opens without a network.')
    else if (state === 'unsupported') console.info('No offline copy here: saving needs https or localhost.')
    else console.warn('Offline copy failed:', detail.message ?? 'unknown error')
  }

  if (params.get('offline') === '0') return
  if (win.navigator.webdriver && !params.has('offline')) return
  const container = win.navigator.serviceWorker
  if (!container || !win.isSecureContext) {
    set('unsupported')
    return
  }
  container.addEventListener('message', event => {
    const data = event.data as { source?: string, type?: string } & Record<string, unknown>
    if (data?.source !== 'alexandria-offline') return
    if (data.type === 'error') set('error', data)
    else if (data.type === 'progress' && root.dataset.offline === 'installing') set('installing', data)
  })
  settled(win).then(async () => {
    const registration = await container.register('./sw.js')
    const fresh = registration.installing ?? registration.waiting
    if (!fresh) {
      set('ready')
      return
    }
    set('installing')
    // A first copy is ready once active. An update is saved once installed:
    // it waits for the old tabs to close while the old copy keeps serving.
    const update = !!registration.active
    const check = () => {
      if (fresh.state === 'activated' || (update && fresh.state === 'installed')) set('ready')
      else if (fresh.state === 'redundant') set('error', { message: 'The browser discarded the offline copy' })
    }
    fresh.addEventListener('statechange', check)
    check()
  }).catch(error => set('error', { message: error instanceof Error ? error.message : String(error) }))
}

// After load, wait for the entry's first composed frame or two quiet seconds
// without a finished request, whichever comes first, and never more than 20 s.
function settled(win: Window) {
  return new Promise<void>(resolve => {
    function start() {
      let quiet = 0, observer: PerformanceObserver | undefined
      const finish = () => {
        observer?.disconnect()
        win.clearTimeout(quiet)
        win.clearTimeout(limit)
        resolve()
      }
      const wait = () => {
        win.clearTimeout(quiet)
        quiet = win.setTimeout(finish, 2000)
      }
      const limit = win.setTimeout(finish, 20_000)
      if (win.performance.getEntriesByName('delivery:composed', 'mark').length) return finish()
      try {
        observer = new PerformanceObserver(list => {
          if (list.getEntries().some(entry => entry.entryType === 'mark' && entry.name === 'delivery:composed')) finish()
          else wait()
        })
        observer.observe({ entryTypes: ['mark', 'resource'] })
      } catch {
        // No observer: the quiet timer alone decides.
      }
      wait()
    }
    if (win.document.readyState === 'complete') start()
    else win.addEventListener('load', start, { once: true })
  })
}
