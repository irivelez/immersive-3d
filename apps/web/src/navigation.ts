import { barrierDepth, barrierZ, columns, footprints, type Footprint } from './layout'
import { hall, type Point } from './world'

export const bodyRadius = .28
const eps = 1e-8
const margin = .00001
const { sin, cos, abs, max, min, sqrt, hypot, PI } = Math
function obstacle(f: Footprint) {
  const u=f.width/2, v=f.depth/2, r=f.rim+bodyRadius, c=cos(f.angle), s=sin(f.angle)
  return { x:f.x, z:f.z, u, v, r, c, s, w:abs(c)*u+abs(s)*v+r, d:abs(s)*u+abs(c)*v+r }
}

// A walkable plan: the solids, a generous region the visitor may occupy,
// the point a blocked restore falls back to and any extra route nodes. The
// solids also bound the walk: a solver never leaves the plan through a gap.
export type Walkable = {
  readonly footprints: readonly Footprint[]
  inside(p:Point):boolean
  readonly home:Point
  nodes?():Point[]
}

// The skirt and sandals need more room in stride. Contract continuously
// through the last part of the approach to leave both sides of the tags open.
export function separation(reader:Point) {
  return .70 + .16*min(1,max(0,(hall.shelfX-.55-reader.x)/.65))
}
export function readerClear(p:Point, reader:Point) {
  // Test a proposed advance at the full radius. Tolerance for a previous
  // sweep must never move the reader through the visitor’s tangent plane.
  return (p.x-reader.x)**2+(p.z-reader.z)**2 >= separation(reader)**2
}

// Cast a point against each expanded solid. The same query handles a
// stationary overlap, a long sweep and the guide's line-of-sight test.
type Hit = { t:number, nx:number, nz:number }
const hit:Hit={t:1,nx:0,nz:0}
function circle(h:Hit, x:number, z:number, dx:number, dz:number, r:number, ax=0, az=0) {
  // Beyond the two tangency points the frame origin can no longer see
  // around the rim. Sweep those tangent rays as well as the rim itself.
  if(ax||az) {
    const u=x+ax, v=z+az, d=u*u+v*v
    // When both tangency points meet, roundoff in the square root
    // must not change the support line across one displayed motion.
    const span=d-r*r, h0=span>1e-12?sqrt(span):0
    for(const side of [-1,1]) {
      const tangent=side*h0, nx=(r*u-tangent*v)/d, nz=(r*v+tangent*u)/d
      const inward=nx*dx+nz*dz
      if(inward>=-1e-12)continue
      const t=(ax*nx+az*nz)/inward
      if(t<h.t && t*inward<=eps && side*(nx*(z+t*dz)-nz*(x+t*dx))>=0) {
        h.t=max(0,t);h.nx=nx;h.nz=nz
      }
    }
  }
  const b=x*dx+z*dz
  if (b>=0) return
  const a=dx*dx+dz*dz, c=x*x+z*z-r*r
  const disc=b*b-a*c
  if (disc<=1e-12*a) return
  const t=max(0,c/(-b+sqrt(disc)))
  if (t<h.t) {
    h.t=t
    h.nx=(x+dx*t)/r
    h.nz=(z+dz*t)/r
  }
}

