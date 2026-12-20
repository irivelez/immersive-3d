import * as T from 'three'
import { bakedSurface } from './baked-surfaces'

export function noise(seed: number) {
  return () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296)
}

export function painted(width: number, height: number, draw: (p:CanvasRenderingContext2D)=>void) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d')!)
  const m = new T.CanvasTexture(canvas)
  m.colorSpace = T.SRGBColorSpace
  m.wrapS = m.wrapT = T.RepeatWrapping
  m.anisotropy = 1
  return m
}

// Stippled lime plaster. Keep the grain continuous both along and across the flutes.
function proceduralLimestone() {
  const random = noise(912)
  const map = painted(512,512,p => {
    p.fillStyle = '#dbc6ac'
    p.fillRect(0,0,512,512)
    // Stamp each mark across any edge it touches. Mipmaps and magnified
    // views then retain the grain without a seam at the repeat boundary.
    function tile(x:number, y:number, extent:number, mark:(x:number,y:number)=>void) {
      const u=x<extent?512:x>512-extent?-512:0
      const v=y<extent?512:y>512-extent?-512:0
      mark(x,y)
      if(u)mark(x+u,y)
      if(v)mark(x,y+v)
      if(u&&v)mark(x+u,y+v)
    }
    for (let i=0; i<22000; i++) {
      const x=random()*512, y=random()*512
      const r=.25+random()**4 * (i<950?60:4)
      p.fillStyle = random()>.37 ? 'rgba(255,245,212,.104)' : 'rgba(110,67,41,.08)'
      const h=r*(random()+.23)
      tile(x,y,Math.max(h,r)+1,(u,v)=>{
        p.beginPath()
        p.ellipse(u,v,r,h,.23,0,Math.PI*2)
        p.fill()
      })
    }
    for (let i=0; i<570; i++) {
      p.fillStyle = 'rgba(78,44,22,.3)'
      const x=random()*512,y=random()*512,w=1.2*random()+.3,h=1.6*random()
      tile(x,y,2,(u,v)=>p.fillRect(u,v,w,h))
    }
  })
  return map
}

export function limestone() {
  const map = bakedSurface('lime') ?? proceduralLimestone()
  // Use metre-scale projection after instancing. The same grain now spans
  // a narrow capping stone, the vestibule and the 26 m balustrade.
  const stone=new T.MeshLambertMaterial({map})
  stone.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>', `
      #include <uv_vertex>
      vec3 p=(instanceMatrix*vec4(position,1.)).xyz;
      vMapUv=vec2(p.x+p.z,p.y+p.z*.63)*1.33;
    `)
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.69,.595,.477),.29);
      vec2 brick=vec2(vCourt.x+vCourt.z,vCourt.y)*vec2(.8275,2.);
      vec2 aa=max(vec2(.0001),fwidth(brick));
      if(vCourt.z>-1.75&&(abs(vCourt.x)>2.115||vCourt.y>3.4)){
        // Narrow lime joints only in the entrance's tall dressed courses.
        vec2 grid=brick;
        grid.x+=floor(grid.y)*.5;
        float grain=diffuseColor.g-.565;
        vec2 edge=abs(fract(grid+.5+.014*grain)-.5);
        vec2 joint=1.-smoothstep(vec2(0.),aa+vec2(.004,.009),edge);
        joint*=min(vec2(.43),vec2(.0018,.0037)/aa);
        float tone=fract(dot(floor(grid),vec2(.364,.743)));
        diffuseColor.rgb*=.95+.10*tone-max(joint.x,joint.y);
        // Pigment at the foot of the wall wears thin along the joints.
        float band=abs(vCourt.y-.47);
        float ink=1.-smoothstep(.023,.029+.5*aa.y,band+.05*grain);
        diffuseColor.rgb*=mix(vec3(1.),vec3(.68,.28,.193),ink);
        diffuseColor.rgb*=mix(vec3(.28,.334,.426),vec3(1.),smoothstep(.44,.47,vCourt.y));
      }
      diffuseColor.rgb*=.5+.5*smoothstep(.0,.13,vCourt.y);

    `)
  }
  return stone
}

// Repeated palmettes with a gold central stalk. Wrap once around each flared capital.
export function palmette(repeats: number) {
  const map = painted(256,256,p => {
    p.fillStyle = '#1e485a'
    p.fillRect(0,0,256,256)
    p.translate(128,238)
    for (let i=-2;i<=2;i++) {
      p.save()
      p.rotate(i*.39)
      p.scale(1,1-.132*Math.abs(i))
      p.beginPath()
      p.moveTo(0,0)
      p.bezierCurveTo(-5,-120,-70,-150,0,-219)
      p.bezierCurveTo(70,-150,5,-120,0,0)
      p.fillStyle=i%2?'#b66130':'#dfa548'
      p.strokeStyle='#ffd695'
      p.lineWidth=3
      p.fill()
      p.stroke()
      p.fillStyle='#fbe2a1'
      p.fillRect(-2,-196,4,190)
      p.restore()
    }
    p.beginPath()
    p.arc(0,0,22,0,Math.PI*2)
    p.fillStyle='#e5b45f'
    p.fill()
    for (const y of [-238,1]) {
      p.fillStyle='#d58848'
      p.fillRect(-128,y,256,16)
      p.fillStyle='#ffd98e'
      p.fillRect(-128,y+7,256,3)
    }
  })
  map.repeat.x = repeats
  return new T.MeshLambertMaterial({map})
}

