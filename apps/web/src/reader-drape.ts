import { noise } from './room-materials'
import { illuminateFabric, illuminateMetal } from './actor-surface'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const { sin, cos, PI, exp } = Math
const { lerp, smoothstep } = T.MathUtils
type Body = [number,number,number,number?]

// Rings follow horizontal anatomical sections in metres, ordered feet to crown.
// section = height, half width, half depth, optional offset along the spine
function section(y:number, rows: Body[], k: 1|2|3) {
  let i=1
  while (i<rows.length-1 && y>rows[i]![0]) i++
  const a=rows[i-1]!, b=rows[i]!
  return lerp(a[k]??0,b[k]??0,T.MathUtils.clamp((y-a[0])/(b[0]-a[0]),0,1))
}

// Parametric cloth surface. Duplicate cut edges for a seam or share the ring
// to keep the tangent field continuous on polished skin.
function sheet(parent:T.Object3D, mat:T.Material, nx:number, ny:number, cut?:'hem'|'panel') {
  const g=new T.BufferGeometry(), idx:number[]=[]
  const w=nx+(cut?1:0)
  const p=new T.BufferAttribute(new Float32Array((ny+1)*w*3),3)
  const c=new T.BufferAttribute(new Float32Array((ny+1)*w*3).fill(1),3)
  for(let j=0;j<ny;j++) for(let i=0;i<nx;i++) {
    const a=j*w+i,b=j*w+(i+1)%w
    idx.push(a,b,a+w,b,b+w,a+w)
  }
  g.setAttribute('position',p);g.setAttribute('color',c);g.setIndex(idx)
  const mesh=new T.Mesh(g,mat)
  if(mat instanceof T.MeshStandardMaterial&&mat.map){
    const uv=new T.BufferAttribute(new Float32Array((ny+1)*w*2),2)
    const span=cut==='panel'?1:9, length=cut==='hem'?11:3
    for(let j=0;j<=ny;j++)for(let i=0;i<w;i++)uv.setXY(j*w+i,i*span/nx+.049*sin(.54*j),j*length/ny+.066*sin(PI*8*i/nx))
    g.setAttribute('uv',uv)
  }
  if(cut==='hem'){
    mesh.name='Lapis hem'
    g.boundingSphere=new T.Sphere(new T.Vector3(0,.57,0),.92)
  }
  mesh.receiveShadow=true
  parent.add(mesh)
  return (point:(i:number,theta:number,v:number,p:T.BufferAttribute,c:T.BufferAttribute)=>void) => {
    for(let j=0;j<=ny;j++) for(let i=0;i<w;i++)
      point(j*w+i,2*PI*i/nx,j/ny,p,c)
    p.needsUpdate=true
    g.computeVertexNormals()
    return g
  }
}

export function profile(parent:T.Object3D, mat:T.Material, rows: Body[], n=20) {
  sheet(parent,mat,n,rows.length-1)((i,a,t,p)=>{
    const [y,r,d,z=0]=rows[Math.round(t*(rows.length-1))]!
    p.setXYZ(i,r*sin(a),y,d*cos(a)+z)
  })
}

const trunk:Body[]=[
  [1.033,.112,.085],[1.088,.112,.085],[1.135,.121,.092,-.004],
  [1.184,.127,.105,-.012],[1.245,.131,.122,-.019],[1.295,.151,.115,-.009],
  [1.346,.163,.094,-.001],[1.378,.174,.079],[1.396,.172,.066],
  [1.411,.162,.054],[1.424,.137,.045],[1.449,.062,.05],
  [1.468,.049,.049],[1.531,.052,.055,-.009]
]
const skirt:Body[]=[
  [.094,.231,.226,.015],[.22,.197,.197,.018],[.42,.176,.156,.011],
  [.63,.175,.138,.01],[.75,.182,.135,.012],[.85,.184,.14,.013],
  [.898,.178,.137,.014],[.94,.165,.129,.012],[1,.145,.111,.006],
  [1.068,.122,.094],[1.09,.12,.09]
]
function back(a:number,y:number) {
  const x=sin(a), z=cos(a)
  // Scapulae and shallow spinal furrow
  return z>0 ? .009*exp(-((y-1.323)**2)/.005) * z * (sin(PI*x)**2-exp(-42*x*x)) : 0
}

// A low contrast linen weave. Mipmaps let the structure disappear at distance.
function weave(){
  const n=96, texels=new Uint8Array(n*n*4)
  const random=noise(80), yarn=Array.from({length:n*2},()=>random()-.5)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    // Dye varies along warp and weft, with a finer alternating crossing.
    const v=Math.min(255,232+45*yarn[y]!+56*yarn[x+n]!-49*random()**2+((x+y)%2?9:-9))
    texels.set([v,v,v,255],4*(y*n+x))
  }

  const map=new T.DataTexture(texels,n,n)
  map.generateMipmaps=true
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.minFilter=T.LinearMipMapLinearFilter
  map.magFilter=T.LinearFilter
  map.needsUpdate=true
  return map
}

