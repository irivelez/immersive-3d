import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Independent of the gallery fog. A cool aerial perspective beyond the warm stone
// keeps the harbour legible from both the threshold and the central table.
const seaY = -2.35
const V = THREE.Vector3
const colour = (hex: number) => new THREE.Color(hex)
const quayTrees=[-1.7,-8.8,-21.5]
const grove = [[-3.3,-33.5],[.3,-35],[3.7,-33.9]] as const

function daylight(scene: THREE.Scene, random: () => number, hulls:THREE.Vector4[]) {
  const data = new Uint8Array(256 * 256 * 4)
  for (let i = 0; i < data.length; i++) data[i] = random() * 256
  const grain = new THREE.DataTexture(data, 256, 256)
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping
  grain.magFilter = THREE.LinearFilter
  grain.minFilter = THREE.LinearMipmapLinearFilter
  grain.generateMipmaps = true
  grain.needsUpdate = true
  const time = { value: 0 }
  const uniforms = { t: time, grain: { value: grain }, hulls: {value:hulls} }
  const vertexShader = `
    varying vec3 positionWS;
    void main() {
      positionWS = (modelMatrix * vec4(position,1.)).xyz;
      gl_Position = projectionMatrix * viewMatrix * vec4(positionWS,1.);
    }`
  // The sky renders last, so covered pixels of the nave never shade the sky.
  const sky = new THREE.Mesh(new THREE.SphereGeometry(214, 32, 16),
    new THREE.ShaderMaterial({
      uniforms, vertexShader, side: THREE.BackSide, depthWrite: false,
      fragmentShader: `
        varying vec3 positionWS;
        uniform sampler2D grain;
        uniform float t;
        // A thin cloud layer on a curved horizon. Keep the direction fixed
        // in the world so a turn reveals the same hanging banks of cloud.
        void main() {
          vec3 ray=normalize(positionWS-cameraPosition);
          vec3 light=normalize(vec3(-1.,.75,-.6));
          float sun=max(0.,dot(ray,light)), up=max(ray.y,0.);
          float warm=sun*sun;
          warm*=warm;
          float haze=exp2(-8.9*up);
          vec3 sky=mix(vec3(.105,.298,.526),vec3(.038,.134,.327),smoothstep(.12,.96,up));
          vec3 horizon=mix(vec3(.571,.664,.705),vec3(1.,.874,.695),warm);
          vec3 air=mix(sky,horizon,haze);
          // Sample the layer on a sphere to avoid a fan of stretched cells.
          vec2 p=ray.xz*(.0098/(sqrt(.033+up*up)+up));
          p.y*=1.21;
          p-=vec2(.000013,.000011)*t;
          vec4 a=texture2D(grain,p);
          vec4 b=texture2D(grain,2.76*p+.002*a.zy);
          vec4 c=texture2D(grain,p*6.8+.005*b.yw);
          vec4 d=texture2D(grain,p*19.7+.006*c.zx);
          float billow=dot(vec4(a.r,b.b,c.g,d.a),vec4(.49,.28,.16,.07));
          float fringe=texture2D(grain,p*53.+.007*d.zx).r-.5;
          float cover=smoothstep(.506,.604,billow+.043*fringe+.037*haze)*smoothstep(.014,.15,up);
          float depth=texture2D(grain,p+vec2(-.00086,-.0014)).r;
          float edge=smoothstep(-.03,.28,a.r-depth+.082*fringe);
          vec3 cloud=mix(vec3(.28,.337,.443),vec3(1.2,1.082,.94),clamp(.78-.81*billow+.76*edge,0.,1.));
          cloud=mix(cloud,horizon,haze*.58);
          air=mix(air,cloud,.93*cover);
          float glow=.009/(1.014-sun)+.09*warm;
          air+=vec3(1.,.79,.511)*(glow+.00052/max(1.-sun,.00001));
          air=mix(vec3(.118,.204,.27),air,smoothstep(-.005,.001,ray.y));
          gl_FragColor=vec4(air,1.);
          #include <colorspace_fragment>
        }`,
    }))
  sky.renderOrder = 99
  scene.add(sky)
  // Four scales of wind-driven chop share one mipmapped grain. Project
  // reflected directions into the crescent of limestone and onto proxies
  // for the moving sails. The hull frame also anchors its contact and wake.
  // mirror packs lateral deflection, reflected rise and flat-water rise.
  // Fade above 5.4 m in that last projection before the track range gates.
  const water = new THREE.Mesh(new THREE.PlaneGeometry(344,344),
    new THREE.ShaderMaterial({
      vertexShader, uniforms,
      fragmentShader: `
        varying vec3 positionWS;
        uniform sampler2D grain;
        uniform float t;
        uniform vec4 hulls[5];
        void vessel(inout vec3 sea,int i,vec2 p,vec2 sight,vec3 mirror,float f,vec4 wave,vec4 ripple) {
          vec2 delta=hulls[i].xy-p,side=vec2(-sight.y,sight.x);
          float beam=dot(delta,side),along=dot(delta,sight);
          float level=along*mirror.z;
          if(abs(beam)>11.5||along< -11.5||level>10.)return;
          vec2 axis=hulls[i].zw;
          float scale=length(axis);
          bool furled=i==0||i==3;
          float x=abs(beam-clamp(along*mirror.x,-4.,4.)-1.03*ripple.y+.41*wave.w)*scale;
          float h=along*mirror.y*scale+.48*ripple.z;
          float a=dot(axis,side)/scale;
          float b=dot(axis,sight)/scale;
          float yard=i==2?.78*a-.62*b:i==0?.33*a+.94*b:i==3?.81*a+.58*b:a+.08*b;
          float hull=clamp(2.56*abs(a)+.91-x,0.,1.)*clamp(1.43-1.6*abs(h-.19),0.,1.);
          hull=max(hull,(1.-smoothstep(.03,.27,x))*clamp(2.6-abs(h-2.),0.,1.));
          float sail=clamp(2.*abs(yard)+.48-x,0.,1.)*
            clamp(furled?1.-3.*abs(h-2.3):min(h-1.,(i==2?4.73:4.33)-h)*2.6,0.,1.);
          vec3 linen=i==2?mix(vec3(.87,.51,.19),vec3(.54,.18,.045),1.-smoothstep(.18,.46,abs(h-2.36))):vec3(.82,.67,.48);
          float weight=max(hull,sail)*smoothstep(-.6,1.7,along)*(1.-smoothstep(5.4,10.,level));
          sea=mix(sea,mix(vec3(.022,.031,.041),linen,sail),weight*min(.81,1.37*f+.12));
          if(dot(delta,delta)>128.)return;
          float u=dot(delta,axis),v=abs(dot(delta,vec2(-axis.y,axis.x)));
          float foot=.088*u*u+v*v-.37*wave.z-.46*ripple.x;
          vec2 shade=delta+vec2(1.,.6)*(i==2?6.86:5.38);
          float light=furled?1.:.42+.58*smoothstep(1.,9.,dot(shade,shade)+wave.x+1.7*ripple.y);
          sea*=light*(.14+.86*smoothstep(.39,2.3,foot));
          if(i>=3)return;
          float wake=abs(v-.69-.18*u-.55*ripple.z-.43*wave.y);
          float trail=(1.-smoothstep(.14,.71,wake))*clamp(1.25-.22*abs(u-1.7),0.,1.);
          float froth=smoothstep(-.25,.52,ripple.w+.68*wave.w);
          sea+=vec3(.25,.36,.39)*froth*trail;
          // Short, brighter streak where the stem meets the water.
          wake=abs(v-.54-.34*(u+2.)-.2*wave.z);
          sea+=vec3(.59,.68,.69)*froth*(1.-smoothstep(.02,.35,wake))*clamp(1.6-1.5*abs(u+2.),0.,1.);
        }
        void main() {
          vec3 ray=positionWS-cameraPosition;
          float range=length(ray);
          vec3 view=-ray/range;
          vec2 sight=normalize(ray.xz),p=positionWS.xz;
          vec2 wind=vec2(.8575,.5145);
          vec2 q=vec2(dot(wind,p),dot(vec2(-wind.y,wind.x),p));
          vec4 swell=texture2D(grain,q*vec2(.0029,.0013)-t*vec2(.0028,.00027))-.5;
          vec4 wave=texture2D(grain,q*vec2(.013,.004)-t*vec2(.006,-.0006)+.005*swell.xy)-.5;
          vec4 ripple=texture2D(grain,p*vec2(.044,.016)-t*vec2(.013,.001)+.006*wave.zw,-.47)-.5;
          vec4 cap=texture2D(grain,q*vec2(.103,.031)-t*vec2(.028,-.0014)+.004*ripple.xy,-.32)-.5;
          vec2 slope=.115*swell.xy+.19*wave.xy+.224*ripple.xy+wind*(.19*wave.z+.16*swell.w+.18*ripple.w);
          vec2 side=vec2(-sight.y,sight.x);
          float span=length(view.xz),n=clamp(view.y-.76*dot(slope,sight)*span,0.,1.);
          float up=2.*n-view.y;
          float f=.026+.56*pow(1.-n,5.);
          vec3 mirror=vec3(2.*n*dot(slope,side),up,view.y)/max(span,.42);
          float sun=smoothstep(.73,1.,-dot(sight,wind));
          vec3 sky=mix(vec3(.187,.312,.416),vec3(.033,.111,.209),smoothstep(.04,.57,up));
          sky+=vec3(.29,.217,.156)*sun*sun;
          sky=mix(vec3(.033,.121,.192),sky,smoothstep(-.018,.18,up));
          vec2 basin=p+vec2(0.,9.);
          float off=dot(basin,side);
          float rim=sqrt(11664.-off*off)-dot(basin,sight);
          vec2 edge=basin+rim*(sight+mirror.x*side);
          vec2 town=texture2D(grain,.0011*edge,-1.).xy-.5;
          float y=mirror.y*rim;
          float dock=smoothstep(-10.,11.,max(edge.y-.13*edge.x,.618*edge.x-edge.y)+8.*swell.x);
          float foot=length(edge+vec2(105.48,23.19))+.8*wave.z+2.7*swell.x;
          float tower=20.*(1.-smoothstep(.65,7.1,foot));
          dock=max(dock,smoothstep(.5,17.,tower));
          vec3 shore=mix(vec3(.063,.126,.201),vec3(.35,.296,.241)+.37*town.y+.008*tower,smoothstep(.6,4.1,y));
          sky=mix(sky,shore,dock*(1.-smoothstep(2.,13.,y-tower-10.*town.x)));
          sky*=.72+.28*smoothstep(-.055,.121,up);
          slope+=.155*cap.xy+.12*ripple.xy;
          vec3 body=mix(vec3(.008,.142,.173),vec3(.004,.044,.104),smoothstep(5.,31.,-p.x+8.*swell.z));
          body*=.91+.38*swell.x+.34*wave.w+.24*ripple.z+.72*dot(slope,wind);
          body+=vec3(.029,.058,.067)*smoothstep(.047,.33,dot(slope,wind)+.41*cap.w);
          vec3 sea=mix(body,sky,f);
          vec3 halfRay=normalize(vec3(-1.,.75,-.6))+view;
          vec2 d=slope*halfRay.y-halfRay.xz;
          float shine=(2.62+2.52*cap.z+1.46*ripple.w)/(1.+338.*dot(d,d));
          // The footprints of far waves are smaller than a pixel. Recover
          // a narrow broken line of scattered light instead of a flat band.
          float glitter=smoothstep(.81,1.,sun)*smoothstep(.0,.4,up+.14);
          shine+=glitter*(.52+1.43*wave.z+.51*cap.y)*smoothstep(.043,.22,dot(slope,wind));
          sea+=vec3(1.,.91,.71)*shine*shine;
          if(range>18.)vessel(sea,sight.y>0.?3:4,p,sight,mirror,f,wave,ripple);
          if(range>9.)vessel(sea,2,p,sight,mirror,f,wave,ripple);
          if(range>7.)vessel(sea,1,p,sight,mirror,f,wave,ripple);
          vessel(sea,0,p,sight,mirror,f,wave,ripple);
          float quay=min(-p.x-6.6,max(-p.x-12.,abs(p.y+38.)-10.));
          sea=mix(vec3(.024,.055,.064),sea,.08+.92*smoothstep(-.25,2.61,quay+.94*wave.y+.46*ripple.x));
          float haze=smoothstep(78.,171.,range);
          sea=mix(sea,vec3(.118,.204,.27),haze*(.95-.21*sun));
          sea+=vec3(.018,.014,.009)*haze*sun;
          gl_FragColor = vec4(sea,1.);
          #include <colorspace_fragment>
        }`,
    }))
  water.rotation.x = -Math.PI/2
  water.position.y = seaY
  water.renderOrder = 8
  scene.add(water)
  return {grain, ripple:(seconds:number)=>{time.value=seconds}}
}

