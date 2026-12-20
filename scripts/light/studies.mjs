// Fixed-camera studies and a fixed-timestep film using the live guide, reader,
// collision solver and audio graph. Do not interpret this as product fps.
import {build} from 'vite'
import {chromium} from 'playwright'
import {mkdir,writeFile,readFile,rename} from 'node:fs/promises'
import {resolve,join} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'

const out=resolve(process.argv[2]||'test-results/studies')
const mode=process.argv[3]||'all'
const width=Number(process.argv[4]||1920), height=Number(process.argv[5]||1080)
const fps=Number(process.argv[6]||30)
const lossless=process.argv.includes('--png')
const resume=process.argv.includes('--resume')
const movie=mode==='walk',plates=mode==='posters'
assert(['posters','all','wide','tall','panorama','square','checks','gallery','profile','rays','walk'].includes(mode))
assert(movie||!resume&&!lossless,'--png and --resume require the walk study')
if(movie)assert(Number.isInteger(fps)&&fps>0)
await mkdir(out,{recursive:true})
const result=await build({configFile:false,publicDir:false,logLevel:'error',build:{write:false,
  lib:{entry:'scripts/review/stage.mjs',formats:['iife'],name:'Lab'}}})
const code=(Array.isArray(result)?result[0]:result).output.find(o=>o.type==='chunk'&&o.isEntry).code
const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
const manifest=join(out,'renders-'+mode+'.json')
const ext=lossless?'png':'jpg'
const index={mode,fps:movie?fps:null,study:sha(code),...(movie?{width,height,ext}:{})}
const shots={},frames=[]
if(resume){
  const {shots:recorded,...identity}=JSON.parse(await readFile(manifest,'utf8'))
  assert.deepEqual(index,identity,'Cannot mix different dimensions, frame rates, formats or study bundles')
  Object.assign(shots,recorded)
}
const prior=Object.keys(shots).length
async function checkpoint(){
  await writeFile(manifest+'.tmp',JSON.stringify({...index,shots},null,2))
  await rename(manifest+'.tmp',manifest)
}
const browser=await chromium.launch({headless:true,args:['--disable-background-networking','--enable-unsafe-swiftshader']})
let deferred
try {
for(const [key,w,h] of [['wide',1152,720],['tall',460,920],['square',960,960],['panorama',1560,624],['checks',640,400],['gallery',width,height],['profile',640,400],['rays',800,500],['walk',width,height]]) {
  if(plates?!['wide','tall','square','panorama'].includes(key):mode!==key&&(mode!=='all'||key==='walk'||key==='gallery'||key==='profile'))continue
  const page=await browser.newPage({offline:true,viewport:{width:w,height:h}})
  const errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,800))})
  await page.setContent('<style>body{margin:0}canvas{display:block;width:100vw;height:100vh}</style><canvas id="view"></canvas>')
  await page.addScriptTag({content:code})
  await page.evaluate(async options=>{window.study=await Lab.createStudy(...options)},[mode==='profile',key==='square'])
  async function save(name,shot,ext) {
    const {pixels,...info}=shot
    assert.deepEqual(errors,[])
    const data=Buffer.from(pixels,'base64')
    const file=name+'.'+ext
    await writeFile(join(out,file),data)
    shots[file]={...info,bytes:data.length,sha256:sha(data)}
    if(!movie)console.log(file,data.length,info.calls,info.triangles)
    return info
  }
  async function still(name,values={},ext='jpg',quality=.96){
    const shot=await page.evaluate(args=>window.study.pose(...args),[values,ext==='jpg'?'jpeg':ext,quality])
    return save(name,shot,ext)
  }
  const at=(x,z,yaw,pitch,readerTime=20)=>({pose:{x,z,yaw,pitch},phase:'explore',time:readerTime,readerTime})
  if(key==='walk'){
    const synopsis=join(out,'track.json')
    const leading=Math.round(fps*.7), tail=Math.round(fps*1.6)
    let stop=Infinity
    for(let i=0; i<stop; i++){
      if(i===leading)await page.evaluate(()=>window.study.join())
      const name='frame'+String(i).padStart(5,'0'), file=name+'.'+ext
      // Replay every recorded step. Require the last saved pose to produce
      // exactly the same pixels before extending a recovered sequence.
      const kind=i<prior-1?null:lossless?'png':'jpeg'
      const shot=await page.evaluate(([dt,kind])=>window.study.advance(dt,kind),[i?1/fps:0,kind])
      let info
      if(i<prior){
        info=shots[file]
        assert.equal(sha(await readFile(join(out,file))),info.sha256,file)
        for(const k of ['pose','phase','time','readerTime','travel','contacts'])
          assert.deepEqual(shot[k],info[k],file+' '+k)
        if(kind)assert.equal(sha(Buffer.from(shot.pixels,'base64')),info.sha256,'Overlap frame mismatch')
      }else info=await save(name,shot,ext)
      assert(info.valid,'Collision at frame '+i)
      assert.equal(info.width,w);assert.equal(info.height,h)
      assert(i<fps*35,'Guided walk did not finish')
      frames.push({time:i/fps,dt:i?1/fps:0,ear:info.ear,close:false,contacts:info.contacts})
      if(i%fps===0) {
        console.log(i+'/'+fps,info.phase,info.pose.x.toFixed(2),info.pose.z.toFixed(2),info.readerTime.toFixed(2))
        if(i>=prior){
          await checkpoint()
          await writeFile(synopsis,JSON.stringify(frames))
        }
      }
      if(info.phase==='table'&&!Number.isFinite(stop))stop=i+tail
    }
    assert.equal(Object.keys(shots).length,frames.length)
    const footfalls=frames.flatMap(f=>f.contacts)
    assert.equal(footfalls.filter(c=>c.reason==='gait').length,24)
    assert.equal(footfalls.filter(c=>c.reason==='tag').length,2)
    await writeFile(synopsis,JSON.stringify(frames))
    deferred=()=>execFileSync(process.execPath,['scripts/sound/render.mjs',synopsis,join(out,'guide.wav'),String(frames.length/fps)],{stdio:'inherit'})
  } else if(key==='rays') {
    const cases={
      beside:at(3.95,-12.9,.49,-.10),occluded:at(3.3,-14,Math.PI/2,-.09),
      during:at(3.95,-12.9,.49,-.10,13.48),south:at(3.9,-15.1,2.57,-.11),
      distant:at(1,-11,.874,-.03),front:at(0,-18,0,-.47),rear:at(0,-20.31,Math.PI,-.49),
      side:at(-1.37,-19.15,Math.PI/2,-.45),farBronze:at(0,-16,0,-.19),
    }
    for(const [label,s] of Object.entries(cases)){
      const r=await page.evaluate(p=>window.study.probe(p),s)
      await save(label,r,'png')
      assert(r.valid,'Occupied ray origin at '+label)
      console.log(label,r.reachable,r.first.hit,r.second.hit,r.wrong.hit,r.dial.hit,r.valid)
    }
    const pick=k=>shots[k+'.png']
    for(const k of ['beside','south']) {
      const p=pick(k)
      assert.equal(p.reachable,'tag',k)
      assert.equal(p.first.hit||p.second.hit,'tag',k)
      assert.equal(p.wrong.hit,null,k)
    }
    for(const k of ['distant','occluded','farBronze']){
      const p=pick(k)
      assert.equal(p.reachable,null,k)
      assert.equal(p.first.hit||p.second.hit||p.dial.hit,null,k)
    }
    // A fingertip can leave the adjacent label exposed. The real hit on
    // that slip may still offer the accessible action.
    const touching=pick('during')
    assert.equal(pick('farBronze').dial.hint,'table','Visible bronze beyond reach needs an approach hint')
    assert.equal(pick('occluded').first.hint,null,'No hint through a person')
    assert.equal(touching.second.hit,null,'Finger should screen the second slip')
    assert.equal(touching.reachable,touching.first.hit,'Only the exposed centre can give access')
    for(const k of ['side','front','rear'])assert.equal(pick(k).dial.hit,'table',k)
  } else if(key==='checks'){
    for(const bounce of [true,false])await still(bounce?'lit':'unlit',{...at(0,-3.25,-.51,-.259,5),bounce},'png')
    for(const yaw of [0,Math.PI])for(const side of [-1,1]){
      await still((yaw?'back':'face')+(side===1?'B':'A'),at(0,-1.6+side*.000005,yaw,-.07,4),'png')
    }
    for(const threshold of [13,9,6])for(const side of [-1,1]){
      await still('detail'+threshold+(side===1?'B':'A'),at(0,-19.15+threshold-side*.000005,0,-.13,14),'png')
    }
  } else if(key==='gallery'||key==='profile'){
    for(const [label,state] of Object.entries({
      doorway:{},portico:at(-2.8,-4.42,-1.74,-.06,7.6),debate:at(-1.4,-4.7,-.67,-.25,8.7),
      harbour:at(-4.2,-4.41,-1.42,-.12),archive:at(1.6,-9.36,.4,-.14,13.48),
      scribe:at(1.57,-9.52,2.05,-.3),choice:at(1.15,-12.04,1.01,-.14,14.8),
      stopped:at(3.44,-12.65,.59,-.12),reverse:at(-.23,-21.05,Math.PI,-.18),
      canopy:at(1.48,-16.7,-.69,.79),garden:at(-.05,-25.94,-.2,-.19),
      entrance:at(.32,-7.99,-3.1,.15),threshold:at(.11,.55,Math.PI,-.12),
      bronze:at(-1.31,-18.56,1.16,-.43),noon:{phase:'measure',mm:31.582344612},
      comparison:{phase:'compare',mm:31.582344612,trial:5040,reduced:true},
    }))await still(label,state)
  } else {
    if(plates) {
      const versions=await page.evaluate(()=>{
        const {pixels,...info}=window.study.pose({},'png',1)
        const all={png:pixels}
        for(const q of [45,50,55,60,65,70,75,80])all[q]=document.getElementById('view').toDataURL('image/webp',q/100).split(',')[1]
        return {info,all}
      })
      for(const [q,pixels] of Object.entries(versions.all)) {
        await save(key+'-'+q,{...versions.info,pixels},q==='png'?'png':'webp')
      }
    } else {
      await still(key)
      await still('arrival-'+key,{},'webp',key==='square'?.55:key==='panorama'?.60:.50)
    }
  }
  await page.close()
}
}finally{
  await browser.close()
  await checkpoint()
}
if(deferred)deferred()
