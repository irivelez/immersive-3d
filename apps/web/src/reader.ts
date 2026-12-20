import { noise } from './room-materials'
import { drapeShadow, shade as selfShade } from './actor-surface'
import * as T from 'three'
import { readerPath as path, readerTiming, footprint, heelOffset } from './gait'
import { hall } from './world'
import { stations } from './layout'
import { dress } from './reader-drape'
import { armSkin } from './reader-arm'
import { createHead } from './reader-head'
import { createHand } from './reader-hands'
import { createSandal } from './reader-sandals'

const {sin,cos,PI,min,max}=Math
const {lerp,clamp,smoothstep}=T.MathUtils
const {first,last,step,touchA,touchB,release,settled}=readerTiming

function bone(parent:T.Object3D,x=0,y=0,z=0) {
  const group=new T.Group()
  group.position.set(x,y,z)
  parent.add(group)
  return group
}

// Both soles and the hem use the same contact gradient. Only their
// transforms and opacity change as the reader walks.
function contactGradient(){
  const n=48, pixels=new Uint8Array(n*n*4)
  for(let j=0;j<n;j++) for(let i=0;i<n;i++) {
    const s=(i+.5)/n*2-1,t=(j+.5)/n*2-1
    pixels[4*(j*n+i)+3]=255*max(0,1-s*s-t*t)**2
  }
  const texture=new T.DataTexture(pixels,n,n)
  texture.magFilter=T.LinearFilter;texture.needsUpdate=true
  return texture
}
let gradient:T.DataTexture|undefined
function shade(parent:T.Object3D,w:number,d:number,opacity:number){
  const map=gradient??=contactGradient()
  const mat=new T.MeshBasicMaterial({map,transparent:true,opacity,depthWrite:false})
  // Match the unlit contact quads under the desks and share their program.
  const mesh=new T.Mesh(new T.PlaneGeometry(w,d).deleteAttribute('normal'),mat)
  mesh.rotation.x=-PI/2
  mesh.position.y=.006
  parent.add(mesh)
  return mesh
}

function arm(parent:T.Object3D,side:-1|1,skin:T.Material) {
  const shoulder=bone(parent,side*.158,1.364)
  const elbow=bone(shoulder,0,-.292)
  const wrist=bone(elbow,0,-.255)
  const deform=armSkin(shoulder,elbow,wrist,side,skin)
  const point=createHand(wrist,side,skin)
  const axis=new T.Vector3(), q=new T.Quaternion()
  function update(phase:number, walk:number, time:number, count:number) {
    const swing=side*cos(phase-.14)*walk
    const rest=(1-walk)*sin(time*1.67+side)
    const reach=side===1 ? smoothstep(time,last-.13,touchA)*(1-smoothstep(time,release,settled)) : 0
    point?.(smoothstep(reach,.09,.82))
    // The hand carrying papyrus stays in front of its elbow. The free
    // hand trails the elbow through each reversal and relaxes when still.
    const lag=side*sin(phase-.22)*walk
    const load=side===-1?1:0
    let pitch=-.103+(.283-.119*load)*swing+.011*rest+.022*(1-walk)*sin(.72*time)
    let bend=.25+.35*load+.084*swing+.032*lag-.012*rest
    let twist=0, wristPitch=-.07-.153*load-.112*lag
    if(reach>0) {
      // Two-link reach from the moving shoulder. The slips sit 10 mm
      // in front of the shelf on 168 mm centres. Pull back between tags.
      shoulder.updateWorldMatrix(true,false)
      const m=shoulder.matrixWorld.elements
      const arc=sin(PI*count)
      const dx=hall.shelfX-.01005-.035*arc-.057*sin(PI*reach)-m[12]
      const dz=hall.shelfZ+.03325-.168*count-m[14]
      const dy=1.4765+.009*arc-m[13]
      // The pad sits just above the wrist. Subtract its projection at a
      // relaxed wrist angle, then solve the upper arm and forearm together.
      const aim=1.74, span=Math.hypot(dx,dz)
      const heading=Math.atan2(-dz,dx)-Math.asin(.0052/span)
      const f=Math.sqrt(span*span-.0052*.0052)-.161
      const h=dy-.05618
      const flex=Math.acos(clamp((f*f+h*h-.292*.292-.255*.255)/(2*.292*.255),-1,1))
      const raise=Math.atan2(f,-h)-Math.atan2(.255*sin(flex),.292+.255*cos(flex))
      twist=reach*(heading-parent.rotation.y)
      pitch=lerp(pitch,raise,reach)
      bend=lerp(bend,flex,reach)+.55*sin(PI*reach)
      wristPitch=lerp(wristPitch,aim-raise-flex,reach)
    }
    shoulder.rotation.set(pitch,twist,side*.194*(1-reach),'YXZ')
    elbow.rotation.set(bend,0,-side*.021*(1-reach))
    wrist.rotation.set(wristPitch,0,-side*.023*(1-reach))
    if(reach>0){
      // Bring her elbow clear of the mantle. Rotate around the line
      // from shoulder to wrist, then turn the palm back toward the tag.
      const angle=reach*(.49+.30*count)
      axis.copy(wrist.position).applyQuaternion(elbow.quaternion).add(elbow.position).normalize()
      shoulder.quaternion.multiply(q.setFromAxisAngle(axis,-angle))
      axis.applyQuaternion(q.copy(elbow.quaternion).invert())
      wrist.quaternion.premultiply(q.setFromAxisAngle(axis,angle))
    }
    deform()
  }
  return {update,wrist,elbow}
}

