import {expect,test} from '@playwright/test'
import {build} from 'vite'
import {createCadence} from '../apps/web/src/cadence'
import {readerFoot,readerTiming} from '../apps/web/src/gait'
import type {Contact,Pose,SoundFrame} from '../apps/web/src/world'
import type * as API from '../apps/web/src/sound'
import {finalPlant} from '../apps/web/src/sound'
import {createVisit,idle} from '../apps/web/src/simulation'

declare global {
  interface Window { Hall:typeof API }
}

const start:Pose={x:0,z:3,yaw:0,pitch:0}
const frame:SoundFrame={
  time:.27,dt:1/60,ear:{...start,x:1,y:1.6,z:-13},close:false,
  contacts:[{owner:'reader',reason:'gait',foot:'right',time:.27,x:4,z:-14}],
}

test('actual travel and animated crossings agree at 120 Hz, 10 Hz and in 400 ms stalls',()=>{
  function take(dt:number) {
    const cadence=createCadence()
    const contacts:Contact[]=[]
    let time=0
    while(time<16-1e-8) {
      const step=Math.min(dt,16-time)
      const prev=time
      time+=step
      const body={...start,x:time*1.25}
      contacts.push(...cadence.advance(time,step,body,step*1.25,'free',prev,time))
    }
    return contacts
  }
  const reference=take(1/120)
  const reader=reference.filter(h=>h.owner==='reader')
  expect(reader).toHaveLength(26)
  for(const [i,h] of reader.slice(0,24).entries()) {
    const t=.27+.54*i, foot=i%2?'left':'right'
    expect(h.time).toBeCloseTo(t,8)
    expect(h).toMatchObject({foot,reason:'gait',...readerFoot(t,foot)})
  }
  expect(reader[24]!.time).toBeCloseTo(readerTiming.touchA,8)
  expect(reader[25]!.time).toBeCloseTo(readerTiming.touchB,8)
  expect(reader.slice(-2).map(e=>e.foot)).toEqual(['hand','hand'])
  for(const dt of [1/60,1/30,.1,.4]){
    const other=take(dt)
    expect(other.map(h=>h.foot+h.owner)).toEqual(reference.map(h=>h.foot+h.owner))
    expect(Math.max(...other.map((h,i)=>Math.abs(h.time-reference[i]!.time)))).toBeLessThan(1e-8)
  }
})

test('holding a heel, pushing a wall, looking, restoring and resuming do not invent impacts',()=>{
  const cadence=createCadence()
  const end={...start,x:2.4,yaw:Math.PI}
  expect(cadence.advance(.4,.4,start,.3,'guided',0,.27)).toHaveLength(1)
  expect(cadence.advance(.5,.1,end,0,'free',.27,.27)).toEqual([])
  expect(cadence.advance(.7,.2,start,20,'still',.27,.27)).toEqual([])
  expect(cadence.advance(.7,0,start,0,'still',.27,.27)).toEqual([])
  const pickup=cadence.advance(.8,.1,start,.011,'free',.27,.29)
  expect(pickup).toHaveLength(1)
  expect(pickup[0]).toMatchObject({owner:'visitor',reason:'free'})
  cadence.reset()
  expect(cadence.advance(1,.2,start,.28,'guided',.29,.49)).toEqual([])
  expect(cadence.advance(1.4,.4,end,0,'still',.49,.89)).toMatchObject([
    {owner:'reader',foot:'left',reason:'gait'},
  ])
})

test('the weighted final left heel follows a real obstruction and never sounds twice',()=>{
  const visit=createVisit(0)
  visit.direct()
  visit.explore()
  let held=0
  const contacts:Contact[]=[]
  for(let i=1;i<23*60;i++){
    const t=i/60
    const motion=t<3.3?{forward:-1}:t<5.5?{right:1}:t>=14.5&&t<15.9?{forward:1}:{}
    const result=visit.advance(1/60,{...idle,...motion},0)
    if(visit.v.waiting)held++
    contacts.push(...result.contacts)
  }
  const steps=contacts.filter(h=>h.reason==='gait')
  expect(held).toBeGreaterThan(60)
  expect(steps).toHaveLength(24)
  expect(contacts.filter(finalPlant)).toEqual([steps.at(-1)])
  expect(steps.at(-1)!.time).toBeGreaterThan(readerTiming.last+1)
  expect(steps.at(-1)).toMatchObject({foot:'left',...readerFoot(readerTiming.last,'left')})
  expect(contacts.filter(h=>h.reason==='tag')).toHaveLength(2)
})

let script:string
test.beforeAll(async()=>{
  const result=await build({root:'apps/web',configFile:false,logLevel:'error',publicDir:false,
    build:{write:false,lib:{entry:'src/sound.ts',formats:['iife'],name:'Hall'}}})
  const bundle=Array.isArray(result)?result[0]!:result
  if(!('output' in bundle)) throw Error('Missing sound bundle')
  const entry=bundle.output.find(f=>f.type==='chunk'&&f.isEntry)
  if(!entry||entry.type!=='chunk')throw Error('Missing entry')
  script=entry.code
})

