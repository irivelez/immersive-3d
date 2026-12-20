import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {rate,fold,number,stats} from './render.mjs'

function ffmpeg(args,input) {
  const cmd=spawnSync('ffmpeg',['-hide_banner','-nostdin','-threads','1',...args],{input,maxBuffer:128*1024*1024})
  if(cmd.error)throw cmd.error
  assert.equal(cmd.status,0,cmd.stderr.toString())
  return cmd
}

export function original(file,length) {
  const {stdout}=ffmpeg(['-i',file,'-map','0:a:0','-ar',String(rate),'-ac','2','-f','f32le','pipe:1'])
  assert(stdout.length>=length*8)
  return new Float32Array(stdout.buffer,stdout.byteOffset,length*2)
}

export function meter(samples,channels=2) {
  const data=Buffer.from(samples.buffer,samples.byteOffset,samples.byteLength)
  const {stderr}=ffmpeg(['-f','f32le','-ar',String(rate),'-ac',String(channels),'-i','pipe:0',
    '-af','ebur128=peak=true','-f','null','-'],data)
  const summary=stderr.toString().split('Summary:').at(-1)
  const integratedLUFS=Number(summary.match(/I:\s*(-?[\d.]+) LUFS/)[1])
  const truePeakDbtp=Number(summary.match(/Peak:\s*(-?[\d.]+) dBFS/)[1])
  return {integratedLUFS,truePeakDbtp}
}

export const adjust=(samples,db)=> {
  const k=10**(db/20)
  return samples.map(x=>k*x)
}

export function matched(raw,target,channels) {
  const before=meter(raw,channels)
  const gainDb=number(target-before.integratedLUFS)
  const samples=adjust(raw,gainDb)
  const after=meter(samples,channels)
  assert(Math.abs(after.integratedLUFS-target)<=.21)
  assert(after.truePeakDbtp<-.5)
  return {samples,gainDb,before,after}
}

function rmsDb(energy) {
  return number(10*Math.log10(Math.max(1e-16,energy)))
}

function spectrum(x) {
  // Energy centroid of the first 240 ms of a mono impact. Zero-pad the
  // short decay to a power of two. The attack itself must remain intact.
  const n=16384, re=new Float64Array(n), im=new Float64Array(n)
  re.set(x)
  for(let i=1,j=0;i<n;i++) {
    let bit=n>>1
    for(;j&bit;bit>>=1)j^=bit
    j^=bit
    if(i<j) [re[i],re[j]]=[re[j],re[i]]
  }
  for(let size=2;size<=n;size*=2) {
    const step=-2*Math.PI/size
    for(let k=0;k<size/2;k++) {
      const c=Math.cos(k*step), s=Math.sin(k*step)
      for(let i=k;i<n;i+=size){
        const j=i+size/2
        const a=c*re[j]-s*im[j], b=s*re[j]+c*im[j]
        re[j]=re[i]-a; im[j]=im[i]-b
        re[i]+=a; im[i]+=b
      }
    }
  }
  let weighted=0,energy=0,high=0
  for(let i=1;i<=n/2;i++) {
    const hz=rate*i/n, power=re[i]**2+im[i]**2
    energy+=power
    weighted+=hz*power
    if(hz>=2000)high+=power
  }
  return {centroidHz:Math.round(weighted/energy),powerAbove2kPercent:number(100*high/energy)}
}

export function analyze(stem,events) {
  return events.map(event=>{
    const i=event.sample*2
    const samples=stem.subarray(i,i+2*rate*.24)
    const mid=fold(samples)
    let left=0,right=0,early=0,late=0,tail=0
    for(let n=0;n<mid.length;n++) {
      left+=samples[2*n]**2
      right+=samples[2*n+1]**2
      if(n<rate*.08)early+=mid[n]**2
      else late+=mid[n]**2
      if(n>=rate*.11)tail+=mid[n]**2
    }
    assert(left>0 && right>0 && early>0)
    return {sample:event.sample,foot:event.foot,monoRmsDb:rmsDb((early+late)/mid.length),
      rightMinusLeftDb:rmsDb(right/left),lateEnergyDb:rmsDb(late/early),tailEnergyDb:rmsDb(tail/early),
      ...spectrum(mid)}
  })
}

