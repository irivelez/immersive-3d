// Offline Web Audio capture. Kept outside the application and its bundle.
// node scripts/sound/render.mjs frames.json output.wav [duration-in-seconds]
import {build} from 'vite'
import {chromium} from 'playwright'
import {resolve, parse} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {readFile, writeFile, mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'

export const rate = 48000, seed = 0x41e7a
export const sha = bytes => createHash('sha256').update(bytes).digest('hex')
export const number = x => +x.toFixed(7)

export function stats(samples) {
  let peak = 0, index = 0, energy = 0
  for (let i=0; i<samples.length; i++) {
    const s=samples[i]
    if (Math.abs(s)>peak) { peak=Math.abs(s); index=i }
    energy+=s*s
  }
  assert(Number.isFinite(energy), 'Audio contains non-finite samples')
  const db = x => x>0 ? number(20*Math.log10(x)) : null
  return {peak, peakDbfs:db(peak), rmsDbfs:db(Math.sqrt(energy/samples.length)), peakInterleavedIndex:index}
}

// The float mix is measured and checked before encoding. No limiting, peak
// normalization, noise shaping or hidden processing on the soundtrack.
export function pcm16(samples, channels=2) {
  const size = samples.length*2
  const wav = Buffer.alloc(44+size)
  wav.write('RIFF',0)
  wav.writeUInt32LE(36+size,4)
  wav.write('WAVEfmt ',8)
  wav.writeUInt32LE(16,16)
  wav.writeUInt16LE(1,20)
  wav.writeUInt16LE(channels,22)
  wav.writeUInt32LE(rate,24)
  wav.writeUInt32LE(rate*channels*2,28)
  wav.writeUInt16LE(2*channels,32)
  wav.writeUInt16LE(16,34)
  wav.write('data',36)
  wav.writeUInt32LE(size,40)
  for(let i=0; i<samples.length; i++) {
    if (!(Math.abs(samples[i])<=1)) throw Error('Refusing to clip sample '+i)
    wav.writeInt16LE(Math.round(samples[i]*32767),44+i*2)
  }
  return wav
}

export function fold(samples) {
  const mono = new Float32Array(samples.length/2)
  for(let i=0; i<mono.length; i++) mono[i]=.5*(samples[2*i]+samples[2*i+1])
  return mono
}

export async function bundle(entry,name) {
  const result=await build({configFile:false, logLevel:'error', publicDir:false,
    build:{write:false, lib:{entry:resolve(entry),name,formats:['iife']}}})
  return (Array.isArray(result)?result[0]:result).output.find(o=>o.type==='chunk'&&o.isEntry).code
}

export async function openRenderer() {
  const code=await bundle('apps/web/src/sound.ts','Hall')
  const browser=await chromium.launch({headless:true})
  try {
    const page=await browser.newPage({offline:true})
    await page.addScriptTag({content:code})
    async function render(frames,duration,randomSeed=seed) {
      const length=Math.round(duration*rate)
      assert(frames.length && length>0)
      for(let i=0;i<frames.length;i++) {
        const f=frames[i]
        assert(Number.isFinite(f.time) && f.time>=0 && f.time>=(frames[i-1]?.time??0), 'Frame times must be monotonic')
        assert(f.ear && ['x','y','z','yaw','pitch'].every(k=>Number.isFinite(f.ear[k])), 'Missing ear pose at '+f.time)
        assert(!f.cue || ['rub','dial','chime'].includes(f.cue))
        for (const h of f.contacts) {
          assert(h.time>=0 && h.time<=f.time+1e-7, 'Contact outside frame at '+h.time)
          assert(Number.isFinite(h.x)&&Number.isFinite(h.z)&&h.time<duration, 'Invalid or cropped contact')
        }
      }
      const {events,unheard,audio}=await page.evaluate(async ({frames,rate,length,randomSeed})=>{
        const ctx=new OfflineAudioContext(2,length,rate)
        const score=Hall.createScore(ctx,randomSeed)
        // Observe actual source.start() calls, without modifying the engine.
        // Within each update contact sources precede any background strokes.
        const events=[], unheard=[]
        const start=AudioBufferSourceNode.prototype.start
        let frame, cursor, paused=false
        AudioBufferSourceNode.prototype.start=function(t,...args) {
          const h=frame?.contacts[cursor]
          if (h) {
            const ear=frame.ear
            const dx=h.x-ear.x, dz=h.z-ear.z
            const dy=(h.foot==='hand'?1.4765:.02)-ear.y
            const first=this.buffer.getChannelData(0).findIndex(x=>Math.abs(x)>1e-9)
            events.push({...h, y:h.foot==='hand'?1.4765:.02, finalPlant:Hall.finalPlant(h), ear, distance:Math.hypot(dx,dy,dz),
              rightMetres:Math.cos(ear.yaw)*dx + Math.sin(ear.yaw)*dz,
              displayed:frame.time, scheduled:t, sample:Math.round(t*rate), sourceAttackSamples:first})
            cursor++
          }
          return start.call(this,t,...args)
        }
        try {
          score.volume(true,0)
          for (const f of frames) {
            if (f.paused!==undefined && f.paused!==paused) {
              paused=f.paused
              score.volume(!paused,f.time)
            }
            if (paused) {unheard.push(...f.contacts); continue}
            frame=f
            cursor=0
            score.update(f,f.time)
            if(cursor!==f.contacts.length) throw Error('Missing contacts at '+f.time)
            frame=undefined
            if (f.cue) score[f.cue](f.time)
          }
          score.volume(false,Math.max(0,length/rate-.095))
        } finally {
          AudioBufferSourceNode.prototype.start=start
        }
        const out=await ctx.startRendering()
        const data=new Float32Array(length*2)
        for(let c=0;c<2;c++) {
          const pcm=out.getChannelData(c)
          for(let i=0;i<length;i++) data[2*i+c]=pcm[i]
        }
        const bytes=new Uint8Array(data.buffer)
        const audio=[]
        for(let i=0;i<bytes.length;i+=24576) {
          audio.push(btoa(String.fromCharCode(...bytes.subarray(i,i+24576))))
        }
        return {audio:audio.join(''),events,unheard}
      }, {frames,rate,length,randomSeed})
      const bytes=Buffer.from(audio,'base64')
      const samples=new Float32Array(bytes.buffer,bytes.byteOffset,bytes.length/4)
      assert.equal(samples.length,2*length)
      const stamps=events.map(e=>Math.abs(Math.round(e.time*rate)-e.sample))
      const maxSampleSkew=Math.max(0,...stamps)
      assert(maxSampleSkew<=1)
      assert(events.every(e=>e.sourceAttackSamples>=0 && e.sourceAttackSamples<=2))
      const report={rate,length,seconds:length/rate,seed:randomSeed,frames:frames.length,
        engine:'Chromium '+browser.version()+' OfflineAudioContext',
        graphBundleSha256:sha(code),unclampedFloat:stats(samples),fold:stats(fold(samples)),
        maxSampleSkew,maxContactToFrameMs:number(Math.max(0,...events.map(e=>e.displayed-e.time))*1000),
        emitted:events.length,unheard,events}
      return {samples,report}
    }
    return {render,page,close:()=>browser.close()}
  } catch(error) {
    await browser.close()
    throw error
  }
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const [file,out,seconds]=process.argv.slice(2)
  assert(file && out, 'Expected frames.json output.wav [duration-in-seconds]')
  const json=await readFile(file)
  const frames=JSON.parse(json)
  const last=frames.at(-1)
  const duration=seconds===undefined ? last.time+(last.dt||1/30) : Number(seconds)
  const renderer=await openRenderer()
  try {
    const {samples,report}=await renderer.render(frames,duration)
    const wav=pcm16(samples)
    const {dir,name}=parse(resolve(out))
    const events=resolve(dir,name+'.events.json')
    await mkdir(dir,{recursive:true})
    await writeFile(out,wav)
    report.inputSha256=sha(json)
    report.wavSha256=sha(wav)
    await writeFile(events,JSON.stringify(report,null,2)+'\n')
    console.log(JSON.stringify({...report,events}))
  } finally {
    await renderer.close()
  }
}
