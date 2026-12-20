// Baseline only. Instrument the original step() calls and replay the recorded
// camera path with the original 20 Hz clock. Does not modify the checkout.
const path=require('node:path'), fs=require('node:fs'), assert=require('node:assert/strict')
const {createRequire}=require('node:module')
const use=createRequire(path.join(process.cwd(),'package.json'))
const {chromium}=use('playwright')
const {build}=use('vite')
const track=JSON.parse(fs.readFileSync(path.join(__dirname,'../baseline/shot.json')))
;(async()=>{
  assert.equal(track.length,448)
  const result=await build({root:'apps/web',configFile:false,logLevel:'error',publicDir:false,
    plugins:[{name:'record-footfalls',enforce:'pre',transform(source,id){
      if(!id.endsWith('/src/sound.ts'))return
      const sig='function step(volume: number, pan: number, light: boolean) {'
      assert(source.includes(sig),'Only run on baseline')
      return source.replace('function voices(', 'export function voices(')
       .replaceAll('context.currentTime','window.mixTime')
       .replace(sig,sig+'\nwindow.hits.push({time:window.mixTime,who:light?"reader":"visitor",volume,pan})')
    }}],build:{write:false,lib:{entry:'src/sound.ts',name:'Mix',formats:['iife']}}})
  const script=(Array.isArray(result)?result[0]:result).output.find(o=>o.type==='chunk'&&o.isEntry)
  const browser=await chromium.launch({headless:true})
  try{
    const page=await browser.newPage({offline:true})
    await page.addScriptTag({content:script.code})
    const hits=await page.evaluate(async frames=>{
      window.mixTime=0
      window.hits=[]
      const ctx=new OfflineAudioContext(2,frames.length*2400,48000)
      const graph=Mix.voices(ctx)
      graph.volume(true)
      for(const v of frames){
        window.mixTime=v.time
        graph.update(.05,v.distance,v.readerTime,v.yaw,v.phase)
      }
      graph.volume(false)
      await ctx.startRendering()
      return window.hits
    },track)
    const visits=hits.filter(h=>h.who==='visitor').map(h=>h.time)
    const reader=hits.filter(h=>h.who==='reader').map(h=>h.time)
    const overlaps=reader.filter(t=>visits.includes(t))
    assert.equal(reader.length,24)
    assert.equal(visits.length,30)
    assert(!visits.some(t=>t>11&&t<=15.5))
    assert(reader.at(-1)<15.5)
    console.log(JSON.stringify({units:'seconds, 20 Hz authored walk, original scheduler',visitor:visits,reader,
      sameFrame:overlaps,firstVisitorAfterPause:visits.find(t=>t>15.5),lastReader:reader.at(-1),events:hits},null,2))
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1})
