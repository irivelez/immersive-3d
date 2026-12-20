// Guide and free-walk studies. Use a fresh destination or --resume.
// node scripts/review/render-detour.mjs folder [--guide] [--width=3840] [--resume]
// No changes to the shipped hall. A segment is committed only after all
// its unretimed images have passed the floor and encoder checks.
import assert from 'node:assert/strict'
import {execFileSync,spawn} from 'node:child_process'
import {mkdir,readFile,writeFile,rename,statfs} from 'node:fs/promises'
import {resolve,join,basename} from 'node:path'
import {createHash} from 'node:crypto'
import {once} from 'node:events'
import {parseArgs} from 'node:util'
import {build} from 'vite'
import {chromium} from 'playwright'
import {software,checkRenderer} from './software.mjs'

const {values:flags,positionals}=parseArgs({allowPositionals:true,options:{
  width:{type:'string',default:'3840'},limit:{type:'string'},resume:{type:'boolean'},chunks:{type:'string'},guide:{type:'boolean'}
}})
assert.equal(positionals.length,1)
const out=resolve(positionals[0])
const guided=!!flags.guide
const title=guided?'Guide':'Detour',stem=title.toLowerCase()
const width=Number(flags.width),height=width*9/16,fps=60,span=2*fps
const renders=[{id:'Master',w:width,h:height},{id:'Player',w:width/2,h:height/2}]
assert(width>=384&&width<=3840&&width%64===0)
const sha=b=>createHash('sha256').update(b).digest('hex')
const script='scripts/review/render-detour.mjs'
const study=await build({
  configFile:false,publicDir:false,logLevel:'error',
  build:{write:false,lib:{entry:'scripts/review/detour-stage.mjs',formats:['iife'],name:'Lab'}}
})
const code=(Array.isArray(study)?study[0]:study).output.find(o=>o.isEntry).code
const command=(program,args)=>execFileSync(program,args,{encoding:'utf-8'})
const clock=()=>new Date().toISOString().slice(11,19)
const ff=command('ffmpeg',['-version']).split('\n')[0]
const saving=async (path,object)=>{
  const temp=path+'.tmp'
  await writeFile(temp,JSON.stringify(object)+'\n')
  await rename(temp,path)
}
const timeline=(file,count,w,h)=>{
  const probe=JSON.parse(command('ffprobe',['-v','error','-select_streams','v:0','-show_entries',
    'stream=width,height,avg_frame_rate,nb_frames,color_space,pix_fmt:packet=pts_time','-of','json',file]))
  const stream=probe.streams[0]
  assert.equal(stream.width,w)
  assert.equal(stream.height,h)
  assert.equal(stream.color_space,'bt709')
  assert.equal(stream.pix_fmt,'yuv420p')
  assert.equal(stream.avg_frame_rate,fps+'/1')
  assert.equal(+stream.nb_frames,count)
  const pts=probe.packets.map(p=>+p.pts_time).sort((a,b)=>a-b)
  assert.equal(pts.length,count)
  const largest=pts.reduce((err,p,i)=>Math.max(err,Math.abs(p-i/fps)),0)
  assert(largest<1/60000,'Presentation timestamps drifted')
  return {stream,maxPtsErrorSeconds:largest}
}
function encode(targets,count){
  const args=['-nostdin','-n','-v','error','-xerror','-f','image2pipe','-framerate',String(fps),
    '-c:v','png','-threads','2','-i','pipe:0','-filter_complex_threads','2','-filter_complex',
    '[0:v]split=2[a][b];'+targets.map(({w,h},k)=>
      '['+(k?'b':'a')+']scale='+w+':'+h+
      ':flags=lanczos+accurate_rnd+full_chroma_int:in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p[o'+k+']'
    ).join(';')]
  for(const [k,t] of targets.entries()){
    args.push('-map','[o'+k+']','-fps_mode','passthrough','-c:v','libx264','-threads','2','-preset','slow',
      '-crf',k?'15':'16','-g',String(span),'-sc_threshold','0','-video_track_timescale','60000',
      '-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-an',t.temp)
  }
  const ffmpeg=spawn('ffmpeg',args,{stdio:['pipe','ignore','inherit']})
  let issue
  ffmpeg.stdin.on('error',e=>issue=e)
  const finished=once(ffmpeg,'close')
  return {
    async push(png){
      if(issue)throw issue
      if(ffmpeg.stdin.destroyed)throw new Error('Encoder unavailable')
      if(!ffmpeg.stdin.write(png)){
        const closed=()=>{throw new Error('Premature end of encoder')}
        // Reject on pipe errors too, without retaining a per-frame exit callback.
        const abort=new AbortController()
        const done=()=>abort.abort()
        ffmpeg.once('exit',done)
        try{await once(ffmpeg.stdin,'drain',{signal:abort.signal})}
        catch(e){if(e.name==='AbortError')closed();throw e}
        finally{ffmpeg.off('exit',done)}
      }
    },
    stop(){ffmpeg.stdin.destroy();ffmpeg.kill('SIGTERM')},
    async finish(){
      ffmpeg.stdin.end()
      const [status]=await finished
      if(issue)throw issue
      assert.equal(status,0)
      const files=[]
      for(const target of targets){
        const {path,temp,w,h}=target
        const audit=timeline(temp,count,w,h)
        const bytes=await readFile(temp)
        await rename(temp,path)
        files.push({file:basename(path),sha256:sha(bytes),bytes:bytes.length,...audit})
      }
      return files
    }
  }
}