test('Web Audio reverses the world, preserves a late brush in mono and reaches digital silence',async({page})=>{
  await page.addScriptTag({content:script})
  const observed=await page.evaluate(async f=>{
    const rate=48000
    async function capture(which:'reader'|'visitor'|'both'|'room',yaw=0) {
      const ctx=new OfflineAudioContext(2,rate,rate)
      const score=window.Hall.createScore(ctx)
      score.volume(true,0)
      const contacts:Contact[]=[]
      if(which==='reader'||which==='both')contacts.push(f.contacts[0]!)
      if(which==='visitor'||which==='both')contacts.push({...f.contacts[0]!,owner:'visitor',reason:'free',x:.905,z:-13})
      score.update({...f,contacts,ear:{...f.ear,yaw}},f.time)
      score.volume(false,.66)
      return await ctx.startRendering()
    }
    const room=await capture('room')
    function profile(buffer:AudioBuffer,base=room) {
      const channels=[buffer.getChannelData(0),buffer.getChannelData(1)]
      const silence=[base.getChannelData(0),base.getChannelData(1)]
      let l=0,r=0,early=0,late=0,brush=0,peak=0,muted=0,first=-1
      for(let i=0;i<rate;i++) {
        const a=channels[0]![i]!, b=channels[1]![i]!
        const x=a-silence[0]![i]!, y=b-silence[1]![i]!
        const mono=(x+y)*.5
        if(first<0 && Math.abs(mono)>1e-6) first=i
        if(i/rate<f.time+.08)early+=mono**2
        else if(i/rate<f.time+.24)late+=mono**2
        // The sole itself arrives as late as 74 ms. Skip its main
        // compression when isolating the long tail of the leather.
        if(i/rate>=f.time+.11 && i/rate<f.time+.24)brush+=mono**2
        l+=x*x
        r+=y*y
        peak=Math.max(peak,Math.abs(a),Math.abs(b))
        if(i/rate>.8)muted=Math.max(muted,Math.abs(a),Math.abs(b))
      }
      return {l,r,late:late/early,brush:brush/early,peak,muted,first}
    }
    const back=Math.PI
    return {
      reader:profile(await capture('reader')),
      visitor:profile(await capture('visitor')),
      reverse:profile(await capture('reader',back),await capture('room',back)),
      both:profile(await capture('both')),
    }
  },frame)
  expect(observed.reader.r).toBeGreaterThan(2*observed.reader.l)
  expect(observed.reverse.l).toBeGreaterThan(2*observed.reverse.r)
  expect(observed.reader.late).toBeGreaterThan(observed.visitor.late)
  expect(observed.reader.brush).toBeGreaterThan(2*observed.visitor.brush)
  expect(observed.both.peak).toBeGreaterThan(.02)
  expect(observed.both.peak).toBeLessThan(.9)
  for(const out of Object.values(observed)){
    expect(out.muted).toBe(0)
    expect(Math.abs(out.first-12960)).toBeLessThanOrEqual(3)
  }
})

test('sound needs opt-in, retries after denial and drops contacts while paused or muted',async({page})=>{
  await page.addScriptTag({content:script})
  const counts=await page.evaluate(async frame=>{
    let constructed=0, starts=0, first=true
    const Real=window.AudioContext
    window.AudioContext=class extends Real {
      constructor(opts?:AudioContextOptions) {super(opts);constructed++}
      override resume() {
        if(first){ first=false;return Promise.reject(Error('denied')) }
        return super.resume()
      }
    }
    const start=AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start=function(at=0,offset=0,duration?:number) {
      if(!this.loop)starts++
      return start.call(this,at,offset,duration)
    }
    const states:boolean[]=[]
    const sound=window.Hall.createSound(on=>states.push(on))
    const outcomes:number[]=[]
    const cue=()=>{sound.update(frame);sound.chime();sound.dial();sound.rub();outcomes.push(starts)}
    cue()
    const before=constructed
    const denied=await sound.toggle()
    cue()
    const enabled=await sound.toggle()
    cue()
    sound.pause(true)
    cue()
    sound.pause(false)
    sound.update({...frame,contacts:[]})
    outcomes.push(starts)
    const muted=await sound.toggle()
    cue()
    const resumed=await sound.toggle()
    sound.update({...frame,contacts:[]})
    outcomes.push(starts)
    sound.dispose()
    cue()
    return {states,outcomes,before,constructed,denied,enabled,muted,resumed}
  },frame)
  expect(counts.before).toBe(0)
  expect(counts.constructed).toBe(1)
  expect(counts.states).toEqual([false,true,false,true])
  expect([counts.denied,counts.enabled,counts.muted,counts.resumed]).toEqual([false,true,false,true])
  expect(counts.outcomes.slice(0,2)).toEqual([0,0])
  expect(counts.outcomes[2]).toBeGreaterThanOrEqual(4)
  expect(new Set(counts.outcomes.slice(2)).size).toBe(1)
  expect(await page.pageErrors()).toEqual([])
})