// Bake direct light and haze into vertex colours, accumulating distant buildings
// and sails into one indexed mesh without a shadow pass or per-object updates.
function vertexPaint() {
  return new THREE.MeshBasicMaterial({vertexColors:true,fog:false,side:THREE.DoubleSide,toneMapped:false})
}

function scenery(scene: THREE.Scene, shore=false) {
  const coords: number[] = [], colours: number[] = [], indices: number[] = []
  const sun = new V(-1,.75,-.60).normalize()
  const skyHaze = colour(0x97acbf)
  const cube=new THREE.BoxGeometry()
  const inland=shore?colour(0xc1cbd0):skyHaze
  const wall=shore&&new THREE.BoxGeometry(1,1,1,1,2,2)
  const opening=shore&&new THREE.PlaneGeometry().rotateY(Math.PI/2)
  if(wall) {
    // Omit each box's -X (landward) face. Even the angled streets are viewed
    // only from the basin. Leave the other faces for oblique and low views.
    const sides=Array.from(cube.index!.array)
    sides.splice(6,6)
    cube.setIndex(sides)
    // Roof and quay already cover both ends of a wall. Keep the extra
    // ring on the three exposed faces for light falloff below the eaves.
    const faces=Array.from(wall.index!.array)
    wall.setIndex(faces.slice(0,24).concat(faces.slice(72)))
  }
  const n=new V(),rgb=new THREE.Color(),tint=new THREE.Color()
  function add(g: THREE.BufferGeometry, color: number, x: number, y: number, z: number,
      yaw=0, w=1,h=1,d=1,row=-1) {
    const c=Math.cos(yaw),s=Math.sin(yaw)
    const pos = g.getAttribute('position'), norm = g.getAttribute('normal')
    const start = coords.length/3
    const haze = THREE.MathUtils.smoothstep(Math.hypot(x,z+9), 13, 135) *
      (row>=0?.163+.128*row:shore?.201:.35)
    tint.setHex(color)
    const shading = g.getAttribute('shade')
    const awning=row===0&&h<.3&&w>1&&w<3
    for (let i = 0; i < pos.count; i++) {
      const v=pos.getY(i),px=pos.getX(i)*w,pz=pos.getZ(i)*d
      let py=v*h+y
      if(g===wall) {
        if(v===0)py=y+h/2-.69-.39*pos.getZ(i)
        else if(v<0&&row===0)py+=.95
      } else if(awning)py-=.19*px
      coords.push(x+c*px+s*pz,py,z+c*pz-s*px)
      const nx=norm.getX(i),nz=norm.getZ(i)
      n.set(c*nx+s*nz,norm.getY(i),c*nz-s*nx)
      const lit = Math.max(n.dot(sun),0)
      // Reflected warm harbour light gives far facades subtle vertical relief.
      const bounce = haze * (.107 + .34 * n.z + .22 * n.y)
      const shade = THREE.MathUtils.clamp((py-seaY)/6,0,1)
      let local=shading?.getX(i) ?? 1
      if(!shore&&g===cube&&y<0&&h>1)local=.73+.66*pos.getY(i)
      if(shore) {
        const edge=pos.getZ(i)
        if(g===wall) {
          // Deepest shade at the foot, inside corners and under the eaves.
          local=((v>0?.28:v<0?.21:1.22)+.28*edge)*(nx===0?.57+1.38*lit:.82-.44*Math.abs(edge))
        } else if(g===opening)local=.86-1.15*v
        else if(g===cube) {
          local=(h<.8?.9+1.36*v:.92+.82*v)+.25*edge
          if(nx===0)local*=.68
        }
      }
      rgb.copy(tint).multiplyScalar((.43+.18*n.y+lit*1.2+bounce)*(.74+.26*shade)*local)
        .lerp(row>=2?inland:skyHaze,haze)
      colours.push(rgb.r,rgb.g,rgb.b)
    }
    if (g.index) {
      for (let i=0; i<g.index.count; i++) indices.push(start+g.index.getX(i))
    } else {
      for (let i=0; i<pos.count; i++) indices.push(start+i)
    }
    if(g!==cube&&g!==wall&&g!==opening)g.dispose()
    return start
  }
  function box(c: number, x: number,y: number,z: number,w: number,h: number,d: number,yaw=0,row=-1) {
    // Most windows are under a metre wide, often only four pixels.
    // Keep just the exposed plane and spend those faces on wall relief.
    const shape=row<0?cube:!w?opening:h>2&&w>4?wall:cube
    add(shape||cube,c,x,y,z,yaw,w,h,d,row)
  }
  function finish(material=vertexPaint()) {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position',new THREE.Float32BufferAttribute(coords,3))
    g.setAttribute('color',new THREE.Float32BufferAttribute(colours,3))
    g.setIndex(indices)
    const mesh=new THREE.Mesh(g,material)
    scene.add(mesh)
    return mesh
  }
  return {box,add,finish}
}
type Batch = ReturnType<typeof scenery>

const moorings=[
  [-49,32,1.12,1.59,0xa05323,'skiff'],
  [-58,-71,1.37,1.13,0x355259,'merchant'],
] as const

