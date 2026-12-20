// Standalone review plate. The trace comes from the manual recording, never
// from the suggested detour. Only the dashed reference uses the gait model.
import { readFile, writeFile } from 'node:fs/promises'
import {patterns,floorGeometry} from './plan-geometry.mjs'
import { registerHooks } from 'node:module'

const [input,output]=process.argv.slice(2)
if (!input || !output || input===output) throw new Error('Usage: node scripts/review/plan.mjs manual.json plan.svg')
const {frames,end=Infinity}=JSON.parse(await readFile(input,'utf8'))
if (!Array.isArray(frames)) throw new Error('Expected a trace with a frames array')

// The pinned Node strips TypeScript. Resolve local Vite-style imports while
// loading the plan, without starting a server or evaluating the browser app.
const source=new URL('../../apps/web/src/',import.meta.url)
const hook=registerHooks({
  resolve(specifier,context,next) {
    const local=context.parentURL?.startsWith(source.href) && /^\.\/[\w-]+$/.test(specifier)
    return next(local ? specifier+'.ts' : specifier,context)
  },
})
const {hall}=await import(new URL('world.ts',source))
const {footprints}=await import(new URL('layout.ts',source))
const {readerPath,readerTiming}=await import(new URL('gait.ts',source))
hook.deregister()

const tracks=[]
let previous, accepted=0
for (const f of frames) {
  if (f.ms>end)break
  if (f.mode!=='free' || !['explore','table'].includes(f.phase) || f.shelf ||
      !Number.isFinite(f.y) || Math.abs(f.y-hall.eye)>1e-5) {
    previous=undefined
    continue
  }
  if (![f.x,f.z,f.ms].every(Number.isFinite)) throw new Error('Expected finite X, Z and millisecond values')
  const distance=previous ? Math.hypot(f.x-previous.x,f.z-previous.z) : 0
  const elapsed=previous ? (f.ms-previous.ms)/1000 : 0
  // Break at cuts, including a direct table visit. Do not join positions
  // across an inspection, a guided interval or an impossible single step.
  if (!previous || elapsed<0 || distance>hall.speed*Math.max(.4,elapsed)+.01) tracks.push([f])
  else if (distance>0) tracks.at(-1).push(f)
  previous=f
  accepted++
}
if (!accepted) throw new Error('No free, standing positions in the recording')
const reader=Array.from({length:257},(_,i)=>readerPath(readerTiming.last*i/256))

// One metre is 44 SVG units along both axes. The doorway is on the left,
// facing down the hall. World −X (the harbour) is at the top of the sheet.
const scale=44, originX=272, originY=450
const px=z=>originX-z*scale, py=x=>originY+x*scale
const n=x=>+x.toFixed(5)
const warm='#ac4424', blue='#244e9c', ink='#253b3c', brass='#85632e', paper='#fbf8f0'
const serif="Georgia, 'Liberation Serif', serif"
const sans="Arial, 'Liberation Sans', sans-serif"

function symbol(x,y,letter) {
  return `<g transform="translate(${n(x)} ${n(y)})">
  <circle r="15.5" fill="${ink}" stroke="${paper}" stroke-width="2"/>
  <text y="5.8" font-size="16" font-weight="bold" text-anchor="middle" fill="white">${letter}</text>
</g>`
}
function line(points) {
  return 'M'+points.map(p=>n(p.x)+' '+n(p.z)).join('L')
}
function track(points,color,dashed=false) {
  const d=line(points)
  const start=points[0], end=points.at(-1)
  return `<g stroke-linejoin="round" stroke-linecap="round" fill="none">
  <path d="${d}" stroke="${paper}" stroke-width=".185"/>
  <path d="${d}" stroke="${color}" stroke-width=".11" ${dashed?'stroke-dasharray=".21 .16"':''}/>
  <circle cx="${n(start.x)}" cy="${n(start.z)}" r=".115" fill="${paper}" stroke="${color}" stroke-width=".063"/>
  <circle cx="${n(end.x)}" cy="${n(end.z)}" r=".123" fill="${color}" stroke="${paper}" stroke-width=".04"/>
</g>`
}
const legend=[
  ['A','Harbour view',-5,-4.5,112],
  ['B','Catalogue slips',hall.shelfX+.32,hall.shelfZ,410],
  ['C','Bronze dial',0,hall.tableZ,733],
]
const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 870" width="1600" height="870" role="img" aria-labelledby="title description">
<title id="title">Alejandría · The visitor’s path</title>
<desc id="description">A plan of the imagined Meridian Hall with the doorway on the left and the sea above. Solid terracotta shows recorded free movement. Dashed lapis shows the reader’s reference route to the catalogue slips.</desc>
<defs>
${patterns}  <pattern id="water" width="52" height="9" patternUnits="userSpaceOnUse">
    <path d="M0 4.5 Q6.5 1 13 4.5T26 4.5T39 4.5T52 4.5" fill="none" stroke="#729d9b" stroke-width="1.1"/>
  </pattern>
  <clipPath id="walls"><rect x="-5.2" y="-28" width="10.76" height="32"/></clipPath>
