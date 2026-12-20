import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

// A second, independent cold launch samples the completed entrance and a
// full traversal. No pixel reads, page polling, screenshots or GC during W.
export async function walkStraight(page, build, { size: [w, h] }) {
  if (build === 'candidate' && h > w) {
    const yaw = await page.evaluate(() => window.__hallTrace.frames.at(-1).camera.yaw)
    // Compensate for the portrait arrival framing with a real drag. The old
    // camera translates on a rail regardless of yaw and needs no correction.
    const x = Math.round(w * .63), y = Math.round(h * .43)
    const delta = Math.round(-yaw * Math.min(w, h) / 2.4)
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + delta, y)
    await page.mouse.up()
    await page.waitForFunction(() => Math.abs(window.__hallTrace.frames.at(-1).camera.yaw) < .013)
  }
  await page.keyboard.down('w')
}

// PSS avoids summing shared pages as private allocations. Chromium's reported
// processes can change between enumeration and /proc. Preserve sample coverage.
async function resident(browserCDP) {
  const { processInfo } = await browserCDP.send('SystemInfo.getProcessInfo')
  const pssKiB = {}, unavailable = []
  for (const { id, type } of processInfo) {
    try {
      const data = readFileSync('/proc/' + id + '/smaps_rollup', 'utf8')
      const size = Number(data.match(/^Pss:\s+(\d+) kB/m)[1])
      pssKiB[type] = (pssKiB[type] ?? 0) + size
    } catch { unavailable.push(type) }
  }
  return { pssKiB, unavailable, processes: processInfo.length }
}

async function memory(page, cdp, browserCDP, cycle) {
  // Controls pauses the stage at the same point in every inspection cycle.
  await page.evaluate(() => document.getElementById('help').click())
  assert(await page.locator('#guide').isVisible())
  await cdp.send('HeapProfiler.collectGarbage')
  const heap = await cdp.send('Runtime.getHeapUsage')
  const dom = await cdp.send('Memory.getDOMCounters')
  const stage = await page.evaluate(() => {
    const { frames, resources } = window.__hallTrace
    return { frame: frames.length - 1, resources }
  })
  return { cycle, heap, dom, ...stage, ...await resident(browserCDP) }
}

async function visitPhase(page, id, phase) {
  const before = await page.evaluate(button => {
    const control = document.getElementById(button)
    if (!control.checkVisibility() || control.disabled) throw Error('Inactive button #' + button)
    const frames = window.__hallTrace.frames.length
    control.click()
    return frames
  }, id)
  await page.waitForFunction(({ before, phase }) => {
    const frames = window.__hallTrace.frames
    return frames.length > before && frames.at(-1).phase === phase
  }, { before, phase })
}

export async function repeatVisits(page, cdp, browser, cycles) {
  // Wait for the stopped visitor to recover the full-resolution buffer.
  await page.waitForFunction(() => {
    const { frames, events } = window.__hallTrace
    const released = events.find(e => e.type === 'keyup' && e.key === 'w')
    return frames.length > released.frames + 1 &&
      frames.at(-1).buffer.join() === frames[0].buffer.join() &&
      Math.abs(frames.at(-1).camera.z - frames.at(-2).camera.z) < .01
  })
  const browserCDP = await browser.newBrowserCDPSession()
  const samples = [await memory(page, cdp, browserCDP, 0)]
  for (let i = 1; i <= cycles; i++) {
    // Button activation here is diagnostic and is excluded from input times.
    await visitPhase(page, 'restart', 'arrival')
    await visitPhase(page, 'direct', 'table')
    await visitPhase(page, 'go', 'measure')
    await visitPhase(page, 'leave', 'table')
    samples.push(await memory(page, cdp, browserCDP, i))
  }
  return samples
}
