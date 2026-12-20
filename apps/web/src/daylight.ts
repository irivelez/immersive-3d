import { threshold } from './room-floor'
import * as T from 'three'
import { sunlightDepth } from './sun-data'
import { createIrradiance } from './irradiance'

// The atlas holds transverse light-space depth. A decoder failure selects a
// conspicuous, fully navigable unshadowed fallback without a network retry.
let depth: Uint8Array<ArrayBuffer> | undefined
// Inverse of the lossless scan in scripts/light/sun.mjs. Each mask byte
// spans eight rows. The exception cursor advances only when a bit is set.
function restoreDepth(packed:Uint8Array){
  const width=1280, height=544
  const bytes=new Uint8Array(width*height)
  let cursor=bytes.length/8
  for(let y=0,i=0;y<height;y++){
    let left=255,corner=255
    const mask=(y>>3)*width,bit=128>>(y&7)
    for(let x=0;x<width;x++,i++){
      const above:number=y?bytes[i-width]!:255
      const predicted=above===corner?left:above
      if(packed[mask+x]!&bit){
        const delta=packed[cursor++]!
        // Zero selects the other side of an edge or the upper right
        // neighbour when the primary prediction already followed the left.
        if(delta) bytes[i]=predicted+delta
        else if(predicted!==left) bytes[i]=left
        else bytes[i]=y&&x+1<width?bytes[i-width+1]!:255
      } else bytes[i]=predicted
      left=bytes[i]!
      corner=above
    }
  }
  if(cursor!==packed.length)throw Error('Incomplete solar map')
  // Pack the four corners of each filter cell once. A duplicate row
  // and column also reproduce clamp-to-edge for q in [-1,0). WebGL 2
  // can then retrieve all four comparisons with a single point lookup.
  const corners=new Uint8Array(4*(width+1)*(height+1))
  for(let y=0,i=0;y<=height;y++){
    const top=Math.max(0,y-1)*width, bottom=Math.min(height-1,y)*width
    for(let x=0;x<=width;x++){
      const a=Math.max(0,x-1), b=Math.min(width-1,x)
      corners[i++]=bytes[top+a]!
      corners[i++]=bytes[top+b]!
      corners[i++]=bytes[bottom+a]!
      corners[i++]=bytes[bottom+b]!
    }
  }
  return corners
}
export async function prepareDaylight(){
  try{
    const binary=atob(sunlightDepth),raw=new Uint8Array(binary.length)
    for(let i=0;i<binary.length;i++)raw[i]=binary.charCodeAt(i)
    const stream=new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate'))
    depth=restoreDepth(new Uint8Array(await new Response(stream).arrayBuffer()))
  }catch{ console.warn('Static sunlight unavailable') }
}

// Exposure at the two ends of each dust mote’s short drift. The light
// atlas has 32 texels per metre and spans twelve metres in depth.
export function beam(x:number,y:number,z:number) {
  const i=Math.floor((y+.75*x+4)*32)*1281+Math.floor((z-.6*x+32)*32)
  return (depth?.[4*i+3]??255)>(x+5.944)*21.25?1:0
}

