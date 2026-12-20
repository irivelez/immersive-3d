import assert from 'node:assert/strict'
import { setTimeout as delay } from 'node:timers/promises'

// Chromium in a normal Playwright context forces focus, masking trusted visibilitychange events.
// Drive a fresh, network-disabled target on the same browser's debugging pipe for this case.
export async function challengeLifecycle({browser,url,record},tour=false){
  const root=await browser.newBrowserCDPSession()
  const {browserContextId}=await root.send('Target.createBrowserContext')
  try {
    const {targetId}=await root.send('Target.createTarget',{url:'about:blank',width:640,height:420,browserContextId})
    const {sessionId}=await root.send('Target.attachToTarget',{targetId,flatten:false})
    let next=0, frozen=false
    const replies=new Map(), faults=[]
    root.on('Target.receivedMessageFromTarget',event=>{
      if(event.sessionId!==sessionId) return
      const {id,result,error,method,params}=JSON.parse(event.message)
      if(method==='Network.requestWillBeSent'){
        const href=params.request.url
        if(href===url)record.opened=true
        else if(!/^(data:|blob:)/.test(href))faults.push('Unexpected dependency '+href.slice(0,100))
      }
      if(method==='Runtime.consoleAPICalled' && params.args[0]?.value==='challenge-frozen')frozen=true
      if(method==='Runtime.exceptionThrown')faults.push(params.exceptionDetails.text)
      if(id && replies.has(id)){
        const {resolve,reject}=replies.get(id)
        replies.delete(id)
        if(error) reject(new Error(error.message))
        else resolve(result)
      }
    })
    async function call(method,params={}){
      const id=++next, reply=Promise.withResolvers()
      replies.set(id,reply)
      const timer=setTimeout(()=>reply.reject(new Error('Browser timeout on '+method)),20000)
      try {
        await root.send('Target.sendMessageToTarget',{sessionId,message:JSON.stringify({id,method,params})})
        return await reply.promise
      } finally {clearTimeout(timer)}
    }
    async function evaluate(fn){
      const {result,exceptionDetails}=await call('Runtime.evaluate',{expression:'('+fn.toString()+')()',returnByValue:true})
      assert(!exceptionDetails,exceptionDetails?.exception?.description)
      return result.value
    }
    async function until(fn){
      const limit=Date.now()+30000
      while(!await evaluate(fn)){
        if(Date.now()>=limit){
          record.last=await evaluate(()=>window.qa)
          assert.fail('Timed out waiting for '+fn)
        }
        await delay(45)
      }
    }
    await call('Runtime.enable')
    await call('Network.enable')
    await call('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0})
    await call('Network.setBlockedURLs',{urls:['http:*','https:*','ws:*','wss:*']})
    await call('Page.enable')
    await call('Page.addScriptToEvaluateOnNewDocument',{source:'('+observeCamera.toString()+')()'})
    await call('Page.navigate',{url})
    await until(()=>window.qa?.z>2.99 && !document.querySelector('#visit')?.dataset.boot)
    const press=type=>call('Input.dispatchKeyEvent',{type,key:'w',code:'KeyW',windowsVirtualKeyCode:87})
    const read=()=>evaluate(()=>window.qa)
    record.start=(await read()).z
    if(tour){
      const click=async point=>{
        for(const type of ['mousePressed','mouseReleased'])
          await call('Input.dispatchMouseEvent',{type,button:'left',clickCount:1,...point})
      }
      await click(await evaluate(()=>{
        const r=document.querySelector('#tour').getBoundingClientRect()
        return {x:r.x+r.width/2,y:r.y+r.height/2}
      }))
      await until(()=>window.qa.z<2.90)
      await evaluate(()=>{
        const child=document.body.appendChild(document.createElement('iframe'))
        child.contentWindow.focus()
        child.remove()
      })
      const paused=await read()
      assert(paused.events.some(e=>e.type==='blur'))
      assert.equal(await evaluate(()=>document.querySelector('#visit').dataset.mode),'paused')
      await delay(800)
      record.pause=[paused.z,(await read()).z]
      assert(Math.abs(record.pause[0]-record.pause[1])<.001)
      assert(await evaluate(()=>!document.hidden))
      await click(await evaluate(()=>{
        const r=document.querySelector('#pause').getBoundingClientRect()
        return {x:r.x+r.width/2,y:r.y+r.height/2}
      }))
      await until(()=>window.qa.z<window.qa.events.find(e=>e.type==='blur').z-.08)
      record.resumed=(await read()).z
      record.events=paused.events
      assert.deepEqual(faults,[])
      return
    }
    await press('keyDown')
    await until(()=>window.qa.z<2.9)
    // A focused child browsing context produces a real window blur, without faking a JS event.
    await evaluate(()=>{
      const child=document.body.appendChild(document.createElement('iframe'))
      child.contentWindow.focus()
      child.remove()
      document.querySelector('#view').focus()
    })
    const blurred=await read()
    assert(blurred.events.some(e=>e.type==='blur'))
    await delay(550)
    record.afterBlur=[blurred.z,(await read()).z]
    assert(Math.abs(record.afterBlur[0]-record.afterBlur[1])<.001,'Held key continued after blur')
    await press('keyUp')
    await press('keyDown')
    await until(()=>window.qa.z<window.qa.events.find(e=>e.type==='blur').z-.1)
    // Leave W held over a real lifecycle transition. Restoring focus makes Chromium visible again.
    await call('Page.setWebLifecycleState',{state:'frozen'})
    const limit=Date.now()+8000
    while(!frozen && Date.now()<limit) await delay(25)
    assert(frozen,'No browser freeze')
    await delay(820)
    await call('Page.setWebLifecycleState',{state:'active'})
    await call('Emulation.setFocusEmulationEnabled',{enabled:true})
    await until(()=>window.qa.events.some(e=>e.type==='visibilitychange' && !e.hidden))
    await until(()=>window.qa.draws>window.qa.events.find(e=>e.type==='visibilitychange'&&!e.hidden).draws)
    await delay(600)
    const {events,z}=await read()
    record.events=events
    record.afterResume=z
    const hidden=events.find(e=>e.type==='visibilitychange'&&e.hidden)
    const visible=events.find(e=>e.type==='visibilitychange'&&!e.hidden)
    assert(hidden && visible && visible.ms-hidden.ms>=750,'No trusted hidden interval')
    assert.equal(hidden.draws,visible.draws,'Draw submitted while hidden')
    assert(Math.abs(z-hidden.z)<.001,'Held key or catch-up moved camera on resume')
    await press('keyUp')
    await press('keyDown')
    await until(()=>window.qa.z<window.qa.events.find(e=>e.type==='visibilitychange'&&e.hidden).z-.1)
    await press('keyUp')
    record.afterNewInput=(await read()).z
    assert(record.opened)
    assert.deepEqual(faults,[])
  } finally {
    await root.send('Target.disposeBrowserContext',{browserContextId})
    await root.detach()
  }
}

// Observe the world-space Z of the eye via WebGL's view matrix, without changing application code.
export function observeCamera(){
  const qa=window.qa={uploads:0,draws:0,events:[]}, locations=new WeakSet()
  const gl=WebGL2RenderingContext.prototype, get=gl.getUniformLocation, set=gl.uniformMatrix4fv
  // Three skips uploads of unchanged uniforms. Count clears to distinguish a still eye from a frozen page.
  const clear=gl.clear
  gl.clear=function(mask){qa.draws++;return clear.call(this,mask)}
  gl.getUniformLocation=function(program,name){
    const loc=get.call(this,program,name)
    if(loc && name==='viewMatrix') locations.add(loc)
    return loc
  }
  gl.uniformMatrix4fv=function(loc,transpose,m,...rest){
    if(locations.has(loc)){
      qa.uploads++
      qa.z=-(m[8]*m[12]+m[9]*m[13]+m[10]*m[14])
      qa.x=-(m[0]*m[12]+m[1]*m[13]+m[2]*m[14])
      qa.yaw=Math.atan2(-m[2],m[10])
      qa.pitch=Math.asin(-m[6])
    }
    return set.call(this,loc,transpose,m,...rest)
  }
  for(const type of ['blur','visibilitychange','freeze','resume']){
    const target=type==='blur'?window:document
    target.addEventListener(type,e=>{
      if(e.isTrusted && type==='freeze') console.debug('challenge-frozen')
      if(e.isTrusted)qa.events.push({type,hidden:document.hidden,ms:Math.round(performance.now()),z:qa.z,uploads:qa.uploads,draws:qa.draws})
    })
  }
}