function coast(scene:THREE.Scene, random: () => number, masonry:THREE.MeshBasicMaterial) {
  // A discontinuous arc of limestone quays, with a channel to open water.
  // Keep the skyline low around the Pharos. Dark dentils, awnings and rows
  // of piers are intentionally grouped to read at this distance.
  let batch=scenery(scene,true)
  // Tight bounds for the three sectors keep the opposite shore out of the
  // draw list when looking towards the end of the hall or down at the dial.
  for(let i=0;i<88;i++){
    if(i===27 || i===57) {
      if(i===57)sailboat(batch,...moorings[0])
      batch.finish(masonry).name='Shoreline'
      batch=scenery(scene,true)
    }
    const {box,add}=batch
    const angle=(i-44)*.039
    if(angle>.13 && angle<.565) continue
    const r=112+7*Math.sin(angle*8)
    const c=Math.cos(angle), b=Math.sin(angle)
    // Pivot each building around its waterfront edge, keeping the attached
    // windows, lintels and piers aligned in the same local coordinates.
    let street=angle,front=0,row=-1,offset=0
    function place(depth:number,lateral:number) {
      lateral+=offset
      const a=Math.cos(street),s=Math.sin(street),u=depth-front
      return [-c*(r+front)-a*u-s*lateral,-9-b*(r+front)-s*u+a*lateral] as const
    }
    const stone=(tint:number,d:number,u:number,h:number,w:number,dy:number,l:number)=>{
      const [x,z]=place(d,u)
      box(tint,x,seaY+h,z,w,dy,l,-street,row)
    }
    function gable(d:number,h:number,span:number){
      const [x,z]=place(d,0)
      const end=new THREE.CylinderGeometry(1,1,6.12,3).rotateX(-Math.PI/2).rotateY(Math.PI/2)
      add(end.scale(1,.1*span,.578*span),0xffdfa7,x,seaY+h+.05*span,z,-street,1,1,1,row)
      for(const e of [-1,1]){
        const [x,z]=place(d,e*.25*span)
        add(new THREE.BoxGeometry(6.71,.25,.54*span).rotateX(e*.293),0x99492c,x,seaY+h+.075*span,z,-street,1,1,1,row)
      }
    }
    stone(0x785640,-.3,0,.22,13,1.56,5.34)
    stone(0xe6c28d,-6.7,0,1.07,.78,.23,5.39)
    // Build in strips, occasionally pulling the front wall back into a
    // workshop yard or raising a lane to meet the hillside behind the port.
    const pier=i%9===0, villa=i%11===6
    const slope=.57+.42*Math.sin(.67*i)+.26*Math.cos(1.64*i)
    const arcade=i%4===2, end=i===47||i===59
    for(let j=0;j<3;j++){
      const shed=!j&&i%14===1
      const h=3.54+1.45*random()+j*(.34+slope*2.31+random()*.96)+(arcade?1.19:0)
        +j*(.54*Math.sin(.53*i+j)+.52*Math.cos(1.36*i-.87*j))
      const d=j*5.44+2.54*random()+(j===0&&pier?2.2:j===2&&i===46?2.7:0)
      const clay=random(),limestone=clay>.65?0xffeaca:clay>.4?0xdfb77c:clay>.18?0xcc9467:0xb65736
      // Reserve lots for the larger sheds, colonnades and gates. Always
      // take the same four samples per plot to preserve the sea texture.
      if(j?end||Math.abs(angle)>1.66:i%7===2)continue
      if(j===1&&(Math.abs(i-20)<3||Math.abs(i-37)<2||Math.abs(i-55)<2||Math.abs(i-83)<2))continue
      row=j
      offset=shed?-2.02:0
      street=angle+(end?0:j?.58:.17)*Math.sin(i*.77+1.7*j)
      front=d-2.66
      const width=shed?7.94:4.06+.30*j+.31*Math.sin(i*1.8)
      stone(limestone,d,0,h/2,6.1,h,width)
      stone((j===0&&i%5===0)||pier?0xb4522d:clay<.19?0xffd9a7:clay<.39?0x234e73:0xffe1ae,d,0,h,6.44,.26,width+.26)
      if(j>0&&i%5!==1&&h>6.31){
        // Parapets, wind screens and stair heads cut an irregular line against the sky.
        const u=Math.sin(3*i+j)*.9
        stone(0xd39658,d-.67,u,h+.39,2.7,.68,1.1+clay*1.42)
        if(i%4===0)stone(0x854e29,d-.76,u,h+.96,.33,.84,.42)
      }
      if(villa && j===2) {
        stone(0xf7e4ca,d-.39,0,h+1.22,5.8,2.46,4.22)
        stone(0xffebc1,d-.39,0,h+2.56,6.26,.3,4.59)
        for(const u of [-.56,1.23])stone(0x64422b,d-3.40,u,h+1.51,0,.96,.62)
      }else if(j===2&&i%5===1)gable(d,h+.14,width+.32)
      if(shed) {
        stone(0x946c49,d-3.14,0,h*.5+.37,0,h-1.30,width-.39)
        for(let k=-3;k<=3;k+=2)if((i+k)%3)stone(0x3c2c1e,d-3.23,k*.89,2.12,0,2.26,1.24)
        for(let k=-2;k<=2;k++)stone(0xfce1b2,d-3.32,k*1.78,h*.5,.32,h-.26,.31)
      } else if(j===0) {
        const u=arcade?0:.51*Math.sin(i*2.11),span=arcade?3.46:2.39
        if(i%5===0)stone(0xa8592c,d-3.14,0,1.43,0,.83,width-.32)
        stone(i%3?0x432e26:0x93503d,d-3.31,u,2.13,0,2.27,arcade?3.16:1.18)
        if(!end&&((i%3&&i%4!==1)||arcade)) {
          stone(0xbd915e,d-3.22,u,2.2,0,2.43,span-.16)
          stone(arcade?0xa34f2c:0xffd2a3,d-3.74,u,3.35,1.72,.21,span)
          for(const side of [-1,1]) stone(0xefd6b8,d-4.33,u+side*span*.41,2.09,.22,2.2,.23)
        }
      }
      if(!shed&&h>5.28) {
        const n=1+(i+j)%3
        for(let k=1;k<=n;k++)stone((k+i)%4?0x4d3729:0x974731,d-3.15,
          width*(k/(n+1)-.5),h-1.18,0,n===1?1.2:.93,n===3?.55:.73)
      }
    }
    row=-1
    offset=0
    street=angle
    front=0
    if(i%7<3||pier||end){
      // A cluster of jars and timber along the sun-baked lip of the quay.
      const reach=-6.13+Math.sin(i)*.13
      for(let k=-2;k<=2;k++) {
        const h=.27+.31*Math.cos(3*i+k)**2
        stone(k===1?0xdda361:0x563626,reach+.21*k,.46*k,1.12+h*.5,.42,h,.41)
      }
      stone(0x5c3920,-7.01,1.21,.79,.22,1.83,.24)
    }
    if(!pier&&(i%11===4||i%7===0||end)) {
      // Low moored lighters with yards down. Their stays cross the shadowed
      // shop fronts, setting the human scale of the upper storeys.
      const d=-8.7+.82*Math.sin(3*i),u=.36*Math.sin(i*1.82)
      const [x,z]=place(d,u),h=4.2+Math.sin(i*1.41)*1.03
      const yaw=-angle+Math.cos(i*2.31)*.14
      const hull=new THREE.SphereGeometry(1,8,4,0,Math.PI*2,Math.PI*.48,Math.PI*.52)
      add(hull.scale(.79,.97,2.72),0x3c261c,x,seaY+.66,z,yaw)
      stone(0xa97649,d,u,.59,.94,.19,5.27)
      stone(0x603118,d,u,h*.5,.125,h,.135)
      stone(0xdabb88,d,u,h*.56,.16,.21,3.22)
      for(const side of [-1,1]){
        const [x,z]=place(d,u+1.19*side)
        const drop=h-.81
        add(new THREE.BoxGeometry(.067,Math.hypot(drop,2.38),.062).rotateX(-side*Math.atan2(2.38,drop)),
          0x593421,x,seaY+.7+drop*.5,z,-angle)
      }
    }
    if(pier){
      stone(0x8a5630,-9,0,.63,5.03,.32,2.14)
      for(const d of [-11.17,-8.24])for(const u of [-.81,.81]) stone(0x5f3d25,d,u,.43,.36,1.54,.31)
      const [x,z]=place(-9.56,2.23)
      add(new THREE.SphereGeometry(1,7,4).scale(.74,.77,3.65),0x622c1b,x,seaY+.18,z,-angle)
      stone(0x8c5435,-9.56,2.23,2.49,.18,4.73,.22)
      stone(0x633b29,-9.56,2.23,4.54,.19,.23,3.89)
    }
    if(i%4===0||i%13===2||i===31||i===32||i===46||i===62){
      // The windward crown tapers with an uneven tip and broken shoulders.
      function crown(size:number,h:number,seed:number) {
        const g=new THREE.SphereGeometry(1,6,6)
        const p=g.getAttribute('position')
        for(let k=0;k<p.count;k++){
          const x=p.getX(k),y=p.getY(k),z=p.getZ(k)
          const r=size*(.91+.31*Math.sin(seed+13*x+7*y+5*z))*(1-.24*y)
          p.setXYZ(k,x*r+.29*(y*y+y),y*h+.22*Math.sin(8*z+seed),z*r)
        }
        g.computeVertexNormals()
        return g
      }
      const [x,z]=place((i===31||i===46||i===62)?-4.23:3.8,.72)
      const height=2.72+1.31*Math.sin(i*.923)
      add(crown(.92,height+1.58,i),0x355133,x,2.75,z)
      for(let j=-1;j<=1;j++) {
        const [x,z]=place(((i===31||i===46||i===62)?-3.6:3.4)+Math.sin(i+j),1.38*j+.36)
        const g=crown(1.5,1.24+.29*Math.cos(i+j),i+j)
        add(g,j?0x75813a:0x475c2e,x,1.92+.72*Math.cos(i+j),z)
      }
    }
    if(i%11===5||i===46||i===60){
      const [x,z]=place(-4.6,1.23)
      const h=6.5+1.74*Math.sin(i*.89)
      add(new THREE.CylinderGeometry(.139,.30,h,6),0x79522e,x,seaY+h*.5+1,z)
      for(let j=0;j<11;j++){
        const a=j*2.391+.57*i,tip=1.38*Math.sin(1.4*j+i)-.48
        const blade=new THREE.PlaneGeometry(1,1,6,2)
        const p=blade.getAttribute('position')
        for(let k=0;k<p.count;k++){
          const u=p.getX(k)+.5,v=p.getY(k),bow=Math.sin(Math.PI*u)
          p.setXYZ(k,u*(2.42-.41*tip),(1.24-.82*Math.abs(v))*bow+tip*u-.18*Math.cos(17*u+j),-v*(.051+.82*bow))
        }
        blade.computeVertexNormals()
        add(blade,j%2?0x5f7835:0x857629,x,seaY+h+.93,z,a)
      }
    }
    if(i===20||i===37){
      const n=i===20?5:3
      const length=2*n*1.67+2.16
      stone(0xe9c896,7.5,0,3.17,7.33,6.34,length)
      stone(0x664b34,7.5,0,8.5,2.1,4.62,length-.33)
      stone(0xa9462b,7.5,0,11.22,7,.36,length+.52)
      stone(0x244569,7.5,0,10.95,7,.23,length+.47)
      stone(0xffe2b8,7.5,0,10.63,6.71,.58,length)
      stone(0xffdaa1,4.78,0,6.4,1.4,.39,length+.34)
      if(i===37){
        stone(0x58372b,3.68,0,2.58,.28,3.2,2.33)
        stone(0xffdeac,3.42,0,4.31,1,.34,3.36)
        gable(7.5,11.5,length)
      }
      for(let j=-n;j<=n;j++) {
        stone(0xffebc1,4.78,j*1.67,10.24,.95,.35,.96)
        const [x,z]=place(4.78,j*1.67)
        add(new THREE.CylinderGeometry(.29,.39,4.23,6,1,true),0xffdda8,x,seaY+8.34,z)
      }
    }
    if(i===83){
      // Stepped square harbour gate. The first tier lands at quay level.
      stone(0xc97751,6.5,0,3.79,8.2,7.58,8.32)
      stone(0xffe6c1,6.5,0,7.48,8.64,.42,8.79)
      stone(0xf6d4a6,6.5,0,9.62,6.8,4.38,6.84)
      stone(0xfdca8e,6.5,0,11.9,7.46,.58,7.73)
      for(const u of [-1.83,0,1.83]){
        stone(0x66422d,3.01,u,9.86,.16,2.63,.77)
        stone(0xb96d42,6.5,u,12.83,1.61,1.42,1.21)
      }
    }
  }
  const {box,add}=batch
  // Strabo 17.1.6 places the white, many-storeyed Pharos on a rock at
  // the entrance. Later descriptions suggest tapering square, octagonal,
  // then round stages. These dimensions are a compressed distant view.
  // Right on sailing in (17.1.9), so left looking outward. Keep the
  // reflected foot at the same bearing on the 108 m proxy water rim.
  const x=-136,z=-38.9,angle=-.2164,c=Math.cos(angle),s=Math.sin(angle)
  function block(u:number,y:number,v:number,w:number,h:number,d:number,tint:number) {
    box(tint,x+u*c+v*s,y,z+v*c-u*s,w,h,d,angle)
  }
  for(let i=0;i<33;i++){
    const a=i*2.399,r=Math.sqrt(1+i)*1.75
    const h=.93+.4*Math.sin(2*i)+.56*(1-r/10)
    const g=new THREE.OctahedronGeometry().rotateY(a).scale(1.9,h,2.68)
    add(g,i%3?0x705644:0x9e7e5e,x+Math.cos(a)*r,seaY+.12,z+Math.sin(a)*r*1.22)
  }
  for(let i=0;i<5;i++)block(0,seaY+.61+i*.34,0,13.7-i*.75,.54,14.5-i*.85,0xc8a781)
  block(0,.59,0,7.8,1.68,7.8,0xf0cf95)
  block(0,1.43,0,8.11,.25,8.11,0xffebcb)
  const lower=new THREE.CylinderGeometry(3.59,4.4,13.21,4,3,true).rotateY(Math.PI/4)
  add(lower,0xffedd0,x,7.91,z,angle)
  for(let i=0;i<6;i++){
    const q=3.066-i*.075,y=2.93+1.82*i
    for(const e of [-1,1]){
      block(q,y,e*.99,.33,.89,.27,0x33271d)
      block(e*.99,y,q,.27,.89,.33,0x33271d)
    }
  }
  block(3.06,2.42,0,.23,1.98,1.03,0x492d16)
  block(3.2,3.51,0,.54,.23,1.69,0xffe8b8)
  block(0,13.78,0,5.66,.29,5.66,0xbd9160)
  block(0,14.17,0,5.93,.52,5.93,0xffefc8)
  block(0,14.55,0,6.22,.26,6.22,0xfff8e5)
  for(const u of [-1,1])for(const v of [-1,1]){
    block(u*2.68,14.88,v*2.68,.56,.63,.56,0xe7c599)
    block(u*2.68,15.36,v*2.68,.22,.43,.19,0x755f3f)
  }
  add(new THREE.CylinderGeometry(1.4,1.69,5.46,8),0xffefd4,x,17.32,z)
  add(new THREE.CylinderGeometry(1.83,1.54,.48,8),0xffedca,x,20.14,z)
  add(new THREE.CylinderGeometry(.53,.62,1.97,8),0x392919,x,21.27,z)
  for(let k=0;k<8;k++){
    const a=k*Math.PI/4
    add(new THREE.CylinderGeometry(.098,.13,1.99,5,1,true),0xffefcc,x+.96*Math.cos(a),21.29,z+.96*Math.sin(a))
  }
  add(new THREE.CylinderGeometry(1.14,1.23,.32,12),0xdcb077,x,22.39,z)
  add(new THREE.ConeGeometry(1.32,.65,10),0x806644,x,22.84,z)
  // Later coins show a figure above the lantern. Its identity is uncertain.
  add(new THREE.CylinderGeometry(.176,.27,1.37,6),0x473522,x,23.71,z)
  add(new THREE.SphereGeometry(.167,6,4),0x594837,x,24.51,z)
  block(.1,24.23,-.31,.14,.14,.66,0x594837)
  block(.1,23.93,-.6,.079,1.96,.079,0x72563d)
  sailboat(batch,...moorings[1])
  batch.finish(masonry).name='Shoreline • Pharos'
}

