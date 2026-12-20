import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const { sin, cos, abs, PI, exp, pow } = Math
const { smoothstep } = THREE.MathUtils
const bell = (v: number) => exp(-v*v)

// Profiles are measured in millimetres relative to the moving neck joint.
function grid(columns: number, rows: number, sample: (u:number, v:number) => number[]) {
  const count=(columns+1)*(rows+1)
  const pos=new THREE.Float32BufferAttribute(count*3,3)
  const colors=new THREE.Float32BufferAttribute(count*3,3)
  const uv=new THREE.Float32BufferAttribute(count*2,2)
  // The face is the largest patch, with 89 × 61 vertices.
  const indices=new THREE.Uint16BufferAttribute(columns*rows*6,1)
  let cursor=0
  for (let j=0; j<=rows; j++) {
    for (let i=0; i<=columns; i++) {
      const u = i/columns, v = j/rows
      const [x=0,y=0,z=0,r=1,g=r,b=r] = sample(u,v)
      const n = j*(columns+1)+i
      pos.setXYZ(n,.001*x,.001*y,.001*z)
      uv.setXY(n,u,v)
      colors.setXYZ(n,r,g,b)
      if (j>0 && i>0) {
        const a=n-columns-2
        indices.array[cursor++]=a
        indices.array[cursor++]=n-1
        indices.array[cursor++]=n
        indices.array[cursor++]=a
        indices.array[cursor++]=n
        indices.array[cursor++]=a+1
      }
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position',pos)
  geometry.setAttribute('uv',uv)
  geometry.setAttribute('color',colors)
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

// A single continuous surface keeps lid, cheek, nostril, lip and jaw normals
// attached as she turns. The densest rings follow the planes around the eyes.
function face(skin: THREE.MeshStandardMaterial) {
  const skull = [
    // height, half width, front and rear depth in mm at each landmark
    [186,  1,  8,   2], [180, 32, 50,  38], [162,  56, 79,  67],
    [141, 66, 94,  80], [124, 71,101,  85], [104,  73,105,  87],
    [ 92, 73,106,  88], [ 82, 72,106,  87], [ 74,  71,103,  85],
    [ 68, 71,102,  83], [ 61, 71,103,  81], [ 54,  70,104,  79],
    [ 45, 69,104,  77], [ 38, 67,103,  73], [ 34,  66,103,  68],
    [ 30, 65,103,  64], [ 27, 64,103,  60], [ 24,  63,103,  57],
    [ 19, 62,103,  49], [ 15, 61,103,  40], [ 11,  60,103,  32],
    [  8, 59,103,  25], [  4, 57,102,  16], [  0,  55,101,   8],
    [ -6, 52,100,  -7], [-13, 47,101, -24], [-20,  40,102, -41],
    [-27, 31,100, -57], [-32, 21, 95, -67], [-35,   9, 87, -76],
    [-36,  1, 82, -80]
  ]
  // Give the facial arc more samples than the occiput.
  const columns=88, rows=(skull.length-1)*2
  const geometry=grid(columns,rows,(u,v)=>{
    const row=Math.round(v*rows)
    const p=skull[row>>1]!, q=skull[(row+1)>>1]!
    const y=.5*(p[0]!+q[0]!), w=.5*(p[1]!+q[1]!)
    const front=.5*(p[2]!+q[2]!), back=.5*(p[3]!+q[3]!)
    const mid=.5*(back-front), depth=.5*(back+front)
    const a=PI*(2*u-1)-.43*sin(2*PI*u)
    const x=w*sin(a), t=abs(x), z=mid+depth*cos(a)*(1+.24*sin(a)**2)
    // Feather the side planes below the hair and under the chin.
    const side=smoothstep(cos(a),-.48,.31)
    if(side>=1)return [x,y,z,.67,.63,.61]
    const bulb=bell(x/9.7)*bell((y-34)/8.9)
    const bridge=bell(x/9.4)*bell((y-48)/24)
    const wing=bell((t-11.6)/5.8)*bell((y-30)/6.4)
    const socket=bell((t-31)/21)*bell((y-71)/13)
    const eye=bell((t-31)/12)*bell((y-69)/8.3)
    const rim=bell((t-32)/20)*bell((y-84)/7.3)
    const cheek=bell((t-40)/19)*bell((y-48)/17)
    const mouth=bell(x/23)*bell((y-10)/12)
    // Each lip turns back into the mouth along the same shallow arc.
    // One corner sits a little higher in repose.
    const seam=y-(7+.004*t*t+.035*x)
    const upper=bell(x/16)*bell((seam-3.4-.9*bell((t-5)/4))/3)
    const lower=bell(x/15)*bell((seam+2.5)/3.3)*(1+.11*bell((t-5)/4))
    const corner=bell((t-21)/4.8)*bell(seam/5)
    const fold=bell((t-22+.45*(y-13))/5)*bell((y-19)/11)
    // Round the jaw either side of the chin, away from the lip ridges.
    const jaw=bell((t-39)/18)*(1.05*bell(y/7)-.6*bell((y-12)/7))
    const chin=bell(x/21)*bell((y+17)/11)
    // Concave temples, a brow ridge, lower orbital fat and the narrow
    // turn at the nasal wing give the eyes real depth in side light.
    const orbit=bell((t-30)/19)*bell((y-60+.06*x)/4.7)
    const ala=bell((t-9.5)/5)*bell((y-25)/3)
    const raised=10.7*bulb+12*bridge+8.7*wing-2.7*ala-8.7*socket+6.5*eye+3.9*rim+7.9*cheek
      +2.2*orbit-2.8*bell((t-57)/14)*bell((y-74)/21)
      -1.8*bell((t-43)/16)*bell((y-14)/17)+.61*sin(.07*x+.03*y)
      +5*mouth+3.4*upper+5.65*lower-2.15*bell(x/15)*bell(seam/1.35)-.72*corner
      +5.9*chin+jaw+1.7*bell((t-3.3)/2)*bell((y-19)/6)
      +(2.4*bell((t-32)/14)*bell((y-24)/17)-.95*fold)*(1-smoothstep(y,34,50))
    const temple=smoothstep(t,49,70)*smoothstep(y,26,109)
    const shade=1-.256*socket+.11*eye+.061*cheek-.072*wing-.23*bell((y-23)/4)*bell(x/13)
      -.04*corner-.04*fold-.24*temple
      -.17*smoothstep(t,51,69)-.18*smoothstep(y,104,134)-.32*smoothstep(-y,19,36)
    const occlusion=shade+(.67-shade)*side
    return [x-.91*sin(y/25)*(1-side),y,z-raised*(1-side),occlusion,occlusion-.04*side,occlusion-.06*side]
  })
  const normals=geometry.getAttribute('normal'), pos=geometry.getAttribute('position')
  for(let row=0;row<=rows;row++) {
    const l=row*(columns+1), r=l+columns
    const n=new THREE.Vector3().fromBufferAttribute(normals,l).add(new THREE.Vector3().fromBufferAttribute(normals,r)).normalize()
    for(const i of [l,r]) normals.setXYZ(i,n.x,n.y,n.z)
  }
  // Keep the short vertical pass for the small landmarks around the
  // mouth and eyes. Across the cheek, follow the full arch instead.
  const base=normals.clone(), v=new THREE.Vector3(), tmp=new THREE.Vector3()
  const arc=new THREE.Vector3(), stride=columns+1
  for(let row=2;row<rows-2;row++)for(let i=0;i<=columns;i++) {
    const at=row*stride+i, x=pos.getX(at), y=pos.getY(at), z=pos.getZ(at)
    // Preserve the change of plane where the lower lip catches skylight.
    const lip=z<-.09 ? bell(x/.017)*bell((y-.006)/.006) : 0
    v.fromBufferAttribute(base,at).multiplyScalar(6+32*lip)
    for(let j=-2;j<=2;j++)if(j)
      v.addScaledVector(tmp.fromBufferAttribute(base,at+j*stride),abs(j)===1?4:1)
    v.normalize()

    // The rings bunch up beside the lips. Weight each normal by the
    // height it spans and taper to zero 38 mm either side of this ring.
    const cheek=smoothstep(abs(x),.022,.034)*smoothstep(-z,0,.038)
      *smoothstep(y,-.029,-.001)*(1-smoothstep(y,.032,.055))
    if(cheek>0){
      arc.set(0,0,0)
      for(let k=stride+i;k<rows*stride;k+=stride){
        const weight=1-((pos.getY(k)-y)/.038)**2
        if(weight>0){
          const span=pos.getY(k-stride)-pos.getY(k+stride)
          arc.addScaledVector(tmp.fromBufferAttribute(base,k),span*weight*weight)
        }
      }
      v.lerp(arc.normalize(),cheek).normalize()
    }
    normals.setXYZ(at,v.x,v.y,v.z)
  }
  const uv=geometry.getAttribute('uv')
  for(let i=0;i<pos.count;i++) {
    const x=pos.getX(i)*1000
    const dx=pos.getZ(i)<-.055 ? x : (x<0?-79:79)
    uv.setXY(i,.5+dx/160,(pos.getY(i)*1000+40)/192)
  }
  const material=skin.clone()
  material.map=features(material.color.getStyle())
  material.color.set(0xffffff)
  material.roughness=.516
  material.vertexColors=true
  const gaze=new THREE.Vector4(0,0,0,0)
  const applySkin=skin.onBeforeCompile.bind(skin)
  material.onBeforeCompile=(shader,engine)=>{
    applySkin(shader,engine)
    shader.uniforms.uSight={value:gaze}
    // Subtract the lid masks so even a partial blink covers the iris.
    // Bend the normal toward a 12 mm globe inside the opening. Its 7.5 mm
    // corneal cap turns with the gaze. In head space the arcade, sun and
    // lamp-lit slips each reflect where their half-vector meets that cap.
    shader.fragmentShader='uniform vec4 uSight; uniform mat4 modelMatrix;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec2 mm=vMapUv*vec2(160.,192.)-vec2(80.,40.);
      vec2 pixel=fwidth(mm);
      float aa=clamp(pixel.y*.54,.18,3.);
      float edge=clamp(pixel.x*.42,aa,3.);
      vec2 socket=vec2(abs(mm.x)-31.,mm.y-68.8+.5*sign(mm.x));
      float wet=0.,eyeBall=0.,foldY=0.;
      vec2 cap=vec2(0.),globe=vec2(0.);
      if(abs(socket.x)<21. && abs(socket.y)<12.) {
        float arc=max(0.,1.-socket.x*socket.x/197.);
        float center=socket.y-.061*socket.x;
        float lid=mix(4.27-.13*socket.x+.45*uSight.y-.54*uSight.w,-1.65,uSight.z)*arc;
        float water=mix(-3.73-.092*socket.x+.17*uSight.y,-1.65,uSight.z)*arc;
        float openEye=smoothstep(-aa,aa,center-water)-smoothstep(-aa,aa,center-lid);
        globe=vec2(sign(mm.x)*socket.x,socket.y);
        vec2 iris=globe-vec2(uSight.x-sign(mm.x)*uSight.w,uSight.y);
        float r=length(iris);
        vec3 pupil=mix(vec3(.013,.007,.006),vec3(.146,.051,.018)*(1.-.093*iris.y),
                       smoothstep(2.3-edge,2.6+edge,r)*(1.-smoothstep(4.25-edge,5.74+edge,r)));
        vec3 sclera=mix(vec3(.42,.125,.09),vec3(.55,.49,.445),arc*(.3+.7*arc));
        float ring=smoothstep(5.6-edge,5.9+edge,r);
        vec3 eye=mix(pupil,sclera,ring);
        eye*=.19+.81*smoothstep(.1,5.2,lid-center);
        diffuseColor.rgb=mix(diffuseColor.rgb,eye,openEye);
        diffuseColor.rgb*=1.+.17*arc*(1.-smoothstep(-aa,1.95+aa,abs(center-lid-2.15*arc)));
        float rim=arc*(1.-uSight.z)/(1.+.45*aa*aa);
        diffuseColor.rgb*=1.-.35*rim*(1.-smoothstep(.25-aa,1.3+aa,abs(center-water+1.)));
        diffuseColor.rgb+=vec3(.25,.148,.08)*rim*(1.-smoothstep(.06-aa,.5+aa,abs(center-water+.27)));
        float liner=1.-smoothstep(.45-aa,.94+aa,abs(center-lid-.4));
        float crease=1.-smoothstep(-aa,1.27+aa,abs(center-lid-3.7*arc));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.023,.012,.010),
          .87*max(liner,(.53-.15*uSight.z)*crease)*smoothstep(-14.,-7.,socket.x)*(1.-smoothstep(13.,17.,socket.x)));
        // Round both lid rims behind the wet line. Their gradient
        // follows each blink while the eye stays anchored in the orbit.
        float upper=center-lid;
        float lower=center-water;
        foldY=rim*(.38*upper*exp(-.48*upper*upper)
                    -.42*(upper-3.)*exp(-.6*(upper-3.)*(upper-3.))
                    +.31*(lower+.9)*exp(-.56*(lower+.9)*(lower+.9)));
        eyeBall=.57*arc*openEye;
        cap=mix(iris,globe,.625);
        wet=openEye*(1.-liner)*(1.-ring)/(1.+aa*edge);
      }
    `).replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      if(foldY!=0.)
        normal=normalize(normal+mat3(viewMatrix)*mat3(modelMatrix)*vec3(0.,foldY,0.));
      if(eyeBall>0.) {
        vec3 N=normalize(vec3(globe,-sqrt(max(1.,144.-dot(globe,globe)))));
        normal=normalize(mix(normal,mat3(viewMatrix)*(mat3(modelMatrix)*N),eyeBall));
      }
    `).replace('#include <opaque_fragment>',`
      if(wet>0.) {
        vec3 skyHalf=normalize(eyeDirection+opening)*mat3(modelMatrix);
        vec3 sunHalf=normalize(eyeDirection+normalize(vec3(-1.,.75,-.6)))*mat3(modelMatrix);
        vec3 tagHalf=normalize(eyeDirection+normalize(lampDelta+vec3(.14,-.51,0.)))*mat3(modelMatrix);
        float d=length(cap-7.5*skyHalf.xy);
        float windowLight=(1.-smoothstep(.12-edge,1.1+edge,d))+.065*(1.-smoothstep(.1,3.7,d));
        float solar=1.-smoothstep(.06-edge,.85+edge,length(cap-7.5*sunHalf.xy));
        float slips=1.-smoothstep(.12,2.75,length(cap-7.5*tagHalf.xy));
        outgoingLight+=wet*(
          vec3(.44,.47,.52)*windowLight*smoothstep(.05,.45,-skyHalf.z)*(.69+.66*skyView)*(1.-.63*sunlit)
          +vec3(1.25,1.11,.92)*sunlit*smoothstep(.05,.45,-sunHalf.z)*solar
          +vec3(.55,.32,.18)*pool*smoothstep(.05,.45,-tagHalf.z)*slips);
      }
      #include <opaque_fragment>
    `)
  }
  // Expose the helix under the swept temple. Roll the rim back into
  // the head and share the skin draw with a quiet part of its map.
  const ears=[-1,1].map(side=>{
    const shell=grid(22,8,(u,r)=>{
      const a=-side*PI*2*u, z=cos(a), y=sin(a)
      const ridge=bell((r-.83)/.13)+.48*bell((r-.49)/.16)
      const bulge=6*ridge+5*r-16*smoothstep(r,.82,1)
      const k=.48+.37*ridge+.074*r
      return [side*(66+bulge+3*z-1.6*y),50+26*r*y,-22+(14*z+3*y)*r,k,k*.81,k*.74]
    })
    const uv=shell.getAttribute('uv')
    for(let i=0;i<uv.count;i++)uv.setXY(i,.03+.04*uv.getX(i),.39+.07*uv.getY(i))
    return shell
  })
  const head=new THREE.Mesh(mergeGeometries([geometry,...ears]),material)
  for(const piece of [geometry,...ears])piece.dispose()
  head.name='Reader • expression'
  return {head,gaze}
}

