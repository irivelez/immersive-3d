import * as T from 'three'
import { bronzeSky, limestone, lintelPainting, noise, paintedDoor, palmette } from './room-materials'
import { oculus } from './oculus'
import { beam } from './daylight'
import { createFloor } from './room-floor'
import { createStacks } from './room-stacks'
import { hall } from './world'
import { baseSize, barrierZ, barrierDepth, columns } from './layout'

const pi = Math.PI

function flutedShaft() {
  // Four stone drums. Leave the one below head height plain, as in
  // a working stoa. The flutes begin in a short scoop above the joint.
  const rings=[1,.57,.256,.25,.246,0]
  // Angular coordinate, depth fraction, derivative of the flute. The two
  // narrow strips on either side of each fillet keep a clean stone arris.
  const sections=[
    [0,0,0],[.075,.033,1.23],[.253,.728,.65],
    [.5,1,0],[.747,.728,-.65],[.925,.033,-1.23],
  ] as const
  const slices=24*sections.length
  const shaft=new T.CylinderGeometry(1,1,1,slices,rings.length-1,true)
  const {position:point,normal,uv}=shaft.attributes
  const color=[]
  for(let i=0;i<point!.count;i++){
    const j=i%(slices+1),h=rings[Math.floor(i/(slices+1))]!
    const [u,channel,slope]=sections[j%sections.length]!
    const arc=(Math.floor(j/sections.length)+u)/24
    const a=arc*2*pi,x=Math.sin(a),z=Math.cos(a)
    const groove=h>.25
    const radius=.465-.075*h+.016*Math.sin(pi*h)-(groove?.032*channel:0)
    point!.setXYZ(i,radius*x,6.03*(h-.5),radius*z)
    const tangent=groove?slope:0
    normal!.setXYZ(i,x+tangent*z,.012+(h===.25?.51*channel:0),z-tangent*x)
    uv!.setXY(i,arc,h)
    const ao=(groove?.975-.363*channel:1)*(.67+.33*Math.sin(pi*h)**.32)
    color.push(ao,ao,ao)
  }
  shaft.normalizeNormals()
  shaft.setAttribute('color',new T.Float32BufferAttribute(color,3))
  return shaft
}

function lighting(scene:T.Scene) {
  scene.fog = new T.FogExp2(0xffe0b7,.0155)
  const sky=new T.HemisphereLight(0xffefd3,0xbb8178,1.3)
  const sun=new T.DirectionalLight(0xffe1b5,6)
  sun.target.position.set(0,2,-13)
  sun.position.copy(sun.target.position).add(new T.Vector3(-10,7.5,-6))
  scene.add(sky,sun,sun.target)
}

