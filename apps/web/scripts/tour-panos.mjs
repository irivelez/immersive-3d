#!/usr/bin/env node
// Gather the tour's panoramas from the farm's job folders into the page's public folder.
//   node apps/web/scripts/tour-panos.mjs [FARM_OUT] [DEST]
// FARM_OUT defaults to $FARM_OUT or studio/out/farm; DEST to .scratch/tour/public/panos.
// For every point it takes the newest job that has the full set (POINT-4096.jpg,
// POINT-2048.jpg and POINT-512.jpg, as studio/scripts/tour-render leaves them), copies the
// three images and prints what it took, the job and the total size.
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const repo = fileURLToPath(new URL('../../..', import.meta.url))
const farm = process.argv[2] ?? process.env.FARM_OUT ?? join(repo, 'studio/out/farm')
const dest = process.argv[3] ?? join(repo, '.scratch/tour/public/panos')
const shots = JSON.parse(readFileSync(join(repo, 'studio/shots/tour.json'), 'utf8'))
const points = Object.keys(shots).filter(k => !k.startsWith('_'))
const sizes = [4096, 2048, 512]

const jobs = readdirSync(farm, { withFileTypes:true })
  .filter(d => d.isDirectory())
  .map(d => ({ name:d.name, dir:join(farm, d.name), time:statSync(join(farm, d.name)).mtimeMs }))
  .sort((a, b) => b.time - a.time)

mkdirSync(dest, { recursive:true })
let total = 0
const missing = []
for (const point of points) {
  const job = jobs.find(j => sizes.every(s => existsSync(join(j.dir, `${point}-${s}.jpg`))))
  if (!job) { missing.push(point); continue }
  let bytes = 0
  for (const s of sizes) {
    const file = `${point}-${s}.jpg`
    copyFileSync(join(job.dir, file), join(dest, file))
    bytes += statSync(join(dest, file)).size
  }
  total += bytes
  console.log(`${point.padEnd(14)} ${(bytes / 1e6).toFixed(2).padStart(6)} MB  from ${job.name}`)
}
console.log(`${(total / 1e6).toFixed(1)} MB in ${dest}`)
if (missing.length) {
  console.error(`missing: ${missing.join(', ')}`)
  process.exitCode = 1
}