// Square sails, curved strakes and a steering oar. The first three hulls
// rock independently and supply the water pass with their actual positions.
type Rig='barge'|'skiff'|'merchant'
function sailboat({add}:Batch,x:number,z:number,s:number,yaw:number,trim:number,rig:Rig) {
  const point = (u:number,h:number,d=0,angle=yaw) => new V(
    x+s*(u*Math.cos(angle)+d*Math.sin(angle)),seaY+h*s,z+s*(d*Math.cos(angle)-u*Math.sin(angle)))
  const up=new V(0,1,0)
  const courses:[number,number,number][]=[]
  function timber(a:THREE.Vector3,b:THREE.Vector3,r:number,tint=0x713c29,tip=r) {
    const axis=b.clone().sub(a),mid=a.clone().lerp(b,.5)
    const g=new THREE.CylinderGeometry(tip*s,r*s,axis.length(),6,1,true)
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up,axis.normalize()))
    add(g,tint,mid.x,mid.y,mid.z)
  }
  function strip(tint:number,n:number,m:number,vertex:(u:number,v:number)=>THREE.Vector3,linen=false,wet=false) {
    const p:THREE.Vector3[]=[],indices:number[]=[],shade:number[]=[]
    for(let j=0;j<=m;j++) for(let i=0;i<=n;i++){
      const k=p.length
      const u=i/n*2-1,v=j/m
      p.push(vertex(u,v))
      shade.push(linen?(x?1.1:1.87):wet?.09+.63*v*v*(1-.23*u*u):.69+.28*v)
      if(i&&j) indices.push(k-2-n,k-1-n,k-1,k-1,k-1-n,k)
    }
    const g=new THREE.BufferGeometry().setFromPoints(p).setIndex(indices)
    g.setAttribute('shade',new THREE.Float32BufferAttribute(shade,1))
    g.computeVertexNormals()
    // Keep the same distance haze on the anchored hull, crew and rigging.
    if(x||z)g.translate(-x,0,-z)
    return add(g,tint,x,0,z)
  }
  const cargo=rig==='barge', furled=rig==='skiff'
  const yard=cargo?1.24:furled?.97:1.018+(yaw-1.15)*.38
  const mast=cargo?5.22:furled?3.45:4.83
  const curve=(u:number)=>.395+.35*u**4-.15*u**3
  const hull=(u:number,v:number,side:number)=>point(u*(2.64+.3*v),
    curve(u)+v,.68*side*(1-u**2)*(1+.42*v))
  const plank=cargo?0x492e23:furled?0xb27946:0x75301a
  function fitting(p:THREE.Vector3,tint:number,w:number,h:number,d:number){
    add(new THREE.BoxGeometry(w*s,h*s,d*s),tint,p.x,p.y,p.z,yaw)
  }
  function oval(p:THREE.Vector3,tint:number,w:number,h:number,d:number){
    add(new THREE.SphereGeometry(1,7,4).scale(w*s,h*s,d*s),tint,p.x,p.y,p.z,yaw)
  }
  for(const side of [-1,1]) {
    strip(plank,12,2,(u,v)=>hull(u*side,v*1.03-.99,side),false,true)
    for(const a of [-.27,-.132,-.009]) strip(0x231913,12,1,(u,v)=>hull(u*side,a+.022*v,1.037*side))
    strip(trim,12,1,(u,v)=>hull(u*side,.04+.11*v,side))
    strip(0xffd78d,12,1,(u,v)=>hull(u*side,.15+.052*v,side))
    strip(0x583127,12,1,(u,v)=>hull(u*side,.203+.048*v,side))
    // Raised quarter rail, upswept stern and blade of the steering oar.
    let last=hull(-.904,.482,side*.949)
    for(let i=-4;i<=5;i++){
      const a=i*.181
      const next=hull(a,.45-.04*a,side*.949)
      timber(hull(a,.156,side),next,.026,0x5a361c)
      timber(last,next,.021,0x936640)
      last=next
    }
    timber(point(-2.59,.73,side*.035),point(-2.82,1.61,side*.015),.068,plank,.046)
    timber(point(-2.82,1.61,side*.015),point(-2.79,1.79,side*.012),.046,trim,.064)
    timber(point(2.62,.55,side*.033),point(2.71,.982,side*.03),.072,plank,.046)
    timber(point(-1.39,.915,side*.38),point(-2.41,-.06,side*.9),.028,0x67331c,.054)
    // Keep the stays behind the billowing cloth and land them on the rail.
    const anchor=furled||side*(yaw-yard)>0?hull(.93*side,.18,0):hull(.16*side,.18,-1)
    timber(point(0,mast-.24),anchor,.014)
    // A painted eye near the prow, visible on either tack.
    oval(point(2.07,.491,.256*side),0xffda91,.131,.055,.053)
    oval(point(2.075,.492,.303*side),0x34221c,.041,.035,.023)
    // A pair of oars rests across the thwarts beside the cargo.
    if(furled){
      const p=point(1.32,.745,.42*side)
      timber(point(-1.18,.745,.42*side),p,.031,0x764328)
      timber(p,point(1.86,.772,.38*side),.045,0x9e5c2e,.084)
    }
  }
  strip(0x5f3927,12,1,(u,v)=>hull(u,.161,1-2*v))
  timber(point(0,.5),point(0,mast),.064,0x734728,.028)
  for(let i=0;i<3;i++) fitting(point(.28+.51*i,.67),0x4e301c,.12,.088,1.09-.11*i)
  for(let i=0;i<(cargo?5:2);i++){
    const u=.27+.414*(i%3),d=i<3?-.174:.18
    oval(point(u,.676,d),i%2?0xc7763d:0xb76536,.151,.241,.151)
    timber(point(u,.796,d),point(u,.993,d),.081,0xae5427,.064)
    for(const side of [-1,1]){
      const loop=point(u+.157*side,.93,d)
      timber(point(u+.05*side,.941,d),loop,.019,0xa95929)
      timber(loop,point(u+.12*side,.811,d),.019,0xa95929)
    }
  }
  // A helmsman behind the yard, with the tiller passing over the stern.
  const seat=-1.69,tunic=cargo?0x7a421a:0x998064
  oval(point(seat+.113,.698,.07),tunic,.236,.091,.156)
  oval(point(seat,.882,.07),tunic,.158,.284,.151)
  oval(point(seat+.034,1.224,.07),0x72422c,.089,.115,.079)
  oval(point(seat+.113,1.21,.07),0xa86342,.041,.034,.03)
  oval(point(seat+.01,1.303,.07),0x241712,.103,.076,.091)
  for(const side of [-1,1]){
    const elbow=point(seat+.08,.887,.07+.224*side)
    timber(point(seat,1.036,.07+.097*side),elbow,.083,tunic,.064)
    timber(elbow,point(-1.39,.915,.38*side),.056,0xa86037,.04)
  }
  if(rig==='merchant'){
    // A second sailor braces against the stay beneath the foot.
    oval(point(.966,.854,-.037),0x884627,.133,.254,.104)
    oval(point(.921,1.117,-.045),0x924f2e,.082,.103,.075)
    oval(point(.945,1.177,-.052),0x201818,.098,.062,.084)
    timber(point(.953,.981,-.056),point(.802,.841,.185),.059,0x7c3f21)
    timber(point(.802,.841,.185),point(.72,.991,.387),.038,0x975432)
    timber(point(.994,.981,-.142),point(1.106,.802,-.32),.054,0x7c3f21)
    timber(point(1.106,.802,-.32),point(1.344,.829,-.427),.04,0x975432)
    for(const u of [-1.05,-.781,-.495,-.227])
      timber(point(u,.646,-.5),point(u,.669,.423),.128,0x8b572e,.097)
  }
  if(furled||cargo) {
    // Arched linen shelter over the hold. The sides stay open.
    const w=furled?.638:.472
    const center=furled?-.735:-.699, h=furled?1.37:1.29
    for(const a of [-1,1])for(const b of [-1,1]){
      timber(point(center+w*a,.61,b*.44),point(center+w*a,h,b*.506),.027)
    }
    for(let j=0;j<5;j++) strip(j%2?0xe1a344:0xffe3a6,2,5,
      (u,v)=>point(center+w*(-.8+j*.4+.202*u),h+.139*Math.sin(v*Math.PI),1.12*v-.56))
  }

  const width=cargo?1.99:furled?1.67:1.74
  const rise=cargo?-.32:furled?-.08:.19
  const crown=furled?2.39:mast-.79
  const top=(u:number)=>point(u*width,crown+u*rise,.075,yard)
  timber(top(-1.071),top(1.071),.042)
  for(const side of [-1,1]) timber(top(side),point(0,mast-.12),.017)
  if(furled){
    // Canvas bundled under the lowered yard with short contrasting ties.
    for(let i=0;i<7;i++){
      const u=i*2/7-1
      const a=top(u),b=top(u+2/7),mid=a.clone().lerp(b,.5)
      mid.y-=.049*s
      timber(a,mid,.065,0xf7dda9,.15)
      timber(mid,b,.15,0xffe5b1,.065)
      timber(a.clone().lerp(b,.04),a.clone().lerp(b,.13),.11,trim)
    }
    return courses
  }
  // Foot and leeches stretch into the sheets. The belly moves downwind,
  // with each pair of head lashings holding back a little of the cloth.
  const drop=cargo?2.76:2.54
  const sail=(u:number,v:number)=>{
    const arch=Math.sin(v*Math.PI),a=1-u*u
    const gathering=.5-.5*Math.cos(7*Math.PI*(u+1))
    const billow=.107+(.33+.47*a+.056*gathering)*arch+.19*v+.28*a*v
    return point(u*(width-.044-.11*arch)+v*(cargo?.36:-.18),
      crown-.083+u*rise-drop*v+v*v*(.17*a-(cargo?.095:.17)*u)
      -.039*gathering*(1-v)+.017*Math.sin(15*u-1)*v*v*a,billow,yard)
  }
  for(const side of [-1,1]){
    timber(sail(side,1),hull(.84*side,.18,1),.016)
    timber(top(side),hull(.89*side,.26,-1),.011)
  }
  for(let i=-7;i<=7;i+=2)timber(top(i/7),sail(i/7,.022),.018,0x805438)
  const n=x?14:28
  function cloth(tint:number,high:number,low:number,folds=2) {
    const start=strip(tint,n,folds,(u,v)=>sail(-u,high+v*(low-high)),true)
    if(!x)for(let j=0;j<=folds;j++)for(let i=0;i<=n;i++)
      courses.push([start+j*(n+1)+i,3-2*i/n,high+(low-high)*j/folds])
  }
  if(cargo) {
    cloth(0xeac489,0,.142)
    cloth(0xc07332,.142,.24)
    cloth(0xf6d396,.24,.702,6)
    cloth(0xc07834,.702,.896)
    cloth(0xe3b273,.896,.948)
    cloth(trim,.948,1,1)
  } else {
    cloth(0xfff5da,0,.928,x?8:16)
    cloth(trim,.928,1,1)
    const pennant=strip(0x963314,10,1,(u,v)=>point(.03+.46*(u+1),mast-.09-.16*(v+.36*u),
      .023*(u+1)*Math.sin(6*u),yard))
    if(!x)for(let i=0;i<22;i++)courses.push([pennant+i,-1,(i%11)/10])
  }
  return courses
}

