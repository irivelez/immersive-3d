#!/usr/bin/env node
// Gather the tour's panoramas from the farm's job folders into the page's public folder.
//   node apps/web/scripts/tour-panos.mjs [FARM_OUT] [DEST]
// FARM_OUT defaults to $FARM_OUT or studio/out/farm; DEST to .scratch/tour/public/panos.
// For every point it takes the newest job with the full set (POINT-4096.jpg, POINT-2048.jpg
// and POINT-512.jpg, as studio/scripts/tour-render leaves them), else the newest with the
// 512 and one sharper width. It writes DEST/index.json, which tells the page which points
// and widths it has, and prints what it took. A point with no panorama is left out of the
// route; the script then says so and exits 1.
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const repo = fileURLToPath(new URL('../../..', import.meta.url))
const farm = process.argv[2] ?? process.env.FARM_OUT ?? join(repo, 'studio/out/farm')
const dest = process.argv[3] ?? join(repo, '.scratch/tour/public/panos')
const shots = JSON.parse(readFileSync(join(repo, 'studio/shots/tour.json'), 'utf8'))
const points = Object.keys(shots).filter(k => !k.startsWith('_'))
const widths = [512, 2048, 4096]

const jobs = readdirSync(farm, { withFileTypes:true })
  .filter(d => d.isDirectory())
  .map(d => ({ name:d.name, dir:join(farm, d.name), time:statSync(join(farm, d.name)).mtimeMs }))
  .sort((a, b) => b.time - a.time)
const has = (job, point) => widths.filter(w => existsSync(join(job.dir, `${point}-${w}.jpg`)))

// Start clean, so a point dropped from this gathering does not linger in the build.
mkdirSync(dest, { recursive:true })
for (const file of readdirSync(dest)) {
  if (/^P\d\d_[a-z]+-\d+\.jpg$/.test(file) || file === 'index.json') rmSync(join(dest, file))
}

const index = { made:new Date().toISOString(), points:{} }
let total = 0
const missing = []
for (const point of points) {
  const job = jobs.find(j => has(j, point).length === widths.length)
    ?? jobs.find(j => { const h = has(j, point); return h.includes(512) && h.length > 1 })
  if (!job) { missing.push(point); continue }
  const levels = has(job, point)
  let bytes = 0
  for (const w of levels) {
    const file = `${point}-${w}.jpg`
    copyFileSync(join(job.dir, file), join(dest, file))
    bytes += statSync(join(dest, file)).size
  }
  total += bytes
  const sidecar = join(job.dir, `${point}.json`)
  const facts = existsSync(sidecar) ? JSON.parse(readFileSync(sidecar, 'utf8')) : {}
  // the farm's log names the commit it rendered on its third line: "<sha> <subject>"
  const log = join(job.dir, 'log.txt')
  const commit = existsSync(log) ? /^([0-9a-f]{7,40}) /m.exec(readFileSync(log, 'utf8'))?.[1] : undefined
  index.points[point] = { levels, job:job.name, commit, samples:facts.samples, exposure:facts.exposure,
    device:facts.device, seconds:facts.seconds }
  console.log(`${point.padEnd(14)} ${(bytes / 1e6).toFixed(2).padStart(6)} MB  ${levels.join('/').padEnd(13)} from ${job.name}`)
}
writeFileSync(join(dest, 'index.json'), `${JSON.stringify(index, null, 1)}\n`)
console.log(`${(total / 1e6).toFixed(1)} MB in ${dest}`)
if (missing.length) {
  console.error(`missing, left out of the route: ${missing.join(', ')}`)
  process.exitCode = 1
}