type Leg={ankle:T.Group,tibia:T.Group}

// A horizontal section through the moving calf, in cloth coordinates.
function sectionAt(y:number,leg:Leg,hip:T.Object3D,out:T.Vector2) {
  const {ankle,tibia}=leg
  const a=tibia.rotation.x, turn=ankle.rotation.y
  const h=T.MathUtils.clamp((y-ankle.position.y)/cos(a),0,.37*tibia.scale.y)
  const d=h*sin(a)+.01*smoothstep(h,.09,.23)
  const x=ankle.position.x+d*sin(turn)-hip.position.x
  const z=ankle.position.z+d*cos(turn)
  out.set(x*cos(hip.rotation.y)-z*sin(hip.rotation.y),x*sin(hip.rotation.y)+z*cos(hip.rotation.y))
}

export function dress(torso:T.Object3D, lower:T.Object3D, skin:T.Material) {
  const cloth=new T.MeshStandardMaterial({color:0x3859aa,roughness:.83,
    vertexColors:true,side:T.DoubleSide,map:weave()})
  // The coarse, scattered highlights sit on a much finer plain weave.
  cloth.bumpMap=cloth.map
  cloth.bumpScale=.00026
  illuminateFabric(cloth, 'cloth')
  const gold=new T.MeshStandardMaterial({color:0xf0b752,metalness:.62,roughness:.32})
  illuminateMetal(gold, 'gold')
  sheet(torso,skin,44,31)((i,a,v,p,c)=>{
    const y=1.046+(5+31*v)*(.485/36), x=sin(a), z=cos(a)
    const collar=exp(-(((y-1.392-.022*Math.abs(x))/.009)**2))*Math.max(0,-z)
    const blade=back(a,y)
    const flex=exp(-(((Math.abs(x)-.35-4.6*(y-1.4))/.15)**2+((y-1.46)/.052)**2))*Math.max(0,-z)
    const jaw=exp(-(((y-1.501)/.053)**2))*(.73-.27*z)
    const hair=exp(-(((x-.23)/.59)**2+((y-1.407)/.12)**2))*Math.max(0,z)
    p.setXYZ(i,x*section(y,trunk,1),y,z*section(y,trunk,2)+section(y,trunk,3)+blade-.0042*collar-.003*flex)
    // Gradual occlusion under the mantle and along the spinal groove.
    const edge=1.261+.092*x+.04*x*x-.051*z-.016*Math.max(0,z)
    const shade=(1-smoothstep(y-edge,-.01,.025))*(1-smoothstep(x,.28,.86))
    const tone=.958-.54*jaw-.51*hair+.11*collar+.12*flex+blade*10-.12*x**6-.24*shade
    c.setXYZ(i,tone,tone,tone)
  })
  const folds=new T.Group()
  // The shoulders and hips counter-rotate. Continue a dark inner layer
  // behind their overlap so the belt never parts during a reaching step.
  sheet(folds,cloth,32,3)((i,a,t,p,c)=>{
    p.setXYZ(i,(.109+.005*t)*sin(a),1.016+.09*t,(.082+.005*t)*cos(a))
    c.setXYZ(i,.52,.54,.59)
  })
  // Fold the top of one continuous mantle up over the right shoulder.
  // Its armhole is an actual opening. The narrow panel shares both edges
  // with the gathered cloth across the front and back.
  const body=sheet(folds,cloth,96,32)((i,a,v,p,c)=>{
    const x=sin(a), z=cos(a)
    const shoulder=z<0?smoothstep(x,.44,.918):smoothstep(x,.70,.98)
    const h=lerp(1.261+.092*x+.04*x*x-.051*z-.016*Math.max(0,z),1.249,shoulder)
    const y=lerp(1.08,h,v)
    // A diagonal pull toward the right pin. Creases fan into the
    // unsupported cloth and lose tension toward the wearer's left.
    const slack=.5-.5*x
    const bias=slack*(1-v)*(.19*x+.11*z)
    const drape=v+.15*sin(PI*v)*(.68*x-.48*x*x+.22*z)+bias
    const gathered=sin(16*a+4*v+1.5*sin(6*a))*(1-smoothstep(v,0,.56))
    const ridge=sin(21*drape+.61*sin(12*drape+z)+.21*sin(8*a+v))
    // The fitted edge under the moving arm is the shortest pleat.
    const fit=smoothstep(x,-.06,.24)*smoothstep(y,1.17,1.243)
    const fold=lerp(.61*ridge+.31*sin(37*drape+.53*x+.41*cos(8*a+4*v))+.29*gathered,
      sin(2*PI*(v*5.3+.27*x*v+.06*cos(5*a+v)))*.71+.29*sin(2*PI*(v*8+.14*z)),fit)
    const pinch=lerp(.56*sin(11*a+2*v+.63*cos(7*a+10*v))+.42*gathered,sin(19*a+v*1.6),fit)
    const trim=.009*smoothstep(y,1.133,1.24)*x**8
    const radius=.013-trim+(.0052*fold+.004*pinch*(1-v))*smoothstep(y,1.094,1.12)*(1-65*trim)
    p.setXYZ(i,x*(section(y,trunk,1)+radius),y,
      z*(section(y,trunk,2)+radius+.006*v)+section(y,trunk,3)+back(a,y))
    const occlusion=(.86+.20*fold+.049*pinch)*(.76+.24*smoothstep(v,0,.176))
    const edge=smoothstep(v,.953,1)
    c.setXYZ(i,occlusion+.22*edge,occlusion+.16*edge,occlusion+.089*edge)
  })
  // Join the nine points from 135° to 165° to the reverse run
  // from 45° to 15°. Join the normals across the two weave seams.
  const top=body.getAttribute('position'), colour=body.getAttribute('color')
  const border=(k:number,front:boolean)=>top.count-96+(front?36+k:12-k)
  const band=sheet(folds,cloth,8,24,'panel')((i,a,v,p,c)=>{
    const j=border(i%9,v<.5), q=1-a/PI
    const t=PI*v, lift=sin(t), u=cos(t)
    const fold=.004*cos(2*a+.8*v)+.001*sin(3*a+v)
    const x=lerp(top.getX(j),.119+.031*q-.043*smoothstep(u,.12,.92),lift)
    const y=lerp(top.getY(j),1.436-.010*q+.5*fold,lift)
    // Follow the rib cage, then bend over the collarbone.
    const r=section(y,trunk,1)+.013+fold, d=section(y,trunk,2)+.013+fold
    const z=section(y,trunk,3)-Math.sign(u)*d*Math.sqrt(Math.max(0,1-x*x/(r*r)))
    const arch=lerp(-.003,top.getZ(j)-lift*fold*u,Math.abs(u)**1.22)
    p.setXYZ(i,x,y,lerp(arch,z,smoothstep(lift,0,.32)*(1-smoothstep(y,1.386,1.426))))
    c.setXYZ(i,lerp(colour.getX(j),.85+31*fold,lift),
      lerp(colour.getY(j),.85+31*fold,lift),
      lerp(colour.getZ(j),.85+31*fold,lift))
  })
  const bn=body.getAttribute('normal'), sn=band.getAttribute('normal')
  const normal=new T.Vector3(), other=new T.Vector3()
  for(const front of [true,false])for(let k=0;k<=8;k++){
    const i=border(k,front), j=front?k:sn.count-9+k
    normal.fromBufferAttribute(bn,i).add(other.fromBufferAttribute(sn,j)).normalize()
    bn.setXYZ(i,normal.x,normal.y,normal.z)
    sn.setXYZ(j,normal.x,normal.y,normal.z)
  }
  // A chased boss and two rolled edges catch the arcade light as she turns.
  const ornaments=[
    new T.SphereGeometry(1,24,8).scale(.025,.025,.006),
    new T.TorusGeometry(.022,.0022,6,24).translate(0,0,.003),
    new T.TorusGeometry(.011,.0016,6,20).translate(0,0,.006),
    new T.SphereGeometry(1,16,8).scale(.009,.009,.005).translate(0,0,.006),
  ]
  for(let i=0;i<9;i++){
    const a=PI*2*i/9
    ornaments.push(new T.SphereGeometry(1,8,4).scale(.004,.002,.0018)
      .translate(.016,0,.005).rotateZ(a))
  }
  const pin=new T.Mesh(mergeGeometries(ornaments),gold)
  const centre=9*16+4
  pin.position.fromBufferAttribute(band.getAttribute('position'),centre)
  normal.fromBufferAttribute(sn,centre)
  pin.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),normal)
  pin.position.addScaledVector(normal,.002)
  pin.name='Gold shoulder clasp'
  torso.add(pin)
  for(const piece of ornaments)piece.dispose()
  sheet(folds,cloth,48,12)((i,a,t,p,c)=>{
    // The folded edges turn inside the sash, taking the gathered panels
    // with them. Keep the outer belt clear of the crossing waist folds.
    const turn=1-smoothstep(t,0,.16)+smoothstep(t,.922,1)
    const r=.002*cos(13*t+a+.3*sin(5*a))+.002*cos(2*PI*t)-.021*turn+.0014*sin(14*a+.33*t)
    p.setXYZ(i,(.134+r)*sin(a),1.052+.049*t+.003*sin(3*a),(.109+r)*cos(a))
    // A pair of narrow ochre cords worked into the girdle.
    const stitch=(t===.25||t===.75) ? .92+.2*sin(15*a) : 0
    const wool=.63+.11*sin(8*t+cos(a)*.54)
    c.setXYZ(i,wool+5.8*stitch,wool+1.06*stitch,wool+.096*stitch)
  })
  const pieces=folds.children.map(mesh=>(mesh as T.Mesh).geometry)
  const bodice=new T.Mesh(mergeGeometries(pieces),cloth)
  bodice.name='Pinned lapis mantle'
  torso.add(bodice)
  for(const piece of pieces)piece.dispose()

  const nx=86, ny=30
  const fall=sheet(lower,cloth,nx,ny,'hem')
  const pleats=new Float32Array((nx+1)*(ny+1))
  const left=new T.Vector2(), right=new T.Vector2()
  let first=true, quiet=false
  return (phase:number, strength:number, l:Leg, r:Leg, bounce:number, coast:number)=>{
    if (quiet && coast>=1.2) return
    quiet=coast>=1.2
    const coastFade=exp(-3.1*coast)*(1-smoothstep(coast,.74,1.2))
    const drift=strength*sin(phase-1.12)+.39*coastFade*sin(coast*9.2)
    const sway=strength*cos(phase-.53)+.48*coastFade*sin(coast*8.2)
    let last=-1, y=0, radius=0,d=0,z0=0,f=0,low=0,hem=0, halfSpan=0, centre=0, lateral=0
    fall((i,a,v,p,c)=>{
      if(v!==last) {
        y=lerp(.094,1.078,v)
        f=(1-v)**1.65
        low=1-smoothstep(y,.29,.72)
        hem=f*f
        sectionAt(y+.025*hem,l,lower,left)
        sectionAt(y+.025*hem,r,lower,right)
        // Project the cloth around both moving calves. Lateral shear follows
        // the passing knee, with the deepest folds lagging the ankle.
        halfSpan=.5*(right.y-left.y)
        centre=.5*(right.y+left.y)
        lateral=.5*(right.x+left.x)
        radius=Math.max(section(y,skirt,1),low*(.092+Math.abs(right.x-left.x)*.5))
        d=section(y,skirt,2)+low*Math.abs(halfSpan)*.81-.056*hem
        z0=section(y,skirt,3)+low*centre*.89+.012*strength*f-.019*strength*cos(2*phase-.6)*f
        last=v
      }
      const slit=(1-a/PI)*.22*hem*(.08+.92*strength)*(1-smoothstep(v,.04,.18))
      // The opposite panel falls nearly straight while the loaded side
      // leads at the knee. Retain a little weight at the hem.
      const b=a+.04+slit+f*(.37*drift-.05)+.042*sin(4*v)+.076*low*sin(2*a+3*v+.5*sway)
      const x=sin(b),z=cos(b)
      if(first){
        // Drape from several different gathers, with broad panels
        // between. The cloth has little compression in the middle.
        const gather=14*a+1.86*sin(3*a+.9*v)+.59*sin(7*a+3*v)+.64*cos(2*a-4*v)
        const pleat=.61*sin(gather)+.26*sin(24*a-2*v+.24*cos(6*a))+.37*cos(6*a+2*v)
        const overlap=smoothstep(cos(a+1.75+.6*v),.64,.96)
        const cross=overlap*sin(25*v+8*a+sin(3*a+v))
        pleats[i]=pleat*(1-.44*overlap)+.42*cross
        const occlusion=(.89+pleats[i]!*.34)*(.97-.3*v**14)
        const edge=1-smoothstep(v,0,.046)
        c.setXYZ(i,occlusion+.24*edge,occlusion+.17*edge,occlusion+.094*edge)
      }
      const ripple=.007*strength*f*sin(phase-3*f+a*3)
      const tuck=smoothstep(y,1.005,1.057)
      const fold=(.009+.018*f-.005*tuck)*pleats[i]!+ripple-.011*tuck
        +.013*strength*v*low*cos(9*v+4*a+phase)
      const train=hem*(.021+.054*Math.max(0,z)*(.72+.28*strength))
      const px=x*(radius+fold)+.026*sway*f+.67*lateral*low
      const py=y+bounce*v+train+.014*hem*(sin(5*a+drift)+.6*cos(3*a)-z*drift)
      const pz=z*(d+fold)+z0+low*x*halfSpan*.32
      // The inside ankle may cross the centre line on the curved approach.
      // Keep each fold outside the two tangent planes of the calf envelope.
      const plane=Math.max(x*left.x+z*left.y,x*right.x+z*right.y)
      const overlap=plane+.075+.013*z*z-x*px-z*pz
      const push=(1-smoothstep(y,.46,.64))*.5*(overlap+Math.sqrt(overlap*overlap+.00012))
      p.setXYZ(i,px+x*push,py,pz+z*push)
    })
    first=false
  }
}