// A painted room in a small, prefiltered cube. Directional streaks reflect in the
// burnished rail and the hammered canopy, without a second camera or PMREM pass.
export function bronzeSky() {
  const n = 96
  const faces = Array.from({length:6},(_,face)=>{
    // ImageData uses clamped bytes. Send those exact texels straight to
    // the cube without creating a separate canvas for each face.
    const pixels=new Uint8ClampedArray(n*n*4)
    const cap=face===2||face===3
    let h=0,ripple=0,windows=0,warmth=0,band=0
    const lobe=(w:number,s:number)=>Math.exp(-(((h-w+ripple)*s)**2))
    for(let col=0;col<n;col++) {
      const u=2*(col+.5)/n-1
      const x=face===0?1:face===1?-1:face===5?-u:u
      for(let row=0;row<n;row++) {
        const v=2*(row+.5)/n-1
        // The four side walls share one azimuth along each column.
        if(cap||row===0) {
          const z=face===0?-u:face===1?u:face===2?v:face===3?-v:face===4?1:-1
          const a=Math.atan2(x,z)
          ripple=Math.sin(16*a)*.018+Math.cos(29*a)*.009
          windows=Math.sin(14*a)>.22?1:.16
          warmth=.06*Math.sin(a*7)
          band=.11*Math.cos(a*16)
        }
        h=(face===2?1:face===3?-1:-v)/Math.sqrt(1+u*u+v*v)
        const k=.049+.1*(1-h)+.72*windows*lobe(.19,6)+.18*lobe(.34,14)
          +warmth+.87*lobe(-.07,23)+.72*lobe(.64,37)
          +.67*lobe(-.4,46)*windows+band*lobe(-.18,3)
        const i=(row*n+col)*4
        pixels[i]=255*Math.max(.036,k)
        pixels[i+1]=255*(k**2*.63+Math.max(0,k)*.37)
        pixels[i+2]=255*(Math.max(k,0)**2.2)
        pixels[i+3]=255
      }
    }
    return new T.DataTexture(new Uint8Array(pixels.buffer),n,n)
  })
  const map=new T.CubeTexture(faces)
  map.needsUpdate=true
  return map
}

// A painted timber leaf. The raised metalwork sits over the painted rosettes.
// Do not mirror the brush grain onto a large wall or the narrow jambs.
export function paintedDoor() {
  const map=painted(384,728,c=>{
    const rand=noise(219)
    const ochre='#e3aa58', pale='#ffde91', blue='#27596d'
    c.fillStyle='#386f82'
    c.fillRect(0,0,384,728)
    for (let i=0;i<8;i++) {
      const x=i*48
      c.fillStyle=i%2?'#24415138':'#a0bbaf18'
      c.fillRect(x,0,48,728)
      c.fillStyle='#1c3548'
      c.fillRect(x,0,1,728)
      c.fillStyle='#cadebb4d'
      c.fillRect(x+1,0,1,728)
    }
    for(const [y,r] of [[199,133],[535,95]] as const) {
      c.save()
      c.translate(192,y)
      const shade=c.createRadialGradient(0,0,0,0,0,r*1.2)
      shade.addColorStop(.13,'#071518')
      shade.addColorStop(.74,'#2a5364')
      shade.addColorStop(1,'#44788800')
      c.fillStyle=shade
      c.fillRect(-176,-176,352,352)
      for(let i=0;i<16;i++) {
        c.rotate(Math.PI/8)
        c.beginPath()
        c.moveTo(0,42)
        c.bezierCurveTo(-r*.07,58,-r*.24,r*.79,0,r)
        c.bezierCurveTo(r*.24,r*.79,r*.07,58,0,42)
        c.fillStyle=i%2?'#af6237':'#689e9a'
        c.strokeStyle=ochre
        c.lineWidth=2.1
        c.fill()
        c.stroke()
        c.fillStyle=pale
        c.fillRect(-.76,48,1.52,r-48)
        c.beginPath()
        c.arc(0,r+9,2.9,0,Math.PI*2)
        c.fill()
      }
      c.restore()
    }
    c.lineWidth=2
    for(const [y,h] of [[38,311],[432,259]] as const) {
      c.strokeStyle=ochre
      c.strokeRect(34,y,316,h)
      for(const x of [36,349]) for(const Y of [y+1,y+h-1]){
        c.save()
        c.translate(x,Y)
        c.scale(x<100?1:-1,Y===y+1?1:-1)
        c.beginPath()
        c.moveTo(1,35)
        c.lineTo(34,2)
        c.lineTo(1,2)
        c.closePath()
        c.fillStyle=blue
        c.fill()
        c.stroke()
        c.fillStyle=pale
        c.beginPath()
        c.arc(10,11,4,0,Math.PI*2)
        c.fill()
        c.restore()
      }
    }
    for(const y of [11,392,717]) {
      c.fillStyle=blue
      c.fillRect(0,y-7,384,14)
      for (let i=0;i<22;i++) {
        c.fillStyle=ochre
        c.fillRect(i*18,y-3,6,6)
      }
    }
    // Brush drag, worn leaf and light-catching fibres at hand height.
    for(let i=0;i<1700;i++) {
      const x=rand()*384,y=rand()*820-92
      c.fillStyle=rand()>.4?'#b4cec025':'#0e263229'
      c.fillRect(x,y,rand()*1.25,.6+rand()**2*175)
    }
    for(let i=0;i<460;i++){
      const x=rand()*384,y=rand()*728
      c.fillStyle=rand()>.5?'#9f603698':'#ffd68545'
      c.fillRect(x,y,.6+rand()*2,rand()*6)
    }
  })
  return new T.MeshLambertMaterial({map,color:new T.Color(2.4,2.28,2.03)})
}