const header=(floor:boolean)=>`
varying vec3 vCourt;
uniform highp sampler3D uExchange;
uniform sampler2D uSolar;
${floor?'uniform vec3 quayWind; uniform sampler2D uThreshold;':''}

uniform float uIndirect;
// Both the receiver height and the lateral offset matter under a low arcade.
// Compare before averaging to avoid detached shadows across depth breaks.
float illuminated(vec3 p){
 vec2 uv=vec2((p.z-.6*p.x+32.)/40.,(p.y+.75*p.x+4.)/17.);
 float x=(p.x+6.-.056)/12.;
 vec2 q=uv*vec2(1280.,544.)-.5;
 vec2 f=fract(q);
 vec4 b=texture2D(uSolar,(floor(q)+1.5)/vec2(1281.,545.));
 vec4 a=smoothstep(vec4(x-.002),vec4(x+.002),b);
 float sun=mix(mix(a.x,a.y,f.x),mix(a.z,a.w,f.x),f.y);
 ${floor?`
 vec2 leaf=step(min(b.xy,b.zw),vec2(.036))*step(vec2(.999),max(b.xy,b.zw));
 vec2 edge=(a.zw-a.xy)*leaf;
 float wind=smoothstep(-1.97,-1.5,p.x)*(uv.x>.51?quayWind.y:quayWind.z);
 sun-=.8*wind*f.y*(1.-f.y)*mix(edge.x,edge.y,f.x);`:''}
 return sun;
}
`
// Project the live joints onto the ground along the room sun. The widths
// describe cloth, upper arms, wrists, sandal soles and the carried roll.
// Grounding at the actual moving feet avoids a detached root-centred blob.
const movingShadow=`
uniform vec2 uCaster[19];
uniform vec4 uHem[8];
float linkShadow(vec2 p,vec2 a,vec2 b,float r0,float r1){
 vec2 axis=b-a;
 float t=clamp(dot(p-a,axis)/max(.00001,dot(axis,axis)),0.,1.);
 return length(p-a-t*axis)-mix(r0,r1,t);
}
float readerShadow(vec2 p){
 vec2 offset=p-uCaster[0];
 if (dot(offset,offset)>4.) return 1.;
 // Projected support planes meet at the moving folds. A low-angle sun
 // makes the width of the garment depend on both stride and orientation.
 float cloth=-10.;
 for(int k=0;k<8;k++){
   vec4 h=uHem[k];
   float t=dot(p,h.xy);
   cloth=max(cloth,max(h.z-t,t-h.w)+.008);
 }
 cloth=min(cloth,linkShadow(p,uCaster[1],uCaster[2],.181,.13));
 cloth=min(cloth,linkShadow(p,uCaster[2],uCaster[3],.119,.145));
 cloth=min(cloth,linkShadow(p,uCaster[3],uCaster[17],.144,.088));
 cloth=min(cloth,linkShadow(p,uCaster[17],uCaster[4],.088,.115));
 float sole=10.;
 float arm=10.;
 for(int i=5;i<=10;i+=5){
   sole=min(sole,linkShadow(p,uCaster[i],uCaster[i+1],.041,.047));
   sole=min(sole,linkShadow(p,uCaster[i],uCaster[i]+vec2(.17,.102),.041,.052));
   arm=min(arm,linkShadow(p,uCaster[i+2],uCaster[i+3],.057,.042));
   arm=min(arm,linkShadow(p,uCaster[i+3],uCaster[i+4],.041,.029));
 }
 arm=min(arm,linkShadow(p,uCaster[14],uCaster[18],.032,.016));
 arm=min(arm,linkShadow(p,uCaster[15],uCaster[16],.026,.026));
 return min(min(smoothstep(-.015,.015,sole),smoothstep(-.032,.032,cloth)),smoothstep(-.032,.032,arm));
}
`
function casterPoints(root:T.Object3D) {
  const {leftSandal,rightSandal,leftWrist,rightWrist,leftElbow,rightElbow,neck}=root.userData.shadowJoints
  const points=Array.from({length:19},()=>new T.Vector2())
  const skirt=root.getObjectByName('Lapis hem') as T.Mesh
  const hem=Array.from({length:8},(_,i)=>{
    const a=Math.atan(.6)+i*Math.PI/8
    return new T.Vector4(Math.cos(a),Math.sin(a),0,0)
  })
  const p=new T.Vector3()
  function drape(){
    skirt.updateWorldMatrix(true,false)
    const pos=skirt.geometry.getAttribute('position')
    for(const h of hem) {h.z=Infinity;h.w=-Infinity}
    // Read a sparse sample of the existing cloth simulation. No shadow
    // render target, duplicate figures or per-frame geometry allocations.
    for(let i=0;i<pos.count;i+=3){
      if(pos.getY(i)>.47)continue
      p.fromBufferAttribute(pos,i).applyMatrix4(skirt.matrixWorld)
      const x=p.x+p.y/.75,z=p.z+p.y*.8
      for(const h of hem) {
        const v=h.x*x+h.y*z
        h.z=Math.min(h.z,v)
        h.w=Math.max(h.w,v)
      }
    }
  }
  const joints=points.map(()=>new T.Vector3())
  function put(id:number,joint:T.Object3D,x=0,y=0,z=0) {
    p.set(x,y,z).applyMatrix4(joint.matrixWorld)
    joints[id]!.copy(p)
    points[id]!.set(p.x+p.y/.75,p.z+p.y*.8)
  }
  function side(i:number,sandal:T.Object3D,elbow:T.Object3D,wrist:T.Object3D) {
    sandal.updateWorldMatrix(true,false)
    wrist.updateWorldMatrix(true,false)
    put(i,sandal,0,-.068,.03)
    put(i+1,sandal,0,-.068,-.142)
    put(i+2,elbow.parent!)
    put(i+3,elbow)
    put(i+4,wrist,0,i===10?-.068:-.123)
  }
  function project(){
    neck.updateWorldMatrix(true,false)
    put(0,root,0,.825)
    drape()
    put(1,root,0,.386,.026)
    put(2,neck.parent!,0,.95,.009)
    put(3,neck,0,-.157,-.009)
    put(4,neck,0,.141,.005)
    put(17,neck,0,-.008,.019)
    side(5,leftSandal,leftElbow,leftWrist)
    side(10,rightSandal,rightElbow,rightWrist)
    put(18,rightWrist,-.007,-.157,-.027)
    put(15,leftWrist,.03,-.026,-.137)
    put(16,leftWrist,.03,-.156,.137)
  }
  return {points,hem,joints,project}
}
// The border is a painted band. Filter its edges in world space, then
// sample the entry mosaic on the same receiver as the mortar and shadows.
const floorBands=`
  float foot=max(.001,fwidth(vCourt.x));
  float stripe=abs(abs(vCourt.x)-1.85);
  vec2 delta=vec2(vCourt.x,vCourt.z+.60);
  float edge=max(abs(delta.x),abs(delta.y));
  float line=1.-smoothstep(.012,.028+foot,stripe+.5*foot);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.235,.053,.026)*(.70+diffuseColor.r),line);
  vec3 pebbles=texture2D(uThreshold,delta/2.5+.5).rgb;
  float inset=1.-smoothstep(1.237,1.249+fwidth(edge),edge);
  diffuseColor.rgb=mix(diffuseColor.rgb,pebbles*(.72+diffuseColor.r*.84),inset);
`
const floorFinish=`
 // Broad abrasion softens the reflected opening. A mottled red wash
 // partly worn through to lime catches less light on the pebble field.
 vec3 eye=normalize(cameraPosition-vCourt);
 float finish=diffuseColor.r;
 float polish=(.30+smoothstep(.14,.55,finish)*.56)*(1.-.54*inset);
 vec3 R=reflect(-eye,vec3(0.,1.,0.));
 vec2 hit=vCourt.zy+R.zy*max(0.,(4.42+vCourt.x)/max(.05,-R.x));
 float col=abs(mod(hit.x+4.6,4.)-2.);
 float outside=smoothstep(.05,1.48,col)*smoothstep(.2,1.3,hit.y)*(1.-smoothstep(5.,7.7,hit.y));
 // The screen is visible only through the western arcade. The short
 // vestibule casts no ghost columns in the polished entrance pavement.
 outside*=smoothstep(-28.2,-27.1,hit.x)*(1.-smoothstep(-2.8,-1.63,hit.x));
 outside*=1.-smoothstep(-2.1,-1.65,vCourt.z);

 float fres=.035+.965*pow(1.-clamp(eye.y,0.,1.),5.);
 vec2 endHit=vCourt.xy+R.xy*max(0.,(28.+vCourt.z)/max(.05,-R.z));
 float endLight=smoothstep(.73,.98,-R.z)*(1.-smoothstep(3.1,5.8,abs(endHit.x)));
 endLight*=smoothstep(.5,1.3,endHit.y)*(1.-smoothstep(5.9,8.,endHit.y));
 float amount=max(outside*smoothstep(.12,.43,-R.x),endLight*.41)*polish*fres;
 outgoingLight+=vec3(.67,.77,.84)*amount*.48;
 float glint=max(0.,dot(R,normalize(vec3(-1.,.75,-.6))));
 outgoingLight+=vec3(.093,.072,.047)*sunlit*polish*pow(glint,12.);
`

