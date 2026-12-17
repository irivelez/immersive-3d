import * as T from 'three'
import { readerPath as path, readerTiming } from './gait'
import { dress, profile } from './reader-drape'
import { createHead } from './reader-head'
import { createHand } from './reader-hands'

const {sin,cos,PI,min,max}=Math
const {lerp,clamp,smoothstep}=T.MathUtils
const {first,last,step}=readerTiming

function bone(parent:T.Object3D,x=0,y=0,z=0) {
  const group=new T.Group()
  group.position.set(x,y,z)
  parent.add(group)
  return group
}

function shade(parent:T.Object3D,w:number,d:number,opacity:number){
  const n=48, pixels=new Uint8Array(n*n*4)
  for(let j=0;j<n;j++) for(let i=0;i<n;i++) {
    const s=(i+.5)/n*2-1,t=(j+.5)/n*2-1
    pixels[4*(j*n+i)+3]=255*max(0,1-s*s-t*t)**2
  }
  const texture=new T.DataTexture(pixels,n,n)
  texture.magFilter=T.LinearFilter;texture.needsUpdate=true
  const mat=new T.MeshBasicMaterial({map:texture,transparent:true,opacity,depthWrite:false})
  const mesh=new T.Mesh(new T.PlaneGeometry(w,d),mat)
  mesh.rotation.x=-PI/2
  mesh.position.y=.006
  parent.add(mesh)
  return mesh
}

function arm(parent:T.Object3D,side:-1|1,skin:T.Material) {
  const shoulder=bone(parent,side*.158,1.364)
  profile(shoulder,skin,[
    [-.322,.008,.009],[-.311,.026,.025],[-.296,.032,.033],[-.263,.031,.031],
    [-.214,.038,.037],[-.162,.043,.044],[-.101,.042,.048],[-.058,.043,.052],
    [-.018,.049,.054],[.01,.052,.054],[.03,.046,.046],[.046,.034,.036],[.056,.012,.016],[.057,0,0]
  ])
  const elbow=bone(shoulder,0,-.292)
  profile(elbow,skin,[
    [-.27,.017,.021],[-.256,.021,.028],[-.237,.02,.026],[-.21,.022,.026],
    [-.152,.028,.031],[-.117,.032,.034],[-.078,.036,.037],[-.052,.036,.038],
    [-.017,.032,.033],[.008,.031,.031],[.023,.026,.025],[.03,.006,.009]
  ])
  const wrist=bone(elbow,0,-.255)
  createHand(wrist,side,skin)
  return (phase:number, walk:number, time:number) => {
    const reach=side===1 ? smoothstep(time,10.43,11.88) : 0
    const count=smoothstep(time,12.34,13.16)
    const swing=side*cos(phase-.14)*walk
    // Curl the forearm first, then extend to read the second tab. The
    // fingertips describe a shallow arc just in front of the cabinet face.
    const pointing=.958+.111*count+.006*sin(time*2)
    const bend=1.68-.35*count+.88*sin(PI*reach)+.048*sin(PI*count)
    shoulder.rotation.order='YXZ'
    shoulder.rotation.y=reach*(.13+.28*count)
    shoulder.rotation.z=lerp(side*.166,0,reach)
    shoulder.rotation.x=lerp(-.103+.283*swing,pointing,reach)
    elbow.rotation.x=lerp(.23+.11*swing,bend,reach)
    elbow.rotation.z=side*.036*(1-reach)
    wrist.rotation.x=lerp(-.07-.12*swing,PI/2-pointing-bend,reach)
    wrist.rotation.z=-side*.052*(1-reach)
  }
}

function foot(root:T.Object3D,side:-1|1,skin:T.Material) {
  const ankle=bone(root),tibia=bone(ankle),sandal=bone(ankle)
  const leather=new T.MeshStandardMaterial({color:0x5e3518,roughness:.6})
  profile(tibia,skin,[
    [-.036,.017,.021],[-.013,.026,.036],[.012,.029,.036],[.047,.026,.032],
    [.1,.03,.034],[.16,.037,.041,.004],[.225,.048,.051,.013],
    [.28,.051,.058,.012],[.322,.048,.056,.008],[.37,.041,.048]
  ])
  profile(sandal,skin,[
    [-.059,.041,.102,-.058],[-.052,.043,.113,-.059],[-.04,.043,.113,-.06],
    [-.033,.042,.11,-.056],[-.026,.036,.078,-.028],[-.007,.031,.052,-.011],[.026,.025,.035],[.041,0,0]
  ])
  profile(sandal,leather,[
    [-.068,.001,.001,-.06],[-.068,.046,.122,-.06],[-.059,.048,.124,-.06],
    [-.056,.046,.122,-.06],[-.054,.001,.001,-.06]
  ])
  const strap=new T.Mesh(new T.TorusGeometry(.034,.004,5,20),leather)
  strap.scale.y=1.13
  strap.rotation.x=PI/2
  strap.position.y=.02
  sandal.add(strap)
  for(const i of [-1,1]) {
    const s=new T.Mesh(new T.TorusGeometry(.042,.005,5,18,PI),leather)
    s.position.set(0,-.063,-.12)
    s.rotation.y=i*.46
    sandal.add(s)
  }
  const contact=shade(ankle,.27,.55,.74)
  return (time:number, current:ReturnType<typeof path>) => {
    const n=(time-first)/(step*2)+(side===-1?.5:0)
    const beat=n-Math.floor(n)
    const stamp=time-beat*step*2
    // Start the moving foot at push-off while keeping the other planted.
    const u=beat-(side===1 ? .081*(1-smoothstep(time,0,first)) : 0)
    const f=clamp((u-.56)/.44,0,1), blend=smoothstep(f,0,1)
    const a=path(stamp+.27), b=path(stamp+step*2+.27)
    const yaw=lerp(a.yaw,b.yaw,blend)
    const x=lerp(a.x,b.x,blend)+cos(yaw)*side*.065-current.x
    const z=lerp(a.z,b.z,blend)-sin(yaw)*side*.065-current.z
    const move=1-smoothstep(time,last-.31,last)
    const heel=move*(.12*(1-smoothstep(u,0,.07))-.77*smoothstep(u,.46,.65)*(1-smoothstep(u,.65,.94))+.12*smoothstep(u,.95,1))
    const pivot=heel<0 ? -.182 : .062
    const lift=pivot*sin(heel)-.068*(1-cos(heel))+move*.033*sin(PI*f)**2
    const roll=pivot*(1-cos(heel))+.068*sin(heel)
    sandal.rotation.x=heel
    ankle.rotation.y=yaw-current.yaw
    ankle.position.set(cos(current.yaw)*x-sin(current.yaw)*z,.068+lift,sin(current.yaw)*x+cos(current.yaw)*z+roll)
    // Direct each shin under the drape toward a bent knee. Only the
    // lower section is exposed by the overlapping dress panels.
    tibia.rotation.x=clamp(-ankle.position.z*1.95-.23*sin(PI*f),-.92,.71)
    tibia.scale.y=1-.25*sin(PI*f)**2
    contact.position.set(0,.007-ankle.position.y,-.053)
    contact.material.opacity= .83*max(.12,1-lift*6)
    return ankle.position.z
  }
}

