import * as T from 'three'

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
function sheet(parent:T.Object3D, mat:T.Material, nx:number, ny:number, cut=false) {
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
  mesh.receiveShadow=true
  parent.add(mesh)
  return (point:(i:number,theta:number,v:number,p:T.BufferAttribute,c:T.BufferAttribute)=>void) => {
    for(let j=0;j<=ny;j++) for(let i=0;i<w;i++)
      point(j*w+i,2*PI*i/nx,j/ny,p,c)
    p.needsUpdate=true
    g.computeVertexNormals()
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
  [1.184,.134,.105,-.012],[1.245,.145,.122,-.019],[1.295,.151,.115,-.009],
  [1.346,.163,.094,-.001],[1.378,.174,.079],[1.396,.172,.066],
  [1.411,.162,.054],[1.424,.137,.045],[1.449,.062,.05],
  [1.468,.049,.049],[1.531,.052,.055,-.009]
]
const skirt:Body[]=[
  [.094,.242,.245,.015],[.22,.216,.211,.018],[.42,.188,.166,.011],
  [.63,.175,.138,.01],[.75,.182,.135,.012],[.85,.184,.14,.013],
  [.898,.178,.137,.014],[.94,.165,.129,.012],[1,.145,.111,.006],
  [1.068,.122,.094],[1.09,.12,.09]
]
function back(a:number,y:number) {
  const x=sin(a), z=cos(a)
  // Scapulae and shallow spinal furrow
  return z>0 ? .009*exp(-((y-1.323)**2)/.005) * z * (sin(PI*x)**2-exp(-42*x*x)) : 0
}

export function dress(torso:T.Object3D, lower:T.Object3D, skin:T.Material) {
  // Dye is a dielectric. The lamp and the sun supply the highlights.
  const cloth=new T.MeshStandardMaterial({color:0x2b42a8,roughness:.53,
    vertexColors:true,side:T.DoubleSide})
  // Soft filament sheen at grazing angles. Fold normals drive the highlight.
  cloth.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>', `
      float rim=1.-abs(dot(normal,normalize(vViewPosition)));
      outgoingLight+=vec3(.058,.079,.15)*rim*rim*(.42+.58*sunlit);
      #include <opaque_fragment>
    `)
  }
  const gold=new T.MeshStandardMaterial({color:0xe6ac4d,metalness:.5,roughness:.32})
  sheet(torso,skin,34,26)((i,a,v,p)=>{
    const y=1.046+v*.485
    p.setXYZ(i,sin(a)*section(y,trunk,1),y,cos(a)*section(y,trunk,2)+section(y,trunk,3)+back(a,y))
  })
  sheet(torso,cloth,56,32)((i,a,v,p,c)=>{
    const x=sin(a), z=cos(a)
    // Draped cowl rises to the pinned right shoulder.
    const h=1.267+.110*x+.051*x*x-.048*z-.023*Math.max(0,z)
    const y=lerp(1.08,h,v)
    const fold=sin(2*PI*(v*5.6+.28*x*v))*.72 + .28*sin(2*PI*(v*8+.14*z))
    const pinch=sin(19*a+v*1.6)
    const radius=.012+.006*fold+.004*pinch*(1-v)
    p.setXYZ(i,x*(section(y,trunk,1)+radius),y,
      z*(section(y,trunk,2)+radius+.011*v)+section(y,trunk,3)+back(a,y))
    const occlusion=.78+.16*fold+.035*pinch
    const edge=smoothstep(v,.953,1)
    c.setXYZ(i,occlusion+.105*edge,occlusion+.078*edge,occlusion+.045*edge)
  })
  // Narrow, gathered section where the cloth crosses the shoulder.
  sheet(torso,cloth,22,14)((i,a,v,p,c)=>{
    const t=PI*(v-.5)
    const q=sin(a)
    const r=.011+.002*sin(12*a)
    const width=.032+.010*Math.abs(sin(t))
    p.setXYZ(i,.137+q*width-.047*(sin(t)**2),1.249+(.178+r*cos(a))*cos(t),
      (.109+r*cos(a))*sin(t)-.005)
    const value=.78-.16*sin(12*a)
    c.setXYZ(i,value,value,value)
  })
  // A low-relief boss on the clasp catches a rim of sunlight as she turns.
  const pin=new T.Group()
  pin.position.set(.137,1.421,.043)
  pin.rotation.x=-.58
  torso.add(pin)
  for(const [r,h] of [[.026,.006],[.018,.009],[.008,.011]] as const) {
    const medallion=new T.Mesh(new T.SphereGeometry(1,24,8),gold)
    medallion.scale.set(r,r,h)
    pin.add(medallion)
  }
  sheet(torso,cloth,40,8)((i,a,t,p,c)=>{
    const r=.002*cos(13*t+a+.3*sin(5*a))+.003*cos(2*PI*t)
    p.setXYZ(i,(.132+r)*sin(a),1.054+.045*t+.003*sin(3*a),(.107+r)*cos(a))
    c.setXYZ(i,.6,.62,.7)
  })
  const fall=sheet(lower,cloth,86,26,true)
  let first=true, previous=NaN
  return (phase:number, strength:number, lz:number, rz:number, bounce:number, coast:number)=>{
    if (phase===previous && coast>1.2) return
    previous=phase
    // Damped free response continues after the last foot contact, with a
    // different phase near the edge. It vanishes at the pinned waist.
    const coastFade=exp(-3.1*coast)*(1-smoothstep(coast,.74,1.2))
    const drift=strength*sin(phase-1.12)+.28*coastFade*sin(coast*9.2)
    const sway=strength*cos(phase-.53)+.35*coastFade*sin(coast*8.2)
    const left=Math.max(-.27,Math.min(.34,lz))
    const right=Math.max(-.27,Math.min(.34,rz))
    const spread=Math.abs(left-right)
    let last=-1, y=0, r=0,d=0,z0=0,f=0
    fall((i,a,v,p,c)=>{
      if(v!==last) {
        y=lerp(.094,1.078,v)
        r=section(y,skirt,1); d=section(y,skirt,2);z0=section(y,skirt,3)
        f=(1-v)**1.65
        last=v
      }
      const low=(1-smoothstep(y,.105,.74)), hem=f*f
      const slit=(1-a/PI)*.32*hem*(.12+.88*strength)*(1-smoothstep(v,.1,.26))
      const b=a+.04+slit+f*(.65*drift-.05)+.1*sin(4*v)
      const x=sin(b),z=cos(b)
      const gather=17*a+.82*sin(5*a+v*3)+.23*cos(20*a-5*v)
      const pleat=.62*sin(gather)+.25*sin(30*a-.3)+.24*cos(8*a+4*v)
      // Let neighbouring gathers travel through the hem at different times.
      const ripple=.004*strength*f*sin(phase-3*f+a*3)
      const fold=(.007+.018*f+.005*v**7)*pleat+ripple
      const w=r+fold
      const mid=lerp(left,right,smoothstep(x,-.94,.94))
      // Carry the fold past the ankle, with a small phase lag in the train.
      const depth=d+fold+low*spread*.12-.059*hem
      p.setXYZ(i,x*w+.041*sway*f,
        y+bounce*v+hem*(.024+.086*Math.max(0,z)*(.72+.28*strength))+.017*hem*(sin(5*a+drift)+.6*cos(3*a)-z*drift),
        z*depth+z0+low*mid*.80+.014*strength*f-.037*strength*cos(2*phase-.6)*f)
      if(first) {
        const occlusion=(.8+pleat*.23)*(.98-.24*v**14)
        const edge=1-smoothstep(v,0,.043)
        c.setXYZ(i,occlusion+.12*edge,occlusion+.09*edge,occlusion+.054*edge)
      }
    })
    first=false
  }
}
