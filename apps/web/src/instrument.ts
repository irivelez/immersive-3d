import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { hall } from './world'
import { ARC, EXTRA, TARGET, TRACK_MM, trialAngle } from './evidence'

const turn = Math.PI * 2
const excess = turn * EXTRA / 360
export const pitch = 60 // millimetres of radial travel per revolution
const ink = '#332517'
const gild = '#ffde91'
const blue = '#103940'
type Pen = CanvasRenderingContext2D

// Artwork is drawn in millimetres. +x points right and +z toward the visitor.
// Separate maps keep the tiny engraved scale crisp even on the full table.
function enamel(radius: number, pixels: number, paint: (c: Pen) => void) {
  const sheet = document.createElement('canvas')
  sheet.width = sheet.height = pixels
  const c = sheet.getContext('2d')!
  c.translate(pixels / 2, pixels / 2)
  c.scale(pixels / (2 * radius), pixels / (2 * radius))
  paint(c)
  // Fine irregular pits break the printed perfection of the enamel, especially under zoom.
  let seed = 277
  const random = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296)
  c.resetTransform()
  c.globalCompositeOperation = 'source-atop'
  c.fillStyle = '#240e0526'
  for (let i = 0; i < (pixels >= 512 ? 5_000 : 0); i++) c.fillRect(random()*pixels, random()*pixels, .9, 1.4)
  const map = new T.CanvasTexture(sheet)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return new T.MeshBasicMaterial({ map, toneMapped: false })
}

function arc(c: Pen, radius: number, color: string, width = 1, a = 0, b = turn) {
  c.beginPath()
  c.arc(0, 0, radius, a, b)
  c.strokeStyle = color
  c.lineWidth = width
  c.stroke()
}

function metal(c: Pen, radius: number, color: string) {
  c.fillStyle = color
  c.beginPath()
  c.arc(0, 0, radius, 0, turn)
  c.fill()
  // The flat illustration keeps sparse, irregular tooling. In 3D the
  // fine concentric grain is evaluated only where the lens resolves it.
  if (c.canvas.width < 512) return
  for (let i=0;i<52;i++) {
    const r=radius*(.55+.45*Math.sin(i*955))
    arc(c,r,i%2?'#3519080e':'#ffe29d10',radius/800)
  }
}

