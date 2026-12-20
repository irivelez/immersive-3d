// Sample the running shader's one-dimensional inlay coverage independently
// from texture and exposure. A test strip crosses one screen pixel in 64
// equal offsets. Measure how much bronze disappears and returns each cycle.
import {chromium} from 'playwright'
import {readFile,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const code=await readFile('apps/web/src/daylight.ts','utf8')
const source=code.match(/const floorBands=\x60([^\x60]+)\x60/)[1]
const results={method:'Frontal coverage of the 17 mm and 6 mm inlays. Stepped sideways from 0 to 63/64 px. Linear greyscale mask at 8-bit precision. Excludes exposure, surface colour and perspective skew.',
  shader:createHash('sha256').update(source).digest('hex'),samples:[]}
const browser=await chromium.launch({headless:true,args:['--disable-background-networking','--enable-unsafe-swiftshader']})
try {
  const page=await browser.newPage({offline:true,serviceWorkers:'block'})
  for(const aa of [false,true]) {
    const profile=await page.evaluate(({source,aa})=>{
      const canvas=document.createElement('canvas')
      const width=canvas.width=96, height=canvas.height=256
      const gl=canvas.getContext('webgl2',{antialias:aa})
      const create=(type,s)=>{
        const shader=gl.createShader(type)
        gl.shaderSource(shader,'#version 300 es\nprecision highp float;\n'+s)
        gl.compileShader(shader)
        if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
        return shader
      }
      function raster(analytic){
        const program=gl.createProgram()
        gl.attachShader(program,create(gl.VERTEX_SHADER,`
          uniform float ppm;
          out vec3 vCourt;
          void main(){
            int id=gl_InstanceID%64;
            float shift=float(id)/64.;
            float offset=gl_InstanceID>=64?.04:0.;
            float size=gl_InstanceID>=64?.006:.017;
            vec2 uv=vec2(gl_VertexID%2,gl_VertexID/2);
            float x=${analytic?'uv.x*96.':'31.+shift+(offset+(uv.x-.5)*size)*ppm'};
            float y=4.*(float(id)+uv.y);
            vCourt=vec3(1.85+(x-31.-shift)/ppm,0.,0.);
            gl_Position=vec4(2.*vec2(x,y)/vec2(96.,256.)-1.,0.,1.);
          }`))
        gl.attachShader(program,create(gl.FRAGMENT_SHADER,`
          in vec3 vCourt;
          out vec4 outColor;
          void main(){
            vec4 diffuseColor=vec4(1.);
            ${analytic?source:'float bronze=1.;'}
            outColor=vec4(vec3(bronze),1.);
          }`))
        gl.linkProgram(program)
        if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
        const density=gl.getUniformLocation(program,'ppm')
        return ppm=>{
          gl.useProgram(program)
          gl.uniform1f(density,ppm)
          gl.clear(gl.COLOR_BUFFER_BIT)
          gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,analytic?64:128)
          const pixels=new Uint8Array(width*height*4)
          gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
          if(gl.getError()!==0)throw Error('WebGL diagnostic failed')
          const coverage=Array.from({length:64},(_,i)=>{
            let sum=0
            for(let x=0;x<width;x++)sum+=pixels[4*((4*i+2)*width+x)]
            return sum/255
          })
          const target=ppm*.023
          return {expectedPx:target,rangePx:Math.max(...coverage)-Math.min(...coverage),
            absent:coverage.filter(v=>!v).length,
            rmsPx:Math.sqrt(coverage.reduce((s,v)=>s+(v-target)**2,0)/coverage.length),coverage}
        }
      }
      const mesh=raster(false), filtered=raster(true)
      return {requestedAA:aa,samples:gl.getParameter(gl.SAMPLES),rows:[11,20,40,75,120,300,600].map(ppm=>({ppm,mesh:mesh(ppm),filtered:filtered(ppm)}))}
    },{source,aa})
    results.samples.push(profile)
  }
}finally{
  await browser.close()
}
await writeFile(process.argv[2],JSON.stringify(results,null,2)+'\n')
for(const a of results.samples){
  for(const r of a.rows) {
    console.log(a.samples,r.ppm,r.mesh.rmsPx.toFixed(5),r.filtered.rmsPx.toFixed(5))
    assert(!r.filtered.absent&&r.filtered.rmsPx<.015,'Filtered mask lost or gained coverage')
  }
}
