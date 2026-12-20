// An optional second Linux software driver for offline studies only. Select
// it explicitly and check the actual WebGL renderer when recording a study.
export function software(){
  const mesa=process.env.ALEX_MESA==='1'
  const args=['--disable-background-networking']
  if(mesa){
    const env={...process.env,LIBGL_ALWAYS_SOFTWARE:'1',EGL_PLATFORM:'surfaceless',LP_NUM_THREADS:'4'}
    args.push('--ozone-platform=headless','--use-gl=angle','--use-angle=gl-egl','--ignore-gpu-blocklist')
    return {headless:true,args,env}
  }
  args.push('--enable-unsafe-swiftshader')
  return {headless:true,args}
}

export function checkRenderer(name){
  const driver=process.env.ALEX_MESA==='1'?/llvmpipe/:/SwiftShader/
  if(!driver.test(name))throw new Error('Unexpected WebGL driver. Got '+name+' and expected '+driver.source)
}

export function driverName(){
  const gl=document.getElementById('view').getContext('webgl2')
  if(!gl)return null
  const d=gl.getExtension('WEBGL_debug_renderer_info')
  return gl.getParameter(d?d.UNMASKED_RENDERER_WEBGL:gl.RENDERER)
}