// Bind the solver to one plan. Every query below reads only this plan and
// the shared scratch hit, so instances never interfere between calls.
export function createNavigation(world:Walkable) {
  const plan = world.footprints.map(obstacle)
  const inside = world.inside
  function sweep(h:Hit, x:number, z:number, dx:number, dz:number, reader?:Point, eye?:Point, still=false) {
    h.t=1
    const a=eye?eye.x-x:0, b=eye?eye.z-z:0
    if (reader) {
      const sx=x-reader.x, sz=z-reader.z, r=separation(reader)
      if (sx*sx+sz*sz<(r-eps)**2) {h.t=-1;return}
      circle(h,sx,sz,dx,dz,r,still?a:0,still?b:0)
    }
    // Leave enough room for the submitted single-precision view matrix.
    // An existing tangent must remain legal when rejoining from rest.
    const skin=eye?margin:0
    const x0=x+min(0,dx,a)-skin, x1=x+max(0,dx,a)+skin
    const z0=z+min(0,dz,b)-skin, z1=z+max(0,dz,b)+skin
    for (const f of plan) {
      if (x0>f.x+f.w || x1<f.x-f.w || z0>f.z+f.d || z1<f.z-f.d) continue
      const {u,v,c,s}=f
      const sx=(x-f.x)*c-(z-f.z)*s, sz=(z-f.z)*c+(x-f.x)*s
      const ax=a*c-b*s, az=b*c+a*s
      const r=eye?min(f.r+skin,max(f.r,sqrt(max(0,abs(sx+ax)-u)**2+max(0,abs(sz+az)-v)**2))):f.r
      if (max(0,abs(sx)-u)**2+max(0,abs(sz)-v)**2 < (r-eps)**2) {h.t=-1;return}
      const vx=dx*c-dz*s, vz=dz*c+dx*s, last=h.t
      // Intersect the entering face on each axis, then the circular corners.
      if (abs(vx)>1e-12 && v) {
        const sign=vx>0?-1:1, t=(sign*(u+r)-sx)/vx
        if (t<h.t && t*abs(vx)>=-eps && abs(sz+t*vz)<=v) {
          h.t=max(0,t);h.nx=sign;h.nz=0
        }
      }
      if (abs(vz)>1e-12 && u) {
        const sign=vz>0?-1:1, t=(sign*(v+r)-sz)/vz
        if (t<h.t && t*abs(vz)>=-eps && abs(sx+t*vx)<=u) {
          h.t=max(0,t);h.nx=0;h.nz=sign
        }
      }
      circle(h,sx+u,sz+v,vx,vz,r,ax,az)
      if (u) circle(h,sx-u,sz+v,vx,vz,r,ax,az)
      if (v) circle(h,sx+u,sz-v,vx,vz,r,ax,az)
      if (u && v) circle(h,sx-u,sz-v,vx,vz,r,ax,az)
      if (h.t<last) {
        const nx=h.nx*c+h.nz*s
        h.nz=h.nz*c-h.nx*s
        h.nx=nx
      }
    }
  }

  function clear(a:Point, b:Point, reader?:Point, walking=false):boolean {
    if (!inside(a) || !inside(b)) return false
    sweep(hit,a.x,a.z,b.x-a.x,b.z-a.z,reader,walking?a:undefined)
    return hit.t>=1-eps
  }

  // A restore can land in the moving reader or against more than one solid.
  // The nearest legal point is a projection onto a face or circle, a join,
  // or an intersection between two of those features. Enumerate only on a
  // blocked restore or if a tight recess has no view of the normal guide mesh.
  type Edge = Point & { dx:number, dz:number, radius:number }
  type Offer = (x:number, z:number) => void
  function intersections(a:Edge, b:Edge, offer:Offer):void {
    if (a.radius && !b.radius) return intersections(b,a,offer)
    const x=b.x-a.x, z=b.z-a.z
    if (a.radius) {
      const d=hypot(x,z)
      if (d>eps && abs(a.radius-b.radius)<=d && d<=a.radius+b.radius) {
        const t=(a.radius**2-b.radius**2+d*d)/(2*d*d)
        const h=sqrt(max(0,a.radius**2/d**2-t*t))
        offer(a.x+t*x-h*z,a.z+t*z+h*x)
        offer(a.x+t*x+h*z,a.z+t*z-h*x)
      }
      return
    }
    const at=(t:number)=>{
      if (t>=0 && t<=1) offer(a.x+t*a.dx,a.z+t*a.dz)
    }
    if (b.radius) {
      const len=a.dx*a.dx+a.dz*a.dz
      const t=(x*a.dx+z*a.dz)/len
      const h=b.radius*b.radius-(x-t*a.dx)**2-(z-t*a.dz)**2
      if (h>=0) { at(t-sqrt(h/len));at(t+sqrt(h/len)) }
    } else {
      const det=a.dx*b.dz-a.dz*b.dx
      if (abs(det)<1e-12) return
      const s=(x*a.dz-z*a.dx)/det
      if (s>=0 && s<=1) at((x*b.dz-z*b.dx)/det)
    }
  }
  function outline(pad=0) {
    const edges:Edge[]=[], joins:Point[]=[]
    const add=(x:number,z:number)=>{
      const p={x,z}
      if (clear(p,p)) joins.push(p)
    }
    for (const f of plan) {
      const {x,z,u,v,c,s}=f, r=f.r+pad
      function edge(a:number,b:number,dx=0,dz=0) {
        const e={
          x:x+c*a+s*b, z:z+c*b-s*a, dx:dx*c+dz*s, dz:dz*c-dx*s,
          radius:dx||dz?0:r,
        }
        if (!e.radius) {add(e.x,e.z);add(e.x+e.dx,e.z+e.dz)}
        for (const other of edges) intersections(e,other,add)
        edges.push(e)
      }
      for (const sign of [-1,1]) {
        if (u) edge(-u,sign*(v+r),2*u,0)
        if (v) edge(sign*(u+r),-v,0,2*v)
        if (u || sign>0) {
          edge(sign*u,v)
          if (v) edge(sign*u,-v)
        }
      }
    }
    return {edges,joins}
  }
  let boundary:ReturnType<typeof outline> | undefined
  function safe(p:Point, reader?:Point):Point {
    if (clear(p,p,reader)) return {x:p.x,z:p.z}
    let closest:Point={x:world.home.x,z:world.home.z}, best=Infinity
    function offer(x:number,z:number) {
      const d=(x-p.x)**2+(z-p.z)**2
      if (d>=best) return
      const q={x,z}
      if (clear(q,q,reader)) {closest=q;best=d}
    }
    function project(e:Edge) {
      const x=p.x-e.x, z=p.z-e.z
      if (e.radius) {
        const d=hypot(x,z)
        if (d>eps) offer(e.x+e.radius*x/d,e.z+e.radius*z/d)
        else offer(e.x-e.radius,e.z)
      } else {
        const t=min(1,max(0,(x*e.dx+z*e.dz)/(e.dx**2+e.dz**2)))
        offer(e.x+t*e.dx,e.z+t*e.dz)
      }
    }
    const moving=reader && {x:reader.x,z:reader.z,dx:0,dz:0,radius:separation(reader)}
    if (moving && !readerClear(p,moving)) {
      project(moving)
      if (best<Infinity) return closest
    }
    boundary??=outline()
    for (const e of boundary.edges) {
      project(e)
      if (moving) intersections(e,moving,offer)
    }
    for (const q of boundary.joins) offer(q.x,q.z)
    return closest
  }

  function move(p:Point, dx:number, dz:number, reader?:Point, eye?:Point, still=false) {
    let {x,z}=p, origin=p, travel=0
    // A tangent slide can meet another solid in the same frame. Re-sweep
    // each remainder, accumulating the actual path length for the feet.
    for (let pass=0;pass<6;pass++) {
      sweep(hit,x,z,dx,dz,reader,eye,still)
      const {t,nx,nz}=hit
      if (t<0 || (!pass && !inside(p))) {
        const q=safe({x,z},reader)
        x=q.x;z=q.z
        origin=q
        continue
      }
      const d=hypot(dx,dz)
      if (d<eps) break
      if (d*t>1e-12) {
        const tx=x+dx*t, tz=z+dz*t
        // Two slides can wrap a rounded corner within one step. Preserve a
        // clear straight line for the eye between successive displayed poses.
        if (travel>0 && !clear(origin,{x:tx,z:tz},reader)) break
        x=tx
        z=tz
        travel+=d*t
      }
      if (t>=1) break
      const inward=dx*nx+dz*nz
      dx=(dx-inward*nx)*(1-t)
      dz=(dz-inward*nz)*(1-t)
    }
    return {x,z,travel}
  }

  // The static sweep already protects the frame origin. When both
  // people move, check the relative line too and project onto the tangent
  // returned by that query. Re-sweep it against the nearby architecture.
  function stepFrom(first:Point,before:Point,p:Point,dx:number,dz:number,reader:Point) {
    const still=before.x===reader.x && before.z===reader.z
    const next=move(p,dx,dz,reader,first,still)
    // An out-and-back slide in a recess can end one rounding unit
    // inside its starting corner. Preserve the exactly closed path.
    if(abs(next.x-first.x)+abs(next.z-first.z)<1e-13){
      next.x=first.x
      next.z=first.z
    }
    if(still || apart(first,before,next,reader))return next
    const {nx,nz}=hit
    const along=nx*(next.z-p.z)-nz*(next.x-p.x)
    const slide=move(p,-nz*along,nx*along,reader,first)
    return apart(first,before,slide,reader)?slide:{x:p.x,z:p.z,travel:0}
  }

  // Only built on a blocked rejoin. Circumscribed arcs give the path real
  // clearance at curved corners, even where two consecutive nodes are used.
  function corners(list:Point[], x:number,z:number,u:number,v:number,r:number,c:number,s:number,n:number) {
    const radius=(r+.025)/cos(PI/n)
    for (let i=0;i<n;i++) {
      const a=(i+.5)*2*PI/n, m=cos(a), l=sin(a)
      const dx=Math.sign(m)*u+m*radius, dz=Math.sign(l)*v+l*radius
      const p={x:x+c*dx+s*dz,z:z+c*dz-s*dx}
      if (clear(p,p)) list.push(p)
    }
  }
  let nodes: Point[] | undefined
  let exits: Point[] | undefined
  function waypoints() {
    const list:Point[]=[]
    for (const {x,z,u,v,r,c,s} of plan) corners(list,x,z,u,v,r,c,s,r>.7?24:8)
    if (world.nodes) list.push(...world.nodes())
    return list
  }
  // An explicitly requested destination can itself touch a surface. Cast
  // back from that end as well, with the same allowance as an exact start.
  function link(a:Point,b:Point,reader?:Point,final=true) {
    return clear(a,b,reader,true) || final && clear(a,b,reader) && clear(b,a,reader,true)
  }
  function route(a:Point,b:Point,reader?:Point):Point[] {
    if (link(a,b,reader)) return [b]
    if (!clear(a,a,reader) || !clear(b,b,reader)) return []
    nodes??=waypoints()
    const points=[a,b,...nodes]
    if (reader) corners(points,reader.x,reader.z,0,0,separation(reader),1,0,16)
    const path=search(points,b,reader)
    if (path.length) return path
    // Keep the guide's narrow exits on the same outline as a walking
    // camera so it never replans to an unreachable join at every step.
    exits??=outline(margin).joins
    points.push(...exits)
    return search(points,b,reader)
  }
  function search(points:Point[], b:Point, reader?:Point):Point[] {
    const count=points.length
    const cost=new Float64Array(count).fill(Infinity)
    const rank=new Float64Array(count).fill(Infinity)
    const parent=new Int32Array(count), closed=new Uint8Array(count)
    const distance=(u:Point,v:Point)=>hypot(v.x-u.x,v.z-u.z)
    cost[0]=rank[0]=0
    for (;;) {
      let i=-1, low=Infinity
      for (let k=0;k<count;k++) if (rank[k]!<low) {i=k;low=rank[k]!}
      if (i<0) return []
      if (i===1) {
        const result:Point[]=[]
        for (;i>0;i=parent[i]!) result.push(points[i]!)
        return result.reverse()
      }
      closed[i]=1
      rank[i]=Infinity
      const p=points[i]!
      for (let j=1;j<count;j++) {
        if (closed[j]) continue
        const q=points[j]!, next=cost[i]!+distance(p,q)
        if (next>=cost[j]! || !link(p,q,reader,q===b)) continue
        parent[j]=i
        cost[j]=next
        rank[j]=next+distance(q,b)
      }
    }
  }
  return { clear, safe, move, stepFrom, route }
}