const path=name=>join(out,name)
const json=async name=>JSON.parse(await readFile(path(name)))
const fileDigest=async name=>sha(await readFile(path(name)))
const entries=(frames,from,to)=>sha(JSON.stringify(frames.slice(from,to)))
const manifest=guided?'renders-walk.json':'renders-detour.json'
const clip=(id,j)=>id+'-'+String(j).padStart(3,'0')+'.mp4'
const plate=i=>'plate-'+String(i).padStart(4,'0')+'.png'
const chunkLimit=flags.chunks===undefined?Infinity:Number(flags.chunks)
assert(chunkLimit===Infinity||Number.isInteger(chunkLimit)&&chunkLimit>0)
if(!flags.resume)await mkdir(out)
const previous=flags.resume?await json(manifest):null
const errors=[]
const browser=await chromium.launch(software())
const shots=[],segments=[]
let setup,count
try {
  const page=await browser.newPage({offline:true,viewport:{width,height}})
  page.on('pageerror',e=>errors.push(String(e)))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,800))})
  await page.setContent('<style>body{margin:0}canvas{display:block;width:100vw;height:100vh}</style><canvas id="view"></canvas>')
  await page.addScriptTag({content:code})
  const {duration,marks,lead,arrival,gpu}=await page.evaluate(async guided=>{
    const study=window.study=await Lab.createStudy(guided)
    const gl=document.getElementById('view').getContext('webgl2')
    const dbg=gl.getExtension('WEBGL_debug_renderer_info')
    return {duration:study.duration,marks:study.marks,lead:study.lead,arrival:study.arrival,
      gpu:gl.getParameter(dbg?dbg.UNMASKED_RENDERER_WEBGL:gl.RENDERER)}
  },guided)
  assert.deepEqual(errors,[])
  checkRenderer(gpu)
  count=flags.limit?Number(flags.limit):Math.round(duration*fps)
  assert(Number.isInteger(count)&&count>=fps&&count<=Math.round(duration*fps))
  function motion(shot,i){
    assert(shot.valid,'Collision at '+i)
    assert.equal(shot.width,width)
    assert.equal(shot.height,height)
    assert(shot.samples>=4)
    assert(Math.abs(shot.time-i/fps)<1e-8,'Bad time at '+i)
    const phase=guided&&i<lead?'arrival':guided&&i>=arrival?'table':'explore'
    assert.equal(shot.phase,phase,'Unexpected phase at '+i)
    assert.equal(shot.free,!guided||phase!=='explore','Unexpected mode at '+i)
    const elapsed=guided?Math.max(0,i-lead+1)/fps:i/fps
    assert(Math.abs(shot.readerTime-elapsed)<1e-8,'Unexpected reader time at '+i)
  }
  setup={title,study:sha(code),script:sha(await readFile(script)),version:browser.version(),gpu,ff,width,height,fps,count,span,marks}
  const review=guided?[2,3.5,5,8.5,10,12,14,15.5,18,20.5,23]:[14,18.5,25,34,39.5,42.5,44,51.5,62,73]
  const plates=new Set([...marks.map(([t])=>Math.round(t*fps)),...review.map(t=>t*fps),count-1])
  // A completed part must have both encodes and a record of every pose.
  if(previous){
    assert.deepEqual(setup,previous.setup,'Incompatible source or render environment')
    for(const [j,segment] of previous.segments.entries()){
      const {from,to,files}=segment
      assert.equal(from,j*span)
      assert.equal(to,Math.min(count,from+span))
      assert.equal(files.length,renders.length)
      assert.equal(entries(previous.shots,from,to),segment.record,'Corrupted shot record for part '+j)
      for(const [i,file] of files.entries()){
        const {id,w,h}=renders[i]
        assert.equal(file.file,clip(id,j))
        assert.equal(await fileDigest(file.file),file.sha256,file.file)
        timeline(path(file.file),to-from,w,h)
      }
      segments.push(segment)
    }
    assert.equal(previous.shots.length,segments.at(-1)?.to||0)
    const prior=previous.shots.length
    for(const [i,shot] of previous.shots.entries()){
      motion(shot,i)
      const kind=i===prior-1?'png':null
      const repeat=await page.evaluate(([dt,k])=>window.study.advance(dt,k),[i?1/fps:0,kind])
      for(const key of ['pose','time','readerTime','phase','travel','contacts'])assert.deepEqual(repeat[key],shot[key],key+' at '+i)
      if(plates.has(i))assert.equal(await fileDigest(plate(i)),shot.sha256,plate(i))
      if(kind)assert.equal(sha(Buffer.from(repeat.pixels,'base64')),shot.sha256,'Overlap mismatch')
      shots.push(shot)
    }
    console.log(clock(),'Verified',prior,'previous frames')
  }else await saving(path(manifest),{setup,segments,shots})
  const last=Math.min(Math.ceil(count/span),segments.length+chunkLimit)
  while(segments.length<last) {
    const j=segments.length
    const from=j*span,to=Math.min(from+span,count)
    const disk=await statfs(out)
    assert(disk.bavail*disk.bsize>1024**3,'At least 1 GiB of working space required')
    const targets=renders.map(r=>{
      const name=clip(r.id,j)
      return {...r,path:path(name),temp:path(name+'.part-'+process.pid+'.mp4')}
    })
    const encoder=encode(targets,to-from)
    try {
      for(let i=from;i<to;i++){
        const {pixels,...shot}=await page.evaluate(dt=>window.study.advance(dt,'png'),i?1/fps:0)
        assert.deepEqual(errors,[])
        motion(shot,i)
        const png=Buffer.from(pixels,'base64')
        if(plates.has(i))await writeFile(path(plate(i)),png)
        await encoder.push(png)
        shots.push({...shot,sha256:sha(png),bytes:png.length})
        if(i%30===0)console.log(clock(),'Frame',i,'of',count,shot.pose.x.toFixed(3),shot.pose.z.toFixed(3))
      }
      const files=await encoder.finish()
      segments.push({from,to,files,record:entries(shots,from,to)})
      await saving(path(manifest),{setup,segments,shots})
      console.log(clock(),'Part',j+1,'saved through frame',to-1)
    }catch(error){encoder.stop();throw error}
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}