// Most of the suspended light comes in through the western arcade.
// Forward scattering grows into the sun. Use the direction from the
// eye, including the outside of a wide lens, and stop at the surface.
const airPath=`
 vec3 ray=vCourt-cameraPosition;
 float pathM=length(ray);
 float toward=max(0.,dot(ray,normalize(vec3(-1.,.75,-.6)))/max(.001,pathM));
 float phase=toward*toward;
 phase*=phase;
 float dust=pathM*(.0025+.000178*pathM);
 float beam=phase*(.004+.0026/(1.019-toward))*min(pathM,6.);
 float flare=beam*(.36+.27*sunlit+.58*skyView);
 float veil=dust+flare;
 vec3 airLight=vec3(.947,.886,.836)+phase*vec3(.107,.007,-.104);
 gl_FragColor.rgb=mix(gl_FragColor.rgb,airLight,veil/(veil+1.));
`

// A single shared sun, low frequency diffuse field and explicit sky term.
// The controlled measurement device has its own model light.
export function daylight(scene:T.Scene,reader:T.Object3D) {
  return roomLight(scene).finish(reader)
}

// The room can link its programs while the rest of the hall is built.
// Keep one set of uniforms. Fill in the moving casters before first use.
export function roomLight(scene:T.Scene) {
  const shadow=new T.DataTexture(depth??new Uint8Array(4).fill(255),depth?1281:1,depth?545:1,T.RGBAFormat)
  shadow.needsUpdate=true
  const wind={value:scene.userData.quayWind}
  const u={uSolar:{value:shadow},uExchange:{value:createIrradiance()},uIndirect:{value:1},
    uCaster:{value:[] as T.Vector2[]},uHem:{value:[] as T.Vector4[]},uJoints:{value:[] as T.Vector3[]}}
  const seen=new Set<T.Material>()
  function light(o:T.Object3D) {
    if(!(o instanceof T.Mesh))return
    const m=o.material as T.Material
    if(!m||m.transparent||seen.has(m))return
    const floor=o.name==='Red signinum'
    const masonry=o.name==='Arcade • blocks'
    if(m instanceof T.MeshBasicMaterial&&m.envMap&&o.name!=='Bronze oculus'){
      // The rail catches the same direct sun as the floor at the door.
      // Bound the narrow lobe by the footprint of a display sample.
      seen.add(m)
      m.onBeforeCompile=sh=>{
        sh.uniforms.uSolar=u.uSolar
        const metal='varying vec3 vBronze;\n'
        sh.vertexShader=metal+'varying vec3 vCourt;\n'+sh.vertexShader.replace('#include <worldpos_vertex>',`
        #include <worldpos_vertex>
        vCourt=worldPosition.xyz;
        vBronze=transformedNormal*mat3(viewMatrix);`)
        sh.fragmentShader=metal+header(false)+sh.fragmentShader.replace('#include <opaque_fragment>',`
          vec3 n=normalize(vBronze);
          float portico=smoothstep(-2.5,-.8,vCourt.z);
          float sun=illuminated(vCourt+.026*n);
          vec3 axis=normalize(vec3(-1.,.75,-.6));
          vec3 light=normalize(cameraPosition-vCourt)+axis;
          float error=1.-max(0.,dot(n,normalize(light)));
          float lobe=.007+fwidth(error);
          float hot=.007/(lobe+max(0.,error));
          float facing=max(0.,dot(n,axis));
          outgoingLight*=.917-.625*portico+.26*sun*facing;
          outgoingLight+=vec3(1.,.741,.381)*sun*facing*(.055+10.2*hot*hot);
          #include <opaque_fragment>`)
      }
      return
    }
    if(!(m instanceof T.MeshStandardMaterial || m instanceof T.MeshLambertMaterial))return
    seen.add(m)
    const prior=m.onBeforeCompile.bind(m),key=m.customProgramCacheKey()
    m.customProgramCacheKey=()=>key+'daylight-v2-'+(floor?'pavement':masonry?'masonry':'other')
    m.onBeforeCompile=(shader,engine)=>{
      prior(shader,engine)
      Object.assign(shader.uniforms,u)
      shader.vertexShader='varying vec3 vCourt;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        vec4 localCourt = vec4(transformed,1.);
        #ifdef USE_INSTANCING
          localCourt=instanceMatrix*localCourt;
        #endif
        vCourt=(modelMatrix*localCourt).xyz;
        #include <project_vertex>
      `)
      // Along (1,0,.6), only V changes in the sunlight map. Bias the
      // existing filter only between near-quay depths (bytes 0–9) and sky.
      // Fade out before the rigid trunks. The two deeper crowns fall on
      // either side of U=.51. The wall keeps its original shadow.
      if(floor){
        shader.uniforms.quayWind=wind
        shader.uniforms.uThreshold={value:threshold()}
      }
      shader.fragmentShader=header(floor)+(floor||masonry?movingShadow:'')+shader.fragmentShader.replace('#include <lights_fragment_end>',`
        vec3 nCourt=normalize(normal*mat3(viewMatrix));
        float sunlit=illuminated(vCourt+.025*nCourt);
        // The 3.4 m lintel occludes fill. Cool sky faces warm reflected light.
        float mouth=1.-smoothstep(-3.2,.72,vCourt.z);
        float harbour=1.-smoothstep(-5.4,4.4,vCourt.x);
        float skyView=mix(.168,.24+.53*harbour,mouth);
        float garden=1.-smoothstep(-28.,-19.,vCourt.z);
        skyView=max(skyView,garden*.88);
        vec3 q=(vCourt+.16*nCourt+vec3(5.,0.,28.))/vec3(10.,8.,32.);
        vec3 bounce=texture(uExchange,q).rgb*2.;
        // The sky is visible across the western screen and down the
        // vestibule. Keep cool side light separate from the red floor return.
        vec3 opening=normalize(vec3(-mouth,.36,-1.+mouth*.79-garden));
        float skyGain=.92+.61*dot(nCourt,opening)+.15*nCourt.y;
        float returnGain=1.-.29*nCourt.y-.14*nCourt.x;
        irradiance=vec3(.79,1.01,1.29)*skyView*skyGain
                    +bounce*(uIndirect*returnGain);
        // The underside of the roof sees little of the open western sky.
        // Leave the sky-facing flutes and sunlit edges exposed.
        irradiance*=1.-.41*smoothstep(5.8,7.9,vCourt.y)*max(0.,-nCourt.y);
        // A reading lamp by the two tags has a short warm falloff.
        vec3 lampDelta=vec3(4.40,1.99,-14.05)-vCourt;
        float lux=1./(1.+6.*dot(lampDelta,lampDelta));
        irradiance+=vec3(2.6,1.48,.72)*lux*(.5+.5*max(0.,dot(nCourt,normalize(lampDelta))));
        // Attenuate light entering high inside the deep doorway.
        sunlit*=1.-.45*smoothstep(-1.35,.55,vCourt.z);
        ${masonry?`
        // At the doorway the same ray hits plaster above the pavement.
        // The jamb lies down-sun of the entire actor throughout this pass.
        if(uCaster[0].y>-3.69&&vCourt.z>-1.98&&vCourt.x>1.91&&vCourt.y<1.64&&sunlit>.001)
          sunlit*=readerShadow(vCourt.xz+vec2(1.,.6)*(vCourt.y/.75));
        `:''}
        ${floor?`
        sunlit*=readerShadow(vCourt.xz);
        // Restrict the four small footings to the actual entrance rail.
        float railZ=.45-1.15*clamp(floor((.45-vCourt.z)/1.15+.5),0.,3.);
        float rail=distance(vCourt.xz,vec2(-1.59,railZ));
        vec2 west=abs(vCourt.xz-vec2(-4.42,-2.6-4.*clamp(floor((-.6-vCourt.z)/4.),0.,6.)));
        vec2 east=abs(vCourt.xz-vec2(3.65,-26.6));
        vec2 joint=max(vec2(0.),west-.582);
        float base=min(length(joint),length(max(vec2(0.),east-.582)));
        float ao=(.32+.68*smoothstep(.035,.219,rail))*(.21+.79*smoothstep(.0,.34,base));
        ao*=.34+.66*smoothstep(.0,.24,min(vCourt.z+27.82,vCourt.x+4.809));
        float wall=min(min(3.625-vCourt.z,abs(vCourt.z+1.70)+max(0.,2.-abs(vCourt.x))),
              max(0.,2.12-abs(vCourt.x))+max(0.,-vCourt.z-1.70));
        ao*=.34+.66*smoothstep(0.,.36,wall);
        ao*=1.-.81*smoothstep(3.88,4.58,vCourt.x);
        // Short contact falloff at the six feet, including those in shade.
        if(vCourt.x>3.49){
          float dx=vCourt.x-3.657;
          float dz=vCourt.z+(vCourt.z< -20.55?24.5:vCourt.z< -10.8?16.6:5.);
          // Cover the depth bias at the bottom of the brass shoe.
          float toe=length(vec2(dx,abs(dz)-.23));
          sunlit*=smoothstep(.029,.065,toe);
          ao*=.25+.75*smoothstep(.02,.155,toe);
        }
        float footRadius=length(vCourt.xz-vec2(0,-19.15));
        ao*=(.14+.86*smoothstep(.657,.797,footRadius))*(.52+.48*smoothstep(.67,1.12,footRadius));
        sunlit*=smoothstep(.665,.703,footRadius);
        irradiance*=ao;
        `:''}
        reflectedLight.directDiffuse*=sunlit;
        reflectedLight.directSpecular*=sunlit;
        #include <lights_fragment_end>
      `)
      shader.fragmentShader=shader.fragmentShader.replace('#include <fog_fragment>',airPath)
      if(floor)shader.fragmentShader=shader.fragmentShader
        .replace('#include <color_fragment>','#include <color_fragment>\n'+floorBands)
        .replace('#include <opaque_fragment>',floorFinish+'\n#include <opaque_fragment>')
    }
  }
  scene.traverse(light)
  function finish(reader:T.Object3D) {
    const caster=casterPoints(reader)
    wind.value=scene.userData.quayWind
    u.uCaster.value=caster.points
    u.uHem.value=caster.hem
    u.uJoints.value=caster.joints
    scene.traverse(light)
    return (on:boolean)=>{
      u.uIndirect.value=on?1:0
      caster.project()
    }
  }
  return {prepare:()=>scene.traverse(light),finish}
}