// Original procession of merchantmen in ochre and blue on a lime ground.
// Unlike the working harbour, this deliberately reads as painted plaster.
export function lintelPainting() {
  const map=painted(960,256,c=>{
    const rnd=noise(2881)
    const clay='#a45536', red='#8a3724', ink='#462d23', pale='#f4d794', blue='#356071'
    const wash=c.createLinearGradient(0,0,0,256)
    wash.addColorStop(0,'#ad916e')
    wash.addColorStop(.22,'#e4ce9d')
    wash.addColorStop(.8,'#e9d29f')
    wash.addColorStop(1,'#cab188')
    c.fillStyle=wash
    c.fillRect(0,0,960,256)
    function mark(s:string,tone:string,width=1.8,fill=''){
      const p=new Path2D(s)
      if(fill){ c.fillStyle=fill; c.fill(p) }
      c.lineWidth=width
      c.strokeStyle=tone
      c.stroke(p)
    }
    c.lineCap='round'
    c.lineJoin='round'
    for(const d of [4,14,19]) {
      c.strokeStyle=d===19?ink:d===14?blue:red
      c.lineWidth=d===4?7:2
      c.strokeRect(d,d,960-2*d,256-2*d)
    }
    // Foreshorten the shore craft, retaining a single direction of wind.
    c.fillStyle=blue
    c.fillRect(20,166,920,69)
    for(let i=0;i<570;i++){
      const x=20+rnd()*887, y=168+rnd()*64
      c.fillStyle=i%3?'#edcd832e':'#13263746'
      c.fillRect(x,y,rnd()*32,.6+rnd()*1.3)
    }
    const ships=[[198,.69,clay],[497,1,red],[769,.56,blue]] as const
    for(const [x,k,dye] of ships){
      c.save()
      c.translate(x,175+30*(k-.5))
      c.scale(k,k)
      mark('M-128 -49 Q1 -140 118 -22 M-7 -9 L1 -150 M-117 -25 L-79 -133 M68 -141 L120 -18',ink,2)
      mark('M-84 -133 Q-2 -147 65 -141 Q127 -85 71 -34 Q-9 -53 -89 -42 Q-36 -78 -84 -133 Z',ink,3,dye)
      for(let j=0;j<4;j++){
        const a=-127+25*j
        mark('M'+(-78+17*Math.sin(j))+' '+a+' q55 -8 149 0',pale,1.4)
      }
      for(let j=0;j<7;j++){
        const b=-84+24*j
        mark('M'+b+' '+(-134-j)+' q58 49 -3 94',pale,1.3)
      }
      mark('M-94 -132 L77 -144 M0 -143 L-2 -151',ink,4)
      mark('M-140 -51 Q-114 -10 -74 -8 Q-2 -4 80 -16 Q123 -22 133 -60 Q151 -49 131 -15 L110 0 Q-55 22 -107 0 Z',ink,2.5,dye)
      mark('M-128 -34 Q-76 18 101 -12 L127 -25 M-146 -1 L-85 -20',pale,3)
      mark('M-114 -27 L107 -31 M-18 -31 L-18 -14 M18 -32 L18 -15',ink,3)
      for(let j=-75;j<=76;j+=14) mark('M'+j+' -23 l-20 39','#deab62',3)
      mark('M-124 10 Q-29 23 145 6 M-63 22 L74 21',pale,2.8)
      c.restore()
    }
    for(const x of [68,271,647,838]){
      c.save()
      c.translate(x,40+38*rnd())
      mark('M0 0 Q16 -4 25 10 Q30 -2 47 -4 Q33 1 26 14 Z',blue,1,blue)
      c.restore()
    }
    for(let i=0;i<5400;i++){
      c.fillStyle=i%3?'#f8ecc535':'#50311d24'
      c.fillRect(rnd()*960,rnd()*256,.7+rnd()**4*10,.5+rnd()**3*3)
    }
  })
  return new T.MeshLambertMaterial({map})
}
