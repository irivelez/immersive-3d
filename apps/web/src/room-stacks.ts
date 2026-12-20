import {
  LatheGeometry, Vector2, BoxGeometry, BufferGeometry, DoubleSide, Color,
  InstancedMesh, MeshBasicMaterial, Float32BufferAttribute, Object3D, PlaneGeometry,
  Scene, FrontSide, InstancedBufferAttribute, DataTexture, MeshLambertMaterial, MixOperation,
  Vector3, type Texture, type Material
} from 'three'
import { hall } from './world'
import { ladderZ } from './layout'
import { noise, painted } from './room-materials'

// One atlas keeps all the slips in the same raycastable instanced draw.
// The two marked leaves echo the vessel and wreath in the reading view.
function amphora(c:CanvasRenderingContext2D,index:number) {
  const random=noise(321+index)
  c.save()
  c.translate(192*(index+1),0)
  const g=c.createLinearGradient(0,0,0,384)
  g.addColorStop(0,'#ab662c')
  g.addColorStop(.18,'#ffe194')
  g.addColorStop(.46,'#fff2bb')
  g.addColorStop(1,'#d69f5e')
  c.fillStyle=g
  c.fillRect(0,0,192,384)
  for(let i=0;i<850;i++){
    const x=random()*192,y=random()*384
    c.fillStyle=random()>.56?'#94390621':'#fff9ce4d'
    c.fillRect(x,y,1+random()*14,.4+random()*.9)
    c.fillRect(x,y,.57,random()*51)
  }
  c.fillStyle='#1d4255'
  c.fillRect(7,7,178,370)
  c.fillStyle='#ffdd8e'
  c.fillRect(10,10,172,364)
  c.fillStyle='#1d4255'
  c.fillRect(12,12,168,360)
  c.fillStyle=g
  c.fillRect(18,21,156,341)
  c.strokeStyle='#80402c'
  c.lineWidth=1.8
  c.strokeRect(22,25,148,333)
  c.translate(96,196)
  for(const side of [-1,1]){
    c.save()
    c.scale(side,1)
    c.strokeStyle='#905025'
    c.beginPath()
    c.moveTo(-11,93)
    c.bezierCurveTo(55,62,70,3,49,-67)
    c.stroke()
    c.fillStyle=index?'#255566':'#79582b'
    for(let i=0;i<9;i++){
      const a=i*.234-1.1
      const x=Math.cos(a)*56+3
      const y=Math.sin(a)*84+4
      for(const s of [-1,1]){
        c.beginPath()
        c.ellipse(x+5*s-7*Math.max(0,-a),y,3.2,9,.33*s-a*.74,0,Math.PI*2)
        c.fill()
      }
    }
    c.restore()
  }
  // The vessel is a contemporary illustration. No text has been supplied.
  c.fillStyle='#783215'
  c.fill(new Path2D('M-18 -63H18V-57H14V-33C14 -25 35 -30 35 -9Q35 14 13 37V43H18V48H-18V43H-13Q-35 14 -35 -9C-35 -30 -14 -25 -14 -33V-57H-18Z'))
  c.strokeStyle='#783215'
  c.lineWidth=4
  c.stroke(new Path2D('M-14 -49C-49 -63 -53 -39 -29 -18M14 -49C49 -63 53 -39 29 -18'))
  c.strokeStyle='#ecc773'
  c.lineWidth=2.5
  c.stroke(new Path2D('M-32 -18H32M-35 -8H35M-34 -4H34M-23 20H23M-21 24H21'))
  c.fillStyle='#e1b974'
  for(let i=-2;i<=2;i++) {
    c.beginPath()
    c.ellipse(11*i,8,3.3,7,Math.PI/4,0,Math.PI*2)
    c.fill()
  }
  c.strokeStyle='#793319'
  c.lineWidth=3
  c.stroke(new Path2D('M-22 -196L0 -149L22 -196M-45 -106H45M-45 111H45'))
  const seal=c.createRadialGradient(-7,-155,1,0,-146,18)
  seal.addColorStop(0,'#ffcc7e')
  seal.addColorStop(.47,'#b6381d')
  seal.addColorStop(1,'#672414')
  c.fillStyle=seal
  c.beginPath()
  c.arc(0,-146,18,0,Math.PI*2)
  c.fill()
  c.strokeStyle='#deb16a'
  c.lineWidth=1.8
  c.beginPath()
  c.arc(0,-146,11,0,Math.PI*2)
  c.stroke()
  for(let i=-2;i<=2;i++){
    c.fillStyle='#163b53'
    c.beginPath()
    c.arc(i*15,133,3.2,0,Math.PI*2)
    c.fill()
  }
  c.restore()
  c.save()
  c.translate(192*(index+1),0)
  c.beginPath()
  c.rect(0,0,192,384)
  c.clip()
  for(let n=0;n<620;n++){
    c.fillStyle=n%3?'#57221133':'#fffde446'
    c.fillRect(random()*192,random()*384,random()*21,.5+random())
    c.fillRect(random()*192,random()*384,.66,random()*74)
  }
  c.restore()
}