// One program for the moving vessels. Shade in the moving cloth's frame
// so the seams stay sewn to the linen. The mast casts a soft tapering shadow
// through the cloth. Only the belly and free foot can lift in a gust.
function squareRig(mesh:THREE.Mesh<THREE.BufferGeometry,THREE.MeshBasicMaterial>,
    panels:[number,number,number][],t:{value:number},noise:{value:THREE.Texture|null}) {
  const uv=new THREE.Float32BufferAttribute(mesh.geometry.getAttribute('position').count*2,2)
  for(const [k,u,v] of panels)uv.setXY(k,u,v)
  mesh.geometry.setAttribute('sail',uv)
  mesh.geometry.computeVertexNormals()
  mesh.material.onBeforeCompile=shader=>{
    shader.uniforms.clock=t
    shader.uniforms.dye=noise
    const shared='varying vec4 cloth;uniform float clock;\n'
    shader.vertexShader=shared+'attribute vec2 sail;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float depth=distance((modelMatrix*vec4(position,1.)).xyz,cameraPosition);
      cloth=vec4(sail,0.,.26*smoothstep(19.,106.,depth));
      if(sail.x<-.5){
        float wave=5.4*clock-11.*sail.y;
        transformed.xyz+=sail.y*vec3(.052*sin(wave),.071*cos(wave),.062*sin(7.*sail.y-3.2*clock));
      }
      if(sail.x>.5){
        float u=sail.x-2.,v=sail.y;
        float gust=sin(3.2*clock+9.*u-4.*v);
        float flap=sin(clock*1.4-v*5.+3.*u);
        transformed.xyz+=vec3(.076*flap,.023*gust,.033*flap)*(1.-u*u)*v;
        float incidence=dot(mat3(modelMatrix)*normal,normalize(vec3(1.,-.75,.6)));
        cloth.z=.27+.51*abs(incidence)+.043*flap-.032*gust;
      }`)
    shader.fragmentShader=shared+'uniform sampler2D dye;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      if(cloth.x>.5){
        float u=cloth.x-2.,v=cloth.y,side=abs(u),centre=1.-u*u;
        vec3 thread=texture2D(dye,cloth.xy*vec2(.071,.036)).rgb-.5;
        float arch=sin(3.14159*v);
        float aloft=(.15+.64*arch+.33*v);
        float pull=u+.21*v+.04*sin(3.*v+u);
        float ridge=sin(24.*pull+.2*thread.x)*sin(9.*(pull+.75*v));
        float rib=sin(44.*pull+1.12*v+.3*thread.y);
        float fan=cos(41.*atan(1.1-v,1.03-side)+.36*thread.x);
        float mast=1.-smoothstep(.016,.027+.037*aloft,abs(u+.057*aloft));
        float seam=abs(fract(3.5*(1.+u)+.5)-.5);
        float warp=1.-smoothstep(.01,.025+fwidth(u)*3.7,seam);
        float weft=1.-smoothstep(.017,.065+fwidth(v)*6.,abs(fract(6.*v+.5)-.5));
        float hem=1.-smoothstep(.012,.035,min(1.-side,min(1.-v,v)));
        float density=(1.-.28*mast)*(1.-.22*warp)*(1.-.17*weft)*(1.-.32*hem);
        density*=1.+(.32*ridge+.12*rib)*(1.-arch*.75)+.16*fan*v*side+.13*thread.g;
        float beam=.51+.53*smoothstep(-1.,.19,u-.07*v+.24*arch);
        outgoingLight*=density*cloth.z*beam*(.88+.18*centre);
        outgoingLight+=vec3(.064,.052,.042)*max(0.,-u);
      }
      outgoingLight=mix(outgoingLight,vec3(.384,.457,.503),cloth.w);
      #include <opaque_fragment>`)
  }
}

function courtyard({box,add}:Batch) {
  box(0xad7e5b,-1,-1.61,-38,22,2.97,20)
  box(0xd6ad85,-1,-.24,-38,22,.43,20)
  box(0x743e2e,-1,-.43,-28,22,.18,.23)
  box(0xffdda3,-1,-.24,-28,22,.17,.29)
  for(let x=-11.47;x<-6.5;x+=2.09){
    box(0xc89667,x,-1.51,-28,.61,2.31,.62)
    box(0xffdfb3,x,-.48,-28,.72,.26,.76)
  }
  // Light falls away under the portico and in the undercuts of each bed.
  // Keep this relief in the static batch, beyond the hall's sun map.
  function wash(g:THREE.BufferGeometry,c:number,x:number,y:number,z:number,
      light:(u:number,v:number)=>number) {
    const uv=g.getAttribute('uv'),s=[]
    for(let i=0;i<uv.count;i++) s.push(light(uv.getX(i),uv.getY(i)))
    g.setAttribute('shade',new THREE.Float32BufferAttribute(s,1))
    add(g,c,x,y,z)
  }
  for (const [x,z] of grove) {
    add(new THREE.CylinderGeometry(1.57,1.63,.107,32),0x63402b,x,.031,z)
    add(new THREE.CylinderGeometry(1.54,1.57,.053,32),0xbe8255,x,.096,z)
    wash(new THREE.CylinderGeometry(1.54,1.49,.32,48,3,true),0xda9667,x,.256,z,
      (u,v)=>(.29+.72*Math.sin(Math.PI*v))*(.94+.13*Math.cos(24*Math.PI*u)))
    add(new THREE.CylinderGeometry(1.55,1.54,.042,32),0x814229,x,.39,z)
    add(new THREE.CylinderGeometry(1.61,1.56,.086,32),0xffddac,x,.45,z)
    add(new THREE.CylinderGeometry(1.58,1.61,.036,32),0xffebc8,x,.511,z)
    add(new THREE.CylinderGeometry(1.47,1.48,.042,32),0x473020,x,.51,z)
  }
  function shaft(x:number,z:number,h:number){
    const g=new THREE.CylinderGeometry(.291,.356,h-.28,24,5,true)
    const p=g.getAttribute('position'),uv=g.getAttribute('uv')
    for(let j=0;j<p.count;j++) {
      const k=1+.056*Math.sin(uv.getY(j)*Math.PI)-.046*(j%25%2)
      p.setXYZ(j,p.getX(j)*k,p.getY(j),p.getZ(j)*k)
    }
    wash(g,0xffe7c8,x,h*.5+.14,z,(u,v)=>
      (.21+.79*Math.sin(Math.PI*v))*(.89+.11*Math.cos(24*Math.PI*u))*(z< -42?.73:1))
    box(0x9a6749,x,.032,z,.97,.076,.97)
    box(0xcba582,x,.122,z,.92,.112,.92)
    add(new THREE.CylinderGeometry(.405,.445,.099,12),0xd9b186,x,.213,z)
    add(new THREE.CylinderGeometry(.369,.38,.061,12),0x9b5831,x,.284,z)
    add(new THREE.CylinderGeometry(.368,.391,.076,16),0xf2d9b2,x,.362,z)
  }
  function panel(x:number,z:number,side:number){
    const g=new THREE.PlaneGeometry(2.36,2.61,side?8:6,6).rotateY(-side*Math.PI/2)
    wash(g,side?0xffe4bb:0xe2a567,x,2.72,z,(u,v)=>
      (.41+.32*Math.sin(Math.PI*u))*(.89-.71*v*v)*
      (1+.082*Math.sin(u*45+x+z)*Math.sin(v*18))*(side===1?.73:1))
    // A narrow painted border within the shaded plaster panel.
    const X=x-.035*side,Z=side?z:z+.035
    for(const e of [-1,1]){
      box(0x854227,X+(side?0:e*1.07),2.72,Z+(side?e*1.07:0),.046,2.35,.046)
      box(0x854227,X,2.72+e*1.16,Z,side?.046:2.17,.043,side?2.17:.046)
    }
  }
  for (const side of [-1,1]) {
    box(0xab8060,8.28*side,2.5,-38,1.44,5,20)
    box(0x295260,8*side,.526,-27.93,2.1,1.06,.16)
    box(0xf1b964,8*side,1.081,-27.927,2.12,.079,.163)
    box(0xbd6e3c,8*side,2.799,-27.95,1.62,2.77,.135)
    box(0xfed89b,8*side,2.799,-27.937,1.45,2.57,.148)
    box(0xfbe6b1,8*side,.111,-27.856,2.17,.232,.215)
    for(const u of [-.955,.955]) box(0xffdeae,8*side+u,2.43,-27.936,.214,4.65,.235)
    box(0xe1b784,7.71*side,5.03,-38,3.01,.37,20.2)
    box(0x8e4d23,7.71*side,4.76,-38,2.78,.23,20.1)
    box(0xb64c2d,7.72*side,5.33,-38,3.17,.23,20.23)
    box(0xffeac1,7.72*side,5.49,-38,3.32,.14,20.32)
    box(0x674230,7.24*side,.052,-38,.8,.15,20)
    box(0x192d38,7.56*side,.58,-38,.24,1.15,20)
    box(0x5b3525,7.56*side,4.51,-38,.31,.51,20)
    for(const y of [1.16,1.24,4.22]) box(0xc88649,7.56*side,y,-38,.32,.053,20)
    for (let i=0;i<5;i++) {
      const z=-30.14-i*3.31
      box(0x94452b,7.56*side,2.72,z,.11,2.74,2.52)
      panel(7.48*side,z,side)
      wash(new THREE.PlaneGeometry(3.3,.98,6,3).rotateY(-side*Math.PI/2),
        0x295264,7.43*side,.63,z,(u,v)=>(.27+.73*v)*(.46+.54*Math.sin(u*Math.PI)))
      const X=6.4*side,Z=z+1.62
      shaft(X,Z,4.2)
      add(new THREE.CylinderGeometry(.48,.31,.323,16),0x266170,X,4.33,Z)
      add(new THREE.CylinderGeometry(.333,.341,.073,16),0xbb6535,X,4.154,Z)
      box(0xffdcaa,X,4.53,Z,1,.24,1)
    }
  }
  box(0x905032,0,2.6,-47,18,5.2,.5)
  box(0x16323b,0,.55,-46.65,15.2,1.21,.32)
  box(0x99582e,0,1.18,-46.65,15.2,.062,.39)
  box(0x4b2c1f,0,5.22,-45,15.2,.32,4.1)
  box(0x68422d,0,.008,-44.43,15.2,.053,4.85)
  wash(new THREE.PlaneGeometry(15.2,4.8,30,6).rotateX(-Math.PI/2),0xac825d,
    0,.037,-44.42,(u,v)=>(.32+.28*(1-v))*(1-.46*Math.cos(12*u*Math.PI)**2))
  for(let i=-3;i<3;i++)panel(i*2.6+1.3,-46.67,0)
  for(let i=-2;i<=2;i++){
    const x=i*2.6
    shaft(x,-43,4.46)
    add(new THREE.CylinderGeometry(.513,.374,.31,16),0x24546d,x,4.53,-43)
    box(0xffe7c2,x,4.8,-43,1.08,.45,1.08)
  }
  box(0xffe4bb,0,5.44,-43,18,.87,2)
  box(0xbf6945,0,5.89,-43,18,.14,2.06)
  box(0x8d552c,0,5.15,-43,18,.13,2.05)
  box(0xffdcaa,0,6.02,-43,18.2,.15,2.17)
}