// One small mip chain. Sample only on the dial, in metres, with lathe marks
// on the horizontal axis and material variation at four physical scales.
function gritMap(){
  let seed=9271
  const a=Uint8Array.from({length:64*64*4},()=> (seed=Math.imul(seed,1664525)+1013904223)>>>24)
  const t=new T.DataTexture(a,64,64)
  t.generateMipmaps=true
  t.minFilter=T.LinearMipmapLinearFilter
  t.magFilter=T.LinearFilter
  t.wrapS=t.wrapT=T.RepeatWrapping
  t.needsUpdate=true
  return t
}
const tooling=`
uniform sampler2D uGrit;
vec4 pits(vec2 p) {
  vec2 warp=texture2D(uGrit,p*.19).rg-.5;
  vec4 a=texture2D(uGrit,p*.48+.015*warp);
  vec4 b=texture2D(uGrit,p*1.83+.014*a.rg);
  vec4 c=texture2D(uGrit,p*6.9);
  return (.37*a+.32*b+.31*c)-.5;
}
`
// Project the reflected ray onto the west arcade, the oculus and the
// paving. The bright slit of water sits below the light from the sky.
const reflections=tooling+`
vec3 court(vec3 p,vec3 r){
  vec2 hit=p.zy+r.zy*(p.x+4.42)/max(.16,-r.x);
  float gap=abs(mod(hit.x+4.6,4.)-2.);
  float aperture=smoothstep(.13,.82,gap)*smoothstep(.16,.45,-r.x)*
    smoothstep(-28.,-26.,hit.x)*(1.-smoothstep(-3.,-.5,hit.x));
  float sky=smoothstep(.66,1.5,hit.y)*(1.-smoothstep(5.,7.8,hit.y));
  float water=exp2(-8.*(hit.y-.53)*(hit.y-.53));
  vec2 roof=p.xz+r.xz*(5.27-p.y)/max(.33,r.y);
  float d=length(roof-vec2(-.55,${hall.tableZ}));
  float hole=(1.-smoothstep(.48,1.58,d))*smoothstep(.32,.78,r.y);
  float gold=exp2(-2.2*(d-2.52)*(d-2.52))*smoothstep(.4,.9,r.y);
  float floorBand=smoothstep(.0,.39,-r.y);
  return aperture*(vec3(.91,1.07,1.29)*sky+vec3(.14,.28,.34)*water)
    + vec3(1.,.87,.64)*hole + vec3(.43,.22,.076)*gold
    + vec3(.19,.064,.041)*floorBand + vec3(.028,.021,.016);
}
`
// Brass inlay and the enamel move with the plate. Their reflections stay
// in room coordinates. Keep these returns off the measuring bed.
function burnish(material:T.MeshBasicMaterial,grit:T.Texture) {
  material.onBeforeCompile = shader => {
    shader.uniforms.uGrit={value:grit}
    shader.vertexShader = 'varying vec3 dialPoint; varying vec2 dialRadius;\n'+shader.vertexShader
      .replace('#include <project_vertex>', `
        #include <project_vertex>
        dialPoint = (modelMatrix * vec4(transformed,1.)).xyz;
        dialRadius = transformed.xz;`)
    shader.fragmentShader = reflections+'varying vec3 dialPoint; varying vec2 dialRadius;\n'+shader.fragmentShader
      .replace('#include <opaque_fragment>', `
        vec3 eye = normalize(cameraPosition - dialPoint);
        vec2 worldRadius = dialPoint.xz-vec2(0.,${hall.tableZ});
        vec2 radial = worldRadius * inversesqrt(max(1e-7, dot(worldRadius,worldRadius)));
        vec2 grain = vec2(-radial.y,radial.x);
        vec3 halfRay = normalize(eye + normalize(vec3(-1.,.75,-.6)));
        float across = dot(grain,halfRay.xz);
        float along = dot(radial,halfRay.xz);
        float slot = exp2(-125.*across*across - 3.*along*along);
        float over = dot(grain,eye.xz);
        float iris = exp2(-58.*over*over - 3.5*dot(eye.xz,eye.xz));
        float grazing = pow(1.-clamp(eye.y,0.,1.),5.);
        float brass = smoothstep(.04,.34,outgoingLight.r-outgoingLight.b);
        vec4 fleck=pits(dialRadius);
        vec3 N=normalize(vec3(fleck.r*.052,1.,fleck.g*.052));
        vec3 room=court(dialPoint,reflect(-eye,N));
        float polish=clamp(.62+.76*fleck.g+.92*fleck.b,.18,1.);
        float gloss = slot*.54 + iris*.38;
        vec3 gold = outgoingLight*(.47 + gloss*.57 + room*.50)
                    + vec3(.25,.21,.14)*(gloss+.61*room)*polish;
        vec3 glaze = outgoingLight*(.78 + .36*slot + .35*iris)
                    + (.031+.13*grazing)*room;
        float mm=length(dialRadius)*1000.;
        float grainLevel=1.-smoothstep(.34,.95,fwidth(mm));
        float tool=1.+grainLevel*.095*sin(4.7*mm+2.*sin(.68*mm));
        // Fine light-catching edge against each dark cut in the inlay.
        float stepUV=1./float(textureSize(map,0).x);
        float groove=texture2D(map,vMapUv+vec2(.84,.51)*stepUV).r-
                     texture2D(map,vMapUv-vec2(.84,.51)*stepUV).r;
        float edge=groove*(1.-smoothstep(1.2,3.5,fwidth(vMapUv.x)/stepUV));
        vec3 dial=mix(glaze,gold,brass)*tool*(.98+.69*fleck.r+.42*fleck.b);
        outgoingLight = max(vec3(.002),dial+edge*vec3(.11,.083,.05)) + grazing*vec3(.049,.048,.046);
        #include <opaque_fragment>`)
  }
  return material
}