function atlas(map:Texture,vertexColors=false,pad?:Vector3) {
  const material=new MeshBasicMaterial({map,vertexColors,side:vertexColors?FrontSide:DoubleSide})
  material.onBeforeCompile=shader=>{
    shader.vertexShader='attribute float slot;\n'+shader.vertexShader.replace('#include <uv_vertex>',`
    #include <uv_vertex>
    float cap=step(1.5,vMapUv.x);
    vMapUv.x=(mix(mod(slot,3.),3.+floor(slot/3.),cap)+mix(.006,.994,vMapUv.x-cap*2.))/${vertexColors?'9.':'3.'};
    vMapUv.y=mix(.006,.994,vMapUv.y);`)
    if(vertexColors){
      // Windings are tucked in or projecting at the centre. Only depth
      // changes here. Cross-sections still match their cradle supports.
      shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vec2 f=fract(instanceMatrix[3].zy*vec2(4.3,8.2))-.5;
        float g=dot(position.xz,position.xz);
        // Each outer sheet starts at a different part of the winding.
        vec2 tip=vMapUv*vec2(9.,1.);
        if(uv.x>1.5){
          float turn=6.283*f.x;
          float s=sin(turn),c=cos(turn);
          vec2 centre=vec2(floor(tip.x)+.5,.5);
          vMapUv=(centre+mat2(c,s,-s,c)*(tip-centre))/vec2(9.,1.);
        }
        transformed.y-=(.5+position.y)*(.028-dot(f,position.xz)*.041+(1.-g)*(.075*f.y+.031));
      `)
    }
    if(pad) {
      // The reading lamp is above the two marked slips. A raised fingertip
      // makes a wider, softer shadow along each paper-to-lamp segment.
      shader.uniforms.uPad={value:pad}
      const paper='varying vec4 vSlip;\n'
      shader.vertexShader=paper+shader.vertexShader.replace('#include <project_vertex>',`
        vSlip=vec4((modelMatrix*instanceMatrix*vec4(position,1.)).xyz,slot);
        #include <project_vertex>`)
      shader.fragmentShader=paper+'uniform vec3 uPad;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        float bend=abs(fract(vMapUv.x*3.)-.5);
        outgoingLight*=.78+.17*sin(vMapUv.y*5.)+.5*bend;
        if(vSlip.w>.5){
          vec3 ray=vec3(4.40,1.99,-14.05)-vSlip.xyz;
          vec3 d=uPad-vSlip.xyz;
          float t=clamp(dot(d,ray)/dot(ray,ray),0.,1.);
          outgoingLight*=1.-vec3(.67,.61,.48)*(1.-smoothstep(.004,.013+.037*t,length(d-t*ray)))*(1.-smoothstep(.016,.038,-d.x));
        }
        #include <opaque_fragment>`)
    }
  }
  return material
}

