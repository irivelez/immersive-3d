// Compare a muxed soundtrack with the actual source PCM and the packet
// timeline. No attempt to infer heel or finger poses from the video here.
// node scripts/sound/sync.mjs score.events.json score.wav film.mp4 report.json
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {createReadStream} from 'node:fs'
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {basename} from 'node:path'
import {rate,number,sha} from './render.mjs'

const [eventFile,waveFile,film,out]=process.argv.slice(2)
assert(out,'Expected score.events.json score.wav film.mp4 report.json')
const log=JSON.parse(await readFile(eventFile))
const wave=await readFile(waveFile)
if(log.wavSha256)assert.equal(sha(wave),log.wavSha256,'PCM differs from the contact report')
assert.equal(log.rate,rate)
assert.equal(wave.toString('ascii',0,4),'RIFF')
assert.equal(wave.readUInt32LE(24),rate)
assert.equal(wave.readUInt16LE(22),2)
assert.equal(wave.readUInt16LE(34),16)
assert.equal(wave.toString('ascii',36,40),'data')
const samples=(wave.length-44)/4
assert.equal(samples,log.length)
const original=new Float32Array(samples)
for(let i=0;i<samples;i++)original[i]=(wave.readInt16LE(44+4*i)+wave.readInt16LE(46+4*i))/65534

function run(command,args) {
  const data=spawnSync(command,args,{maxBuffer:512*1024*1024})
  if(data.error)throw data.error
  assert.equal(data.status,0,data.stderr.toString())
  return data.stdout
}
const ffprobe=args=>JSON.parse(run('ffprobe',['-v','error',...args,'-of','json',film]))
const tracks=ffprobe(['-show_entries','stream=index,codec_name,codec_type,start_time,duration,channels,sample_rate,avg_frame_rate,time_base']).streams
const audio=tracks.find(t=>t.codec_type==='audio'), video=tracks.find(t=>t.codec_type==='video')
assert(audio&&video,'Both audio and video streams required')
assert.equal(audio.channels,2)
assert.equal(Number(audio.sample_rate),rate)
const packets=ffprobe(['-select_streams','v:0','-show_entries','packet=pts_time,duration_time']).packets
const pts=packets.map(p=>Number(p.pts_time)).filter(Number.isFinite).sort((a,b)=>a-b)
assert(pts.length>1)
const intervals=pts.slice(1).map((t,i)=>t-pts[i]).sort((a,b)=>a-b)
const frame=intervals[Math.floor(intervals.length/2)]
const zero=pts[0], audioStart=Number(audio.start_time??0)
const startOffset=audioStart-zero
const decoded=run('ffmpeg',['-nostdin','-v','error','-threads','1','-i',film,'-map','0:a:0','-ac','2','-ar',String(rate),'-f','f32le','pipe:1'])
const channel=new Float32Array(decoded.buffer,decoded.byteOffset,decoded.byteLength/4)
const output=new Float32Array(channel.length/2)
let decodedPeak=0
for(let i=0;i<output.length;i++) {
  const left=channel[2*i],right=channel[2*i+1]
  decodedPeak=Math.max(decodedPeak,Math.abs(left),Math.abs(right))
  output[i]=(left+right)/2
}
function thin(data) {
  const reduced=new Float32Array(Math.floor(data.length/12))
  for(let i=0;i<reduced.length;i++) {
    let s=0
    for(let j=0;j<12;j++)s+=data[i*12+j]
    reduced[i]=s/12
  }
  return reduced
}
const coarseA=thin(original),coarseB=thin(output)
function correlation(a,b,start,n,lag) {
  if(start+lag<0||start+n+lag>b.length)return -2
  let xy=0,x2=0,y2=0
  for(let i=start;i<start+n;i++){
    const x=a[i],y=b[i+lag]
    xy+=x*y
    x2+=x*x
    y2+=y*y
  }
  return xy / (Math.sqrt(x2*y2)||1)
}
function locate(sample) {
  // Search ±125 ms in the two downsampled signals, then refine to one
  // sample in a 120 ms full-rate window around the strongest match.
  const n=5760
  const start=Math.max(0,Math.min(samples-n,sample-576))
  let power=0
  for(let i=start;i<start+n;i++)power+=original[i]**2
  if(power/n<1e-10)return null
  let offset=0, top=-Infinity
  for(let delta=-500;delta<=500;delta++) {
    const score=correlation(coarseA,coarseB,Math.floor(start/12),n/12,delta)
    if(score>top) {top=score;offset=delta*12}
  }
  let best=-Infinity, lag=0
  for(let k=offset-15;k<=offset+15;k++) {
    const score=correlation(original,output,start,n,k)
    if(score>best){best=score;lag=k}
  }
  return {sample,lagSamples:lag,offsetMs:number(1000*(lag/rate+startOffset)),correlation:number(best)}
}
function nearest(t) {
  let index=0
  while(index+1<pts.length && Math.abs(pts[index+1]-t)<=Math.abs(pts[index]-t))index++
  return index
}
const checks=[]
for(let t=.25;t<samples/rate-.1;t+=.5){
  const match=locate(Math.round(t*rate))
  if(match)checks.push(match)
}
const events=log.events.map(e=>{
  const match=locate(e.sample)
  if(!match)return {owner:e.owner,foot:e.foot,sample:e.sample,unmeasurable:true}
  const index=nearest(e.displayed+zero)
  const audioTime=audioStart+(e.sample+match.lagSamples)/rate
  return {...match,owner:e.owner,foot:e.foot,reason:e.reason,frameIndex:index,videoPts:pts[index],
    simulatedDisplay:e.displayed,trackTime:number(audioTime-zero),
    videoMinusAudioMs:number(1000*(pts[index]-audioTime))}
})
const observations=[...events.filter(e=>!e.unmeasurable),...checks]
assert(observations.length>0)
const offsets=observations.map(e=>e.offsetMs)
const maxOffsetMs=Math.max(...offsets.map(Math.abs))
const spreadMs=number(Math.max(...offsets)-Math.min(...offsets))
const hash=createHash('sha256')
for await(const block of createReadStream(film))hash.update(block)
const report={
  film:basename(film),sha256:hash.digest('hex'),waveSha256:sha(wave),audio,video,
  method:'Mono waveform correlation, 120 ms windows at contacts and every 0.5 s. Positive offset means muxed audio is late. Video PTS nearest each supplied display stamp, no visual pose inference.',
  videoFrames:pts.length,videoStart:zero,audioStart,frameMs:number(1000*frame),
  pcmSeconds:samples/rate,decodedSeconds:output.length/rate,
  decodedSamplePeak:number(decodedPeak),maxOffsetMs,spreadMs,
  minCorrelation:Math.min(...observations.map(e=>e.correlation)),
  contacts:events.length,unmeasurableContacts:events.filter(e=>e.unmeasurable).length,
  maxAbsVideoMinusAudioMs:Math.max(0,...events.map(e=>Math.abs(e.videoMinusAudioMs??0))),
  overOneFrame:events.filter(e=>Math.abs(e.videoMinusAudioMs)>1000*frame+.1).length,
  events,checks,
}
await writeFile(out,JSON.stringify(report,null,2)+'\n')
console.log(JSON.stringify({...report,events:undefined,checks:checks.length},null,2))
assert(report.minCorrelation>.65,'Weak correlation between source and encoded audio')
assert(maxOffsetMs<=1000*frame+.1,'Encoded audio shifted by over one frame')
assert(!report.unmeasurableContacts,'Unmeasurable contact in movie')
assert(Math.abs((pts.at(-1)-zero+frame)-samples/rate)<=2*frame,'Video and source durations differ')
