// Export only a complete study, with one source frame per output frame.
// node scripts/review/encode-guide.mjs folder movie.mp4 [output-height]
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {readFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'

const [folder,output,short]=process.argv.slice(2)
assert(output?.endsWith('.mp4'),'Expected render folder and new output.mp4')
const file=name=>resolve(folder,name)
const json=async name=>JSON.parse(await readFile(file(name)))
const digest=async name=>createHash('sha256').update(await readFile(file(name))).digest('hex')
const {mode,ext,shots,width,height,fps}=await json('renders-walk.json')
const track=await json('track.json')
const audio=await json('guide.events.json')
const h=short?Number(short):height
const w=2*Math.round(width*h/(2*height))
const count=track.length
assert(mode==='walk'&&['png','jpg'].includes(ext))
assert(Number.isInteger(h)&&h>0&&h<=height&&h%2===0&&w>0)
assert.equal(count,Object.keys(shots).length)
assert.equal(count,audio.frames)
assert.equal(audio.rate,48000)
assert.equal(Math.round(count/fps*audio.rate),audio.length)
assert.equal(await digest('track.json'),audio.inputSha256)
assert.equal(await digest('guide.wav'),audio.wavSha256)
assert.equal(audio.unheard.length,0)
assert(audio.maxContactToFrameMs<=1000/fps+.001)
let last
for(let i=0;i<count;i++){
  const name='frame'+String(i).padStart(5,'0')+'.'+ext
  const shot=shots[name],frame=track[i]
  assert(shot.valid&&shot.width===width&&shot.height===height,name)
  assert.equal(frame.time,i/fps,name)
  assert.deepEqual(frame.ear,shot.ear,name)
  assert.deepEqual(frame.contacts,shot.contacts,name)
  assert.equal(await digest(name),shot.sha256,name)
  last=shot.phase
}
assert.equal(last,'table','Missing end of walk')
const contacts=track.flatMap(f=>f.contacts)
assert.equal(contacts.filter(c=>c.reason==='gait').length,24)
assert.equal(contacts.filter(c=>c.reason==='tag').length,2)
console.log('Verified',count,'inputs at',width,height,fps)

const flags='flags=lanczos+accurate_rnd+full_chroma_int:in_range=pc:out_range=tv:out_color_matrix=bt709'
execFileSync('ffmpeg',[
  '-nostdin','-v','error','-xerror','-n','-framerate',String(fps),'-start_number','0',
  '-i',file('frame%05d.'+ext),'-i',file('guide.wav'),
  '-map','0:v:0','-map','1:a:0','-vf','scale='+w+':'+h+':'+flags+',format=yuv420p',
  '-c:v','libx264','-preset','slow','-crf',h>1080?'16':'15','-threads','3',
  '-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709',
  '-c:a','aac','-ar','48000','-b:a','256k','-movflags','+faststart',resolve(output)
],{stdio:'inherit'})
const {streams}=JSON.parse(execFileSync('ffprobe',[
  '-v','error','-show_streams','-of','json',resolve(output)
]))
const video=streams.find(s=>s.codec_type==='video')
assert.equal(+video.nb_frames,count)
assert.equal(video.width,w)
assert.equal(video.height,h)
assert.equal(video.avg_frame_rate,fps+'/1')
assert.equal(video.color_space,'bt709')
assert.equal(video.pix_fmt,'yuv420p')
console.log('Verified',count,'output frames at',w,h,fps)
