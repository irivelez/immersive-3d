import * as T from 'three'

const {sin,cos,PI}=Math
const {smoothstep,lerp}=T.MathUtils

// Continuous anatomical sections from the hand to the deltoid. A ring's
// centre and axes blend separately so a deep flexion keeps its outside radius.
const profile=[
  [-551,14,20],[-547,21,27],[-538,21,28],[-527,20,26],[-505,22,26],
  [-483,24,28],[-448,28,31],[-410,32,34],[-373,35,37],[-346,36,38],
  [-335,36,37],[-322,34,35],[-311,32,33],[-302,31,33],[-292,31,33],
  [-282,31,32],[-272,31,31],[-260,32,32],[-247,34,34],[-207,39,38],
  [-157,42,45],[-114,43,47],[-85,42,49],[-66,43,51],[-45,46,52],
  [-22,50,54],[0,51,54],[18,49,52],[34,45,46],[45,37,39],[53,25,27],
  [57,14,17],[58,0,0]
] as const

export function armSkin(shoulder:T.Group,elbow:T.Group,wrist:T.Group,side:-1|1,skin:T.Material) {
  const n=18, g=new T.BufferGeometry()
  const p=new T.BufferAttribute(new Float32Array(n*profile.length*3),3)
  const c=new T.BufferAttribute(new Float32Array(n*profile.length*3),3)
  const idx:number[]=[]
  const rings=profile.map(([y,w,d],j)=>{
    const bend=T.MathUtils.clamp((-y-237)/110,0,1), hand=smoothstep(-y,507,546)
    // Blend the arm into the shoulder along a quadratic arc. Solve
    // -90(1-t)² + 45t² = y so the straight arm keeps its section heights.
    const cap=y<-90?0:y>45?1:2-Math.sqrt(4-(90+y)/45)
    const vertices:T.Vector3[]=[]
    for(let i=0;i<n;i++){
      const a=2*PI*i/n, inner=Math.max(0,-side*sin(a))
      const radius=1-.073*inner*smoothstep(y,-112,-32)
      const k=j*n+i, next=j*n+(i+1)%n
      vertices.push(new T.Vector3(w*.001*radius*sin(a),0,d*.001*cos(a)))
      const shade=.99-.19*inner**2-.075*Math.exp(-(((y+287)/21)**2))
      c.setXYZ(k,shade,shade,shade)
      if(j)idx.push(k-n,next-n,k,next-n,next,k)
    }
    return {y:y*.001,bend,hand,cap,vertices}
  })
  g.setIndex(idx)
  g.setAttribute('position',p)
  g.setAttribute('color',c)
  g.boundingSphere=new T.Sphere(new T.Vector3(0,-.2,0),.51)
  const mesh=new T.Mesh(g,skin)
  mesh.name=side===1?'Reading arm':'Carrying arm'
  mesh.receiveShadow=true
  shoulder.add(mesh)

  // Sample the static collar surface once per pose at the point where
  // the rotating deltoid meets it. Its normals and baked shade need to
  // match on both sides, especially when the elbow rises to the shelf.
  const body=shoulder.parent!.children.find(o=>o instanceof T.Mesh&&o.material===skin) as T.Mesh
  const bp=body.geometry.getAttribute('position')
  const bn=body.geometry.getAttribute('normal')
  const bc=body.geometry.getAttribute('color')
  let stride=1
  while(bp.getY(stride)===bp.getY(0))stride++
  const rows=bp.count/stride-1, origin=bp.getY(0), unit=rows/(bp.getY(bp.count-1)-origin)
  const capStart=n*profile.findIndex(([y])=>y>=-157), tint=c.array.slice(3*capStart)
  c.setUsage(T.DynamicDrawUsage)
  const q=new T.Quaternion(), up=q.clone(), palm=q.clone()
  const center=new T.Vector3(), tmp=new T.Vector3(), axis=new T.Vector3()
  return ()=>{
    up.copy(shoulder.quaternion).invert()
    palm.multiplyQuaternions(elbow.quaternion,wrist.quaternion)
    let i=0
    for(const {y,bend,hand,cap,vertices} of rings){
      center.set(0,y,0)
      if(cap>0){
        const rise=Math.max(.045,y)*cap*cap
        tmp.set(-side*.027*cap*cap,rise,0).applyQuaternion(up)
        center.y-=rise
        center.add(tmp)
        q.identity().slerp(up,cap)
      } else {
        tmp.set(0,y+.292,0).applyQuaternion(elbow.quaternion).add(elbow.position)
        center.lerp(tmp,bend)
        if(bend>0&&bend<1) {
          // Ease the centreline around the inside of a flexing elbow.
          const inset=.024*bend*(1-bend)
          tmp.set(0,inset,0).applyQuaternion(elbow.quaternion)
          center.y+=inset
          center.sub(tmp)
        }
        q.identity().slerp(elbow.quaternion,bend)
        if(hand>0){
          q.slerp(palm,hand)
          tmp.set(0,y+.547,0).applyQuaternion(wrist.quaternion).add(wrist.position)
            .applyQuaternion(elbow.quaternion).add(elbow.position)
          center.lerp(tmp,hand)
        }
      }
      const flex=sin(PI*bend)*Math.min(1,elbow.rotation.x)
      for(const base of vertices){
        axis.copy(base)
        axis.z*=1-(axis.z<0 ? .25 : .045)*flex
        axis.applyQuaternion(q).add(center)
        p.setXYZ(i++,axis.x,axis.y,axis.z)
      }
    }
    p.needsUpdate=true
    g.computeVertexNormals()
    const normals=g.getAttribute('normal')
    c.array.set(tint,capStart*3)
    for(let k=capStart;k<p.count;k++){
      axis.fromBufferAttribute(p,k).applyQuaternion(shoulder.quaternion).add(shoulder.position)
      if(axis.y<=1.251)continue
      const h=(axis.y-origin)*unit, base=Math.floor(h), frac=h-base, row=stride*base
      const left=row+stride/4
      const radius=lerp(bp.getX(left),bp.getX(left+stride),frac)
      const far=row+stride/2
      const back=lerp(bp.getZ(row),bp.getZ(row+stride),frac)
      const front=lerp(bp.getZ(far),bp.getZ(far+stride),frac)
      const x=axis.x/radius, z=(2*axis.z-front-back)/(back-front)
      const upper=smoothstep(axis.y,1.251,1.305)
      const outside=smoothstep(axis.y,1.289,1.353)
      let blend=upper*(1-smoothstep(x*x+z*z,1.19,2.11))
      if(blend<.001)continue
      const u=(1+Math.atan2(x,z)/(2*PI))%1*stride
      const j=Math.floor(u), s=u-j
      const a=row+j,b=row+(j+1)%stride,d=a+stride,e=b+stride
      const wa=(1-frac)*(1-s), wb=(1-frac)*s, wd=frac*(1-s), we=frac*s
      tmp.set(wa*bn.getX(a)+wb*bn.getX(b)+wd*bn.getX(d)+we*bn.getX(e),
        wa*bn.getY(a)+wb*bn.getY(b)+wd*bn.getY(d)+we*bn.getY(e),
        wa*bn.getZ(a)+wb*bn.getZ(b)+wd*bn.getZ(d)+we*bn.getZ(e)).applyQuaternion(up)
      axis.fromBufferAttribute(normals,k)
      const tintWeight=blend
      // Leave the inner arm in shade below the shoulder opening.
      blend*=lerp(smoothstep(axis.dot(tmp),-.2,.77),1,outside)
      axis.lerp(tmp,blend).normalize()
      normals.setXYZ(k,axis.x,axis.y,axis.z)
      const shade=lerp(c.getX(k),wa*bc.getX(a)+wb*bc.getX(b)+wd*bc.getX(d)+we*bc.getX(e),tintWeight)
      c.setXYZ(k,shade,shade,shade)
    }
    c.needsUpdate=true
  }
}