export function median(values) {
  const a=[...values].sort((x,y)=>x-y)
  const i=Math.floor(a.length/2)
  return a.length%2?a[i]:number((a[i]+a[i-1])*.5)
}

export function describe(events) {
  const feet=events.filter(e=>e.foot!=='hand')
  return Object.fromEntries(['monoRmsDb','centroidHz','powerAbove2kPercent','lateEnergyDb','tailEnergyDb']
    .map(k=>[k,median(feet.map(e=>e[k]))]))
}

export function verify(duet,reader,visitor,guide,transfer,blocked,after,frames) {
  const group=(scene,owner)=>scene.report.events.filter(e=>e.owner===owner)
  const feet=scene=>group(scene,'reader').filter(e=>e.reason==='gait')
  const own=scene=>group(scene,'visitor')
  const all=[duet,reader,visitor,guide,transfer,blocked,after]
  for(const take of all) {
    const r=take.report
    assert(r.unclampedFloat.peak<.9)
    assert(r.maxSampleSkew<=1)
    assert(r.maxContactToFrameMs<=(take===after?50.01:16.68))
  }
  assert.equal(own(reader).length,0)
  assert.equal(feet(reader).length,24)
  assert(!group(visitor,'reader').length)
  const wall=frames.visitor.filter(f=>f.right===1 && f.travel<1e-8)
  assert(wall.length>=20 && !wall.some(f=>f.contacts.length))
  assert(own(visitor).some(e=>e.time<2.2) && own(visitor).some(e=>e.time>2.5 && e.time<3.6))
  assert(own(visitor).some(e=>e.time>3.7 && e.time<5))
  assert(!own(visitor).some(e=>e.time>7.65))
  for(const take of [reader,guide]) {
    const touches=group(take,'reader').filter(e=>e.foot==='hand')
    assert.deepEqual(touches.map(e=>e.sample),[13.48,14.8].map(t=>Math.round(t*rate)))
    assert.equal(feet(take).at(-1).sample,Math.round(12.69*rate))
  }
  const wait=frames.blocked.filter(f=>f.waiting)
  assert(wait.length>60)
  for(const take of [reader,guide,blocked,after]) {
    assert.equal(feet(take).length,24)
    assert.deepEqual(take.report.events.filter(e=>e.finalPlant),[feet(take).at(-1)])
  }
  const delayed=feet(blocked).at(-1)
  assert(delayed.time>13.69)
  assert.equal(delayed.x,feet(guide).at(-1).x)
  assert.equal(delayed.z,feet(guide).at(-1).z)
  const yieldTest={framesHeld:wait.length,first:wait[0].time,last:wait.at(-1).time,
    planted:delayed.time,foot:delayed.foot,x:delayed.x,z:delayed.z,sample:delayed.sample}
  const stopped=own(guide).filter(e=>e.time>12.69&&e.time<15.5)
  assert.equal(stopped.length,0)
  assert(own(guide).some(e=>e.time>15.5))
  const overlap=own(duet).find(e=>feet(duet).some(r=>r.sample===e.sample))
  assert.equal(overlap.sample,64800)
  assert(transfer.report.unheard.length>=1)
  const quiet=[[2.13,2.999],[12.23,13.599]].map(([a,b])=>{
    const window=transfer.samples.subarray(2*Math.round(a*rate),2*Math.round(b*rate))
    assert(window.every(v=>v===0))
    return {start:a,end:b,...stats(window)}
  })
  return {overlapSample:overlap.sample,quiet,wallFrames:wall.length,yieldTest,
    guideLastVisitorBeforeStop:own(guide).filter(e=>e.time<12.69).at(-1).time,
    guideFirstVisitorAfterStop:own(guide).find(e=>e.time>15.5).time,
    originalTrackFirstReturn:own(after).find(e=>e.time>15.5).time,
    peakAcrossScenes:Math.max(...all.map(t=>t.report.unclampedFloat.peak)),
    max60HzContactToFrameMs:Math.max(...all.slice(0,-1).map(t=>t.report.maxContactToFrameMs))}
}
