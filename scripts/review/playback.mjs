// Generate a network-free, independent film player. Input folders can be
// the delivery's Evidence subfolders or raw capture directories.
// node scripts/review/playback.mjs /path/to/edition [live-dir] [guide-dir] [detour-dir]
import {existsSync} from 'node:fs'
import {readFile,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {registerHooks} from 'node:module'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {patterns,floorGeometry} from './plan-geometry.mjs'

const [dest,live,render,detour]=process.argv.slice(2)
assert(dest,'Supply an edition directory containing Evidence, the MP4 and VTT pairs')
const source=new URL('../../apps/web/src/',import.meta.url)
const hook=registerHooks({resolve(spec,context,next){
  const local=context.parentURL?.startsWith(source.href)&&/^\.\/[\w-]+$/.test(spec)
  return next(local?spec+'.ts':spec,context)
}})
const {footprints}=await import(new URL('layout.ts',source))
const {hall}=await import(new URL('world.ts',source))
hook.deregister()

const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
const read=(path,file)=>readFile(join(path,file))
const json=async(path,file)=>JSON.parse(await read(path,file))
const data={}
const round=x=>+x.toFixed(5)
let secondOpen=false
const films={Guide:[render,'guide','renders-walk.json'],Visit:[live,'live']}
if(existsSync(join(dest,'Detour.mp4')))films.Detour=[detour,'detour','renders-detour.json']
for(const [name,[dir,voice,sheetName]] of Object.entries(films)){
  const evidence=join(dest,'Evidence',name)
  const src=dir??evidence
  const chapters=await json(evidence,'chapters.json')
  const sounds=await read(src,voice+'.events.json')
  assert.equal(hash(sounds),chapters.sourceSha256)
  const sound=JSON.parse(sounds)
  const {seconds}=chapters
  const file=await read(dest,name+'.mp4')
  const events={reader:[],visitor:[],tag:[]}
  for(const e of sound.events){
    const t=e.sample/sound.rate
    assert(t>=0&&t<seconds)
    const series=events[e.foot==='hand'?'tag':e.owner]
    assert(t>=(series.at(-1)??0))
    series.push(t)
  }
  // A compact row holds seconds, two floor positions, heading in degrees
  // and the kind of inspection. Keep time as a float for exact frame steps.
  const frames=[]
  function record(t,pose,reader,detail=''){
    const {x,z,yaw}=pose
    assert([t,x,z,yaw,reader.x,reader.z].every(Number.isFinite))
    assert(t>=(frames.at(-1)?.[0]??-Infinity))
    frames.push([t,round(x),round(z),round(yaw*180/Math.PI),round(reader.x),round(reader.z),detail])
  }
  if(sheetName){
    const sheet=await json(src,sheetName)
    const {fps}=sheet.setup??sheet
    const shots=Object.values(sheet.shots)
    assert.equal(shots.length,sound.frames)
    assert(Math.abs(shots.length/fps-seconds)<.001)
    assert.equal(hash(await read(src,'track.json')),sound.inputSha256)
    shots.forEach(({pose,reader},i)=>record(i/fps,pose,reader))
  }else{
    const manual=await read(src,'manual.json')
    const sync=await json(src,'visit-sync.json')
    assert.equal(sync.manualTrace,hash(manual))
    assert.equal(sync.filmSha256,hash(file))
    assert.equal(seconds,sync.seconds)
    const trace=JSON.parse(manual)
    secondOpen=!!trace.previousOpen
    let floor,reader
    for(const f of trace.frames){
      if(f.ms>trace.end)break
      const detail=f.shelf?'Catalogue':['measure','compare'].includes(f.phase)?'Bronze':''
      if(!detail)floor=f
      if(f.reader)reader=f.reader
      // During a cut the lens moves, but the visitor stays where the
      // object was opened. A missing shadow leaves the reader in place.
      if(floor&&reader)record((f.ms-sync.firstStampMs)/1000,floor,reader,detail)
    }
  }
  assert(frames.length>1)
  const vtt=await read(dest,name+'.vtt')
  assert(vtt.toString().startsWith('WEBVTT'))
  data[name]={frames,events,seconds,chapters:chapters.chapters}
  console.log(name,file.length,hash(file),frames.length,'poses',
    ...Object.entries(events).map(([k,list])=>list.length+' '+k))
}
const template=await readFile(new URL('playback.html',import.meta.url),'utf8')
const font=await readFile(new URL('fonts/Display-hall.woff',source))
const body=films.Detour?template:template.replace(/<!--Detour-->[\s\S]*?<!--End-->/g,'')
const html=body.replace('@FACE@',font.toString('base64'))
  .replace(/poster="Views\/(portico|choice|harbour)\.jpg"/g,(attr,key)=>{
    const movie={portico:'Visit',choice:'Guide',harbour:'Detour'}[key]
    const poster='Views/Film-'+movie+'.jpg'
    return existsSync(join(dest,poster))?'poster="'+poster+'"':attr
  })
  .replace('Uncut visit.',secondOpen?'Uncut second visit with automated inputs.':'Uncut visit with automated inputs.')
  .replace('@PATTERNS@',patterns).replace('@FLOOR@',floorGeometry(footprints))
  .replaceAll('@TAG_Z@',String(hall.shelfZ)).replaceAll('@TAG_X@',String(hall.shelfX))
  .replaceAll('@BRONZE@',String(hall.tableZ))
  .replace('@DATA@',JSON.stringify(data).replaceAll('<','\\u003c'))
  .replace('@GUIDE@',(await read(dest,'Guide.vtt')).toString('base64'))
  .replace('@VISIT@',(await read(dest,'Visit.vtt')).toString('base64'))
  .replace('@DETOUR@',films.Detour?(await read(dest,'Detour.vtt')).toString('base64'):'')
assert(!/@[A-Z_]+@/.test(html))
await writeFile(join(dest,'Route.html'),html)
console.log('Route',Buffer.byteLength(html),hash(html))
