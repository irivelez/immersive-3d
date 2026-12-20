import assert from 'node:assert/strict'

// A real headless AudioContext for lifecycle and launch timing, independent
// of the offline sample checks. This never instruments the distributed app.
export async function liveProbe(page,frames) {
  await page.evaluate(frames=>{
    const button=document.createElement('button')
    button.textContent='Start sound study'
    document.body.append(button)
    const change=[], starts=[]
    let ctx, tap, hidden=false
    const Native=AudioContext
    const connect=AudioNode.prototype.connect
    const start=AudioBufferSourceNode.prototype.start
    class Traced extends Native {
      constructor(options) {
        super(options)
        ctx=this
        tap=this.createAnalyser()
        tap.fftSize=2048
      }
    }
    window.AudioContext=Traced
    AudioNode.prototype.connect=function(dest,...args) {
      if(dest===ctx?.destination)connect.call(this,tap)
      return connect.call(this,dest,...args)
    }
    AudioBufferSourceNode.prototype.start=function(time,...args) {
      if(!this.loop)starts.push({at:time,audioNow:ctx.currentTime,callMs:performance.now()})
      return start.call(this,time,...args)
    }
    const sound=Hall.createSound(value=>change.push(value))
    const contact=frames.find(f=>f.contacts.length)
    assertNeverStarted()
    sound.update(contact)
    sound.dial()
    assertNeverStarted()
    function assertNeverStarted() {
      if(ctx || starts.length)throw Error('Unexpected context before opt-in')
    }
    const sample=()=>{
      const data=new Float32Array(tap.fftSize)
      tap.getFloatTimeDomainData(data)
      return data.reduce((x,v)=>Math.max(x,Math.abs(v)),0)
    }
    function advance(seconds) {
      const t=ctx.currentTime
      return new Promise((resolve,reject)=>{
        const initial=performance.now()
        function poll() {
          if(ctx.currentTime-t>=seconds)resolve()
          else if(performance.now()-initial>4000)reject(Error('Audio clock stalled'))
          else requestAnimationFrame(poll)
        }
        requestAnimationFrame(poll)
      })
    }
    async function run() {
      try {
        const enabled=await sound.toggle()
        if(!enabled)throw Error('Gesture did not resume audio')
        const zero=ctx.currentTime, startMs=performance.now()
        let cursor=0, display
        while(cursor<frames.length){
          await new Promise(requestAnimationFrame)
          const elapsed=(performance.now()-startMs)/1000
          const from=cursor
          while(cursor<frames.length && frames[cursor].time<=elapsed)cursor++
          if(cursor===from)continue
          const contacts=frames.slice(from,cursor).flatMap(f=>f.contacts)
          const frame={...frames[cursor-1],contacts}
          if(contacts.length)display={audioTime:ctx.currentTime,wallMs:performance.now(),frame:frame.time,
            event:contacts[0].time,elapsed}
          sound.update(frame)
        }
        const peaks={on:sample()}
        const silent={...contact,contacts:[]}
        sound.pause(true)
        sound.update(contact)
        sound.chime()
        await advance(.2)
        peaks.paused=sample()
        sound.pause(false)
        sound.update(silent)
        await advance(.19)
        peaks.continued=sample()
        await sound.toggle()
        sound.update(contact)
        sound.rub()
        await advance(.2)
        peaks.muted=sample()
        await sound.toggle()
        sound.update(silent)
        await advance(.19)
        peaks.unmuted=sample()
        Object.defineProperty(document,'hidden',{configurable:true,get:()=>hidden})
        hidden=true
        document.dispatchEvent(new Event('visibilitychange'))
        sound.update(contact)
        await advance(.2)
        peaks.hidden=sample()
        hidden=false
        document.dispatchEvent(new Event('visibilitychange'))
        sound.update(silent)
        await advance(.19)
        peaks.visible=sample()
        // An explicit browser suspension exercises statechange recovery.
        const interrupted=new Promise(resolve=>ctx.addEventListener('statechange',resolve,{once:true}))
        await ctx.suspend()
        await interrupted
        const reportsOff=change.at(-1)===false
        const resumed=await sound.toggle()
        return {sampleRate:ctx.sampleRate,baseLatency:ctx.baseLatency,outputLatency:ctx.outputLatency,
          zero,display,starts,change,reportsOff,resumed,peaks}
      }finally{
        sound.dispose()
        window.AudioContext=Native
        AudioBufferSourceNode.prototype.start=start
        AudioNode.prototype.connect=connect
        delete document.hidden
        button.remove()
      }
    }
    button.onclick=()=>{window.job=run()}
  },frames)
  await page.getByRole('button',{name:'Start sound study'}).click()
  const result=await page.evaluate(()=>window.job)
  assert.equal(result.starts.length,1)
  assert(result.reportsOff && result.resumed)
  for (const kind of ['on','continued','unmuted','visible'])assert(result.peaks[kind]>1e-5)
  for (const kind of ['paused','muted','hidden'])assert.equal(result.peaks[kind],0)
  const onset=result.starts[0]
  return {...result,scheduleAfterUpdateMs:1000*(onset.at-result.display.audioTime),
    submittedAfterUpdateMs:onset.callMs-result.display.wallMs}
}