function wheel(c: Pen, n: number, draw: (i: number) => void) {
  c.save()
  for (let i = 0; i < n; i++) {
    draw(i)
    c.rotate(turn / n)
  }
  c.restore()
}

function brass(c: Pen, r: number) {
  metal(c, r, '#cf9147')
}

export function outer(c: Pen) {
  brass(c, 808)
  arc(c, 695, '#18444b', 146)
  for(const r of [656,747])arc(c,r,'#08191686',8)
  // Wear is concentrated on the raised lip where a hand would rest.
  for(let i=0;i<160;i++){
    const a=i*2.4
    arc(c,788+Math.sin(97*i)*7,'#fff2b45c',.8,a,a+.012+.009*Math.sin(i))
  }
  for (const r of [778, 765, 759, 646, 640, 602, 582, 541, 510]) {
    arc(c, r + 2, ink, 4)
    arc(c, r, gild, 2)
  }
  // Palmette border and fine proportional divisions around the instrument.
  wheel(c, 96, i => {
    c.strokeStyle = i % 2 ? '#d8a35a' : gild
    c.lineWidth = 2.5
    c.beginPath()
    c.moveTo(0, -657)
    c.bezierCurveTo(-28, -686, -17, -720, 0, -746)
    c.bezierCurveTo(17, -720, 28, -686, 0, -657)
    c.moveTo(0, -657)
    c.lineTo(0, -737)
    for(const sign of [-1,1]){
      c.moveTo(0,-683)
      c.quadraticCurveTo(sign*9,-692,sign*11,-712)
    }
    c.stroke()
    c.fillStyle=i%4?'#d9ad68':'#ffda88'
    c.fillRect(-2,-754,4,4)
    c.fillStyle = ink
    c.fillRect(-2, -636, 4, i % 4 ? 14 : 27)
  })
  metal(c, 500, '#13414a')
  arc(c, 545, '#172930', 72)
  arc(c, 545, '#c79452', 1.8)
  for (const r of [530, 560]) arc(c, r, '#050f19', 18)
  wheel(c, 50, i => {
    c.fillStyle = gild
    const half=i%5?1.8:3.2
    c.fillRect(-half, -497, 2*half, i % 5 ? 34 : 50)
    c.font = '30px Georgia,serif'
    c.textAlign = 'center'
    c.fillText(String(i || 50), 0, -409)
    c.fillRect(-2, -581, 4, 70)
  })
  for (const r of [390, 386, 315, 282, 231]) arc(c, r, '#cc9655', 2)
  wheel(c, 8, () => {
    c.strokeStyle = '#cfab66'
    c.lineWidth = 2
    c.beginPath()
    c.moveTo(-18, -185)
    c.lineTo(0, -378)
    c.lineTo(18, -185)
    c.stroke()
    c.lineTo(0, -185)
    c.fillStyle = '#bc9251'
    c.fill()
    c.beginPath()
    c.moveTo(0,-185)
    c.lineTo(-18,-185)
    c.lineTo(0,-378)
    c.fillStyle = '#fae2a0'
    c.fill()
    // Scribed arcs intersect at each of the compass points.
    c.beginPath()
    c.arc(0, -368, 148, .50, Math.PI-.50)
    c.strokeStyle = '#dba76189'
    c.lineWidth = 1.5
    c.stroke()
  })
  // Fixed index on the right aligns with the turning chapter ring.
  c.beginPath()
  c.moveTo(168.5,0)
  c.lineTo(192,-11)
  c.lineTo(192,11)
  c.fillStyle = '#fff3cb'
  c.fill()
}