// The courtyard extends past the direct-light atlas. Project the actual
// leaf planes and twigs along the same sun onto a small paving texture.
function paving(scene:THREE.Scene,spray:HTMLCanvasElement) {
  const n=512,k=n/14
  const ground=document.createElement('canvas')
  ground.width=ground.height=n
  const c=ground.getContext('2d')!
  const mask=document.createElement('canvas')
  mask.width=mask.height=n
  const m=mask.getContext('2d')!
  const silhouette=document.createElement('canvas')
  silhouette.width=silhouette.height=96
  const copy=silhouette.getContext('2d')!
  copy.drawImage(spray,0,0,96,96)
  let seed=321
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  c.fillStyle='#906746'
  c.fillRect(0,0,n,n)
  for(let j=0;j<14;j++) for(let i=-1;i<10;i++) {
    const x=(i+(j%2)*.5)*n/10,y=j*k
    c.fillStyle=rand()>.5?'#ffd999':'#ffdfa6'
    c.fillRect(x+.35,y+.32,n/10-.76,k-.65)
    const tones=['#edca92','#e8be8b','#f5d699','#e8bf85','#f0ce98','#edcc9c']
    c.fillStyle=tones[Math.floor(rand()*tones.length)]!
    c.fillRect(x+.79,y+1,n/10-1.13,k-1.33)
    if(rand()>.54){
      const at=x+rand()*n/10
      c.strokeStyle='#63472762'
      c.lineWidth=.5
      c.beginPath()
      c.moveTo(at,y)
      c.lineTo(at+4*rand(),y+rand()*5)
      c.lineTo(at+8*rand(),y+rand()*13)
      c.stroke()
    }
  }
  for(let i=0;i<4200;i++){
    const r=.39+rand()**6*11
    c.fillStyle=rand()>.5?'#fffedd20':'#915c3216'
    c.beginPath()
    c.ellipse(rand()*n,rand()*n,r,r*.57,rand()*3.1,0,Math.PI*2)
    c.fill()
  }
  for(let j=0;j<5;j++)for(const side of [-1,1]){
    const x=(7+6.4*side)*k,z=(13.48-j*3.31)*k
    const shade=c.createRadialGradient(x,z,.43*k,x,z,1.23*k)
    shade.addColorStop(0,'#381b0df6')
    shade.addColorStop(1,'#562e0d00')
    c.fillStyle=shade
    c.fillRect(x-50,z-50,100,100)
  }
  for (const [x,z] of grove) {
    const a=(x+7)*k,b=(z+42)*k
    const g=c.createRadialGradient(a,b,k*1.628,a,b,k*2.28)
    g.addColorStop(0,'#2b1206')
    g.addColorStop(.12,'#471e0ca7')
    g.addColorStop(.48,'#53290f4d')
    g.addColorStop(1,'#51301100')
    c.fillStyle=g
    c.fillRect(a-95,b-95,190,190)
    for(let j=0;j<27;j++){
      const r=(1.67+rand()**2*1.34)*k,angle=rand()*Math.PI*2
      c.beginPath()
      c.ellipse(a+r*Math.cos(angle),b+r*Math.sin(angle),1.56,.62,rand()*3.142,0,Math.PI*2)
      c.fillStyle=j%3?'#607533a2':'#956c16b6'
      c.fill()
    }
  }
  m.fillStyle='#fff'
  m.fillRect(0,0,n,107)
  m.fillRect(0,0,k*6.15,n)
  const x=(p:THREE.Vector3)=>(p.x+p.y/.75+7)*k
  const z=(p:THREE.Vector3)=>(p.z+p.y*.8+42)*k
  function branch(a:THREE.Vector3,b:THREE.Vector3,r:number) {
    if(a.z>-27) return
    m.strokeStyle='#fff'
    m.lineWidth=2*r*k
    m.lineCap='round'
    m.beginPath()
    m.moveTo(x(a),z(a))
    m.lineTo(x(b),z(b))
    m.stroke()
  }
  function project(a:THREE.Vector3,b:THREE.Vector3,d:THREE.Vector3) {
    const x0=x(a),y0=z(a),dx=x(b)-x0,dy=z(b)-y0,ex=x(d)-x0,ey=z(d)-y0
    // Skip parallelograms wholly inside the already opaque wall shadow,
    // or beyond the paving. Retain a texel of filter margin along each edge.
    if(x0+Math.max(0,dx)+Math.max(0,ex)<k*6.15-1 || x0+Math.min(0,dx)+Math.min(0,ex)>n+1 ||
      y0+Math.max(0,dy)+Math.max(0,ey)<106 || y0+Math.min(0,dy)+Math.min(0,ey)>n+1)return
    m.setTransform(dx,dy,ex,ey,x0,y0)
    m.drawImage(silhouette,0,0,1,1)
    m.resetTransform()
  }
  function finish() {
    // Save just the trees and roofs for the rims and herbs. The low
    // planters cast their own shadows on the paving, never on themselves.
    const tree=document.createElement('canvas')
    tree.width=tree.height=256
    tree.getContext('2d')!.drawImage(mask,0,0,256,256)
    for(const [x,z] of grove){
      m.beginPath()
      m.arc((x+7.706)*k,(z+42.422)*k,1.61*k,0,Math.PI*2)
      m.fill()
    }
    m.globalCompositeOperation='source-in'
    m.fillStyle='#332c408e'
    m.fillRect(0,0,n,n)
    c.drawImage(mask,0,0)
    const map=new THREE.CanvasTexture(ground)
    map.colorSpace=THREE.SRGBColorSpace
    map.anisotropy=2
    const floor=new THREE.Mesh(new THREE.PlaneGeometry(14,14),new THREE.MeshBasicMaterial({map,fog:false,toneMapped:false}))
    floor.name='Court paving'
    floor.rotation.x=-Math.PI/2
    floor.position.set(0,0,-35)
    scene.add(floor)
    return new THREE.CanvasTexture(tree)
  }
  return {branch,project,finish}
}

// The sea breeze travels along the quay. Angle each leaf spray about the
// point where it joins the twig, keeping trunks and sheltered plants still.
function breeze(t:number) {
  return THREE.MathUtils.smoothstep(t,0,.55)*(.62*Math.sin(1.67*t)+.26*Math.sin(2.03*t)+.12*Math.sin(3.87*t))
}

