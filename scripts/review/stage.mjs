// Test harness bundled separately. None of these observers ship with the hall.
import * as T from 'three'
import {createVisit, idle, portrait} from '../../apps/web/src/simulation'
import {readerPath} from '../../apps/web/src/gait'
import {clear} from '../../apps/web/src/navigation'
import {prepareDaylight} from '../../apps/web/src/daylight'
import {prepareSurfaces} from '../../apps/web/src/baked-surfaces'
import {createStage} from '../../apps/web/src/stage'

export async function createStudy(profile=false,square=false,controller) {
  const view=document.getElementById('view')
  const gl=view.getContext('webgl2',{antialias:true,powerPreference:'high-performance'})
  const tall=portrait(view.clientWidth,view.clientHeight)
  const sim=createVisit(tall)
  const {v}=sim
  let calls=0,triangles=0,programs=0
  const meshes=[]
  if(profile) {
    // Keep the hook exclusively in the analysis bundle. Count GPU submissions
    // on each Three mesh, including instances and non-indexed geometry.
    const after=T.Mesh.prototype.onAfterRender
    const use=gl.useProgram.bind(gl)
    const shaders=new Map()
    let program=0
    gl.useProgram=p=>{
      if(!shaders.has(p))shaders.set(p,shaders.size+1)
      program=shaders.get(p)
      use(p)
    }
    let counted=0
    T.Mesh.prototype.onAfterRender=function(...args) {
      const names=[]
      for(let o=this;o;o=o.parent)if(o.name)names.push(o.name)
      const id=this.id,instances=this.count??1,material=this.material.type
      meshes.push({id,name:names.reverse().join('/')||this.geometry.type,material,program,
        calls,instances,triangles:Math.round(triangles-counted)})
      counted=triangles
      return after.apply(this,args)
    }
    meshes.reset=()=>{counted=meshes.length=0}
  }
  for(const name of ['drawElementsInstanced','drawElements','drawArrays','drawArraysInstanced','createProgram']) {
    const real=gl[name].bind(gl)
    gl[name]=(...args)=>{
      if(name==='createProgram')programs++
      else {
        calls++
        if(args[0]===gl.TRIANGLES)triangles+=(name.includes('Arrays')?args[2]:args[1])*(name.endsWith('Instanced')?args.at(-1):1)/3
      }
      return real(...args)
    }
  }
  await Promise.all([prepareDaylight(),prepareSurfaces()])
  const lens=new T.PerspectiveCamera(54,1,.015,260)
  if(square) {
    // An expanded still for the intermediate aspect ratios. The shell
    // uses the same viewpoint, and changes only the camera intrinsics and yaw.
    v.pose.yaw=.0375
    lens.zoom=Math.tan((54+26*tall)*Math.PI/360)/Math.tan(42.5*Math.PI/180)
  }
  // The fixed-timestep study can request a larger canvas for supersampling.
  // The live application retains its 2.1 megapixel ceiling.
  const stage=createStage(view,lens,Math.max(2_100_000,view.clientWidth*view.clientHeight))
  const samples=gl.getParameter(gl.SAMPLES)
  const initial=structuredClone(v)
  function draw(kind='jpeg',quality=.95,dt=0) {
    calls=triangles=0
    meshes.reset?.()
    const ear=stage.render(v,dt,true)
    const pixels=view.toDataURL('image/'+kind,quality).split(',')[1]
    return {pixels,ear,samples,meshes:profile?meshes:undefined,valid:clear(v.pose,v.pose,readerPath(v.readerTime)),reader:readerPath(v.readerTime),pose:{...v.pose},phase:v.phase,readerTime:v.readerTime,
      time:v.time,width:gl.drawingBufferWidth,height:gl.drawingBufferHeight,calls,triangles:Math.round(triangles),programs}
  }
  function pose(values,kind,quality) {
    Object.assign(v,initial,values,{pose:{...initial.pose,...values.pose}})
    return draw(kind,quality)
  }
  function probe(values) {
    const shot=pose(values,'png')
    const lens=new T.PerspectiveCamera(54+26*tall,view.clientWidth/view.clientHeight,.047,260)
    const p=shot.pose
    lens.position.set(p.x,1.6,p.z)
    lens.rotation.set(p.pitch,-p.yaw,0,'YXZ')
    lens.updateMatrixWorld()
    function pick(x,y,z) {
      const pt=new T.Vector3(x,y,z).project(lens)
      const u=(1+pt.x)*view.clientWidth*.5, w=(1-pt.y)*view.clientHeight*.5
      const visible=Math.abs(pt.x)<1&&Math.abs(pt.y)<1&&Math.abs(pt.z)<1
      let hint=null
      const hit=visible?stage.pick(u,w,key=>{hint=key}):null
      return {u,w,visible,hit,hint}
    }
    return {...shot,reachable:stage.reach(),valid:clear(p,p,shot.reader),
      first:pick(4.54,1.4765,-13.96675),second:pick(4.54,1.4765,-14.13475),
      wrong:pick(4.50,1.49,-13.64),dial:pick(0,.95,-19.15)}
  }
  // Optional studies get the same visitor controls and physical floor.
  // With no controller the in-game guide takes its usual steps.
  const walk=controller?.(sim,tall)
  function advance(dt,kind='jpeg') {
    const {travel,contacts}=walk?walk.advance(dt):sim.advance(dt,idle,tall)
    // When verifying a recovered sequence the simulation still advances
    // through every pose. No raster work is needed before the overlap frame.
    if(!kind)return {pose:{...v.pose},time:v.time,readerTime:v.readerTime,phase:v.phase,travel,contacts}
    const shot=draw(kind,.976,dt)
    return {...shot,travel,contacts,free:v.mode==='free',valid:clear(v.pose,v.pose,shot.reader)}
  }
  return {pose,probe,advance,duration:walk?.duration,join:()=>sim.join(tall)}
}