export function turningRing(c: Pen) {
  brass(c, 170)
  arc(c, 140, blue, 30)
  arc(c, 166, ink)
  arc(c, 161, gild, 1.3)
  arc(c, 152, '#deac66')
  arc(c, 108, '#59381b', 2)
  arc(c, 106, gild)
  c.rotate(Math.PI/2)
  wheel(c, 240, i => {
    c.fillStyle = '#40220c'
    c.fillRect(-.39, -125, .78, i % 4 === 0 ? 15 : 7)
    if (i % 4) return
    c.fillStyle = gild
    c.fillRect(-.36, -152, .72, 5)
    if (i % 20) return
    c.font = '11.5px Georgia,serif'
    c.textAlign = 'center'
    c.fillText(String(i / 4), 0, -135)
  })
}

export function bed(c: Pen) {
  // Pale ivory lets the near-vertical gnomon's short dark shadow read clearly.
  const ground = c.createRadialGradient(-38, -25, 13, 0, 0, 98)
  ground.addColorStop(0, '#ffedbc')
  ground.addColorStop(.84, '#e7c288')
  ground.addColorStop(1, '#997040')
  c.fillStyle = ground
  c.fillRect(-100,-100,200,200)
  for (const r of [97, 93, 91, 75]) arc(c, r, '#75522a', .56)
  for (let r = 10; r < 61; r += 10) arc(c, r, '#79512650', .16, .47, turn - .43)
  wheel(c, 120, i => {
    c.fillStyle = '#684a29'
    c.fillRect(-.15, -91, .30, i % 5 === 0 ? 12 : 4)
  })
  c.beginPath()
  c.moveTo(-53, 0)
  c.lineTo(-39, -2.6)
  c.lineTo(-35, -10)
  c.lineTo(-31, -2.6)
  c.lineTo(-17, 0)
  c.lineTo(-31, 2.6)
  c.lineTo(-35, 10)
  c.lineTo(-39, 2.6)
  c.closePath()
  c.strokeStyle = '#9c7138'
  c.lineWidth = .4
  c.stroke()
  c.font = '5px Georgia,serif'
  c.textAlign = 'center'
  c.fillStyle = ink
  c.fillText('A L E X A N D R I A', 0, 41)
  c.font = '3.6px Georgia,serif'
  c.fillText('M E R I D I A N', 0, 48)
  c.fillRect(0, -2.5, 60, .28)
  c.fillStyle = '#281303'
  c.font = '500 4.7px Arial,sans-serif'
  for (let i = 0; i <= 60; i++) {
    const length=i%10===0 ? 6 : i%5===0 ? 4 : 2.1
    const width=i%5===0 ? .42 : .22
    c.fillRect(i-width/2, -2.5-length, width, length)
    if (i&&i%10===0) c.fillText(String(i), i, -10.4)
  }
  c.fillText('mm', 69, -10.4)
}

function disk(parent: T.Object3D, radius: number, y: number, material: T.Material, hole=0) {
  const geo=hole ? new T.RingGeometry(hole,radius,144) : new T.CircleGeometry(radius,144)
  const mesh = new T.Mesh(geo.rotateX(-Math.PI / 2), material)
  mesh.position.y = y
  parent.add(mesh)
  return mesh
}

function profile(points:number[][], segments=96) {
  return new T.LatheGeometry(points.map(p=>new T.Vector2(p[0]!,p[1]!)),segments)
}

function lathe(parent: T.Object3D, material: T.Material, points: number[][], segments = 112) {
  const mesh = new T.Mesh(profile(points,segments), material)
  parent.add(mesh)
  return mesh
}

function track(parent: T.Object3D, radius: number, color: number) {
  // The last 2.88 degrees continue in a slightly wider groove so the overlapping
  // end cannot hide under the first sweep.
  const geometry = new T.RingGeometry(radius - .006, radius + .006, 500, 1, Math.PI / 2)
  geometry.rotateX(-Math.PI / 2)
  geometry.rotateZ(Math.PI)
  geometry.translate(0, .001, 0)
  const material = new T.MeshBasicMaterial({ color, side: T.DoubleSide, toneMapped: false })
  parent.add(new T.Mesh(geometry, material))
  return (p: number) => geometry.setDrawRange(0, Math.round(500 * p) * 6)
}