function features(tone:string) {
  const canvas=document.createElement('canvas')
  canvas.width=480
  canvas.height=576
  const c=canvas.getContext('2d')!
  c.fillStyle=tone
  c.fillRect(0,0,480,576)
  c.setTransform(3,0,0,-3,240,456)
  const path=(data:string,color:string)=>{
    c.fillStyle=color
    c.fill(new Path2D(data))
  }
  function wash(x:number,y:number,w:number,h:number,color:string) {
    c.save()
    c.translate(x,y)
    c.scale(w,h)
    const grad=c.createRadialGradient(0,0,0,0,0,1)
    grad.addColorStop(0,color)
    grad.addColorStop(1,color.slice(0,7)+'00')
    c.fillStyle=grad
    c.fillRect(-1,-1,2,2)
    c.restore()
  }
  for(const side of [-1,1]) {
    c.save()
    c.scale(side,1)
    wash(42,44,23,21,'#b4433d59')
    wash(39,53,19,7,'#fabe8747')
    wash(24,79,12,6,'#5324166f')
    wash(42,16,18,19,'#8b412819')
    wash(25,27,8,10,'#c6795247')
    wash(30,72,25,14,'#7e33252d')
    wash(22,18,3,13,'#8443261d')
    wash(21,10,5.1,3.5,'#7d352b37')
    wash(46,75,7,4,'#7b36271c')
    wash(23,63,15,4,'#8031214a')
    wash(31,61,8,2.3,'#eda97757')
    wash(14,57,6,9,'#83311b49')
    wash(24,30,11,4,'#ad47311e')
    wash(36,97,14,8,'#ecae8428')
    wash(44,66,11,12,'#84301d3f')
    wash(30,72,21,15,'#692a207d')
    wash(30,63,17,6,'#802e1b41')
    wash(26,59,12,2,'#8640272a')
    wash(28,83,14,4,'#ffe4a83b')
    wash(9,44,6,18,'#77321564')
    wash(7,26,7,3,'#631e19b0')
    path('M 4 26 Q 7 31 11.6 27.7 Q 11 26.2 5 25.2 Z','#501b14dc')
    wash(14,28,3,5,'#7b38227c')
    wash(17,33,3,8,'#71231752')
    wash(12,32,4,3,'#ffdda23e')
    wash(3,17,2,7,'#ffdda24c')
    wash(21,8.7+.7*side,4.3,2.2,'#71251b73')
    wash(16,23,7,8,'#9d382127')
    wash(34,20,17,23,'#c9664920')
    wash(12,-8,10,11,'#e28b641d')
    const bow='M 12 83 Q 17 90 30 91 Q 44 92 53 83 Q 42 89 31 87 Q 18 84 14 82 Z'
    c.save()
    c.translate(-.58*side,-1.45*side)
    wash(31,87,24,5.4,'#4b1f2188')
    path(bow,'#45222078')
    for(let k=0;k<57;k++) {
      const x=11+k*.681, y=83+3.9*bell((x-34)/13)+sin(k*23+side)
      c.strokeStyle='#2c140f7c'
      c.lineWidth=.44+.17*cos(k*42)
      c.beginPath()
      c.moveTo(x,y)
      c.quadraticCurveTo(x+2,y+5-(x-12)*.085,x+4.3,y+4.5-(x-12)*.16)
      c.stroke()
    }
    c.restore()
    for(let k=0;k<38;k++) {
      const x=28+18*sin(k*2.2+side),y=42+9*sin(k+side*3)+cos(k*9)*5
      wash(x,y,.67,.63,'#78321d62')
    }
    for(let k=0;k<22;k++) {
      const x=33+12*sin(2.3*k+side), y=21+16*cos(5.8*k+side)
      wash(x,y,1.1,1.2,'#a0523825')
    }
    // A veil of short roots follows each side of the off-centre part.
    for(let k=0;8*side+.73*k<58;k++) {
      const x=8*side+.73*k+.21*sin(k*19.3)
      const arc=side>0 ? .019*(x-26)**2 : .01*(x-15)**2
      const y=137-arc-.07*Math.max(0,13-x)-3.1*bell((x-45)/6)
      wash(x,y,3,10,'#401f1c33')
      c.strokeStyle='#30161565'
      c.lineWidth=.33+.15*sin(k*12+side)
      c.beginPath()
      c.moveTo(x,y-1.6-1.8*sin(k*23+side)-.8*sin(k*7))
      c.quadraticCurveTo(x+1.3,y+.3,x+6,y+4-.05*x)
      c.stroke()
    }
    c.restore()
  }
  wash(0,34,5,3,'#ffcb9b98')
  wash(0,23,13,2,'#853d2b57')
  wash(0,48,3,17,'#ffd2976e')
  wash(0,-3,15,5,'#5b2b2281')
  wash(0,-16,14,9,'#ffcd9d47')
  wash(0,6,28,12,'#982f2556')
  c.save()
  c.scale(1.061,1.02)
  path('M -21 8 C -11 9 -7 15 -4 14 Q 0 12 3 14 C 7 16 13 10 21 9.5 Q 0 4 -21 8 Z','#ab5947c4')
  path('M -21 8 Q 0 4 21 9.5 C 11 1 9 0 -1 0 Q -13 0 -21 8 Z','#bb6556bf')
  path('M -22 8 Q -13 7 -6 8 Q 0 6 6 8 Q 14 7 22 9.5 Q 16 7 6 7 Q 1 5 -6 7 Q -14 6 -22 8 Z','#622219ee')
  wash(-3,4.7,10,1.9,'#ffbc9987')
  wash(6,4.5,4,1.2,'#ffbc9968')
  for(let i=-11;i<=11;i++) {
    wash(i+.23*sin(4*i),4+.5*sin(i),.32,2,'#832e2927')
  }
  c.restore()
  const map=new THREE.CanvasTexture(canvas)
  map.colorSpace=THREE.SRGBColorSpace
  return map
}
// Each side runs from a part across the crown to a cascade over the right
// shoulder. The five points on each row go from the temple to the back seam.
// The curves also carry the comb direction and the flyaway hairs.
function mane() {
  const sections=[
    [ 8,131,-101,  7,164,-91,   6,187,-58,   3,197,-24,  0,199, 12],
    [25,138,-99,  26,166,-88,  24,186,-56,  13,197,-20,  0,199, 17],
    [44,133,-91,  52,158,-76,  48,175,-44,  31,190, -2,  0,196, 34],
    [59,117,-77,  69,140,-59,  66,165,-12,  44,177, 33,  0,186, 60],
    [63, 98,-56,  79,118,-39,  82,142,  6,  56,158, 55,  0,168, 81],
    [68, 79,-39,  86, 92,-22,  89,111, 23,  60,127, 76,  0,135,101],
    [70, 53,-25,  92, 62, -8,  91, 74, 43,  60, 87, 91,  0, 97,113],
    [63, 23,-12,  94, 27,  6,  92, 33, 57,  59, 42,101,  0, 53,121],
    [59, -6,  6,  95, -9, 25,  90, -7, 75,  58,  1,107,  0, 11,128],
    [63,-36, 23,  95,-44, 47,  88,-39, 88,  57,-37,119,  0,-31,135],
    [66,-61, 47,  93,-71, 70,  80,-76,103,  52,-75,130,  0,-72,139],
    [62,-90, 71,  86,-101,87,  73,-107,112, 47,-108,129, 0,-107,140],
    [60,-117,81,  74,-130,99,  69,-141,119, 45,-146,131, 0,-142,138],
    [53,-144,88,  64,-165,109, 52,-175,120, 34,-182,130, 0,-176,136],
    [44,-171,91,  51,-190,105, 43,-207,117, 25,-211,122, 0,-211,126],
    [34,-189,90,  35,-211,103, 31,-229,112, 17,-235,117, 0,-232,118],
  ]
  const centre=[0,0,0,0,0,0,1,3,7,10,15,21,32,52,76,93]
  const sample=(row:number[],i:number,step=1,offset=0)=>{
    const j=Math.floor(i),t=i-j
    const a=row[Math.max(0,j-1)*step+offset]!, b=row[j*step+offset]!
    const c=row[(j+1)*step+offset]??b, d=row[(j+2)*step+offset]??c
    return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*b-a-3*c+d)))
  }
  const rows=45
  const col=sections[0]!.map((_,i)=>sections.map(row=>row[i]!))
  const sweep=Array.from({length:rows+1},(_,i)=>col.map(c=>sample(c,i/3)))
  const locks:THREE.BufferGeometry[]=[]
  for(const side of [-1,1]){
    const point=(u:number,v:number,edge=0)=>{
      const row=sweep[Math.round(v*rows)]!
      // The two temples are turned up and rolled back above the ear.
      // Keep the lengths free and only lift the root of each wave.
      const waveEdge=bell((v-.31)/.16)*(1-smoothstep(u,.13,.61))
      const roll=waveEdge*(.65*sin(27*v+3*u+side)+.46*sin(11*v-6*u))
      const s=4*u+.155*waveEdge, mid=sample(centre,15*v)
      const y=sample(row,s,3,1)
      const end=smoothstep(v,.72,1)
      const near=smoothstep(u,0,.066), root=smoothstep(v,0,.28)
      const comb=u+.023*sin(9*u+side+v*1.3)+.013*sin(8*v+u*5)
      const wave=sin(34*comb+v*3)+.44*sin(79*comb-v*5)+.29*sin(115*comb+v*8)
      const loose=smoothstep(v,.31,.85)
      const arc=PI*u
      const amp=1-smoothstep(u,.9,1)
      const curl=(sin(v*26+u*6+side)+.52*sin(36*v+17*u))*loose*amp
      const offset=(wave*(2.6+2.3*loose)+edge)*root+7.6*roll
      const part=(sample(sweep[0]!,s,3)+2.4*sin(PI*u)*sin(7*u))*(1-root)
      const tone=(.96+.29*wave+.14*sin(268*u+2*v)-.08*end)*(.63+.37*near)*(.54+.46*smoothstep(v,0,.064))
      return [
        mid-12*end+part+side*(sample(row,s,3)-part+sin(arc)*offset
          +curl*5+3*amp*root*sin(21*v+u*4+side)-5*(1-near)*root+3*roll),
        y+3*roll+3*root*wave*amp+end*(29+19*sin(28*comb)+12*sin(73*comb))+3*curl,
        sample(row,s,3,2)-cos(arc)*offset+curl*6+6*root*(1-near),
        tone,tone*.96,tone*.94
      ]
    }
    locks.push(grid(52,rows,point))
    // Diverge from the main sweep in small groups. A few fine
    // wisps lift away towards the shoulder and lose their width.
    for(let i=0;i<19;i++) {
      const seed=i*1.77+side
      const center=.06+(i%9)*.10+.026*sin(seed)
      locks.push(grid(1,rows,(u,v)=>{
        const t=sin(v*PI), w=sin(16*v+seed)+.48*sin(24*v+3*seed)
        const end=smoothstep(v,.47,1)
        const width=(.0039+.0013*cos(seed))*(1-.81*end)
        const lane=center+(u-.5)*width+.025*sin(11*v+i)*t
        const outward=(i<9?6.4:2.8)+6.1*w+3.9*t*sin(i+v*7)
        const [x=0,y=0,z=0]=point(lane,v,outward)
        return [x+side*(t*w*3+end*11*sin(seed)),y+t*(4+w*4)-end*(23+10*sin(seed)),
          z+2.1*t*w,1.32+.36*cos(seed)]
      }))
    }
    // Let the lower locks separate from the sweep at different heights.
    // Each ribbon curls across its own width and narrows to a fine tip.
    for(let j=0;j<5;j++){
      locks.push(grid(3,27,(u,v)=>{
        const t=.4+.6*v, q=2*u-1
        const lane=.38+.126*j+.042*sin(v*9+side+j)
        const [x=0,y=0,z=0]=point(lane,t)
        const fall=smoothstep(v,.25,1), edge=smoothstep(v,.05,.32)
        const width=(9+2*sin(9*v+j))*edge*(1-smoothstep(v,.56,1))
        const curl=sin(v*12+j+side)*fall
        return [x+q*width+side*(32-6*j)*fall+7.8*curl,
          y-(23+7*j+8*side)*fall+3*curl,
          z+7*edge+8*curl+.53*width*(1-q*q)-4*(1-edge),
          .91+.21*cos(q*3)+.14*sin(9*v+j)]
      }))
    }
    // Uneven strands break the temple line. Most fall behind
    // the cheek, two curl into the light beside one eye.
    for(let j=0;j<7;j++) {
      const seed=side+.87*j, w=j===1?4.2:.85
      locks.push(grid(1,21,(u,v)=>{
        const start=side>0&&j>4?27:41
        const bend=sin(v*PI), q=(u-.5)*(1-v), wave=sin(6*v+seed)
        const x=start+(69-start)*sin(v*PI*.72)+bend*(6*wave+9)
        return [side*(x+q*w),138-(126+31*sin(2*seed))*v,
          -106+.51*start+(68+14*sin(seed))*v+8*sin(v*9+seed)*bend+q*w,
          1.12+.21*wave]
      }))
    }
  }
  // Store a smooth world-space comb direction. Triangle derivatives would
  // give the anisotropic reflection a staircase across the crown.
  for(const part of locks){
    const p=part.getAttribute('position'), grid=part.getAttribute('uv')
    const stride=Math.round(1/grid.getX(1))+1
    const raw=new Float32Array(p.count*3)
    const a=new THREE.Vector3(), b=new THREE.Vector3()
    for(let i=0;i<p.count;i++){
      a.fromBufferAttribute(p,i+stride<p.count?i+stride:i)
      b.fromBufferAttribute(p,i>=stride?i-stride:i)
      a.sub(b).normalize().toArray(raw,i*3)
    }
    part.setAttribute('along',new THREE.BufferAttribute(raw,3))
  }
  const geo=mergeGeometries(locks)
  for(const part of locks) part.dispose()
  // The green and alpha channels store tilt and squared tilt. Filtering
  // both preserves the spread of fibres below one pixel.
  const samples = new Uint8Array(512*4)
  for(let i=0;i<512;i++) {
    const w=sin(i*.19+1.7*sin(i*.079))
    const silk=sin(127*i)+.7*sin(.61*i+2*w)+.9*sin(.33*i+w)
    const tilt=43*(sin(.21*i+2*sin(.103*i))+.9*cos(.49*i)+sin(9*i))
    samples.set([104+35*silk,128+tilt,127+27*silk+49*w,tilt*tilt/64],4*i)
  }
  const map = new THREE.DataTexture(samples,512,1)
  map.generateMipmaps=true
  map.minFilter=THREE.LinearMipMapLinearFilter
  map.magFilter=THREE.LinearFilter
  map.needsUpdate=true
  const hair = new THREE.Mesh(geo,new THREE.MeshLambertMaterial({
    color:0x604536, vertexColors:true, side:THREE.DoubleSide, map
  }))
  hair.name='Reader • loose hair'
  hair.material.onBeforeCompile=shader=>{
    // Carry the comb through the four existing morphs. Differentiate the
    // squared fall weight and the neck hold along the fibre. Their slope
    // factors are 12/.278 and 6/.145 respectively, from the weights below.
    shader.vertexShader='attribute vec3 along; varying vec3 vFibre;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float t=clamp((.008-position.y)/.278,0.,1.);
      float h=clamp((-.035-position.y)/.145,0.,1.);
      float a=smoothstep(0.,1.,t);
      float hold=smoothstep(0.,1.,h);
      float sway=morphTargetInfluences[0], bounce=morphTargetInfluences[1];
      vec3 rot=vec3(-morphTargetInfluences[3],-morphTargetInfluences[2],0.);
      vec3 fall=vec3(.021,.003,.009-.075*position.x)*sway+vec3(.002,.006,.009)*bounce;
      vec3 tilt=along+hold*cross(rot,along);
      tilt.z-=.075*along.x*sway*a*a;
      tilt-=along.y*(43.165*a*t*(1.-t)*fall+41.379*h*(1.-h)*cross(rot,position));
      vFibre=mat3(modelMatrix)*tilt;
    `)
    // The sun catches a narrow surface reflection and a wider warm band.
    // Convolve each with the local variance and the pixel footprint.
    // Here 31 is twice the first Gaussian exponent times .42 squared.
    // Attenuate the glint where several lock normals share a pixel.
    shader.fragmentShader='varying vec3 vFibre;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      float bend=sin(18.*vMapUv.x+7.*vMapUv.y)+.43*sin(27.*vMapUv.x-15.*vMapUv.y);
      vec4 comb=texture2D(map,vMapUv+.012*vec2(bend,0.),.33);
      diffuseColor.rgb*=comb.r*vec3(1.,.87,.81);
    `).replace('#include <opaque_fragment>',`
      vec3 strand=normalize(vFibre);
      vec3 viewer=normalize(cameraPosition-vCourt);
      float broad=smoothstep(.005,.029,fwidth(vMapUv.x));
      float fibres=mix(comb.b,.5,.52*broad)*vColor.r*1.97;
      float tilt=(.42-.24*broad)*(comb.g-.5)+.055*(1.-broad)*sin(24.*vMapUv.y+58.*vMapUv.x);
      float rim=pow2(1.-abs(dot(nCourt,viewer)));
      vec3 sun=directionalLights[0].direction*mat3(viewMatrix);
      vec3 H=normalize(sun+viewer);
      float d=dot(strand,H)+tilt;
      float spread=31.*max(0.,.25*comb.a-pow2(comb.g-.5))+3.*broad;
      vec2 k=1./(1.+vec2(1.,.284)*spread);
      vec2 offset=vec2(d-.045,d+.14);
      vec2 lobe=sqrt(k)*exp(-vec2(88.,25.)*k*offset*offset);
      float facing=dot(nCourt,sun);
      vec3 slope=fwidth(nCourt);
      float glint=(1.-.31*broad)/(1.+2.6*dot(slope,slope));
      outgoingLight+=sunlit*fibres*glint*directionalLights[0].color*(
        (.047*lobe.x+vec3(.018,.012,.007)*lobe.y)*smoothstep(-.14,.65+.13*broad,facing)*max(0.,dot(nCourt,H))
        +(.015+.026*max(0.,-dot(sun,viewer)))*(1.-.52*broad)*rim*smoothstep(-.49,.43,facing));
      H=normalize(opening+viewer);
      float sky=exp(-17.*pow2(dot(strand,H)+tilt))*pow2(max(0.,dot(nCourt,H)));
      outgoingLight+=fibres*(.08+.92*skyView)*vec3(.1,.102,.116)*(sky+.42*rim);
      vec3 lamp=normalize(lampDelta);
      float gold=dot(strand,normalize(viewer+lamp))+tilt;
      outgoingLight+=fibres*lux*lux*vec3(.62,.34,.16)*smoothstep(-.46,.67,dot(nCourt,lamp))*
        (.46*rim+.24+.84*exp(-21.*gold*gold));
      #include <opaque_fragment>
    `)
  }
  const positions=geo.getAttribute('position')
  const motion=()=>new THREE.Float32BufferAttribute(positions.count*3,3)
  const sway=motion(), bounce=motion(), turn=motion(), nod=motion()
  for(let i=0;i<positions.count;i++) {
    const weight=pow(smoothstep(-positions.getY(i),-.008,.27),2)
    const x=positions.getX(i), z=positions.getZ(i)
    sway.setXYZ(i,.021*weight,.003*weight,(.009-.075*x)*weight)
    bounce.setXYZ(i,.002*weight,.006*weight,.009*weight)
    // Locks over the shoulder lag behind the head. Keep their tips on the
    // shoulder instead of sweeping with the full turn of the neck.
    const hold=smoothstep(-positions.getY(i),.035,.18)
    turn.setXYZ(i,-z*hold,0,x*hold)
    nod.setXYZ(i,0,z*hold,-positions.getY(i)*hold)
  }
  geo.morphTargetsRelative=true
  geo.morphAttributes.position=[sway,bounce,turn,nod]
  hair.updateMorphTargets()
  return hair
}