if(shots.length<count)console.log('Test stop after',shots.length,'frames. Resume with --resume and the same width and limit.')
else{
  const frames=shots.map(({ear,contacts},i)=>({time:i/fps,dt:i?1/fps:0,ear,close:false,contacts}))
  assert.equal(shots.length,count)
  const hits=frames.flatMap(f=>f.contacts)
  assert(hits.every(c=>c.owner==='reader'||(guided?c.reason==='guided':c.reason==='free'&&c.time>2.5)))
  if(!flags.limit&&guided){
    assert.equal(shots.at(-1).phase,'table')
    assert.equal(hits.filter(c=>c.reason==='guided').length,30)
    assert.equal(hits.filter(c=>c.reason==='gait').length,24)
    assert.equal(hits.filter(c=>c.reason==='tag').length,2)
  }else if(!flags.limit){
    const check=JSON.parse(command(process.execPath,['scripts/review/detour-check.mjs']))
    assert.deepEqual(check.marks,setup.marks)
    for(const [reason,number] of Object.entries(check.checks[0].contacts)){
      assert.equal(hits.filter(h=>h.reason===reason).length,number,reason)
    }
    const {intervals,metres}=check.checks[0]
    assert.equal(intervals,count)
    assert(Math.abs(metres-shots.reduce((d,f)=>d+f.travel,0))<.0001)
    await saving(path('inputs.json'),check)
  }
  const wave=path(stem+'.wav'),score=path(stem+'.events.json'),track=path('track.json')
  await saving(track,frames)
  const run=(prog,args)=>execFileSync(prog,args,{stdio:'inherit'})
  run(process.execPath,['scripts/sound/render.mjs',track,wave,String(count/fps)])
  const recorded=await json(stem+'.events.json')
  assert.equal(recorded.inputSha256,await fileDigest('track.json'))
  assert.equal(recorded.wavSha256,await fileDigest(stem+'.wav'))
  assert.equal(recorded.unheard.length,0)
  assert.equal(recorded.events.length,hits.length)
  assert(recorded.maxContactToFrameMs<=1000/fps+.001)
  for(const {id,w,h} of renders){
    const list=path(id+'.ffconcat')
    await writeFile(list,'ffconcat version 1.0\n'+segments.map((_,i)=>'file '+clip(id,i)+'\n').join(''))
    const target=id==='Player'?title:title+'-UHD'
    const temp=path(target+'.part-'+process.pid+'.mp4'),file=path(target+'.mp4')
    run('ffmpeg',['-nostdin','-n','-v','error','-xerror','-f','concat','-safe','0','-i',list,'-i',wave,
      '-map','0:v:0','-map','1:a:0','-c:v','copy','-video_track_timescale','60000',
      '-c:a','aac','-ar','48000','-b:a','256k','-movflags','+faststart',temp])
    const stats=timeline(temp,count,w,h)
    await rename(temp,file)
    const audit=id==='Player'?'verified.json':'verified-UHD.json'
    run(process.execPath,['scripts/sound/sync.mjs',score,wave,file,path(audit)])
    const proof=await json(audit)
    assert.equal(proof.videoFrames,count)
    assert.equal(proof.overOneFrame,0)
    console.log(clock(),target,stats,proof.sha256)
  }
}