function foot(root:T.Object3D,side:-1|1,skin:T.Material) {
  const ankle=bone(root)
  const {tibia,sandal}=createSandal(ankle,side,skin)
  const contact=shade(ankle,.27,.55,.74)
  function update(time:number, current:ReturnType<typeof path>, hold:number) {
    const n=(time-first)/(step*2)+(side===-1?.5:0)
    const beat=n-Math.floor(n)
    const stamp=time-beat*step*2
    // Start the moving foot at push-off while keeping the other planted.
    const u=beat-(side===1 ? .081*(1-smoothstep(time,0,first)) : 0)
    const f=clamp((u-.56)/.44,0,1), blend=smoothstep(f,0,1)
    const a=footprint(stamp,side), b=footprint(stamp+step*2,side)
    const yaw=lerp(a.yaw,b.yaw,blend)
    const x=lerp(a.x,b.x,blend)-current.x
    const z=lerp(a.z,b.z,blend)-current.z
    const move=1-smoothstep(time,last-.31,last)
    // When blocked, settle the unweighted leg just clear of the ground.
    // Keep the loaded foot and the audio contact anchored throughout.
    const yielding=hold*sin(PI*f)
    const heel=(1-.94*yielding)*move*(.12*(1-smoothstep(u,0,.07))-.77*smoothstep(u,.46,.65)*(1-smoothstep(u,.65,.94))+.12*smoothstep(u,.95,1))
    const pivot=heel<0 ? -.182 : heelOffset
    const rise=move*.033*(1-.89*yielding)*sin(PI*f)**2
    const lift=pivot*sin(heel)-.068*(1-cos(heel))+rise
    const roll=pivot*(1-cos(heel))+.068*sin(heel)
    sandal.rotation.x=heel
    ankle.rotation.y=yaw-current.yaw
    ankle.position.set(cos(current.yaw)*x-sin(current.yaw)*z+sin(yaw-current.yaw)*roll,.068+lift,
      sin(current.yaw)*x+cos(current.yaw)*z+cos(yaw-current.yaw)*roll)
    ankle.position.z*=1-.54*yielding
    // Direct each shin under the drape toward a bent knee. Only the
    // lower section is exposed by the overlapping dress panels.
    tibia.rotation.x=clamp(-ankle.position.z*1.95-.23*(1-yielding)*sin(PI*f),-.92,.71)
    tibia.scale.y=1-.25*(1-yielding)*sin(PI*f)**2
    // Roll the soft contact toward the planted end. Only free flight
    // separates that end from the paving as the ankle lifts.
    const load=smoothstep(Math.abs(heel),0,.34)
    contact.position.set(heel<0?-side*.011*load:0,.007-ankle.position.y,lerp(-.053,pivot-roll,load))
    contact.scale.y=1-.64*load
    contact.material.opacity=.83*max(.12,1-rise*23)*(1-.19*load)
  }
  return {update,ankle,tibia,sandal}
}

// Correlated pigment and fine surface breakup at two physical scales.
// Keep these coordinates on the resting vertices as the elbows flex.
function complexion(){
  const n=128, random=noise(7082)
  const data=new Uint8Array(n*n*4)
  for(let i=0;i<n*n;i++){
    const t=255*random()
    data.set([t,random()*255,random()*255,random()*255],4*i)
  }
  const map=new T.DataTexture(data,n,n)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.minFilter=T.LinearMipMapLinearFilter
  map.magFilter=T.LinearFilter
  map.generateMipmaps=true;map.needsUpdate=true
  return map
}