const blink=(t:number)=>smoothstep(t,-.07,0)*(1-smoothstep(t,.018,.149))

export function createHead(parent:THREE.Object3D, skin:THREE.MeshStandardMaterial) {
  const hair=mane()
  const {head,gaze}=face(skin)
  head.receiveShadow = hair.receiveShadow = true
  parent.add(head,hair)
  return (phase:number,walk:number,time:number,hold:number,pause:number,focus:number,mark:THREE.Vector3) => {
    const beat=3.36+.45*sin(time*.51)
    const idle=time%4.16
    const shut=blink(time-3.13)+blink(time-7.61)+blink(time-11.94)+blink(time-15.67)
      +smoothstep(time,17,18)*smoothstep(idle-beat,-.07,0)*(1-smoothstep(idle-beat,.016,.147))
    const rest=pause%3.54
    const waitBlink=smoothstep(rest,.35,.41)*(1-smoothstep(rest,.43,.59))
    // Resolve the mark in eye space using a nominal
    // 12 mm globe radius, with 62 mm between the pupils.
    let x=.53*sin(time*1.8)+.28*cos(time*3.1)-hold*(.73+.4*sin(pause*2.8))
    let y=-.26+.45*sin(time*2.3)+.46*hold, inward=0
    if(focus>0){
      parent.worldToLocal(mark)
      // Let the neck take up a larger angle after the first saccade.
      const scale=12/Math.max(.25,-mark.z-.094,time<4?2*Math.abs(mark.x):0)
      x+=focus*(mark.x*scale-x)
      y+=focus*((mark.y-.0688)*scale-y)
      inward=.031*scale*focus
    }
    gaze.set(x,y,shut+(waitBlink-shut)*hold,inward)
    const morph=hair.morphTargetInfluences!
    const stop=Math.max(0,time-12.46)
    const coast=exp(-3.1*stop)*sin(9.3*stop)
    morph[0] = walk*.84*sin(phase-1.2)+.08*sin(time*1.7)+.63*coast
    morph[1] = walk*.8*sin(2*phase-.85)+.12*sin(time*1.57)+.46*coast
    morph[2] = .82*parent.rotation.y
    morph[3] = .78*parent.rotation.x
  }
}
