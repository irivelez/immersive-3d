import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {readFile,writeFile} from 'node:fs/promises'

// A static, offline player. The diagram is derived from the exact matched
// mono files. Each column spans 20.3125 ms of the 6.5 second duet.
function waveform(wav,y) {
  const samples=(wav.length-44)/2
  const levels=[]
  let top=1
  for(let i=0;i<320;i++) {
    const a=Math.floor(i*samples/320), b=Math.floor((i+1)*samples/320)
    let peak=0
    for(let j=a;j<b;j++) peak=Math.max(peak,Math.abs(wav.readInt16LE(44+2*j)))
    top=Math.max(top,peak)
    levels.push(peak)
  }
  return levels.map((v,i)=>{
    const h=+(24*Math.sqrt(v/top)).toFixed(1)
    return 'M'+(i*2+1)+' '+(y-h).toFixed(1)+'V'+(y+h).toFixed(1)
  }).join('')
}
export async function booklet(dir) {
  const read=(...parts)=>readFile(resolve(dir,...parts))
  const summary=JSON.parse(await read('evidence','summary.json'))
  const values={
    VISITOR:waveform(await read('audio','solo-visitor-mono.wav'),34),
    READER:waveform(await read('audio','solo-reader-mono.wav'),96),
    WAIT:summary.tests.timings.yieldTest.first.toFixed(2),
    RELEASE:summary.tests.timings.yieldTest.last.toFixed(2),
    PLANT:summary.tests.timings.yieldTest.planted.toFixed(2),
    START:summary.tests.timings.guideFirstVisitorAfterStop.toFixed(2),
    RETURN:summary.tests.timings.originalTrackFirstReturn.toFixed(2),
    PEAK:(20*Math.log10(summary.tests.timings.peakAcrossScenes)).toFixed(1),
    LIVE:summary.tests.live.submittedAfterUpdateMs.toFixed(1),
    LATENCY:(summary.tests.live.outputLatency*1000).toFixed(1),
    MAXFRAME:summary.tests.timings.max60HzContactToFrameMs.toFixed(2),
    SPECTRUM_A:summary.duet.visitor.centroidHz.toFixed(0),
    SPECTRUM_B:summary.duet.reader.centroidHz.toFixed(0),
    DECAY_A:summary.duet.visitor.lateEnergyDb.toFixed(1),
    DECAY_B:summary.duet.reader.lateEnergyDb.toFixed(1),
    TAIL_A:summary.duet.visitor.tailEnergyDb.toFixed(1),
    TAIL_B:summary.duet.reader.tailEnergyDb.toFixed(1),
    NEAR:summary.tests.doorway.readerFirstFourDb.toFixed(1),
    FAR:summary.tests.doorway.readerLastFourDb.toFixed(1),
  }
  for(const [source,dest] of [['index.html','index.html'],['listen.md','Listen.md']]) {
    const template=await readFile(resolve(import.meta.dirname,source),'utf8')
    const content=template.replace(/%%([A-Z_]+)%%/g,(_,k)=>{
      if(!(k in values))throw Error('Undefined value '+k)
      return values[k]
    })
    await writeFile(resolve(dir,dest),content)
  }
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href)await booklet(process.argv[2])