function papyrus() {
  const rng=noise(172)
  const map=painted(1728,192,c=>{
    c.fillStyle='#ffefdc'
    c.fillRect(0,0,576,192)
    for(let i=0;i<1450;i++) {
      const x=rng()*576,y=rng()*192
      c.fillStyle=rng()<.54?'#84411a31':'#fff9df9e'
      c.fillRect(x,y,rng()*1.61+.27,rng()*82+7)
      c.fillRect(x,rng()*192,7+rng()*33,.56)
      if(i%9===0)c.fillRect(x,0,1.68,192)
    }
    for(let i=0;i<3;i++) {
      const x=192*i
      const seam=new Path2D()
      for(let j=0;j<=48;j++)seam.lineTo(x+36+j*(i-1)*.16+1.52*Math.sin(j*.14+i)+rng()*.8,j*4)
      c.strokeStyle='#51230678'
      c.lineWidth=1.74
      c.stroke(seam)
      c.translate(1.73,0)
      c.strokeStyle='#fffcd3bc'
      c.stroke(seam)
      c.translate(-1.73,0)
      if(!i) continue
      const y=i===1?20:35
      const band=c.createLinearGradient(0,y,0,y+16)
      band.addColorStop(0,'#491e0d77')
      band.addColorStop(.11,i===1?'#3a534b':'#652613')
      band.addColorStop(.28,i===1?'#53716c':'#c36328')
      band.addColorStop(.53,'#663614')
      band.addColorStop(.6,'#e2bc67')
      band.addColorStop(.71,i===1?'#5f8378':'#802913')
      band.addColorStop(1,'#6c350c55')
      c.fillStyle=band
      c.fillRect(x,y,192,16)
    }
    const edge=c.createLinearGradient(0,0,0,192)
    edge.addColorStop(0,'#ffefb776')
    edge.addColorStop(.012,'#85431844')
    edge.addColorStop(.036,'#fff8cf83')
    edge.addColorStop(.13,'#f7c57a00')
    edge.addColorStop(.68,'#53240748')
    edge.addColorStop(1,'#230e07ad')
    c.fillStyle=edge
    c.fillRect(0,0,576,192)
    // The inner layers bunch to one side when the sheet is rolled by
    // hand. Paint groups of plies, with occluded gaps between loose turns.
    for(let m=0;m<6;m++) {
      c.save()
      c.translate(672+192*m,96)
      c.beginPath()
      c.rect(-96,-96,192,192)
      c.clip()
      c.rotate(.4+2.37*m)
      // Trace a single uneven spiral. Separate the first few turns where
      // the sheet is gripped, then compress the outer plies under the tie.
      const bore=[12,19,8,15,17,23][m]!, n=[8,6,7,6,9,5][m]!
      c.fillStyle='#fff1d4'
      c.fillRect(-140,-140,280,280)
      c.lineJoin='round'
      const spiral=new Path2D()
      for(let j=0;j<=64*n;j++){
        const t=j/(64*n),f=1-t,a=j*Math.PI/32,co=Math.cos(a),si=Math.sin(a)
        const r=bore+(101-bore)*t*(1+.42*f)+f*(8*Math.sin(a*2+m+3*t)+4*Math.cos(a*3-m-3*t))
          +.7*Math.cos(7*a+m)+rng()*1.6
        const x=r*co+f*(m%2?24:-12)
        const y=si*r*(1-f**2*(.47+.31*Math.cos(4*m)))+f*(2.5*Math.sin(co*4+m)+8*Math.cos(4*t+m))
        spiral.lineTo(x,y)
      }
      function layer(x:number,y:number,w:number,col:string|CanvasGradient){
        c.save()
        c.translate(x,y)
        c.strokeStyle=col
        c.lineWidth=w
        c.stroke(spiral)
        c.restore()
      }
      const crease=c.createRadialGradient(m%2?24:-12,0,16,0,0,94)
      crease.addColorStop(0,'#3a1c0fe6')
      crease.addColorStop(.6,'#57250982')
      crease.addColorStop(.93,'#8b4b2333')
      crease.addColorStop(1,'#854c2238')
      layer(1,2,9.5+m*.55,crease)
      const gap=c.createLinearGradient(-72,-40,62,32)
      gap.addColorStop(0,'#793a1117')
      gap.addColorStop(.45,'#45210ac7')
      gap.addColorStop(1,'#602d1066')
      layer(1.3,.5,4.15,gap)
      layer(-1,-1,3.2,'#ffffe3')
      layer(-3,-3,1,'#7a3c1255')
      layer(-5,-5,1,'#95602771')
      layer(-6,-7,.84,'#81411195')
      layer(2,-7,.8,'#e3c28657')
      // The last lap opens out at the edge.
      c.fillStyle='#431f0b9e'
      c.fill(new Path2D('M27 -88 Q65 -79 80 -36 Q69 -85 27 -88'))
      // Stray fibres and soft, local differences in edge exposure.
      for(let i=0;i<360;i++){
        c.fillStyle=i%3?'#67492b47':'#fff8cb9e'
        c.fillRect(rng()*192-96,rng()*192-96,rng()*8,.4+rng())
      }
      c.restore()
    }
  })
  map.anisotropy=2
  return map
}

function curl(angle:number){
  return 1+.027*Math.cos(3*angle)+.014*Math.sin(5*angle)
}

// Join the exposed roll and winding in a single indexed instance. The back
// end is inside the closed recess. Only the lip needs its own UV seam.
function winding(sides:number) {
  const xyz:number[]=[],uv:number[]=[],rgb:number[]=[],idx:number[]=[]
  const end=2*(sides+1)
  function vertex(x:number,y:number,z:number,u:number,v:number,shade:number) {
    xyz.push(x,y,z)
    rgb.push(shade,shade,shade)
    uv.push(u,v)
  }
  for(let row=0;row<3;row++) for(let i=0;i<=sides;i++){
    const a=2*Math.PI*i/sides, x=Math.sin(a), z=Math.cos(a)
    const k=curl(a)
    const rough=.0047*Math.sin(6*a+.4)+.006*Math.sin(7*a)
    if(row===2) {
      // A U above 2 selects the winding set in the second half of the atlas.
      vertex(x*k,.5+rough,z*k,2.5+.5*z,.5+.5*x,.81+.52*x+.066*z)
      if(i<sides) idx.push(end+sides+1,end+i,end+i+1)
      continue
    }
    const shade=(.31+.79*Math.pow(Math.max(0,x*.91+z*.33),3)+.22*x)*(.985-.81*row)
    vertex(x*k,.5-row+rough,z*k,i/sides,1-row,shade)
    if(row===0&&i<sides){
      const back=i+sides+1
      idx.push(i,back,i+1,i+1,back,back+1)
    }
  }
  vertex(0,.5,0,2.5,.5,.51)
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(xyz,3))
  g.setAttribute('uv',new Float32BufferAttribute(uv,2))
  g.setAttribute('color',new Float32BufferAttribute(rgb,3))
  g.setIndex(idx)
  return g
}