</defs>
<rect width="1600" height="870" fill="${paper}"/>
<g fill="${ink}" font-family="${sans}">
  <text x="96" y="57" font-size="16" font-weight="bold" letter-spacing="3.2" fill="${brass}">ALEJANDRÍA  ·  THE MERIDIAN HALL</text>
  <text x="94" y="119" font-family="${serif}" font-size="61">The visitor’s path</text>
  <g font-size="22">
    <path d="M1090 62h74" stroke="${warm}" stroke-width="5" stroke-linecap="round"/>
    <text x="1185" y="70">Recorded visitor</text>
    <path d="M1090 104h74" stroke="${blue}" stroke-width="5" stroke-dasharray="9 8" stroke-linecap="round"/>
    <text x="1185" y="112">Reader’s reference path</text>
  </g>
  <path d="M96 151H1504 M96 795H1504" stroke="#cdbb98" stroke-width="1.2"/>
  <rect x="344" y="181" width="445" height="25" fill="url(#water)"/>
  <rect x="1059" y="181" width="445" height="25" fill="url(#water)"/>
  <text x="924" y="200" text-anchor="middle" letter-spacing="3" fill="#3e6e70" font-weight="bold" font-size="16">MEDITERRANEAN</text>
  <g transform="matrix(0 ${scale} -${scale} 0 ${originX} ${originY})" stroke-width=".025" stroke-linejoin="round" clip-path="url(#walls)">
${floorGeometry(footprints)}    ${track(reader,blue,true)}
    ${tracks.map(t=>track(t,warm)).join('\n    ')}
  </g>
  <g font-size="15" font-weight="bold" letter-spacing="2.5" text-anchor="middle">
    <text x="219" y="296">ENTRANCE</text>
    <path d="M178 314h82l-10 -5m10 5l-10 5" stroke="${ink}" stroke-width="1.5" fill="none"/>
    <text transform="translate(1545 453) rotate(90)" fill="${brass}">COURTYARD</text>
  </g>
  ${legend.map(([letter,label,x,z,offset])=>`
  ${symbol(px(z),py(x),letter)}
  ${symbol(offset,748,letter)}
  <text x="${offset+30}" y="756" font-size="23">${label}</text>`).join('')}
  <g transform="translate(1284 730)">
    <path d="M0 8v10h220V8 M44 12v6 M88 12v6 M132 12v6 M176 12v6" stroke="${ink}" stroke-width="2" fill="none"/>
    <text y="42" font-size="17">0</text>
    <text x="220" y="42" text-anchor="end" font-size="17">5 m</text>
  </g>
  <text x="96" y="837" font-size="18" fill="#56615e">The visitor’s line shows free movement at eye level. Guided sections and inspection views are omitted.</text>
  <text x="1504" y="837" font-size="18" font-family="${serif}" font-style="italic" text-anchor="end" fill="#655338">An imagined hall · 2026</text>
</g>
</svg>\n`
await writeFile(output,svg)
console.log(JSON.stringify({output,frames:frames.length,accepted,strokes:tracks.length,points:tracks.reduce((n,t)=>n+t.length,0)}))
