// Controlled study of the production renderer. Use manual.mjs for adaptive motion.
import {build} from 'vite'
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import {software} from './software.mjs'
const [out,...keys]=process.argv.slice(2)
const {W=960,H=600,EXTRA='{"jaw":[-2.39,-7.49,-2.48,-0.34,8.776],"hot":[1.53,-17.09,-0.672,-0.46,15,true],"west":[-1.77,-20.07,2.042,-0.49,11,true],"shaded":[1.53,-17.09,-0.672,-0.46,15,false],"floor":[0,1,0,-0.75,0],"match":[0,-4.463092,-0.63,-0.19,10.996],"near":[-2.75,-5.45,-0.27,-0.34,4.55],"profile":[-2.712,-4.42,-0.291,-0.177,18.616],"other":[-1.6,-7.98,-2.35,-0.19,17],"dock":[-4.21,-12,-1.42,-0.1,9.2],"tip":[-3.9,-21.5,-1.43,-0.03,9],"westEnd":[-3.91,-1.4,-1.16,0.01,4],"sense":[-3.47,-10.14,-1.42,0.04,3]}',PNG}=process.env
mkdirSync(out,{recursive:true})
const result=await build({configFile:false,publicDir:false,logLevel:'error',build:{write:false,lib:{entry:'scripts/review/stage.mjs',formats:['iife'],name:'Lab'}}})
const code=(Array.isArray(result)?result[0]:result).output.find(o=>o.type==='chunk'&&o.isEntry).code
const at=(x,z,yaw,pitch,t=20,bounce=true)=>({pose:{x,z,yaw,pitch},phase:'explore',time:t,readerTime:t,bounce})
const poses={
 door:{},cross:at(0,-2.7,.1,-.14,3.9),pan:at(0,-3.25,-.51,-.259,5),
 desk:at(-1.4,-4.7,-.67,-.25,8.7),close:at(-2.95,-5.45,-.37,-.36,4.3),pupil:at(-2.5,-7.76,2.71,-.16,3.3),reverse:at(-3.22,-7.73,-2.99,-.33,7.3),
 sea:at(-4.2,-4.41,-1.42,-.12),port:at(-2.8,-4.42,-1.74,-.06,7.6),scribe:at(1.57,-9.52,2.05,-.3),
 shelf:at(3.44,-12.65,.59,-.12),archive:at(1.6,-9.36,.4,-.14,13.48),woman:at(1.15,-12.04,1.01,-.14,14.8),
 front:at(.91,-6.65,-3.05,-.16,3.65),hair:at(0,-2.4,.54,-.19,2.7),face:at(1.77,-6.5,-2.52,-.08,4.1),
 bronze:at(-1.31,-18.56,1.16,-.43),instrument:at(2,-17,-.763,-.469),base:at(1.6,-19.15,-1.57,-.55),garden:at(-.05,-25.94,-.2,-.19),
 turn:at(-.23,-21.05,Math.PI,-.18),entrance:at(.32,-7.99,-3.1,.15),noon:{phase:'measure',mm:31.582344612},...JSON.parse(EXTRA.replaceAll('-.', '-0.'))}
process.env.ALEX_MESA??='1'
const b=await chromium.launch(software())
try{
const p=await b.newPage({offline:true,viewport:{width:+W,height:+H}})
const errors=[];p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,1200))});p.on('pageerror',e=>errors.push(String(e)))
await p.setContent('<style>body{margin:0}canvas{display:block;width:100vw;height:100vh}</style><canvas id="view"></canvas>')
await p.addScriptTag({content:code})
await p.evaluate(async()=>{window.study=await Lab.createStudy(false,false)})
let info={}
for(const k of keys.length?keys:Object.keys(poses)){
 let pose=poses[k];if(!pose)throw Error(k);if(Array.isArray(pose))pose=at(...pose)
 const {pixels,...data}=await p.evaluate(([v,fmt])=>window.study.pose(v,fmt,.95),[pose,PNG?'png':'jpeg'])
 if(errors.length)throw Error(errors.join('\n'))
 writeFileSync(out+'/'+k+(PNG?'.png':'.jpg'),Buffer.from(pixels,'base64'))
 console.log(k,data.valid,data.triangles,data.calls)
 info[k]={...data,operator:'AgX',exposure:1.24}
}
writeFileSync(out+'/shots.json',JSON.stringify(info,null,2))
}finally{await b.close()}
