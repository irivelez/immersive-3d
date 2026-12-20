import {existsSync} from 'node:fs'
// Validate the self-contained map with real video seeks, both layouts,
// captions, keyboard and touch controls. No engine or simulation hooks.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve,join} from 'node:path'
import {mkdir,writeFile,readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
const [dest,out,liveDir,renderDir,detourDir]=process.argv.slice(2)
assert(dest&&out,'Supply the edition directory and a new output directory')
await mkdir(out)
const hash=file=>createHash('sha256').update(file).digest('hex')
const films=['Visit','Guide']
if(existsSync(resolve(dest,'Detour.mp4')))films.push('Detour')
const pageFile=resolve(dest,'Route.html')
const url=pathToFileURL(pageFile).href
const read=async(dir,file)=>JSON.parse(await readFile(join(dir,file)))
const report={routeSha256:hash(await readFile(pageFile)),views:[],errors:[]}
const browser=await chromium.launch({args:['--disable-background-networking']})
try{
  for(const [width,height] of [[1440,900],[390,844],[320,568],[810,390],[1024,768],[1248,702],[960,1120],[820,980]]){
    const touch=width<=820
    const context=await browser.newContext({viewport:{width,height},hasTouch:touch,offline:true,
      reducedMotion:touch?'reduce':'no-preference'})
    const page=await context.newPage()
    page.setDefaultTimeout(12000)
    page.on('request',r=>{if(/^https?:/.test(r.url()))report.errors.push(r.url())})
    page.on('pageerror',e=>report.errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,200))})
    const initial=width===320?'Visit':width===390&&films.length===3?'Detour':'Guide'
    await page.goto(url+(initial==='Guide'?'':'#'+initial.toLowerCase()))
    await page.evaluate(()=>document.fonts.ready.then(()=>true))
    assert(await page.locator('#'+initial).isVisible())
    const activate=async loc=>{
      if(touch)await loc.tap()
      else {await loc.focus();await page.keyboard.press('Enter')}
    }
    const view={width,height,touch,films:[]}
    report.views.push(view)
    const screenshot=name=>page.screenshot({path:join(out,width+'-'+name+'.jpg'),quality:92,fullPage:true})
    await screenshot('entry')
    await activate(page.locator('#captions'))
    for(const name of [initial,...films.filter(n=>n!==initial)]){
      if(name!==initial)await activate(page.locator('#choose'+name))
      const fixed=name!=='Visit',long=name==='Detour'
      const selected=page.locator('#'+name)
      assert(await selected.isVisible())
      assert.equal(await page.locator('.switch button[aria-pressed=true]').getAttribute('id'),'choose'+name)
      assert.equal(await page.locator('#download').getAttribute('href'),name+'.mp4')
      const base=resolve(dest,'Evidence',name)
      const {chapters,seconds}=await read(base,'chapters.json')
      const raw=(long?detourDir:fixed?renderDir:liveDir)??base
      const snd=await read(raw,long?'detour.events.json':fixed?'guide.events.json':'live.events.json')
      const track=await read(raw,long?'renders-detour.json':fixed?'renders-walk.json':'manual.json')
      const first=fixed?0:(await read(raw,'visit-sync.json')).firstStampMs
      const images=fixed?Object.values(track.shots):track.frames.filter(f=>f.ms<=track.end)
      const inspect=f=>f.shelf||f.phase==='measure'||f.phase==='compare'
      const cc=await readFile(resolve(dest,name+'.vtt'),'utf8')
      const captions=cc.match(/-->/g).length
      await page.waitForFunction(({name,captions})=>{
        const v=document.getElementById(name)
        return v.readyState>=1&&v.textTracks[0]?.mode==='showing'&&v.textTracks[0].cues?.length===captions
      },{name,captions})
      assert.equal(Buffer.from((await selected.locator('track').getAttribute('src')).split(',')[1],'base64').toString(),cc)
      assert(Math.abs(await selected.evaluate(v=>v.duration)-seconds)<.06,'Metadata duration')
      const geom=await page.evaluate(()=>{
        const bounds=id=>document.getElementById(id).getBoundingClientRect()
        const m=bounds('plan'),f=document.querySelector('video:not([hidden])').getBoundingClientRect()
        const overlap=m.x<f.right&&f.x<m.right&&m.y<f.bottom&&f.y<m.bottom
        const clipped=[...document.querySelectorAll('h1,p,button,nav,summary')].filter(e=>e.scrollWidth>e.clientWidth+2)
        return {map:[m.width,m.height],overlap,clipped:clipped.map(e=>e.textContent),overflow:document.documentElement.scrollWidth-innerWidth}
      })
      const result={name,geom,captions,chapterCount:chapters.length,seeks:[]}
      view.films.push(result)
      assert(!geom.overlap&&!geom.clipped.length&&geom.overflow<=0,JSON.stringify(geom))
      const check=async (target,why)=>{
        await page.waitForFunction(({name,target})=>{
          const v=document.getElementById(name)
          return !v.seeking&&v.readyState>=2&&Math.abs(v.currentTime-target)<.025
        },{name,target})
        const now=await selected.evaluate(v=>v.currentTime)
        const seen=await page.evaluate(()=>['reader','visitor','tag'].map(k=>Number(document.getElementById(k+'Count').textContent)))
        const counts={reader:0,visitor:0,tag:0}
        for(const e of snd.events)if(e.sample<=now*snd.rate)counts[e.reason==='tag'?'tag':e.owner]++
        assert.deepEqual(seen,Object.values(counts))
        const pins=await page.evaluate(()=>{
          if(document.getElementById('trails').hasAttribute('hidden'))return null
          const position=id=>document.getElementById(id).transform.baseVal.getItem(0).matrix
          const v=position('visitorPin'),r=position('readerPin')
          const yaw=document.getElementById('visitorPin').transform.baseVal.getItem(1).angle
          return [v.e,v.f,yaw*Math.PI/180,r.e,r.f]
        })
        const active=fixed?images[Math.floor(now*(track.setup??track).fps)]:images.findLast(f=>f.ms<=now*1000+first)
        if(!active)assert.equal(pins,null)
        else{
          const floor=fixed?active.pose:images.findLast(f=>f.ms<=active.ms&&!inspect(f))
          const body=fixed?active.reader:images.findLast(f=>f.ms<=active.ms&&f.reader)?.reader
          const expected=[floor.x,floor.z,floor.yaw,body.x,body.z]
          assert(pins&&pins.every((v,i)=>{
            const diff=v-expected[i]
            return Math.abs(i===2?Math.atan2(Math.sin(diff),Math.cos(diff)):diff)<.00001
          }),JSON.stringify({now,pins,expected}))
        }
        result.seeks.push({why,target,now,seen,pins})
      }
      const list=await page.locator('#chapters button').all()
      assert.equal(list.length,chapters.length)
      for(const [i,entry] of chapters.entries()){
        await activate(list[i])
        await check(entry.begin,entry.label)
        assert.equal(await list[i].getAttribute('aria-current'),'step')
      }
      await selected.evaluate(v=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
      await screenshot(name)
      if(width===1440||width===390){
        const tag=snd.events.find(e=>e.reason==='tag')??snd.events.at(-2)
        const cuts=fixed?[]:['measure','compare','shelf'].flatMap(phase=>{
          const f=images.find(f=>phase==='shelf'?f.shelf:f.phase===phase)
          return f?[(f.ms-first)/1000+.003]:[]
        })
        for(const t of [seconds-.25,...cuts,tag.sample/snd.rate-.04,tag.sample/snd.rate+.04,1]){
          await selected.evaluate((v,t)=>{v.currentTime=t},t)
          await check(t,'jump')
        }
        await selected.evaluate(async v=>{v.muted=true;await v.play()})
        await page.waitForFunction(name=>document.getElementById(name).currentTime>1.48,name)
        await selected.evaluate(v=>v.pause())
        assert(await selected.evaluate(v=>v.paused))
        result.played=true
      }
    }
    await activate(page.locator('#captions'))
    assert.equal(await page.locator('#captions').getAttribute('aria-pressed'),'false')
    await activate(page.locator('summary'))
    assert(await page.locator('details').evaluate(e=>e.open))
    await context.close()
    console.log(width,height,view.films.map(f=>f.seeks.length))
  }
  assert.deepEqual(report.errors,[])
}finally{
  await browser.close()
  await writeFile(join(out,'review.json'),JSON.stringify(report,null,2)+'\n')
}