export function createReader(scene:T.Scene) {
  const root=bone(scene), upper=bone(root), lower=bone(root)
  root.name='Reader in blue'
  const grain=complexion()
  const skin=new T.MeshStandardMaterial({color:0xd29772,roughness:.58,vertexColors:true})
  // Broad, rough reflections of the open arcade and lamp use their actual
  // directions and visibility from the hall's lighting field.
  skin.onBeforeCompile=shader=>{
    shader.uniforms.uSkin={value:grain}
    shader.vertexShader='attribute vec2 pigment; varying vec2 vPigment;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vPigment=pigment;
    `)
    shader.fragmentShader='uniform sampler2D uSkin; varying vec2 vPigment;\n#ifndef USE_MAP\n'+drapeShadow+'#endif\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec4 pores=texture2D(uSkin,vPigment)-.5;
      vec2 mottling=texture2D(uSkin,.14*vPigment).rg-.5;
      diffuseColor.rgb*=1.+.116*pores.r+.066*mottling.r+vec3(.016,.078,.115)*mottling.g;
    `).replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      normal=normalize(normal+pores.gba*.043);
    `).replace('#include <opaque_fragment>',`
      #ifndef USE_MAP
      ${selfShade}
      // Occlusion where the swept hair lies over the moving shoulder.
      vec3 sweep=normalize(uJoints[12]-uJoints[7]);
      vec3 edge=cross(sweep,vec3(0.,1.,0.));
      vec3 depth=vCourt-uJoints[17];
      float down=clamp(-depth.y,0.,.235);
      vec3 lock=vec3(dot(depth,sweep)-.31*down,depth.y+down,dot(depth,edge)-.075);
      outgoingLight*=.54+.46*smoothstep(.032,.112,length(lock));
      #endif
      vec3 eyeDirection=normalize(cameraPosition-vCourt);
      vec3 sheen=reflect(-eyeDirection,nCourt);
      float grazing=1.-clamp(dot(eyeDirection,nCourt),0.,1.);
      float sky=pow(max(0.,dot(sheen,opening)),4.);
      // The broad lamp grazes the cheekbone and the backs of the fingers.
      vec3 source=normalize(lampDelta);
      float facing=max(0.,.22+.78*dot(nCourt,source));
      float glint=pow(max(0.,dot(nCourt,normalize(source+eyeDirection))),9.);
      // A rough sky reflection at glancing angles, warm scatter where
      // direct light fades into the shadow side of the head and hands.
      float front=dot(nCourt,normalize(vec3(-1.,.75,-.6)));
      outgoingLight+=diffuseColor.rgb*vec3(.092,.035,.017)*sunlit*exp(-12.*front*front);
      outgoingLight+=vec3(.059,.074,.09)*skyView*(sky+.56*grazing*grazing);
      float pool=lux*smoothstep(.06,.4,lux);
      outgoingLight+=pool*(vec3(1.48,1.03,.63)*facing*diffuseColor.rgb+
                          vec3(.45,.26,.146)*glint*(1.+.25*glint));
      #include <opaque_fragment>
    `)
  }
  const gown=dress(upper,lower,skin)
  const neck=bone(upper,0,1.505,0)
  const hair=createHead(neck,skin)
  const mark=new T.Vector3()
  const left=arm(upper,-1,skin), right=arm(upper,1,skin)
  const pad:T.Vector3|undefined=scene.getObjectByName('Cataloguing slips')?.userData.readingTip
  const l=foot(root,-1,skin), r=foot(root,1,skin)
  root.userData.shadowJoints={
    leftWrist:left.wrist, rightWrist:right.wrist, leftElbow:left.elbow, rightElbow:right.elbow,
    leftAnkle:l.ankle, rightAnkle:r.ankle, leftSandal:l.sandal, rightSandal:r.sandal, neck,
  }
  const shadow=shade(root,.94,.87,.37)
  shadow.position.x=.01
  shadow.position.z=.07
  let pause=0, yieldWeight=0, previousTime=NaN
  function update(elapsed:number,dt:number,reduced:boolean,waiting=false) {
    const time=reduced ? min(elapsed,settled):elapsed
    if(time===previousTime && !waiting && yieldWeight<.00001)return
    previousTime=time
    if (elapsed===0 && !waiting) pause=yieldWeight=0
    if (waiting && !reduced) pause+=dt
    yieldWeight=lerp(yieldWeight,waiting && !reduced?1:0,1-Math.exp(-5*dt))
    const t=min(last,elapsed), current=path(t), {x,z,yaw}=current
    const phase=(t-first)*PI/step+PI-.53*(1-smoothstep(t,0,first))
    const walk=(1-smoothstep(t,last-.84,last))*(1-.62*yieldWeight)
    const sway=.021*sin(phase+.14)*walk, drop=-.014*cos(phase*2)*walk
    root.position.set(x,0,z)
    root.rotation.y=yaw
    l.update(t,current,yieldWeight)
    r.update(t,current,yieldWeight)
    const count=smoothstep(time,touchA+.45,touchB)
    const settle=smoothstep(time,last-.95,last+.22)
    const lean=smoothstep(time,last-.31,touchA)*(1-smoothstep(time,release,settled))
    const breath=lerp(sin(time*2),sin((time+pause)*2),yieldWeight)
    const weight=sway+.013*lean-.019*settle+.005*smoothstep(time,release,settled)*sin(time*.7)
    // Counterbalance around the girdle. Keep the same reach solution
    // from the last plant until her index finger leaves the second tag.
    const tilt=walk*(.018*sin(phase-.27)-.018)
    upper.position.set(weight+1.08*sin(tilt),drop+.002*breath,-.01*lean+.016*yieldWeight)
    upper.rotation.set(0,.084*cos(phase)*walk+.068*settle+.044*count*lean,tilt)
    lower.position.x=weight
    lower.rotation.y=-.067*cos(phase)*walk+.03*settle
    // Lead the turn with the eyes, then let the hand follow the next glance.
    const look=smoothstep(time,touchA+.31,touchB-.28)
    const scan=smoothstep(time,release,settled)
    // She alternates attention between the pair of slips and the rolls
    // above them, resting on one line before the next small adjustment.
    const reading=(time-settled+.39*sin(time*.64))%9.4
    const across=smoothstep(reading,2.13,2.92)-smoothstep(reading,6.32,6.97)
    const down=smoothstep(reading,.76,1.28)-smoothstep(reading,4.13,4.79)
    neck.rotation.y=-.105*sin(phase*.4)*walk-.37*(smoothstep(t,last-5,last-3.9)-smoothstep(t,last-3.9,last-1.5))
      -.132*settle+.257*look+scan*(.019*sin(time*.94)-.242*across)+yieldWeight*(.089+.03*sin(pause*1.3))
    const study=smoothstep(time,last-.38,touchA-.12)
    neck.rotation.x=-.032-.153*study+scan*(.017*sin(time*.83)+.064-.059*down)+yieldWeight*(.064+.012*breath)
    neck.rotation.z=.014*sin(phase-.3)*walk+.024*lean+.027*scan*across
    // The listener beside the first desk catches her attention.
    // Her eyes lead the head and release ahead of the next blink.
    const notice=(smoothstep(t,1.26,1.43)-smoothstep(t,3.09,3.36))*(1-yieldWeight)
    const glanceLeft=(smoothstep(t,1.41,2.04)-smoothstep(t,2.63,3.26))*(1-yieldWeight)
    neck.rotation.y=lerp(neck.rotation.y,.45+.15*(t-1.8)-upper.rotation.y*.62,glanceLeft)
    neck.rotation.x-=.016*glanceLeft
    // Move the eyes to the next slip before the neck follows. Settle back
    // onto its centre line, then follow the small strokes above and below.
    const glance=smoothstep(time,touchA+.16,touchA+.31)
      -smoothstep(reading,1.98,2.09)+smoothstep(reading,6.17,6.30)
    const line=1.4765+scan*(.031-.047*down+.017*sin(time*1.31))
    mark.set(hall.shelfX-.01,line,hall.shelfZ+.03325-.168*glance)
    if(notice>0) {
      // From his face to the aisle ahead, while the neck is still turned.
      const desk=stations[0]!, back=smoothstep(t,2.59,2.82)
      mark.set(lerp(desk[0]+.29,x,back),1.51,lerp(desk[1]-.08,z-3.6,back))
    }
    hair(phase,walk,time,yieldWeight,pause,study+notice,mark)
    gown(phase,walk,l,r,drop,Math.max(0,time-last))
    left.update(phase,walk,time,count)
    right.update(phase,walk,time,count)
    // Centre of the last full ring of the extended index finger.
    if(pad)right.wrist.localToWorld(pad.set(-.009,-.165,-.030))
  }
  update(0,0,false)
  root.traverse(mesh=>{
    if(!(mesh instanceof T.Mesh)||(mesh.material!==skin&&mesh.name!=='Reader • expression'))return
    const p=mesh.geometry.getAttribute('position'), k=mesh.scale.x*8
    const uv=new T.BufferAttribute(new Float32Array(p.count*2),2)
    for(let i=0;i<p.count;i++) {
      const x=p.getX(i), y=p.getY(i), z=p.getZ(i)
      if(mesh.material===skin)uv.setXY(i,k*(x+.61*z),k*(y+.37*z))
      else uv.setXY(i,k*.089*Math.atan2(x,-z),k*y)
    }
    mesh.geometry.setAttribute('pigment',uv)
  })
  return {root,update}
}
