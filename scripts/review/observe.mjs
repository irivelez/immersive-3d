// Outside the bundle. Observe only transforms submitted to WebGL and the
// graph's opt-in output. No teleport, application callback or simulation hook.
export function observe({record=false,freeze=false,project=false}={}) {
  const now=()=>performance.now()
  const trace=window.visitTrace={frames:[],inputs:[],sounds:[],marks:[],record:[]}
  const value=(i,m)=>-(m[i]*m[12]+m[i+1]*m[13]+m[i+2]*m[14])
  const sample=m=>({
    x:value(0,m),y:value(4,m),z:value(8,m),
    yaw:Math.atan2(-m[2],m[10]),pitch:Math.asin(-m[6]),
  })
  let ctx, recorder
  async function tap(master,connect) {
    // Sample the actual live graph in a separate audio thread. Recording
    // to a timestamped interleaved buffer preserves the two native channels.
    const code=`
      class Print extends AudioWorkletProcessor {
        constructor() {
          super()
          this.block=new Float32Array(32768*2)
          this.pos=0
          this.running=true
          this.port.onmessage=()=>{this.running=false;this.flush();this.port.postMessage(null)}
        }
        flush(){
          if(!this.pos)return
          const pcm=this.block.slice(0,2*this.pos)
          this.port.postMessage({start:this.start,pcm},[pcm.buffer])
          this.pos=0
        }
        process(inputs) {
          if(!this.running)return false
          const pair=inputs[0]
          if(!pair?.length)return true
          if(this.pos && this.start+this.pos!==currentFrame)this.flush()
          if(!this.pos)this.start=currentFrame
          for(let i=0;i<pair[0].length;i++){
            this.block[this.pos*2]=pair[0][i]
            this.block[this.pos*2+1]=(pair[1]??pair[0])[i]
            this.pos++
          }
          if(this.pos===32768)this.flush()
          return true
        }
      }
      registerProcessor('print',Print)`
    const url='data:text/javascript;charset=utf-8,'+encodeURIComponent(code)
    await ctx.audioWorklet.addModule(url)
    const node=new AudioWorkletNode(ctx,'print',{numberOfInputs:1,numberOfOutputs:0,channelCount:2,channelCountMode:'explicit'})
    let done
    const finished=new Promise(r=>done=r)
    node.port.onmessage=e=>{
      if(!e.data)return done()
      const {start,pcm}=e.data
      trace.record.push({ms:now(),sample:start,frames:pcm.length/2})
      pieces.push(pcm)
    }
    connect.call(master,node)
    trace.recordReady={ms:now(),t:ctx.currentTime}
    return async()=>{
      node.port.postMessage('close')
      await finished
      master.disconnect(node)
      const blob=new Blob(pieces,{type:'application/octet-stream'})
      const link=document.createElement('a')
      link.download='direct.f32'
      link.href=URL.createObjectURL(blob)
      link.click()
      return blob.size
    }
  }
  const pieces=[], sources=[]
  if(record) {
    const connect=AudioNode.prototype.connect
    AudioNode.prototype.connect=function(...args) {
      const out=connect.apply(this,args)
      if(!recorder&&args[0]===this.context.destination) {
        ctx=this.context
        trace.audioStart={ms:now(),t:ctx.currentTime,rate:ctx.sampleRate}
        if(record==='pcm') {
          recorder=tap(this,connect)
          return out
        }
        const dst=ctx.createMediaStreamDestination()
        connect.call(this,dst)
        recorder=new MediaRecorder(dst.stream,{mimeType:'audio/webm;codecs=opus',audioBitsPerSecond:192000})
        recorder.ondataavailable=e=>{
          trace.record.push({ms:now(),t:ctx.currentTime,code:e.timecode,size:e.data.size})
          pieces.push(e.data)
        }
        trace.audioStart={ms:now(),t:ctx.currentTime,rate:ctx.sampleRate}
        recorder.start(1000)
      }
      return out
    }
    window.finishAudio=async()=>{
      if(!recorder)return 0
      trace.audioEnd={ms:now(),t:ctx.currentTime}
      if(record==='pcm') {
        const size=await (await recorder)()
        // Read the dry mono attacks after capture, outside the live loop.
        // This does not change or feed anything back to the sound graph.
        await Promise.all(sources.map(async ({entry,buffer})=>{
          const sha=await crypto.subtle.digest('SHA-256',buffer.getChannelData(0))
          entry.sourceSha256=Array.from(new Uint8Array(sha),v=>v.toString(16).padStart(2,'0')).join('')
        }))
        return size
      }
      const done=new Promise(resolve=>recorder.onstop=resolve)
      recorder.stop()
      await done
      const blob=new Blob(pieces,{type:recorder.mimeType})
      window.recorded=blob
      return blob.size
    }
    const attack=AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start=function(...args) {
      const t=this.context.currentTime
      const entry={ms:now(),audio:t,at:args[0]??t,duration:this.buffer?.duration}
      trace.sounds.push(entry)
      if(record==='pcm'&&Math.abs(entry.duration-.3)<.0001) sources.push({entry,buffer:this.buffer})
      return attack.apply(this,args)
    }
  }
  for(const name of ['click','keydown','keyup','pointerdown','pointerup','pointercancel','pointermove']) {
    window.addEventListener(name,e=>{
      if(name==='pointermove'&&!e.buttons)return
      const el=e.target.closest?.('button,input,#view,#stick')??e.target
      trace.inputs.push({ms:now(),eventTime:e.timeStamp,type:name,target:el.id,key:e.key,
        xy:e.clientX!=null?[e.clientX,e.clientY]:undefined,id:e.pointerId,pointer:e.pointerType,
        trusted:e.isTrusted,audio:ctx?.currentTime,repeat:e.repeat})
    },true)
  }
  const views=new WeakSet(), projections=new WeakSet()
  let reader, simulationTime, verticalFov
  const seaClock=new WeakSet(),lenses=new WeakSet()
  const gl2=WebGL2RenderingContext.prototype
  function watch(method,f) {
    const original=gl2[method]
    gl2[method]=function(...args) {
      const out=original.apply(this,args)
      if(this.canvas.id==='view')f(args,out,this)
      return out
    }
  }
  let matrix, count=0, stats, changed=false
  watch('getUniformLocation',([,name],out)=>{
    if(out&&name==='t')seaClock.add(out)
    if(out&&name==='projectionMatrix')lenses.add(out)
    if(out&&name==='viewMatrix')views.add(out)
    if(out&&(name==='uCaster[0]'||name==='uCaster'))projections.add(out)
  })
  // In the manual trace recover her root directly from the submitted
  // pavement / jamb shadow. daylight.ts puts entry 0 at height .825 m,
  // before projecting that point along the same solar direction.
  if(record||project)watch('uniform2fv',([loc,data,offset=0])=>{
    if(projections.has(loc))reader={x:data[offset]-.825/.75,z:data[offset+1]-.825*.8}
  })
  watch('uniform1f',([loc,t])=>{if(seaClock.has(loc))simulationTime=t})
  watch('uniformMatrix4fv',([loc,,data,offset=0])=>{
    if(lenses.has(loc))verticalFov=Math.atan(1/data[offset+5])*360/Math.PI
    if(views.has(loc))matrix=data.slice(offset,offset+16)
  })
  watch('clear',(_,out,gl)=>{
    stats=[gl.drawingBufferWidth,gl.drawingBufferHeight]
    count++
    changed=true
  })
  const actual=window.requestAnimationFrame.bind(window)
  const queue=new Map()
  let id=0
  function observeFrame(f,t) {
    const start=now()
    const prior=count
    reader=simulationTime=undefined
    f(t)
    if(matrix&&count!==prior) {
      const visit=document.getElementById('visit')
      const roll=document.getElementById('lostRoll')
      const frame={ms:now(),start,raf:t,...sample(matrix),reader,simulationTime,verticalFov,phase:visit.dataset.phase,mode:visit.dataset.mode,
        shelf:!!roll&&!roll.hidden,audio:ctx?.currentTime,buffer:stats}
      trace.frames.push(frame)
      window.eye=frame
    }
  }
  if(freeze) {
    window.requestAnimationFrame=f=>{queue.set(++id,f);return id}
    window.cancelAnimationFrame=id=>{queue.delete(id)}
    window.step=t=>{
      const callbacks=[...queue.values()]
      queue.clear()
      changed=false
      callbacks.forEach(f=>observeFrame(f,t))
      return {eye:window.eye,changed,pending:queue.size}
    }
  } else {
    window.requestAnimationFrame=callback=>actual(t=>observeFrame(callback,t))
  }
}
