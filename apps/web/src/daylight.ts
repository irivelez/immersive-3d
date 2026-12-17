import * as T from 'three'
import { sunlightDepth } from './sun-data'
import { createIrradiance } from './irradiance'

// The atlas holds transverse light-space depth. A decoder failure selects a
// conspicuous, fully navigable unshadowed fallback without a network retry.
let depth: Uint8Array<ArrayBuffer> | undefined
export async function prepareDaylight(){
  try{
    const raw=Uint8Array.from(atob(sunlightDepth),c=>c.charCodeAt(0))
    const stream=new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate'))
    const data=new Uint8Array(await new Response(stream).arrayBuffer())
    if(data.length!==1280*544)throw Error('Incomplete solar map')
    depth=data
  }catch{ console.warn('Static sunlight unavailable') }
}

const header=`
varying vec3 vCourt;
uniform highp sampler3D uExchange;
uniform sampler2D uSolar;
uniform vec2 uPerson;
uniform float uIndirect;
// Both the receiver height and the lateral offset matter under a low arcade.
// Compare before averaging to avoid detached shadows across depth breaks.
float illuminated(vec3 p){
 vec2 uv=vec2((p.z-.6*p.x+32.)/40.,(p.y+.75*p.x+4.)/17.);
 float x=(p.x+6.-.056)/12.;
 vec2 q=uv*vec2(1280.,544.)-.5;
 vec2 f=fract(q);
 vec2 t=(floor(q)+.5)/vec2(1280.,544.);
 vec2 d=1./vec2(1280.,544.);
 vec4 b=vec4(texture2D(uSolar,t).r,texture2D(uSolar,t+vec2(d.x,0)).r,
   texture2D(uSolar,t+vec2(0,d.y)).r,texture2D(uSolar,t+d).r);
 vec4 a=smoothstep(vec4(x-.002),vec4(x+.002),b);
 return mix(mix(a.x,a.y,f.x),mix(a.z,a.w,f.x),f.y);
}
`
const floorFinish=`
 // A moving grazing reflection of the open colonnade in burnished limestone
 // aggregate. Use local stone variation to break up the edge, not painted shine.
 vec3 eye=normalize(cameraPosition-vCourt);
 float finish=diffuseColor.r;
 vec2 tile=fract((vCourt.xz+vec2(5.95833,28.))*1.090909);
 float edge=min(min(tile.x,1.-tile.x),min(tile.y,1.-tile.y));
 float polish=smoothstep(.001,.034,edge)*(.42+smoothstep(.19,.47,finish)*.58);
 vec3 R=reflect(-eye,vec3(0.,1.,0.));
 vec2 hit=vCourt.zy+R.zy*max(0.,(4.42+vCourt.x)/max(.05,-R.x));
 float col=abs(mod(hit.x+4.6,4.)-2.);
 float outside=smoothstep(.16,.96,col)*smoothstep(.2,1.3,hit.y)*(1.-smoothstep(5.,7.7,hit.y));
 float fres=.035+.965*pow(1.-clamp(eye.y,0.,1.),5.);
 float endLight=smoothstep(-29.,-25.,vCourt.z)*smoothstep(.84,.996,-R.z);
 float amount=max(outside*smoothstep(.12,.43,-R.x),endLight*.41)*polish*fres;
 outgoingLight+=vec3(.67,.77,.84)*amount*.32;
`