// Two silent gulls above the rigging. The calls stay at the quay and inlet.
// One mesh in the same vertex colours as the boats. Dimensions in cm.
function gulls(scene:THREE.Scene,material:THREE.Material) {
  const {sin,cos}=Math
  // Tail fan through to bill. Each section gives fore, up, half-width, half-height and tone.
  const body=[[-29,1,8,.5,.46],[-14,0,4,3,.48],[0,0,8,7,.59],
    [14,1,5,4,.69],[21,4,5,6,.81],[25,4,2,1.6,.53],[32,3,.4,.3,.29]] as const
  const g=new THREE.BufferGeometry(),mesh=new THREE.Mesh(g,material)
  const ring=6,wingSize=13,trunk=body.length*ring,n=trunk+2*wingSize
  const p=new THREE.Float32BufferAttribute(n*6,3),c=new THREE.Float32BufferAttribute(n*6,3)
  g.setAttribute('position',p)
  g.setAttribute('color',c)
  const indices:number[]=[]
  for(const first of [0,n]){
    for(let j=0;j<trunk-ring;j++){
      const a=first+j,b=j%ring===ring-1?a-ring+1:a+1
      indices.push(a,b,a+ring,b,b+ring,a+ring)
    }
    for(const k of [first,first+trunk-ring])for(let i=2;i<ring;i++)indices.push(k,k+i-1,k+i)
    for(const k of [first+trunk,first+trunk+wingSize]){
      for(let j=k;j<k+7;j++)indices.push(j,j+1,j+2)
      for(const j of [7,8,9,7,9,10,8,9,11,9,10,12])indices.push(k+j)
    }
  }
  g.setIndex(indices)
  mesh.name='Harbour • gulls'
  mesh.userData.animated=true
  scene.add(mesh)
  return (t:number,reduced:boolean)=>{
    mesh.visible=!reduced
    if(reduced)return
    let k=0
    for(let i=0;i<2;i++) {
      // Two harmonics approximate equal arcs around the oblique ellipse.
      // Vary the gap and let both tracks drift a little between passes.
      const phase=.24*(t-13.4)-i*(.186+.032*sin(.414*t))+.11*sin(.187*t)
      const arc=2*phase-.36
      const a=phase-.13*sin(arc)+.021*sin(2*arc),u=cos(a),v=sin(a)
      const radius=23-i
      const X=-59+radius*u-8*v-1.5*sin(.113*t),Z=-10-38*v+3*sin(.167*t+.4)
      const dx=radius*v+8*u,dz=38*u,d=Math.hypot(dx,dz)
      const bank=.077+.24*(v-.18*u)**2+.024*sin(.63*t+2*i)
      const sb=sin(bank),cb=cos(bank)
      // The wrist leads, with a shorter swept hand on the recovery stroke.
      const power=THREE.MathUtils.smoothstep(sin((1.19+.12*i)*t+i)+.39*sin(.43*t+2*i),.61,1.05)
      const beat=(16.9-.34*i)*t+.57*sin(1.67*t+i)
      const arm=.14+power*.67*sin(beat),hand=-.24+power*.88*sin(beat-.69)
      const Y=9.25+1.48*i+1.05*sin(.385*t+1.15*i)-.018*power*sin(beat)
      const fold=.15*power*(1+cos(beat))
      // Roll about the breast before turning into the flight tangent.
      function point(x:number,y:number,z:number,tone:number){
        const span=x*cb-y*sb,lift=x*sb+y*cb
        p.setXYZ(k,X+.01*(span*dz-z*dx)/d,Y+.01*lift,Z-.01*(span*dx+z*dz)/d)
        const shade=tone+.145*(1-u)*(.54-tone)
        c.setXYZ(k++,z>=25?.77:.91*shade,shade,z>=25?.13:shade+.04)
      }
      for(const [z,y,w,r,tint] of body){
        for(let j=0;j<ring;j++){
          const q=2*Math.PI*j/ring
          point(w*cos(q),y+r*sin(q),z,tint*(1-.14*sin(q)))
        }
      }
      // Paired vertices on each chord end in two staggered dark primaries.
      for(const side of [-1,1]){
        function wing(upper:number,outer:number,z:number,tint:number){
          const reach=outer*(1-.62*fold)
          point(side*(upper*cos(arm)+reach*cos(hand)),2+.09*z+upper*sin(arm)+reach*sin(hand),
            z-fold*outer,tint)
        }
        wing(3,0,7,.45)
        wing(3,0,-11,.41)
        wing(19,0,5,.41)
        wing(19,0,-16,.37)
        wing(36,0,12,.35)
        wing(36,0,-7,.35)
        wing(36,21,6,.26)
        wing(36,20,-10,.25)
        wing(36,31,0,.08)
        wing(36,32,-8,.08)
        wing(36,30,-14,.12)
        wing(36,39,-13,.057)
        wing(36,36,-16,.067)
      }
    }
    p.needsUpdate=c.needsUpdate=true
    g.computeBoundingSphere()
  }
}

// Receiver lookup in the orthographic court projection used above.
const canopy=`
  uniform sampler2D canopy;
  float underTree(vec3 p){
    vec2 q=p.xz+p.y*vec2(1./.75,.8);
    return texture2D(canopy,vec2(7.+q.x,-28.-q.y)/14.).a;
  }
`

function harbourStone(material:THREE.MeshBasicMaterial,grain:THREE.Texture,cover:THREE.Texture) {
  // Reuse the mipmapped water grain. Geometric edges and height-dependent
  // salt stains on masonry follow the structure, independent of the viewer.
  material.onBeforeCompile=shader=>{
    shader.uniforms.plaster={value:grain}
    shader.uniforms.canopy={value:cover}
    shader.vertexShader='varying vec3 quay;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      quay=position;
    `)
    shader.fragmentShader=canopy+'uniform sampler2D plaster; varying vec3 quay;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 uv=vec2(quay.x*.82+quay.z,quay.y);
      vec3 dust=texture2D(plaster,.0071*uv,-.4).rgb-.5;
      vec2 grain=texture2D(plaster,vec2(.038,.015)*uv+.003*dust.rb,-.45).xy-.5;
      float wet=smoothstep(-2.34,-1.91,quay.y+.34*dust.r+.17*grain.y);
      float scatter=smoothstep(43.,126.,length(quay.xz));
      float stone=quay.y*2.62+.018*dust.z;
      float cut=1.-smoothstep(.012,.027+fwidth(stone),abs(fract(stone+.5)-.5));
      float stain=.963+(.17*dust.y+.21*grain.x+.1*dust.z)*(1.-.54*scatter);
      float salt=(.43+.57*wet)*(1.-.137*cut*(1.-.82*scatter));
      if(quay.z< -27.83 && quay.z> -42. && abs(quay.x)<5.5 && quay.y<.76)
        salt*=1.61-1.23*underTree(quay);
      outgoingLight*=salt*stain;
      // A small veil, brightest over the water looking towards the light.
      float sun=max(0.,-dot(normalize(quay.xz),vec2(.857,.514)));
      outgoingLight=mix(outgoingLight,vec3(.71,.679,.617),scatter*(.051+.126*pow(sun,8.)));
      #include <opaque_fragment>`)
  }
}

export function createHarbour(scene: THREE.Scene) {
  let seed = 594
  const random = () => ((seed = Math.imul(seed,1664525)+1013904223 >>> 0)/4294967296)
  const masonry=vertexPaint()
  coast(scene,random,masonry)
  const hulls:THREE.Vector4[]=[]
  // Unhurried, concentric tracks allow a long visit without reversing,
  // jumping at a loop boundary or drifting through the quay. Positive yaw
  // looks down -Z from the vessel's local +X axis.
  const clock={value:0},dye:{value:THREE.Texture|null}={value:null}
  const moving=([
    [-22.1,-43.5,.99,.312,0x24515a,'skiff'],
    [-25,-11.6,1.49,.207,0xa3391d,'merchant'],
    [-42,.2,1.86,.144,0x225761,'barge'],
  ] as const).map(([x,z,s,speed,trim,rig],i)=>{
    const vessel=scenery(scene)
    const radius=Math.hypot(x+54,z+20)
    const bearing=Math.atan2(-20-z,x+54),yaw=bearing+Math.PI/2
    const panels=sailboat(vessel,0,0,s,yaw,trim,rig)
    const mesh=vessel.finish()
    squareRig(mesh,panels,clock,dye)
    mesh.name='Harbour • '+rig
    mesh.userData.animated=true
    mesh.geometry.translate(0,-seaY,0)
    const contact=new THREE.Vector4()
    hulls.push(contact)
    return (seconds:number)=>{
      const t=seconds+2.96*i
      const turn=t*speed/radius
      const roll=.038*Math.sin((1.31-.09*i)*t)
      const pitch=.021*Math.sin((1.85+.14*i)*t)
      mesh.position.set(-54+radius*Math.cos(bearing+turn),seaY+.052*Math.sin(t*(1.89+.086*i)),
        -20-radius*Math.sin(bearing+turn))
      mesh.rotation.set(roll,turn+.022*Math.sin(t*.32),pitch,'YXZ')
      contact.set(mesh.position.x,mesh.position.z,Math.cos(yaw+mesh.rotation.y)/s,-Math.sin(yaw+mesh.rotation.y)/s)
    }
  })
  for(const animate of moving) animate(0)
  for(const [x,z,s,yaw] of moorings) {
    hulls.push(new THREE.Vector4(x,z,Math.cos(yaw)/s,-Math.sin(yaw)/s))
  }
  const {grain,ripple}=daylight(scene,random,hulls)
  dye.value=grain
  // A view between the first columns can reject the whole courtyard.
  const court=scenery(scene)
  courtyard(court)
  court.finish(masonry).name='Court'
  const batch=scenery(scene)
  batch.box(0xdcb184,-5.56,-1.47,-12.8,2.1,2.65,32.5)
  batch.box(0xffefce,-5.52,-.29,-12.8,2.5,.20,32.6)
  for(const z of quayTrees){
    const x=-5.95
    batch.add(new THREE.CylinderGeometry(.674,.723,.12,20),0xa36647,x,-.137,z)
    batch.add(new THREE.CylinderGeometry(.646,.663,.284,20),0xe4b06a,x,.056,z)
    batch.add(new THREE.CylinderGeometry(.679,.67,.064,20),0xfce6bb,x,.223,z)
    batch.add(new THREE.CylinderGeometry(.58,.58,.044,20),0x5d402a,x,.24,z)
  }
  const wind=scene.userData.quayWind=new THREE.Vector3()
  const cover=createGarden(scene,grain,wind)
  const quay=batch.finish(masonry)
  quay.name='Quay'
  harbourStone(masonry,grain,cover)
  const fly=gulls(scene,vertexPaint())
  return (time:number, reduced:boolean) => {
    const t=reduced?0:time
    wind.set(breeze(t),breeze(t-1.4),breeze(t-3.9))
    clock.value=t
    ripple(t)
    fly(t,reduced)
    for(const animate of moving) animate(t)
  }
}

