import { Box3, Matrix4, Mesh, Ray, Vector3 } from 'three'

// In mantle space its vertices are static. Partition its triangles by their
// longest bounding axis once, then test the moving skin from either side.
type Face={a:Vector3,b:Vector3,c:Vector3,box:Box3}
type Tree={box:Box3} & ({faces:Face[]} | {left:Tree,right:Tree})

function split(faces:Face[]):Tree {
  const box=faces.reduce((sum,f)=>sum.union(f.box),new Box3())
  if(faces.length<=8)return {box,faces}
  const s=box.getSize(new Vector3())
  const key=s.x>=s.y&&s.x>=s.z?'x':s.y>s.z?'y':'z'
  const centre=(f:Face)=>f.a[key]+f.b[key]+f.c[key]
  faces.sort((a,b)=>centre(a)-centre(b))
  const i=faces.length>>1
  return {box,left:split(faces.slice(0,i)),right:split(faces.slice(i))}
}

export function garmentTest(root:Mesh){
  const {geometry}=root
  const p=geometry.getAttribute('position'), ix=geometry.index!
  const v=Array.from({length:p.count},(_,i)=>new Vector3().fromBufferAttribute(p,i))
  const cloth:Face[]=[]
  for(let i=0;i<ix.count;i+=3){
    const a=v[ix.getX(i)]!,b=v[ix.getX(i+1)]!,c=v[ix.getX(i+2)]!
    cloth.push({a,b,c,box:new Box3().setFromPoints([a,b,c])})
  }
  const tree=split(cloth), ray=new Ray(), hit=new Vector3()
  function cut(a:Vector3,b:Vector3,t:Face) {
    ray.origin.copy(a)
    ray.direction.subVectors(b,a)
    return !!ray.intersectTriangle(t.a,t.b,t.c,false,hit) && a.distanceToSquared(hit)<=ray.direction.lengthSq()
  }
  function edges(f:Face,t:Face){
    return cut(f.a,f.b,t)||cut(f.b,f.c,t)||cut(f.c,f.a,t)
  }
  function crossing(t:Tree,f:Face):boolean {
    if(!f.box.intersectsBox(t.box))return false
    if('left' in t)return crossing(t.left,f)||crossing(t.right,f)
    for(const g of t.faces)if(f.box.intersectsBox(g.box)&&(edges(f,g)||edges(g,f)))return true
    return false
  }
  return (mesh:Mesh)=>{
    const p=mesh.geometry.getAttribute('position'),ix=mesh.geometry.index!
    const vertices=Array.from({length:p.count},()=>new Vector3())
    const m=new Matrix4()
    const f={a:new Vector3(),b:new Vector3(),c:new Vector3(),box:new Box3()}
    return ()=>{
      m.copy(root.matrixWorld).invert().multiply(mesh.matrixWorld)
      for(let i=0;i<p.count;i++)vertices[i]!.fromBufferAttribute(p,i).applyMatrix4(m)
      for(let i=0;i<ix.count;i+=3){
        f.a=vertices[ix.getX(i)]!; f.b=vertices[ix.getX(i+1)]!; f.c=vertices[ix.getX(i+2)]!
        f.box.makeEmpty().expandByPoint(f.a).expandByPoint(f.b).expandByPoint(f.c)
        if(crossing(tree,f))return {mesh:mesh.name,face:i/3,hit:hit.toArray()}
      }
    }
  }
}