export function createReader(scene:T.Scene) {
  const root=bone(scene), upper=bone(root), lower=bone(root)
  root.name='Reader in blue'
  const skin=new T.MeshStandardMaterial({color:0xd58d62,roughness:.57,emissive:0x30130b})
  const gown=dress(upper,lower,skin)
  const neck=bone(upper,0,1.505,0)
  const hair=createHead(neck,skin)
  const left=arm(upper,-1,skin), right=arm(upper,1,skin)
  const l=foot(root,-1,skin), r=foot(root,1,skin)
  root.traverse(part=>{
    if(part instanceof T.Mesh && part.material instanceof T.MeshStandardMaterial) {
      part.material.onBeforeCompile=harbourBounce
    }
  })
  const shadow=shade(root,1.51,1.21,.49)
  shadow.position.x= .21
  shadow.position.z=.07
  function update(elapsed:number,_dt:number,reduced:boolean) {
    const t=min(last,elapsed), {x,z,yaw}=path(t)
    const phase=(t-first)*PI/step+PI-.53*(1-smoothstep(t,0,first))
    const walk=1-smoothstep(t,last-.84,last)
    const sway=.021*sin(phase+.14)*walk, drop=-.014*cos(phase*2)*walk
    root.position.set(x,0,z)
    root.rotation.y=yaw
    const lz=l(t,{x,z,yaw}),rz=r(t,{x,z,yaw})
    const time=reduced ? min(elapsed,13.2):elapsed
    upper.position.set(sway,drop+.002*sin(time*2),0)
    upper.rotation.y=.084*cos(phase)*walk+.08*smoothstep(time,10,11.4)
    lower.position.x=sway
    lower.rotation.y=-.067*cos(phase)*walk
    neck.rotation.y=-.13*sin(phase*.4)*walk-.42*(smoothstep(t,6.2,7.82)-smoothstep(t,7.82,10.1))+.13*smoothstep(t,10,11)
    neck.rotation.x=-.032-.087*smoothstep(time,11.86,12.96)
    hair(phase,walk,time)
    gown(phase,walk,lz,rz,drop)
    left(phase,walk,time)
    right(phase,walk,time)
  }
  update(0,0,false)
  return {root,update}
}

// The openings cast a moving pattern across the figure. Keep the gobo in
// world space so highlights travel over folds and disappear in the stacks.
function harbourBounce(shader:T.WebGLProgramParametersWithUniforms) {
  shader.vertexShader='varying vec3 vSun;\n'+shader.vertexShader.replace('#include <project_vertex>',`
    #include <project_vertex>
    vSun=(modelMatrix*vec4(transformed,1.0)).xyz;
  `)
  shader.fragmentShader='varying vec3 vSun;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec2 leaf=vec2(vSun.z*.85+vSun.y*.8,vSun.x+.66*vSun.y);
    leaf+=.019*sin(leaf.yx*39.0)+.009*cos(97.0*leaf);
    float spot=sin(31.*leaf.x+3.*sin(29.*leaf.y))+cos(41.*leaf.y)+sin(dot(leaf,vec2(65.,17.)));
    float bay=abs(mod(vSun.z-.6*(vSun.x+4.42)+6.60,4.)-2.);
    float arcade=(1.-smoothstep(2.8,4.2,vSun.x))*(1.-.68*smoothstep(1.17,1.57,bay));
    float edge=1.-max(0.,dot(normal,normalize(vViewPosition)));
    float glint=arcade*smoothstep(-.8,2.56,spot);
    outgoingLight*=1.02+.42*glint;
    outgoingLight+=vec3(1.,.81,.56)*(.115*arcade*edge*edge+.023*glint)
      *smoothstep(.06,.32,vSun.y);
    #include <opaque_fragment>
  `)
}