export function createInstrument(scene: T.Scene) {
  const table = new T.Group()
  table.name = 'Meridian • local noon'
  table.position.set(0, hall.tableY, hall.tableZ)
  scene.add(table)
  const grit=gritMap()
  const metal = new T.MeshStandardMaterial({
    color: 0xb8844e, roughness: .32, metalness: .68,
  })
  metal.name='Meridian • bronze'
  metal.onBeforeCompile=shader=>{
    shader.uniforms.uGrit={value:grit}
    shader.fragmentShader=reflections+shader.fragmentShader
    .replace('#include <metalnessmap_fragment>',`
      #include <metalnessmap_fragment>
      vec3 dialPosition=cameraPosition-vViewPosition*mat3(viewMatrix);
      vec3 pMetal=dialPosition-vec3(0.,0.,${hall.tableZ});
      // Widen each ring in texture space as it drops toward the foot.
      // A planar projection would stretch into diagonal streaks on the sides.
      vec4 worn=pits(pMetal.xz*(1.+1.42*(.92-pMetal.y)));
      // Patina concentrates on sheltered bands. Raised rims are rubbed bright.
      float worked=smoothstep(.809,.838,length(pMetal.xz));
      float oxide=smoothstep(.0,.42,worn.b+worn.r+.11-.15*worked);
      float exposed=smoothstep(.26,.59,metalness);
      oxide*=exposed*smoothstep(.20,.50,length(pMetal.xz));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.11,.084,.042),oxide*.62);
      diffuseColor.rgb*=1.+.48*worn.g;
      roughnessFactor=clamp(roughness+.19*oxide+.16*worn.a-.045*worked,.22,.62);
      metalnessFactor*=1.-.38*oxide;`)
    .replace('#include <opaque_fragment>',`
      vec3 N=normalize(normal*mat3(viewMatrix)+.059*worn.rgb);
      vec3 look=normalize(cameraPosition-dialPosition);
      vec3 beamDial=reflect(-look,N);
      vec3 reflected=court(dialPosition,beamDial);
      float lip=exp2(-125.*beamDial.y*beamDial.y);
      vec3 glint=mix(vec3(.16,.11,.061),vec3(.48,.31,.153),exposed);
      float feather=pow(1.-clamp(dot(look,N),.0,1.),4.);
      outgoingLight+=(glint+.27*feather)*(reflected+.13*lip+vec3(.025))*(1.-.53*oxide);
      if(metalness<.5 && dialPosition.y>${hall.tableY}){
        // The ivory bed reflects softly onto the dark gnomon.
        vec2 hit=pMetal.xz+beamDial.xz*(dialPosition.y-${hall.tableY})/max(.03,-beamDial.y);
        float bed=(1.-smoothstep(.082,.12,length(hit)))*smoothstep(.04,.2,-beamDial.y);
        float streak=pow(max(0.,dot(normalize(beamDial.xz+vec2(1e-5)),vec2(-.91,-.4146))),10.);
        outgoingLight+=vec3(.087,.053,.023)*bed+vec3(.41,.27,.112)*streak;
      }
      #include <opaque_fragment>`)
  }
  const marble = new T.MeshStandardMaterial({color:0xe7d9c6,roughness:.61,vertexColors:true})
  marble.name='Meridian • limestone'
  marble.onBeforeCompile=shader=>{
    shader.uniforms.uGrit={value:grit}
    shader.fragmentShader=tooling+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 dialPosition=cameraPosition-vViewPosition*mat3(viewMatrix);
      vec4 mineral=pits(dialPosition.xz+dialPosition.y*vec2(.75,1.6));
      float stratum=dot(dialPosition,vec3(.29,1.,-.25))+mineral.g*.07;
      float vein=1.-smoothstep(0.,.049,abs(fract(stratum*4.)-.5));
      diffuseColor.rgb*=(1.+.65*mineral.b+.36*mineral.r)*
        (1.-.22*vein)*(.53+.47*smoothstep(.0,.065,dialPosition.y));
      diffuseColor.rgb*=1.-.21*smoothstep(.19,.31,mineral.g);
    `)
  }
  const patina = new T.MeshStandardMaterial({color:0x463729,roughness:.42,metalness:.24})
  patina.name='Meridian • oxide'
  patina.onBeforeCompile=metal.onBeforeCompile
  const base = lathe(table, marble, [[.664,-hall.tableY],[.67,-.909],[.67,-.857],[.64,-.803],[.57,-.79],[.55,-.747],[.533,-.706],[.52,-.685],
    [.52,-.662],[.496,-.337],[.49,-.31],[.52,-.25],[.66,-.19],[.80,-.158],[hall.radius,-.134],[hall.radius,-.066],[.812,-.05]], 192)
  const xyz = base.geometry.getAttribute('position')
  const tint = new T.BufferAttribute(new Float32Array(xyz.count*3), 3)
  for (let i = 0; i < xyz.count; i++) {
    const x = xyz.getX(i), y = xyz.getY(i), z = xyz.getZ(i)
    const flute = (.5 - .5 * Math.cos(24 * Math.atan2(x,z))) ** .53
    const drum = y > -.7 && y < -.30
    const scale = drum ? 1 - flute * .047 : 1
    xyz.setXYZ(i, x * scale, y, z * scale)
    const brightness = drum ? (y > -.5 ? .71 : .99) * (1 - .26 * flute) : y>-.3?.52:.89
    tint.setXYZ(i, brightness, brightness, brightness)
  }
  base.geometry.setAttribute('color',tint)
  base.geometry.computeVertexNormals()
  // Duplicate meridian vertices meet at zero longitude.
  const normals=base.geometry.getAttribute('normal')
  const last=xyz.count-base.geometry.parameters.points.length
  for(let i=0; i+last<xyz.count; i++) {
    const y=(normals.getY(i)+normals.getY(i+last))*.5
    const z=(normals.getZ(i)+normals.getZ(i+last))*.5
    normals.setXYZ(i,0,y,z)
    normals.setXYZ(i+last,0,y,z)
  }
  // Preserve the same edge, pedestal and gnomon silhouette at every distance.
  // Cast the foot and collar in the same draw as the burnished rings.
  const casting=mergeGeometries([
    profile([[.667,-.86],[.673,-.854],[.673,-.839],[.667,-.83],[.67,-.822],[.645,-.801],[.616,-.786],[.593,-.747],[.582,-.743],[.545,-.745]]),
    profile([[.545,-.709],[.545,-.681],[.527,-.667],[.523,-.659],[.49,-.661]]),
    profile([[.512,-.318],[.512,-.292],[.548,-.267],[.548,-.242],[.581,-.225],[.568,-.224]]),
    profile([[.814,-.07],[.834,-.056],[.834,-.032],[.819,-.021],[.815,-.005],[.808,-.001],[.795,-.001]]),
    profile([[.836,-.045],[.839,-.037],[.833,-.032],[.827,-.028]]),
    profile([[.814,-.003],[.812,.001],[.808,.004],[.804,.003],[.802,-.0017]]),
    profile([[.170,-.002],[.170,.001],[.169,.002],[.167,.001],[.166,-.001]]),
    profile([[.101,-.002],[.100,.001],[.099,.0016],[.098,0]]),
    profile([[.0037,0],[.0037,.0008],[.0033,.0013],[.003,.0036],[.0032,.004],[.0031,.0047],[.00236,.0052]],32),
    profile([[.002,.213],[.0028,.216],[.00285,.219],[.0026,.221],[.00188,.222]],28)
  ])
  table.add(new T.Mesh(casting,metal))
  // A dark taper and two polished edges read against both the pale zero
  // and the gilded spokes. The point stays exactly 250 mm above the face.
  const weathered=mergeGeometries([
    profile([[.825,-.116],[.833,-.108],[.833,-.087],[.825,-.079]]),
    profile([[.00255,.004],[.00232,.009],[.00197,.213],[.00193,.222],[0,hall.needle]],28)
  ])
  const upright=new T.Mesh(weathered,patina)
  upright.name='Meridian • gnomon and rim'
  table.add(upright)
  // The inexpensive face includes the colours of all three plates. Preserve
  // its narrow central part until the actual moving ring and bed arrive.
  const distant=enamel(808,256,c=>{
    c.fillStyle='#bb853e'
    c.fillRect(-808,-808,1616,1616)
    arc(c,695,'#1d464a',146)
    arc(c,545,'#172930',72)
    arc(c,334,'#13414a',328)
    arc(c,50,'#e8c488',100)
    wheel(c,8,()=>{
      c.fillStyle='#dfbb78'
      c.beginPath()
      c.moveTo(-18,-185)
      c.lineTo(0,-378)
      c.lineTo(18,-185)
      c.fill()
    })
    wheel(c,96,()=>{
      c.fillStyle=gild
      c.fillRect(-7,-735,14,74)
    })
  })
  const proxy=disk(table,.808,-.0011,distant)
  proxy.name='Meridian • distant face'
  const moving = new T.Group()
  table.add(moving)
  let level=0, details:ReturnType<typeof mechanism>|undefined
  function approach(metres:number) {
    // Stagger the first uploads over multiple metres of the walk. A skip
    // creates all three maps in order before the first view of the table.
    // Never allocate the same maps again on subsequent visits.
    if(level===0 && metres<13) {
      const face = burnish(enamel(808,1536,outer),grit)
      disk(table,.808,-.0011,face,.169)
      proxy.geometry.dispose()
      proxy.geometry=new T.CircleGeometry(.169,72).rotateX(-Math.PI/2)
      distant.map!.repeat.setScalar(.169/.808)
      distant.map!.offset.setScalar((1-.169/.808)/2)
      level=1
    }
    if(level===1 && metres<9) {
      disk(moving,.169,-.0006,burnish(enamel(169,768,turningRing),grit),.100)
      proxy.geometry.dispose()
      proxy.geometry=new T.CircleGeometry(.100,72).rotateX(-Math.PI/2)
      distant.map!.repeat.setScalar(.100/.808)
      distant.map!.offset.setScalar((1-.100/.808)/2)
      level=2
    }
    if(level===2 && metres<6) {
      disk(table,.100,0,enamel(100,1024,bed))
      table.remove(proxy)
      proxy.geometry.dispose()
      distant.map!.dispose()
      distant.dispose()
      details=mechanism(table,moving)
      level=3
    }
  }
  return {
    update(mm:number,comparing:boolean,t:number,reduced:boolean,trial=ARC,cameraZ=hall.tableZ as number,cameraX=0) {
      approach(comparing ? 0 : Math.hypot(cameraX, cameraZ-hall.tableZ))
      moving.rotation.y=turn*mm/pitch
      details?.(mm,comparing,t,reduced,trial)
    }
  }
}

function mechanism(table:T.Group, moving:T.Group) {
  const gold = new T.MeshBasicMaterial({ color: 0xffdd89, toneMapped: false })
  // One turn of the groove produces exactly pitch mm of travel. Angle is
  // measured clockwise on the table surface when viewed from above.
  const path = new T.BufferGeometry().setFromPoints(Array.from({length:241}, (_,i)=>{
    const u = i/240
    return new T.Vector3(.001 * pitch * u * Math.cos(turn*u), .00006, .001 * pitch * u * Math.sin(turn*u))
  }))
  moving.add(new T.Line(path, new T.LineBasicMaterial({color:0x80532b,opacity:.35,transparent:true,depthWrite:false})))
  // The foot of the gnomon and the exact tip position of the projection
  // share a plane with the graduated scale. No shadow-map quantization.
  const shadow = new T.Shape()
  const tip=TARGET/1000
  const shoulder=tip*.216/hall.needle
  shadow.moveTo(0, -.00245)
  shadow.lineTo(shoulder,-.00213)
  shadow.lineTo(tip,0)
  shadow.lineTo(shoulder,.00213)
  shadow.lineTo(0,.00245)
  shadow.closePath()
  const projection = new T.Mesh(new T.ShapeGeometry(shadow).rotateX(-Math.PI/2), new T.MeshBasicMaterial({color:0x160d0a,side:T.DoubleSide}))
  projection.position.y = .0001
  table.add(projection)
  const cursor = new T.Group()
  table.add(cursor)
  // Low lapis facets within a dark bronze bezel. Keep the point directly
  // above the ruler, even when the hand moves by only a tenth of a mm.
  const points:number[]=[],colors:number[]=[]
  const corners=[[0,0],[4.9,9],[0,16],[-4.9,9]] as const
  function vertex(i:number,inset:number,y:number,color:number){
    const [x,z]=corners[i%4]!
    points.push(x*inset/1000,y/1000,(9+(z-9)*inset)/1000)
    colors.push(...new T.Color(color).toArray())
  }
  for(let i=0;i<4;i++){
    for(const j of [i,i+1])vertex(j,1,0,0x192330)
    vertex(i,.85,.6,0xd79849)
    vertex(i,.85,.6,0xffdf89)
    vertex(i+1,.85,.6,0xd79849)
    vertex(i+1,1,0,0x192330)
    for(const j of [i,i+1])vertex(j,.85,.6,[0x0755a1,0x082947,0x0b5385,0x1887bb][i]!)
    vertex(0,0,1.5,i===3?0x99ecff:0x1061aa)
  }
  const jewel=new T.BufferGeometry()
  jewel.setAttribute('position',new T.Float32BufferAttribute(points,3))
  jewel.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  cursor.add(new T.Mesh(jewel,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false})))
  disk(cursor, .00125, .00151, gold).position.z=.009
  const recorded = track(table, TRACK_MM/1000, 0x6ce7e0)
  const calculated = track(table, .53, 0xffde87)
  // A prefix of the triangle index must run from the common twelve-o’clock
  // seam outwards. The clockwise flip reverses winding just like track().
  const end = new T.RingGeometry(.545,.575,20,1,Math.PI/2,excess)
    .rotateX(-Math.PI/2).rotateZ(Math.PI).translate(0,.0015,0)
  const overrun = new T.Mesh(end,new T.MeshBasicMaterial({color:0xfef7de,side:T.DoubleSide,toneMapped:false}))
  overrun.name='Meridian • 2.88 degree extension'
  table.add(overrun)

  // A vermilion movable index reads against the two fixed tracks. It can
  // resolve single stadia (0.072 degrees) between the 0.72 degree segments.
  const index = new T.Group()
  index.name='Meridian • signed trial index'
  table.add(index)
  function inlay(width:number, tip:number, y:number, color:number) {
    const shape=new T.Shape()
    shape.moveTo(0,tip)
    shape.lineTo(width,.612)
    shape.lineTo(0,.638)
    shape.lineTo(-width,.612)
    shape.closePath()
    const g=new T.ShapeGeometry(shape).rotateX(-Math.PI/2).translate(0,y,0)
    index.add(new T.Mesh(g,new T.MeshBasicMaterial({color,toneMapped:false})))
  }
  inlay(.025,.557,.0025,0x132d34)
  inlay(.018,.56,.003,0xff6443)
  disk(index,.006,.0035,gold).position.z=-.612
  cursor.name = 'Lapis • radial cursor'
  let start: number | undefined
  return (mm:number, comparing:boolean, t:number, reduced:boolean, trial:number)=>{
    cursor.position.set(mm/1000,.0005,0)
    if (!comparing) start = undefined
    else start ??= t
    const elapsed = start === undefined ? 0 : reduced ? 2 : Math.max(t-start,0)
    const sweep = Math.min(1, elapsed / 1.35)
    calculated(sweep)
    recorded(sweep)
    const extra = T.MathUtils.smoothstep(elapsed, 1.35, 1.68)
    end.setDrawRange(0, Math.round(extra * 20) * 6)
    index.visible=comparing
    index.rotation.y=-turn*trialAngle(trial)/360
  }
}
