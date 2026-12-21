// The first script of every packaged entry (apps/web/offline.mjs package). It
// selects the tier before the entry runs, so the entry's own selectTier()
// returns the same choice, then saves the package for offline use.
import { installMeter } from './meter'
import { registerOffline } from './offline'
import { SOFTWARE_RENDERER, selectTier } from './tiers'

const params = new URLSearchParams(location.search)
// ?meter[=seconds] times the first composed frame and a walk on a physical
// device. It must wrap WebGL before the entry creates its context.
const metering = params.has('meter')
if (metering) {
  try {
    installMeter({ softwareSource: SOFTWARE_RENDERER.source, overlay: true, walkSeconds: Number(params.get('meter')) || 30 })
  } catch (error) {
    console.warn('The meter could not start.', error)
  }
}
try {
  selectTier()
} catch (error) {
  console.warn('The tier probe failed. The entry chooses its own tier.', error)
}
// Saving downloads the whole tier, which would compete with a measured walk.
// Measure first; ?meter&offline does both.
if (!metering || params.has('offline')) {
  try {
    registerOffline()
  } catch (error) {
    console.warn('Offline saving is unavailable.', error)
  }
}