// Store the bottom winding in each slot, only two sampled channels per
// contact. The hollows under rolls stay attached to the actual placements.
function cedar(grain:Texture) {
  const pixels=new Uint8Array(128*8*4)
  const map=new DataTexture(pixels,128,8)
  map.needsUpdate=true
  const paint=new MeshLambertMaterial({map:grain,vertexColors:true})
  paint.onBeforeCompile=shader=>{
    shader.uniforms.uStacks={value:map}
    shader.vertexShader='varying vec3 vCase;\n'+shader.vertexShader.replace('#include <uv_vertex>',`
      #include <uv_vertex>
      vCase=(instanceMatrix*vec4(position,1.)).xyz;
      vec3 grainAxis=abs(instanceMatrix[1][1])>.84? vCase.yzx : vCase.zyx;
      vMapUv=vec2(grainAxis.x+grainAxis.z*.76,grainAxis.y*3.51+grainAxis.z*1.41);
    `)
    shader.fragmentShader='varying vec3 vCase; uniform sampler2D uStacks;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float offset=-2.5-vCase.z;
      float bay=floor(offset/1.5625);
      float u=.78125-mod(offset,1.5625);
      float tier=floor((vCase.y-1.00)/.53);
      float h=vCase.y-1.035-.53*tier;
      float edge=vCase.x>4.52 && tier>=0. && tier<8. ? min(.77-abs(u),min(h,.53-h)+.04) : .14;
      float shadow=.56+.44*smoothstep(.0,.14,edge);
      if(vCase.x>4.55 && h>.02 && h<.043 && tier>=0. && tier<8.){
        float j=clamp(floor(u/.168+4.),0.,7.);
        vec2 base=texture2D(uStacks,vec2((bay*8.+j+.5)/128.,(tier+.5)/8.)).rg;
        float d=length(vec2(max(0.,abs(vCase.x-4.658-base.r*.25)-.158),u-(j-3.5)*.168));
        if(base.g>.01) shadow*=.08+.92*smoothstep(.006,.129*base.g,d);
      }
      float light=1.-smoothstep(.30,.71,abs(u));
      vec3 interior=diffuseColor.rgb*mix(vec3(.40,.37,.325),vec3(.61,.53,.46),light);
      // Worn step in the front edge of each plank. The lamp and
      // upper opening catch the bevel directly above its dark recess.
      if (vCase.x<4.58 && vCase.x>4.51 && tier>=0. && tier<8. && abs(u)<.73) {
        shadow*=.93+.43*smoothstep(.020,.029,h)-.31*smoothstep(.019,.027,-h);
      }
      outgoingLight=(interior+.72*outgoingLight)*shadow;
      // Daylight falls off inside each recess. The back is cedar too.
      if(vCase.x>5.05 && tier>=0. && tier<8.){
        float depth=smoothstep(.00,.23,min(.74-abs(u),min(h,.53-h)));
        outgoingLight*=.67+2.34*depth;
        if(bay==7. && tier==1.){
          vec2 d=vec2(u-.168,1.6*(h-.4));
          float pool=exp(-8.*dot(d,d))*(.27+.73*depth);
          outgoingLight+=diffuseColor.rgb*vec3(19.,27.,27.)*pool;
        }
      }
      #include <opaque_fragment>
    `)
  }
  function rest(bay:number,tier:number,j:number,x:number,r:number) {
    const i=4*(tier*128+bay*8+j)
    pixels[i]=Math.round((x-4.5)*1020)
    pixels[i+1]=Math.round(r*2550)
  }
  return {paint,rest}
}

// Closed strips for the turned bronze and the woven bands share one shader.
function bands(sides:number,rows:number,sample:(row:number,i:number)=>[number,number,number,Color]){
  const xyz:number[]=[],rgb:number[]=[],idx:number[]=[]
  for(let row=0;row<rows;row++)for(let i=0;i<sides;i++){
    const [x,y,z,c]=sample(row,i)
    xyz.push(x,y,z)
    rgb.push(c.r,c.g,c.b)
    if(row===0)continue
    const a=(row-1)*sides+i,b=(row-1)*sides+(i+1)%sides
    idx.push(a,b,a+sides,b,b+sides,a+sides)
  }
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(xyz,3))
  g.setAttribute('color',new Float32BufferAttribute(rgb,3))
  g.setIndex(idx)
  return g
}

function sconce(){
  // Millimetres from the flame. A clay saucer supports the oil chamber.
  // The sooted spout turns out into the aisle (cf. Met 241699, 241701).
  const profile=[
    [-63,0,0x351710,33],[-63,31,0x632717,33],[-59,32,0xe97944,33],
    [-57,35,0x622414,33],[-48,61,0xbc552e,33],[-44,64,0xffad5e,33],
    [-42,63,0xffda80,33],[-44,58,0xa34823,33],[-54,41,0x682a18,33],
    [-54,22,0x462018,50],[-48,26,0x80341d,50],[-37,34,0xc86431,50],
    [-27,33,0xfda459,50],[-18,23,0xffbb66,50],[-16,18,0x97431e,50],
    [-18,12,0xdb7237,50],[-26,10,0x2a1009,50],[-26,0,0x180e08,50],
    [-48,0,0x512119,30],[-39,10,0xa24a21,19],[-28,14,0xe07936,12],
    [-21,11,0xa75826,6],[-19,8,0x633114,1],[-19,3,0x25120a,0],
    [-13,2,0x522010,0],[-10,6,0xff6a0c,0],[-4,8,0xffbe27,0],
    [3,6,0xfff3ac,0],[12,3,0xffc541,-2],[23,0,0xff7611,-5]
  ] as const
  return bands(18,profile.length,(row,i)=>{
    const [h,r,tint,d]=profile[row]!
    const a=i*Math.PI/9,x=Math.cos(a),z=-Math.sin(a)
    const shade=row<25 ? .67-.35*x-.39*z : 2.4
    return [.001*(.6*d+r*x),.001*h,.001*(.8*d+r*z),new Color(tint).multiplyScalar(shade)]
  })
}

function binding(){
  // One loop passes over two parallel windings. The return sits under them.
  const edge=[0x4c210c,0xf9ba6c,0x763818]
  // Millimetre offsets from the middle of the pair. Tangents around both
  // 13-sided rims over their full .065–.235 radian twist range, with .2 mm
  // for the flax. The return runs just below the top of the board.
  const profile=[
    [66.6,90.3],[62.8,107.2],[35.7,141.1],[13.5,151.8],
    [-12.6,151.8],[-39.3,139],[-60.1,112.9],[-64.9,92.1],
    [-64.9,-99.2],[-60.9,-116.9],[-44,-138],[-23.2,-148],
    [18.5,-148],[44.3,-135.6],[62.9,-112.2],[66.6,-95.8]
  ] as const
  return bands(profile.length,edge.length,(row,i)=>{
    const [h,z]=profile[i]!,a=Math.PI*((i%8)/7+(i<8?0:1))
    return [(row-1)*.011,h*.001,z*.001,
      new Color(edge[row]).multiplyScalar(.71+.52*Math.cos(a))]
  })
}

type Roll={x:number,y:number,z:number,r:number,height:number,depth:number,paper:number,twist:number,shade:number,rim:number[]}

// Follow the rendered silhouette. On the high shelves even a small gap from
// treating a nine-sided winding as a perfect circle can catch the backlight.
function section(p:Roll,sides:number){
  let foot=0
  const co=Math.cos(p.twist),si=Math.sin(p.twist)
  for(let i=0;i<sides;i++){
    const a=2*Math.PI*i/sides
    const u=p.r*Math.cos(a)*curl(a),v=p.height*Math.sin(a)*curl(a)
    const h=v*co-u*si
    p.rim.push(u*co+v*si,h)
    foot=Math.min(foot,h)
  }
  return foot
}

function support(base:Roll,roll:Roll){
  // Project each facing edge onto the opposite rim. Each line bounds the
  // height above which the sections separate at a given horizontal offset.
  const lines:number[]=[]
  function edges(a:number[],b:number[],sign:number){
    let u=a[a.length-2]!,v=a[a.length-1]!
    for(let i=0;i<a.length;i+=2){
      const x=a[i]!,y=a[i+1]!
      if(sign*(u-x)>0){
        const slope=(v-y)/(u-x)
        let d=-Infinity
        for(let j=0;j<b.length;j+=2)d=Math.max(d,sign*(y-b[j+1]!+slope*(b[j]!-x)))
        lines.push(slope,d)
      }
      u=x
      v=y
    }
  }
  edges(base.rim,roll.rim,1)
  edges(roll.rim,base.rim,-1)
  return (z:number)=>{
    let h=Infinity
    for(let i=0;i<lines.length;i+=2)h=Math.min(h,lines[i]!*(z-base.z)+lines[i+1]!)
    return base.y+h
  }
}

export function createStacks(scene: Scene, bronze?:Texture) {
  const pi = Math.PI
  const rand = noise(1773)
  const face = hall.shelfX
  const dummy = new Object3D()
  // The number of draws is independent of the number of bays.
  const catalogue:number[]=[]
  const mounts: (() => void)[] = []
  function batch(name: string, shape: BufferGeometry, material: Material) {
    const instances: number[] = []
    const colours: number[] = []
    mounts.push(() => {
      const count = colours.length
      if (!count) return
      const mesh = new InstancedMesh(shape, material, count)
      mesh.name = name
      if (name==='Cataloguing slips') {
        mesh.userData.catalogue=catalogue
        mesh.userData.readingTip=pad
        const slot=new Float32Array(count)
        catalogue.forEach((id,i)=>{ slot[id]=i+1 })
        shape.setAttribute('slot',new InstancedBufferAttribute(slot,1))
      }
      if (name==='Papyrus'||name==='Papyrus • upper') {
        const slot=Float32Array.from({length:count},(_,i)=>3*((i*19%31)%6)+(i%6===1?2:i%3===0?1:0))
        shape.setAttribute('slot',new InstancedBufferAttribute(slot,1))
      }
      mesh.instanceMatrix.array.set(instances)
      const color = new Color()
      for (let i = 0; i < count; i++) mesh.setColorAt(i, color.setHex(colours[i]!))
      scene.add(mesh)
    })
    return (x: number, y: number, z: number, dx: number, dy: number, dz: number,
      color: number, rx = 0, ry = 0, rz = 0) => {
      dummy.position.set(x,y,z)
      dummy.scale.set(dx,dy,dz)
      dummy.rotation.set(rx,ry,rz)
      dummy.updateMatrix()
      dummy.matrix.toArray(instances,instances.length)
      return colours.push(color) - 1
    }
  }

  // Model permanent contact shade in the wood and roll edges. No additional
  // light or shadow passes are needed inside the casework.
  function shaded(geometry: BufferGeometry, intensity: (x:number,y:number,z:number) => number) {
    const vertices = geometry.getAttribute('position')
    const colors: number[] = []
    for(let i=0; i<vertices.count; i++){
      const l = intensity(vertices.getX(i), vertices.getY(i), vertices.getZ(i))
      colors.push(l, l, l)
    }
    geometry.setAttribute('color', new Float32BufferAttribute(colors,3))
    return geometry
  }

  const grain = painted(256, 128, c => {
    c.fillStyle = '#e8ddd2'
    c.fillRect(0,0,256,128)
    const vein=noise(42)
    for(let i=0;i<230;i++){
      const x=vein()*360-117,y=vein()*128
      c.strokeStyle=i%3?'#5928122e':'#faf1d648'
      c.lineWidth=.4+3.7*vein()**2
      c.beginPath()
      c.moveTo(x,y)
      c.bezierCurveTo(x+23,y-2,x+65,y+4,x+111,y+1)
      c.stroke()
    }
    for(let i=0;i<1400;i++){
      c.fillStyle=i%3?'#2b18154d':'#fcffe970'
      c.fillRect(vein()*256,vein()*128,.5+vein()*5,.4+vein())
    }
    for (let i = 0; i < 1100; ++i) {
      c.strokeStyle = rand() < 0.5 ? '#411f1026' : '#fff5db52'
      const x = rand()*300 - 85, y = 128*rand()
      c.beginPath()
      c.moveTo(x,y)
      c.quadraticCurveTo(x+50, y+4*rand()-2, x+105, y+rand())
      c.lineWidth = 0.18 + rand()*0.9
      c.stroke()
    }
  })
  const brassMap = painted(32,128,c=>{
    const g = c.createLinearGradient(0,0,0,128)
    for (const [p,col] of [[0,'#ffebbc'], [.09,'#b98648'], [.18,'#ffffde'], [.33,'#e9b168'], [.47,'#82421c'], [.68,'#673013'], [.93,'#ffeb99'], [1,'#fff9dd']] as const)
      g.addColorStop(p,col)
    c.fillStyle=g
    c.fillRect(0,0,32,128)
  })
  const paperStock=papyrus()
  const label = painted(576,384,c => {
    c.save()
    c.scale(3,3)
    const g = c.createLinearGradient(0,0,0,128)
    g.addColorStop(0,'#bc7a37')
    g.addColorStop(.22,'#fff1c2')
    g.addColorStop(1,'#ffdda2')
    c.fillStyle = g
    c.fillRect(0,0,64,128)
    c.fillStyle = '#923a24'
    c.beginPath()
    c.arc(32,13,6,0,pi*2)
    c.fill()
    c.fillRect(8,24,48,1.5)
    const fibre=noise(24)
    for(let i=0;i<600;i++){
      c.fillStyle=i%3?'#b98a4736':'#fffeed73'
      c.fillRect(fibre()*64,fibre()*128,.31,.5+fibre()*8)
    }
    c.strokeStyle = '#562711'
    c.lineWidth = .95
    // Discontinuous strokes suggest catalogue entries without an invented text.
    for(let i=0; i<6; ++i) {
      c.beginPath()
      const y=37+i*11.6
      for(let x=9; x<54-rand()*12; x+=2.5) {
        const line=rand()
        if(line<.11) continue
        c.moveTo(x,y+line*1.6)
        c.lineTo(x-.48,y-2.47-line*3.14)
        if(line>.48) c.lineTo(x+1.39,y-2.8)
      }
      c.stroke()
    }
    c.fillStyle='#a34d28'
    c.fillRect(8,107,48,.79)
    c.fillRect(25,111,14,.64)
    c.restore()
    amphora(c,0)
    amphora(c,1)
  })
  label.anisotropy=4
  const planks = shaded(new BoxGeometry(), (x,y,z)=> (.65-.74*x+.3*y+.13*z))
  const cases=cedar(grain)
  const wood = batch('Cedar cases', planks, cases.paint)
  const fittings=new MeshBasicMaterial({map:brassMap,envMap:bronze,combine:MixOperation,reflectivity:.13})
  const brass = batch('Burnished fittings',new BoxGeometry(),fittings)
  const pull = new LatheGeometry([[.030,0],[.030,.006],[.014,.033],
    [.035,.050],[.032,.058],[0,.065]]
    .map(([r,h])=>new Vector2(r,h)),9)
  const knob = batch('Burnished fittings • pulls',pull,fittings)
  const chased=new MeshBasicMaterial({vertexColors:true})
  const lamp=batch('Shelf lights',sconce(),chased)
  const tie=batch('Papyrus • flax ties',binding(),chased)
  const stock=atlas(paperStock,true)
  // A visitor cannot approach the high windings at eye level. Both profiles
  // are fixed to their shelves, with no distance switch during a walk.
  const lower=batch('Papyrus',winding(13),stock)
  const upper=batch('Papyrus • upper',winding(9),stock)
  const pad=new Vector3()
  // The folded paper has a raised bottom corner and a shallow bow.
  // Keep a flat central band at the exact depth of the fingertip.
  const slip=new PlaneGeometry(1,1,1,4)
  const a=slip.getAttribute('position')
  for(let i=0;i<a.count;i++) {
    const x=a.getX(i),y=a.getY(i)
    a.setZ(i,y>.25 ? -.38 : 2.1*Math.max(-y-.25,0)**2+1.6*Math.max(-y-x-.75,0)**2)
  }
  const tag = batch('Cataloguing slips',slip, atlas(label,false,pad))
  const width = 25 / 16
  const walnut = 0x5a321e, gold = 0xe2a755, dark = 0x361f17
  const mix = new Color()
  const ends=noise(991)
  const tabs:(()=>void)[]=[]
  const papers = [0xe1c398,0xbf8856,0xf1daad,0xe6be88,0xb39979,0xffedcb]
  for(let bay=0; bay<=16; ++bay){
    const edge = -2.5-bay*width
    const z = edge-width*.5
    const marked=Math.abs(z-hall.shelfZ)<width/2
    wood(face+.25,2.795,edge,.59,5.59,.106,walnut)
    wood(face-.058,2.8,edge,.046,5.43,.078,0x804e2f)
    for(const y of [.17,.965,3.615,5.34]){
      wood(face-.042,y,edge,.145,.11,.16,dark)
      brass(face-.046,y+.024,edge,.148,.017,.166,gold)
    }
    brass(face-.109,3.64,edge,.121,.035,.056,gold)
    if(bay===16) break
    // Full back and cornice close the recess when seen past the last stile.
    wood(face+.536,2.79,z,.05,5.58,width,0x321809)
    wood(face+.269,5.325,z,.536,.161,width,walnut)
    wood(face+.28,.51,z,.55,1.02,width,walnut)
    wood(face+.22,.042,z,.43,.083,width-.095,dark)
    for(const d of [-.355,.355]){
      wood(face+.009,.52,z+d,.03,.741,.643,dark)
      wood(face-.005,.52,z+d,.018,.696,.592,0x64381f)
      for (const sign of [-1,1]){
        wood(face-.017,.52,z+d+sign*.282,.016,.696,.027,0x78402a)
        wood(face-.017,.52+sign*.335,z+d,.016,.027,.54,0x84482d)
      }
      wood(face-.024,.774,z+d,.023,.097,.097,dark,pi/4)
      knob(face-.029,.774,z+d,1,1,1,0xc6995e,0,0,pi/2)
    }
    wood(face-.012,5.47,z,.23,.255,width,dark)
    brass(face-.034,5.508,z,.202,.025,width,gold)
    for(let tier=0;tier<8;tier++){
      const y = 1.035+tier*.53
      const roll=tier<3?lower:upper
      const sides=tier<3?13:9
      wood(face+.261,y,z,.514,.058,width-.1,walnut)
      brass(face+.006,y+.015,z,.021,.01,width-.1,0x905527)
      const custom=tier===1 && marked
      // Secondary cases reflect warm light, with no visible line of fixtures.
      const wash=.5+.5*Math.sin(bay*7.12-tier*3.64)
      if(custom){
        lamp(face-.15,y+.425,z+.168,1,1,1,0xffffff)
        // A bronze bracket fixed to the edge of the board above the slips.
        brass(face-.012,y+.45,z+.194,.016,.18,.028,0x916641)
        brass(face-.009,y+.525,z+.194,.028,.041,.052,0xb78045)
        brass(face-.079,y+.355,z+.194,.149,.014,.019,0xa56938)
        brass(face-.047,y+.39,z+.194,.097,.009,.01,0x996242,0,0,pi/4)
      }
      const bases:(Roll|undefined)[]=[],spares:Roll[]=[],nested:Roll[]=[]
      // Two reachable slips on the second shelf, 1.48 m above the floor.
      for(let j=0; j<8;j++){
        const pos = z + (j-3.5)*.168
        const target = custom && Math.abs(pos-hall.shelfZ)<.15
        const n = target ? 2 : rand() < .18 ? 0 : rand() < .41 ? 1 : rand() < .78 ? 2 : 3
        for(let k=0;k<n;k++){
          const r = .048+rand()*.03
          const front = target ? face+.013 : face-.045+rand()*.205
          // Set the pair below the slips back together. Its shoulders remain
          // distinct even on a nearly end-on approach beside the reader.
          const x=tier===0&&Math.abs(pos-hall.shelfZ)<.15 ? face+.044+.1*(front-face) : front
          const paper=papers[Math.floor(rand()*papers.length)]!
          const depth=.316+rand()*.035
          // Compress individual sections in the direction of the accumulated weight.
          const height=r*(.87+.175*Math.sin(51*pos+22*k+14*y))
          const twist=.13+.31*Math.sin(37*pos+12*k+11*y)
          const bundle={x,y:0,z:pos,r,height,depth,paper,twist,shade:1,rim:[]}
          if(k===0) bases[j]=bundle
          else spares.push(bundle)
          if (k===0 && (target || rand()<.09)) {
            const length = target ? .251 : .14+rand()*.067
            const tilt = target ? (j%2?.067:-.013) : (rand()-.5)*.43
            const tagX = face-(target ? .01 : .052)
            brass((x+tagX)*.5,y+.037,pos,x-tagX+.005,.004,.007,0xac784e)
            const id=tag(tagX,y+.037-length*.5,pos,length*.456,length,.01,0xfff5dd,tilt,-pi/2)
            if (target) {
              catalogue.push(id)
              // The cords terminate above the selected surface. Its centre
              // stays on the physical plane reached by the fingertip.
              for (const sign of [-1,1]) {
                brass(tagX+.006,y+.054,pos+sign*.015,.003,.044,.003,0xb37944,sign*.43)
              }
            }
          }
        }
      }
      // Fill occasional vacancies. Keeping the bases on their original axes
      // preserves both slip IDs, the sightlines and the contact map in the wood.
      for(let i=0;i<8&&spares.length>4;i++){
        const j=(bay+tier+3*i)%8
        if(!bases[j]){
          const p=spares.pop()!
          p.z=z+(j-3.5)*.168
          bases[j]=p
        }
      }
      const strap=custom ? 1 : tier<3 && (tier*2+bay)%3===0 ? (3*tier+bay)%7 : -2
      const left=bases[strap],right=bases[strap+1]
      if(left&&right){
        left.r=right.r=left.height=right.height=.066
        left.twist=.1
        right.twist=.195
        tie(Math.max(left.x,right.x)+.047,y+.0935,(left.z+right.z)/2,1,1,1,0xe0b86f)
      }
      for(const [j,p] of bases.entries())if(p){
        p.y=y+.02895-section(p,sides)
        cases.rest(bay,tier,j,p.x,p.r)
      }
      // Alternate gaps first. Bisect each cradle until both shoulders are
      // in contact, leaving the paired bundles clear of any other weight.
      for(let i=0;i<7&&spares.length;i++){
        const j=(i*2+bay+3*tier)%7
        const a=bases[j],b=bases[j+1]
        if(!a||!b||(left&&right&&Math.abs(j-strap)<=1))continue
        const p=spares[spares.length-1]!
        if(!p.rim.length)section(p,sides)
        const fromA=support(a,p),fromB=support(b,p)
        let lo=a.z,hi=b.z
        for(let k=0;k<15;k++){
          p.z=(lo+hi)/2
          const ya=fromA(p.z),yb=fromB(p.z)
          if(ya>yb)lo=p.z
          else hi=p.z
          p.y=Math.min(ya,yb)-.00005
        }
        if(nested.some(q=>Math.hypot(q.y-p.y,q.z-p.z)<1.04*(q.r+p.r)))continue
        p.x=(a.x+b.x)*.35+.3*p.x
        a.shade*=.78
        b.shade*=.78
        nested.push(spares.pop()!)
      }
      for(const p of [...bases,...nested])if(p){
        const pool=Math.exp(-8*(p.z-z-.168)**2)
        const sunlight=.58+.42*Math.sin(z*1.64+y*.84)
        const bounce=.28+(custom?1.1*pool:.08+.25*wash)+sunlight*.32
        const shade=Math.max(.22,1-3.4*(p.x-face))*p.shade
        const colour=mix.setHex(p.paper).multiplyScalar(bounce*shade).getHex()
        // A narrow slip projects a little from the innermost turn.
        // Slip and cord are distinct from the large illustrated pair.
        if(ends()<(tier<3?.257:.133)&&Math.abs(p.z-hall.shelfZ)>.17){
          const h=p.height*(.48+ends()*.39), slope=ends()-.5
          const x=p.x-.004,z=p.z+.023*slope
          const tint=mix.setHex(ends()<.23?0xc47146:0xffde95).multiplyScalar(.31+.7*shade*bounce).getHex()
          tabs.push(()=>{
            // Tuck the top flap into the winding itself.
            tag(x,p.y-.39*h,z+.39*h*slope,.024,h,.1,tint,-slope,-pi/2)
          })
        }
        roll(p.x+p.depth/2,p.y,p.z,p.height,p.depth,p.r,colour,p.twist,0,pi/2)
      }
    }
  }

  // The smaller docket slips share the draw. Queue them after
  // cataloguing so the two illustrated tag IDs and hand contacts stay fixed.
  for (const tab of tabs) tab()
  // The ladders hook over a continuous rail fixed to each pilaster.
  brass(face-.135,3.64,-15,.039,.035,25,gold)
  for(const z of ladderZ){
    const h=3.706, run=.78, tilt = -Math.atan2(run,h)
    for(const d of [-.23,.23]){
      wood(face-run*.5-.113,h*.5,z+d,.061,Math.hypot(h,run),.052,0x98603c,0,0,tilt)
      for (const y of [.061,3.56]) brass(face-run*(1-y/h)-.113,y,z+d,.066,.109,.058,gold,0,0,tilt)
    }
    for(let i=1;i<13;i++){
      const y = i*.28
      wood(face-run*(1-y/h)-.113,y,z,.091,.037,.45,0xa36a45)
    }
  }
  for(const mount of mounts) mount()
}