// A single shared sun, low frequency diffuse field and explicit sky term.
// The controlled measurement device has its own model light.
export function daylight(scene:T.Scene,reader:T.Object3D) {
  const shadow=new T.DataTexture(depth??new Uint8Array([255]),depth?1280:1,depth?544:1,T.RedFormat)
  shadow.needsUpdate=true
  const u={uSolar:{value:shadow},uExchange:{value:createIrradiance()},uIndirect:{value:1},uPerson:{value:new T.Vector2()}}
  const seen=new Set<T.Material>()
  scene.traverse(o=>{
    if(!(o instanceof T.Mesh))return
    const m=o.material as T.Material
    if(!m||m.transparent||seen.has(m))return
    const floor=o.name==='Red signinum', fillets=o.name==='Bronze fillets'
    if(m instanceof T.MeshBasicMaterial&&m.envMap&&o.name!=='Bronze oculus'){
      // Tone down unlit metal inside the vestibule.
      seen.add(m)
      m.onBeforeCompile=sh=>{
        sh.vertexShader='varying float portico;\n'+sh.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        portico=smoothstep(-2.5,-.8,(vec4(mvPosition.xyz-viewMatrix[3].xyz,0.)*viewMatrix).z);`)
        sh.fragmentShader='varying float portico;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
          outgoingLight*=1.-.70*portico;
          #include <opaque_fragment>`)
      }
      return
    }
    if(!(m instanceof T.MeshStandardMaterial || m instanceof T.MeshLambertMaterial))return
    seen.add(m)
    const prior=m.onBeforeCompile.bind(m),key=m.customProgramCacheKey()
    m.customProgramCacheKey=()=>key+'daylight-v2-'+(floor?'pavement':fillets?'inlay':'other')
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
      shader.fragmentShader=header+shader.fragmentShader.replace('#include <lights_fragment_end>',`
        vec3 nCourt=normalize(normal*mat3(viewMatrix));
        float sunlit=illuminated(vCourt+.025*nCourt);
        // The 3.4 m lintel occludes fill. Cool sky faces warm reflected light.
        float mouth=1.-smoothstep(-3.2,.72,vCourt.z);
        float harbour=1.-smoothstep(-5.4,4.4,vCourt.x);
        float skyView=mix(.065,.18+.56*harbour,mouth);
        float garden=1.-smoothstep(-28.,-19.,vCourt.z);
        skyView=max(skyView,garden*.88);
        vec3 q=(vCourt+.16*nCourt+vec3(5.,0.,28.))/vec3(10.,8.,32.);
        vec3 bounce=texture(uExchange,q).rgb*2.;
        irradiance=vec3(.82,1.02,1.31)*skyView*(.92+.20*nCourt.y)
                    +bounce*uIndirect;
        // A reading lamp by the two tags has a short warm falloff.
        vec3 lampDelta=vec3(4.40,1.99,-14.05)-vCourt;
        float lux=1./(1.+6.*dot(lampDelta,lampDelta));
        irradiance+=vec3(2.6,1.48,.72)*lux*(.5+.5*max(0.,dot(nCourt,normalize(lampDelta))));
        // Attenuate light entering high inside the deep doorway.
        sunlit*=1.-.45*smoothstep(-1.35,.55,vCourt.z);
        ${floor||fillets?`
        // A continuous penumbra approximation from the reader's projected axis.
        vec2 fp=vCourt.xz-uPerson;
        vec2 line=vec2(1.,.6)/.75;
        float h=clamp(dot(fp,line)/dot(line,line),.05,1.56);
        float sil=length(fp-h*line);
        float size=mix(.27,.126,smoothstep(1.12,1.64,h));
        sunlit*=mix(.08,1.,smoothstep(size-.065,size+.105,sil));
        float rail=length(vec2(vCourt.x+1.59,mod(vCourt.z+.125,1.15)-.575));
        float base=length(vec2(vCourt.x+4.42,mod(vCourt.z+4.6,4.)-2.));
        float ao=(.41+.59*smoothstep(.03,.24,rail))*(.26+.74*smoothstep(.5,1.08,base));
        ao*=1.-.81*smoothstep(3.88,4.58,vCourt.x);
        float plinth=length(vCourt.xz-vec2(0,-19.15)-line*.92);
        sunlit*=smoothstep(.79,.88,plinth);
        ao*=.21+.79*smoothstep(.36,1.25,length(vCourt.xz-vec2(0,-19.15)));
        irradiance*=ao;
        `:''}
        reflectedLight.directDiffuse*=sunlit;
        reflectedLight.directSpecular*=sunlit;
        #include <lights_fragment_end>
      `)
      if(floor)shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',floorFinish+'\n#include <opaque_fragment>')
    }
  })
  return (on:boolean)=>{
    u.uIndirect.value=on?1:0
    u.uPerson.value.set(reader.position.x,reader.position.z)
  }
}