export function createRoom(scene:T.Scene) {
  lighting(scene)
  const bronzeEnv=bronzeSky()
  createStacks(scene,bronzeEnv)
  createFloor(scene)
  const rock=limestone()
  const bronze=new T.MeshBasicMaterial({color:new T.Color(.88,.51,.21),envMap:bronzeEnv})
  const gilded=new T.MeshBasicMaterial({color:new T.Color(1.69,.91,.32),envMap:bronzeEnv})
  const blue=new T.MeshLambertMaterial({color:0x204458})
  const brown=new T.MeshLambertMaterial({color:0x754529})
  const box=new T.BoxGeometry()
  const drum=new T.CylinderGeometry(1,1,1,28)
  const sil = new T.Object3D()
  const groups: (()=>void)[]=[]
  function batch(name:string, geo:T.BufferGeometry, mat:T.Material) {
    const transforms:T.Matrix4[]=[]
    groups.push(()=>{
      const mesh=new T.InstancedMesh(geo,mat,transforms.length)
      mesh.name=name
      transforms.forEach((m,i)=>mesh.setMatrixAt(i,m))
      scene.add(mesh)
    })
    return (x:number,y:number,z:number,w=1,h=1,d=1,rx=0,ry=0,rz=0)=>{
      sil.position.set(x,y,z)
      sil.scale.set(w,h,d)
      sil.rotation.set(rx,ry,rz)
      sil.updateMatrix()
      transforms.push(sil.matrix.clone())
    }
  }

  const block=batch('Arcade • blocks',box,rock)
  const plinth=batch('Arcade • dressed limestone',drum,rock)
  // Turned base with a torus, undercut scotia, and an astragal at the
  // first drum. Keep the metal fillet inset between the stone profiles.
  const carved=batch('Arcade • bases',new T.LatheGeometry([
    [.54,.208],[.561,.218],[.573,.241],[.574,.259],
    [.563,.281],[.528,.299],[.525,.311],[.491,.324],[.482,.343],
    [.495,.354],[.491,.365],[.505,.376],[.507,.394],[.497,.405],
    [.472,.412],[.472,.429],[.456,.437],
  ].map(([r,h])=>new T.Vector2(r,h)),32),rock)
  const gold=batch('Arcade • bronze profiles',drum,bronze)
  const rod=batch('Bronze rods',new T.CylinderGeometry(1,1,1,13),bronze)
  const marble=new T.MeshLambertMaterial({map:rock.map,vertexColors:true})
  // Whole windings keep the marble grain continuous across the seam.
  // Long veins run across the dressing, changing at each bedding plane.
  marble.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <color_vertex>', `
      #include <color_vertex>
      vMapUv+=.17*instanceMatrix[3].xz;
      vec3 eye=cameraPosition-(instanceMatrix*vec4(position,1.)).xyz;
      float rim=1.-abs(dot(normalize(normal.xz),normalize(eye.xz)));
      vColor.rgb+=vColor.rgb*rim*rim*vec3(.08,.13,.19);
    `)
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>', `
      float level=(vCourt.y-.421)*(4./6.03);
      vec2 grain=vMapUv+floor(level)*vec2(.24,.17);
      vec2 uvGrad=mat2(3.,1.,-1.,6.)*vMapUv;
      float fine=texture2D(map,uvGrad).g-.56;
      vec2 streak=mat2(4.,1.,-3.3,1.8)*grain;
      float vein=textureGrad(map,streak,dFdx(uvGrad),dFdy(uvGrad)).g-.56;
      float quartz=1.-smoothstep(.0,.025,abs(vein+.13+.16*fine));
      vec3 body=vec3(.755,.787,.718)+.56*fine+.67*vein-.091*quartz;
      float joint=abs(fract(level+.5)-.5);
      float aa=fwidth(level)+.0001;
      float seam=1.-smoothstep(.0006,.0028+aa,joint);
      body*=1.-seam*min(.46,.00152/aa);
      body*=mix(vec3(.92,.81,.68),vec3(1.),smoothstep(.38,.61,vCourt.y+.17*fine));
      diffuseColor.rgb=body;
    `)
  }
  const shaft=batch('Arcade • flutes',flutedShaft(),marble)
  const iris=batch('Arcade • capitals',new T.CylinderGeometry(.677,.417,.96,48,1,true),palmette(12))
  const patina=batch('Entrance • paired leaves',box,paintedDoor())
  const pull=batch('Entrance • ring pulls',new T.TorusGeometry(.074,.013,9,32),bronze)
  const spray=batch('Entrance • painted relief',box,lintelPainting())
  const finial=batch('Rail • finials',new T.SphereGeometry(1,18,10),bronze)
  const stripe=batch('Arcade • lapis bands',drum,blue)
  const foil=batch('Arcade • leaf',box,gilded)
  const rafter=batch('Roof • cedar',box,brown)
  const jewel=batch('Roof • palmettes',box,palmette(30))

  function column(x:number,z:number) {
    block(x,.105,z,baseSize,.21,baseSize)
    carved(x,0,z)
    gold(x,.348,z,.506,.018,.506)
    shaft(x,3.436,z)
    plinth(x,6.46,z,.433,.082,.433)
    stripe(x,6.553,z,.421,.12,.421)
    gold(x,6.52,z,.425,.035,.425)
    iris(x,7.09,z)
    gold(x,7.601,z,.691,.077,.691)
    plinth(x,7.681,z,.715,.084,.715)
    block(x,7.859,z,1.42,.282,1.42)
  }

  // Aperture for the upright directly below. Keep the centre clear all the way to the sky.
  const z0=hall.tableZ, y0=5.27
  const x0=-(y0-hall.tableY)*Math.tan(hall.sunAngle*pi/180)
  const roof=(a:number,b:number)=>block(0,hall.ceiling+.57,(a+b)/2,11,.38,b-a)
  roof(z0+1.4,4)
  roof(-28,z0-1.4)
  block(-3.725,8.57,z0,3.55,.38,2.8)
  block(2.925,8.57,z0,5.15,.38,2.8)
  for (const {x,z} of columns) column(x,z)
  for (const {x,z} of columns) {
    if (x>0) continue
    if(Math.abs(z-z0)<1.9) {
      for(const dir of [-1,1]) {
        const span=5.1-1.4-dir*x0
        const centre=dir*(5.1-span/2)
        block(centre,8.18,z,span,.38,1)
        foil(centre,8.04,z,span,.046,1.04)
      }
    } else {
      block(0,8.18,z,10.2,.38,1)
      foil(0,8.04,z,9.95,.046,1.04)
    }
    for (let j=1;j<=3;j++) {
      const beamZ=z-j
      if(beamZ> -28 && Math.abs(beamZ-z0)>1.3) rafter(0,8.31,beamZ,10,.205,.18)
    }
  }
  for (const x of [-4.42,4.7]) {
    block(x,8.26,-14.8,1.23,.49,26.4)
    jewel(x,8.12,-14.8,26,.22,1.28,0,pi/2)
  }
  for(let i=-3;i<=3;i++) {
    const x=i*1.13
    if(Math.abs(x-x0)<1.5) {
      rafter(x,8.28,-10.1,.16,.19,15.2)
      rafter(x,8.28,-24.26,.16,.19,7.3)
    } else rafter(x,8.28,-15.2,.16,.19,25.5)
  }
  block(5.34,4,-14.8,.44,8,26.4)
  block(4.92,6.94,-14.8,.74,2.63,26.4)
  jewel(4.505,6.34,-14.8,26.4,.77,.13,0,pi/2)
  for (const y of [5.72,5.91,6.77,7.91]) {
    block(4.52,y,-14.8,.38,.09,26.4)
    foil(4.34,y+.06,-14.8,.072,.04,26.4)
  }

  // Low return at the entrance and an open side colonnade.
  block(0,5.7,1.4,10.3,4.6,6.2)
  block(0,1.7,3.92,10.3,3.4,.16)
  for (const s of [-1,1]) {
    const center=s*.82
    patina(center,1.55,3.75,1.635,3.1,.18)
    for(const x of [-.72,.72]) foil(center+x,1.55,3.635,.014,2.90,.05)
    for(const y of [.11,1.31,1.55,2.98]) foil(center,y,3.635,1.46,.017,.05)
    for (const y of [.82,2.25]) {
      gold(center,y,3.614,.23,.096,.23,pi/2)
      stripe(center,y,3.559,.20,.021,.20,pi/2)
      gold(center,y,3.543,.179,.017,.179,pi/2)
      finial(center,y,3.544,.094,.094,.082)
    }
    // Recessed escutcheon, headed pin and a ring resting against the leaf.
    const knob=s*.16
    stripe(knob,1.43,3.612,.093,.104,.093,pi/2)
    gold(knob,1.43,3.543,.077,.038,.077,pi/2)
    gold(knob,1.43,3.483,.026,.124,.026,pi/2)
    finial(knob,1.43,3.407,.039,.039,.034)
    pull(knob,1.382,3.462,1,1.1,1,-.37)
    block(s*3.62,1.7,1.4,3,3.4,6.2)
    block(s*2.12,1.7,-1.61,.22,3.4,.51)
    foil(s*1.995,1.7,-1.56,.035,3.4,.06)
  }
  // A painted frieze is only visible on the return journey.
  spray(0,4.81,-1.728,6.92,1.81,.08)
  for(const y of [3.788,5.828]) {
    block(0,y,-1.715,7.34,.132,.24)
    foil(0,y,-1.847,7.28,.031,.033)
  }
  // Blue mutules with three ranks of six drops, an interpretation of
  // architectural fragments recovered in the Brucheion.
  const mutule=batch('Mutules',box,blue)
  const drop=batch('Guttae',new T.CylinderGeometry(.82,1,1,6),blue)
  for(let i=-2;i<=2;i++){
    mutule(.974*i,3.712,-1.807,.42,.043,.244)
    for(let j=0;j<6;j++)for(let k=0;k<3;k++)
      drop(.974*i+(j-2.5)*.064,3.674,-1.889+.064*k,.019,.038,.019)
  }
  jewel(0,6.34,-1.76,9.12,.56,.129)
  for(const y of [6.001,6.71,7.91]){
    block(0,y,-1.722,9.53,.096,.32)
    foil(0,y+.05,-1.811,9.45,.06,.17)
  }
  for(const s of [-1,1]){
    block(s*2.12,3.265,-1.642,.411,.16,.642)
    block(s*2.12,3.114,-1.662,.294,.05,.479)
    block(s*2.12,3.352,-1.66,.456,.061,.687)
    foil(s*2.12,3.16,-1.862,.281,.042,.176)
    block(s*3.539,4.805,-1.731,.16,1.927,.196)
    foil(s*3.539,4.805,-1.833,.023,1.924,.038)
  }
  for(let j=0;j<5;j++){
    const z=-.86+j*.995
    rafter(0,3.367,z,4.24,.091,.135)
    foil(0,3.322,z,4.23,.012,.033)
  }
  block(0,3.49,-1.6,4.26,.18,.63)
  foil(0,3.37,-1.6,4.06,.056,.45)
  block(0,3.578,-1.854,4.67,.118,.217)
  foil(0,3.519,-1.932,4.653,.025,.06)
  block(-5,.14,-14.8,.33,.28,26.4)
  block(-5,.78,-14.8,.37,.136,26.4)
  foil(-4.815,.765,-14.8,.023,.023,26.4)
  // Pierced screen with a cross in each bay. Both rails retain their
  // closed physical barriers and clear top horizons.
  function screen(west:boolean,n:number,width:number,rise:number) {
    const pitch=width/n
    const y=west?.495:.5
    const depth=west?.12:.096
    for(let j=0;j<n;j++){
      const p=(j+.5-n/2)*pitch
      const x=west?-5:p,z=west?-14.8+p:barrierZ
      const ry=west?pi/2:0
      block(x,y,z,.063,rise,depth,0,ry)
      for(const s of [-1,1]){
        // A mason would cut the opening at the corners. Seat both ends
        // behind a full-height stile or the inside of the coping.
        // The final diagonal on each side has a square-cut end.
        // Shorten that run into the end post so its corners stay in the bay.
        const end=(j===0&&s===(west?1:-1))||(j===n-1&&s===(west?-1:1))
        const inset=end?.022:0,run=pitch/4-inset/2
        const h=rise-.032,w=pitch*.5-.016-inset
        block(west?x:x+s*run,y,west?z-s*run:z,Math.hypot(w,h),.047,depth*.76,0,ry,s*Math.atan2(h,w))
        block(west?x:x+s*run,y,west?z-s*run:z,Math.hypot(w,h),.047,depth*.69,0,ry,-s*Math.atan2(h,w))
      }
    }
  }
  screen(true,33,26.4,.445)
  for(const z of [-27.966,-1.634])block(-5,.495,z,.12,.445,.067)
  block(-5,.298,-14.8,.284,.041,26.4)
  block(-5,.699,-14.8,.286,.044,26.4)
  block(-5,.843,-14.8,.308,.029,26.4)
  // A second, narrower stone screen separates the grove from the hall.
  block(0,.116,barrierZ,10,.232,barrierDepth)
  block(0,.827,barrierZ,10,.118,barrierDepth)
  foil(0,.811,barrierZ+.087,10,.022,.006)
  screen(false,10,10,.546)
  for(const x of [-4.966,4.966])block(x,.5,barrierZ,.067,.546,.096)
  block(0,.245,barrierZ,10,.033,.148)
  block(0,.754,barrierZ,10,.033,.148)
  for(const x of [-4.92, 0, 4.92]) block(x,.5,barrierZ,.156,.536,.149)
  for (let i=0;i<4;i++) {
    const z=.45-1.15*i
    rod(-1.59,.45,z,.037,.9,.037)
    rod(-1.59,.062,z,.072,.124,.072)
    rod(-1.59,.845,z,.056,.08,.056)
    rod(-1.59,.021,z,.078,.031,.078)
    rod(-1.59,.124,z,.065,.02,.065)
    rod(-1.59,.15,z,.051,.029,.051)
    rod(-1.59,.889,z,.062,.014,.062)
    finial(-1.59,.949,z,.077,.072,.077)
    rod(-1.59,1.016,z,.035,.014,.035)
  }
  for(const y of [.19,.84,.95]) {
    const r=y===.95?.048:.018
    rod(-1.59,y,-1.275,r,3.47,r,pi*.5)
  }

  const ring=new T.Mesh(new T.RingGeometry(1.03,3.4,128),oculus(bronzeEnv))
  ring.position.set(x0,y0,z0)
  ring.rotation.x=pi/2
  ring.name='Bronze oculus'
  scene.add(ring)
  const rim=batch('Oculus • rolled edges',new T.TorusGeometry(1,.012,5,72),gilded)
  for(const r of [1.03,1.13,2.66,3.31,3.4]) {
    rim(x0,y0,z0,r,r,(r===3.4||r===1.03)?3.5:1,pi/2)
  }
  for(let i=0;i<96;i++) {
    const a=i*pi/48, r=2.98
    foil(x0+Math.sin(a)*r,y0-.015,z0+Math.cos(a)*r,.014,.024,i%4===0?.6:.24,0,a)
    if(i%16===8) rod(x0+Math.sin(a)*r,6.87,z0+Math.cos(a)*r,.015,3.24,.015)
  }
  groups.forEach(build=>build())
  // A few specks of dust catch sunlight between columns. Avoid motion on the
  // reading surface, and omit all animation when the visitor requests it.
  const random=noise(705), dust=[], sun=[]
  for(let i=0;i<280;i++) {
    const x=random()*5.5-4,y=random()*4+.78,z=-random()*18-2
    dust.push(x,y,z)
    sun.push(beam(x-.14,y+.01,z+.057),beam(x+.14,y+.082,z-.057))
  }
  const motes = new T.Points(
    new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(dust,3)),
    new T.PointsMaterial({color:0xffeaba,size:.014,transparent:true,opacity:.45,depthWrite:false})
  )
  motes.name='Sunlit dust'
  motes.position.y=.046
  motes.geometry.setAttribute('beam',new T.Uint8BufferAttribute(sun,2))
  const wind={value:0}
  motes.material.onBeforeCompile=shader=>{
    shader.uniforms.wind=wind
    shader.vertexShader='uniform float wind; attribute vec2 beam; varying float dustFade;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      float rise=smoothstep(0.,1.8,wind);
      float gust=sin(.46*wind+dot(position,vec3(1.7,.81,1.33)));
      transformed+=rise*gust*vec3(.14,.036,-.057);
      transformed.y+=.024*rise*sin(.73*wind+position.x);
      #include <project_vertex>
      float light=mix(beam.x,beam.y,.5+.5*gust);
      dustFade=smoothstep(.61,1.95,-mvPosition.z)*mix(1.,.26+1.27*light,rise);
    `).replace('#include <fog_vertex>',`
      gl_PointSize*=1.+.32*rise;
      dustFade*=mix(1.,min(1.,.18+.25*gl_PointSize*gl_PointSize),rise);
      gl_PointSize=max(2.*rise,gl_PointSize);
      #include <fog_vertex>
    `)
    shader.fragmentShader='varying float dustFade;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 radial=2.*gl_PointCoord-1.;
      diffuseColor.a*=dustFade*smoothstep(0.,1.,1.-dot(radial,radial));
      #include <opaque_fragment>
    `)
  }
  scene.add(motes)
  return (time:number,distance:number,reduced:boolean,x=0)=>{
    motes.visible=!reduced
    motes.material.opacity=.45*(1-T.MathUtils.smoothstep(Math.hypot(x,distance-10),9,16))
    wind.value=time
  }
}