// A moving person can also cross the sight line from the previous
// frame. Sweep in her frame of reference. Scaling relative end points
// handles the gradual change in her required clearance at the shelf.
function segment(x:number,z:number,tx:number,tz:number){
  hit.t=1
  circle(hit,x,z,tx-x,tz-z,1)
  return hit.t>=1-eps
}
export function apart(first:Point,before:Point,p:Point,reader:Point) {
  // The centre can move by at most half a metre per person on a
  // delayed draw. Outside this range there is no possible crossing.
  if(abs(p.x-reader.x)>1.86 || abs(p.z-reader.z)>1.86)return true
  const a=separation(before),b=separation(reader)
  const x=first.x-before.x,z=first.z-before.z
  const dx=p.x-reader.x,dz=p.z-reader.z
  // At the last bend walking clearance starts to contract. Split at
  // that location to keep the radius linear within each interval.
  const corner=hall.shelfX-1.20
  if(before.x<corner && reader.x>corner){
    const k=(corner-before.x)/(reader.x-before.x)
    const u=(x+k*(dx-x))/a,v=(z+k*(dz-z))/a
    return segment(x/a,z/a,u,v)&&segment(u,v,dx/b,dz/b)
  }
  return segment(x/a,z/a,dx/b,dz/b)
}

// The reading room, as every existing caller and test knows it.
const farZ=barrierZ+barrierDepth/2+bodyRadius
const room = createNavigation({
  footprints,
  inside: (p:Point) => p.x>=-5 && p.x<=5.34 && p.z>=barrierZ && p.z<=3.92,
  home: {x:0,z:hall.approachZ},
  nodes: () => {
    const list:Point[]=[]
    for (const col of columns) if (col.x<0 && col.z< -4) list.push({x:col.x,z:col.z+2})
    for (const x of [-3.35,2.60]) list.push({x,z:farZ+.03})
    return list
  },
})
export const { clear, safe, move, stepFrom, route } = room