/** Sunlit coastal planting. Wood and alpha-tested leaf sprays. */
function createGarden(scene: THREE.Scene, grain:THREE.DataTexture, wind:THREE.Vector3) {
  let seed = 19657
  const rand = () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296)
  const tau = 2 * Math.PI
  const tile = document.createElement('canvas')
  tile.width = tile.height = 512
  const ctx = tile.getContext('2d')!
  // A branching spray with pointed leaves. The base of each plane meets a twig.
  function shoot(x: number, y: number, direction: number, len: number, depth: number) {
    const dx = len * Math.sin(direction)
    const dy = -len * Math.cos(direction)
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + dx, y + dy)
    ctx.lineWidth = 1.25 + depth * 1.25
    ctx.strokeStyle = '#685132'
    ctx.stroke()
    for (let i = 0; i < 7; i++) {
      const side = (i % 2 ? 1 : -1)
      const a = direction + side * (0.35 + rand() * 0.86) * (1 - i * 0.06)
      const t = 0.18 + 0.129 * i
      const px = x + dx * t, py = y + dy * t
      if (depth && i > 1) {
        shoot(px, py, a, len * (0.38 + rand() * 0.28), depth - 1)
      } else {
        const h = 18 + rand() * 29, w = h * (0.17 + rand() * 0.19)
        const light = Math.round(28 + rand() * 34 + (280 - py) / 17)
        ctx.save()
        ctx.translate(px, py)
        ctx.rotate(a)
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.quadraticCurveTo(-w, -h * 0.6, 0, -h)
        ctx.quadraticCurveTo(w, -h * 0.55, 0, 0)
        ctx.fillStyle = 'hsl(' + (54 + rand() * 37) + ' 37% ' + light + '%)'
        ctx.fill()
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.quadraticCurveTo(w, -h * 0.55, 0, -h)
        ctx.fillStyle = 'rgba(38,43,20,0.44)'
        ctx.fill()
        ctx.restore()
      }
    }
  }
  for (let i = 0; i < 3; i++) shoot(256, 458, (i - 1) * 0.68, i === 1 ? 205 : 146, 2)
  const court=paving(scene,tile)
  const spray = new THREE.CanvasTexture(tile)
  spray.colorSpace = THREE.SRGBColorSpace
  spray.anisotropy = 2
  const wood = new THREE.CylinderGeometry(0.54, 1, 1, 5, 1, true)
  const stems: THREE.Matrix4[] = []
  const limbs:THREE.BufferGeometry[]=[]
  const point = THREE.Vector3
  const up = new point(0, 1, 0)
  function branch(a: THREE.Vector3, b: THREE.Vector3, r: number) {
    court.branch(a,b,r)
    const axis = b.clone().sub(a)
    const scale = new point(r, axis.length() + r * .5, r)
    stems.push(new THREE.Matrix4().compose(
      a.clone().lerp(b, 0.5),
      new THREE.Quaternion().setFromUnitVectors(up, axis.normalize()), scale))
  }
  // The trunks taper continuously around the elbows. Cap each fork where
  // its shoulder meets its parent. Project the same rings onto the paving.
  function bough(path:THREE.Vector3[],r:number,steps:number,sides:number) {
    const curve=new THREE.CatmullRomCurve3(path)
    curve.arcLengthDivisions=steps*4
    const g=new THREE.TubeGeometry(curve,steps,r,sides)
    const p=g.getAttribute('position'),n=g.getAttribute('normal')
    const indices=Array.from(g.index!.array),end=steps*(sides+1)
    for(let i=1;i<sides-1;i++)indices.push(0,i,i+1,end,end+i+1,end+i)
    g.setIndex(indices)
    let last=path[0]!
    for(let j=0;j<=steps;j++){
      const t=j/steps,cut=(sides>6 ? .53 : .65)*r*t,centre=curve.getPointAt(t)
      if(j)court.branch(last,centre,r-cut)
      last=centre
      for(let k=0;k<=sides;k++) {
        const i=j*(sides+1)+k
        p.setXYZ(i,p.getX(i)-n.getX(i)*cut,p.getY(i)-n.getY(i)*cut,p.getZ(i)-n.getZ(i)*cut)
      }
    }
    limbs.push(g)
  }
  const positions: number[] = [], uv: number[] = [], colors: number[] = [], indices: number[] = []
  const a0=new point(),a1=new point(),a2=new point(),v=new point()
  const aim=new THREE.Quaternion(),normal=new THREE.Euler()
  function foliage(p: THREE.Vector3, width: number, rotation: number, tilt: number, bright: number,herb=false) {
    aim.setFromEuler(normal.set(tilt, rotation, (rand() - 0.5) * 1.3, 'YXZ'))
    const start = positions.length / 3
    for (let j = 0; j < 4; j++) {
      const x = j % 2, y = j < 2 ? 0 : 1
      v.set(x - 0.5,y - 0.1,0).multiplyScalar(width).applyQuaternion(aim).add(p)
      if (j===2) a0.copy(v)
      if (j===3) a1.copy(v)
      if (j===0) a2.copy(v)
      positions.push(v.x, v.y, v.z)
      uv.push(x, y)
      const shine = bright * (y ? 1.34 : 0.176)
        * (.81+.26*Math.cos(rotation)+.24*Math.sin(tilt*3.23))
      if (herb) colors.push(shine*.82,shine,shine*.85)
      else if(p.z< -27) colors.push(.94*shine,shine,1.13*shine)
      else colors.push(shine, shine * .932, shine * .91)
    }
    if(!herb&&p.z< -27) court.project(a0,a1,a2)
    indices.push(start, start + 1, start + 2, start + 1, start + 3, start + 2)
  }
  function tree(x: number, y: number, z: number, crownBase: number, size: number) {
    // Keep the quay trees and their random sequence independent of the
    // bends in the three olives inside the peristyle.
    const garden = z < -27
    const lean = garden ? (x<0 ? -.42 : x>2 ? .26 : -.21) : 0
    const foot = new point(x, y - 0.1, z)
    const knot = new point(x + 0.17+lean, crownBase - 0.65 * size, z - 0.11-lean*.5)
    const fork = new point(x - 0.07+lean*.8, crownBase, z + 0.05+lean*.7)
    const low=foot.clone().lerp(knot,.316).add(new point(-.094,0,.036))
    const upper=foot.clone().lerp(knot,.719).add(new point(.057,0,-.091))
    const side=lean<0?1:-1
    const shoulder=new point(x+.09*size*side,knot.y+.18,z+.035)
    const split=new point(x+.34*size*side,crownBase-.09,z+.15)
    bough([foot,low,upper,knot,fork],(garden?.188:.168)*size,garden?9:15,garden?8:10)
    if(garden)bough([upper,shoulder,split],.126*size,6,7)
    const azimuth = rand() * tau
    for (let i = 0; i < 11; i++) {
      const angle = azimuth + 2.4 * i + rand() * 0.3
      const spread = (1.2 - i * 0.085) * size*(garden?1+.26*Math.cos(angle*2.83):1)
      const rise = (0.24 + i * 0.13 + rand() * 0.32) * size+(garden ? .37*Math.cos(4*angle) : 0)
      const root = garden && Math.sin(angle)*side>.14 && i<7 ?
        shoulder.clone().lerp(split,Math.min(.90,.055+.178*i)) :
        i < 4 ? knot.clone().lerp(fork, 0.18 + i * 0.2) : fork
      const limb = fork.clone().add(new point(Math.sin(angle) * spread, rise, Math.cos(angle) * spread))
      const joint = root.clone().lerp(limb, 0.61).add(new point(0.08, -size * 0.21, 0))
      if(garden) {
        joint.add(new point(.15*Math.cos(angle),.16*Math.sin(angle*5),-.14*Math.sin(angle)))
        joint.y=Math.max(root.y+.25,joint.y)
        const bend=root.clone().lerp(joint,.45).add(new point(.082*Math.sin(3*angle),.055,.1*Math.cos(angle)))
        bough([root,bend,joint,limb],.065*size,5,6)
      } else {
        branch(root, joint, 0.073 * size)
        branch(joint, limb, 0.048 * size)
      }
      for (let j = 0; j < 5; j++) {
        const a = angle + (j - 2) * 0.78
        const tip = limb.clone().add(new point(0.49 * Math.sin(a), 0.45 * rand() - 0.14, 0.49 * Math.cos(a)).multiplyScalar(size))
        if(garden&&j===4) {
          const twig=joint.clone().lerp(tip,.59).add(new point(.11,.068,-.11))
          branch(joint,twig,.032*size)
          branch(twig,tip,.018*size)
        } else branch(limb, tip, 0.021 * size)
        const light = (0.28 + i * 0.105 + rand() * 0.55) * (garden ? .73-.24*Math.sin(a) : .57)
        for (let k = 0; k < 4; k++) {
          foliage(tip, size * (0.75 + rand() * 0.46), a + k * 1.49, rand() * 1.96 - 0.76, light)
        }
      }
    }
  }
  for (const z of quayTrees) tree(-5.95, .22, z, 3.42 + rand() * 0.4, 1.39)
  tree(grove[1][0], 0, grove[1][1], 2.25, 1.57)
  tree(grove[0][0], 0, grove[0][1], 1.84, 1.19)
  tree(grove[2][0], 0, grove[2][1], 1.68, 1.02)
  for(const [x,z] of grove) for(let i=0;i<36;i++){
    const r=.17+1.21*Math.sqrt(rand()),angle=i*2.396
    const t=new point(x+r*Math.cos(angle),.492,z+r*Math.sin(angle))
    const h=.22+rand()*.53+.09*Math.sin(angle*3+x)
    for(let j=0;j<3;j++) foliage(t,h,angle+1.18*j,rand()*1.57-.65,.21+rand()*.64,true)
  }
  for(const z of quayTrees) for(let i=0;i<13;i++){
    const angle=i*2.4, r=.36+rand()*.16
    const t=new point(-5.95+r*Math.cos(angle),.247,z+r*Math.sin(angle))
    for(let j=0;j<3;j++) foliage(t,.29+rand()*.34,angle+1.2*j,rand()*1.24-.56,.52+rand()*.36,true)
  }
  const cover=court.finish()
  // Reuse the mipmapped wave texture for two crossing bands of olive bark.
  const barkTone=new THREE.MeshLambertMaterial({color:0x89755e})
  barkTone.onBeforeCompile=shader=>{
    shader.uniforms.bark={value:grain}
    shader.fragmentShader='uniform sampler2D bark;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 u=vec2(vCourt.x+.67*vCourt.z,vCourt.y)*vec2(.116,.022);
      vec2 v=vec2(vCourt.z-.73*vCourt.x,vCourt.y)*vec2(.31,.049);
      vec3 grain=texture2D(bark,u).rgb-.5;
      vec2 cut=texture2D(bark,v+.011*grain.xy).rg-.5;
      outgoingLight*=1.+.43*grain.z+.30*cut.x-.38*smoothstep(.09,.43,cut.y+.53*grain.y);
      #include <opaque_fragment>
    `)
  }
  const bark = new THREE.InstancedMesh(wood, barkTone, stems.length)
  stems.forEach((matrix, i) => bark.setMatrixAt(i, matrix))
  bark.name = 'Olive grove'
  scene.add(bark)
  // Share the instanced wood program and include the curved trunks in
  // the same offline sun pass as the twigs and cut-out foliage.
  const trunks=new THREE.InstancedMesh(mergeGeometries(limbs),barkTone,1)
  trunks.name='Olive boughs'
  trunks.castShadow=true
  scene.add(trunks)
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geo.setIndex(indices)
  const leaves = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
    map: spray, side: THREE.DoubleSide, alphaTest: 0.33, vertexColors: true,
  }))
  leaves.name = 'Sunlit foliage'
  // Only the three quay crowns extend above 1.2 m on this side of
  // the peristyle. Recover the spray brightness from the two vertex
  // colours. Keep the painted root at 1 - 458/512 fixed on both triangles.
  leaves.material.onBeforeCompile=shader=>{
    shader.uniforms.quayWind={value:wind}
    shader.uniforms.canopy={value:cover}
    shader.fragmentShader=canopy+'varying vec3 leaf;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      if (leaf.z< -27. && leaf.y<1.37) {
        float shadow=underTree(leaf);
        outgoingLight*=mix(vec3(2.08,1.83,1.37),vec3(.57,.61,.69),shadow);
      }
      #include <opaque_fragment>`)
    shader.vertexShader='varying vec3 leaf; uniform vec3 quayWind;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      leaf=position;
      if(position.z> -27. && position.y>1.2) {
        float a=position.z> -5.25?quayWind.x:position.z> -15.?quayWind.y:quayWind.z;
        transformed.xz+=vec2(1.,.6)*(.018*a*(uv.y-.10547)*(.7+.3*color.g/(.32+1.2*uv.y)));
      }
    `)
  }
  scene.add(leaves)
  return cover
}
