import { readerPath, readerTiming } from './gait'
import { clear, readerClear, route, separation } from './navigation'
import { anchors, hall, type Point, type Pose } from './world'

const { atan2, sin, cos, min, max, hypot, abs, sqrt } = Math
const viewpoint = { x:2.48, z:-11.09 }
const slips = { x:hall.shelfX-.01, z:hall.shelfZ-.05 }
const dial = { x:0, z:hall.tableZ }
const settledReader = readerPath(readerTiming.last)
const table = { x:anchors.table.eye[0], z:anchors.table.eye[2] }
const clamp = (x:number, limit:number) => max(-limit, min(limit,x))
const distance = (p:Point, q:Point) => hypot(q.x-p.x,q.z-p.z)
const bearing = (p:Point, q:Point) => atan2(q.x-p.x,p.z-q.z)
const turn = (a:number) => atan2(sin(a),cos(a))
const shelfDistance=hall.approachZ-viewpoint.z
const shelfAim=bearing(viewpoint,slips)-.04
const bronzePitch=-atan2(hall.eye-anchors.table.look[1],table.z-dial.z)

function ease(x:number, a:number, b:number) {
  const u=max(0,min(1,(x-a)/(b-a)))
  return u*u*(3-2*u)
}

// The opening uses a shallow arc towards the harbour and then crosses the
// aisle behind the reader. Sample it by distance to keep the stride even.
function approach(p:Point) {
  const points:Point[]=[]
  for(let i=1;i<=256;i++){
    const u=i/256, z=p.z+(viewpoint.z-p.z)*u, d=hall.approachZ-z
    const x=p.x-(p.x+.32)*ease(d,0,6)+(viewpoint.x+.32)*ease(d,6.8,shelfDistance)
    points.push({x,z})
  }
  return points
}

// Test every proposed link with the same margin as a walking eye. A line
// that only clears the nominal edge of the trim can otherwise force a
// mid-stride replan. Keep a narrow corner sharp if a fillet cannot fit.
function rounded(p:Point, path:Point[], reader:Point) {
  const points:Point[]=[]
  for(let i=0;i<path.length;i++){
    const a=path[i-1]??p, b=path[i]!, c=path[i+1]
    if(c){
      const d=distance(a,b), e=distance(b,c), count=points.length
      for(let r=min(.72,d*.49,e*.49);r>.008;r*=.5){
        const start={x:b.x+(a.x-b.x)*r/d,z:b.z+(a.z-b.z)*r/d}
        const end={x:b.x+(c.x-b.x)*r/e,z:b.z+(c.z-b.z)*r/e}
        if(!clear(start,end,reader,true))continue
        const steps=max(16,Math.ceil(r*100))
        for(let j=0;j<=steps;j++){
          const u=j/steps, s=(1-u)**2, t=u*u
          points.push({x:b.x+(start.x-b.x)*s+(end.x-b.x)*t,z:b.z+(start.z-b.z)*s+(end.z-b.z)*t})
        }
        break
      }
      if(points.length>count)continue
    }
    points.push(b)
  }
  return points
}

// Rejoining in front of the walking reader can put both bodies on the
// same tangent. Step across her direction of travel into clear floor, so
// she can pass before the visitor turns back towards the next subject.
function crossing(p:Point, t:number) {
  // A grazing pass between the reader and door trim can be shorter
  // than one frame. On her straight leg test the whole near interval.
  const r=readerPath(t)
  if(!r.yaw && p.z<=r.z && r.z-p.z<.32 && abs(p.x-r.x)<separation(r))return true
  if(!readerClear(p,readerPath(t+.01)))return true
  return !readerClear(p,readerPath(t+.12)) || !readerClear(p,readerPath(t+.45)) || !readerClear(p,readerPath(t+.85))
}
// The first point where her curving path meets this spot determines
// which side is free. Crossing the front of her skirt here would trap both
// bodies between the cases and the turn.
function shelfSide(p:Point, t:number){
  if(p.z>=viewpoint.z || p.z<=hall.shelfZ || p.x<=2.5 || t<=8)return false
  for(let u=t;u<readerTiming.last;u+=.08){
    const r=readerPath(u)
    if(r.z<=p.z)return true
    if(distance(p,r)<separation(r)+.1)return false
  }
  return true
}
function stepAside(p:Point, goal:Point, t:number) {
  const reader=readerPath(t)
  // Leave the inside of her turn along the aisle. Choose the side
  // using her position when she could first reach this spot.
  if(goal===table && p.z>hall.shelfZ-1.18){
    const gap=max(0,distance(p,reader)-separation(reader))
    const near=readerPath(t+gap/hall.speed)
    const away={x:p.x,z:p.z<near.z?hall.shelfZ-1.24:max(p.z+.44,hall.shelfZ+1.92)}
    if(clear(p,away,reader,true))return away
  }
  const x=p.x-reader.x, z=p.z-reader.z
  // The narrow space by the jamb can rule out a lateral step. Try
  // the hall first and then either tangent to the moving footprint.
  if(x>0 && p.z>-2.4 && p.z<-.8){
    const north={x:p.x,z:-2.6}
    if(clear(p,north,reader,true))return north
    for(const d of [-.24,.24]){
      const tangent={x:p.x-d*z,z:p.z+d*x}
      if(clear(p,tangent,reader,true))return tangent
    }
  }
  const yaw=readerPath(t+.58).yaw, rx=cos(yaw), rz=-sin(yaw)
  const lateral=x*rx+z*rz
  let best:Point|undefined
  for(const side of [-1,1]){
    // A step across her front can abruptly reverse as the gap closes.
    if(lateral*side<0)continue
    const d=side*1.24-lateral
    const q={x:p.x+d*rx+.1*x,z:p.z+d*rz+.1*z}
    if(!clear(p,q,reader,true))continue
    if(!readerClear(q,readerPath(t+.75))||!readerClear(q,readerPath(t+1.5)))continue
    if(!best||distance(q,goal)<distance(best,goal))best=q
  }
  return best
}

function track(p:Point, path:Point[]) {
  const points=[{x:p.x,z:p.z},...path], at=[0]
  let length=0
  for(let i=1;i<points.length;i++){
    length+=distance(points[i-1]!,points[i]!)
    at.push(length)
  }
  // Work backwards from corners and stops to find the approach speed.
  // v² = u² + 2as. A tight bend around a desk is taken in shorter steps.
  const n=path.length, limit=new Float64Array(n+1)
  const brake=2.2
  for(let j=n-1;j>0;j--){
    const bend=abs(turn(bearing(points[j]!,points[j+1]!)-bearing(points[j-1]!,points[j]!)))
    const d=at[j+1]!-at[j]!
    // Bound both steady lateral acceleration and the change of velocity
    // where a short segment meets the next, even on a high-refresh display.
    const angle=max(1e-9,bend)
    limit[j]=min(hall.speed**2,limit[j+1]!+2*brake*d,
      1.4*min(d,at[j]!-at[j-1]!)/angle,(.028/angle)**2)
  }
  let i=0
  function locate(d:number) {
    while(i>0 && at[i]!>d)i--
    while(i<n && at[i+1]!<=d)i++
  }
  function pace(s:number, speed:number, dt:number){
    locate(s)
    if(i>=n)return 0
    const v2=limit[i+1]!, left=at[i+1]!-s, h=brake*dt/2
    // Integrate over the step as well, to reach the mark at zero speed.
    const toCorner=sqrt(max(0,v2+2*brake*left-2*h*speed+h*h))-h
    return min(hall.speed,speed+2.3*dt,max(sqrt(v2),toCorner))
  }
  function sample(d:number, out:Point) {
    locate(d)
    const a=points[i]!, b=points[i+1]
    const u=b ? (d-at[i]!)/(at[i+1]!-at[i]!) : 0
    out.x=b?a.x+(b.x-a.x)*u:a.x
    out.z=b?a.z+(b.z-a.z)*u:a.z
  }
  return {length,sample,pace}
}

// Advance the angle along the shorter arc, including when the visitor was
// facing the other way. Start braking before the aim point to avoid a wobble.
function follow(error:number, speed:number, rate:number, a:number, dt:number){
  const bound=min(rate,sqrt(1.72*a*abs(error)))
  const v=speed+clamp(clamp(8.5*error,bound)-speed,a*dt)
  return abs(error)<min(.0001,.45*a*dt*dt) && abs(error/dt-speed)<a*dt ? error/dt : v
}

export function createGuide(start:Pose, readerTime:number, tall:number) {
  let opening=distance(start,{x:0,z:hall.approachZ})<.08
  // A visitor already on the shelf side stays there. If her last steps
  // will cross this spot, back off a pace and watch them from the side.
  const beside=shelfSide(start,readerTime)
  let shelf=start.z>viewpoint.z-.55 || beside
  const stop=beside ? {x:start.x,z:max(start.z,readerTime<readerTiming.last?-12.65:-13)} : viewpoint
  let goal=shelf?stop:table
  function pathFrom(p:Point, t:number, coast?:Point) {
    if(opening)return track(p,approach(p))
    const reader=readerPath(t)
    let aside=coast
    if(!aside && !(shelf && beside) && t<readerTiming.last && crossing(p,t))aside=stepAside(p,goal,t)
    const path=route(aside??p,goal,reader)
    if(aside && path.length)path.unshift(aside)
    return track(p,rounded(p,path,reader))
  }
  let path=pathFrom(start,readerTime)
  const next={x:start.x,z:start.z}, ahead={...next}
  const result={dx:0,dz:0,yaw:start.yaw,pitch:start.pitch,done:false,progress:0}
  let s=0, speed=0, portrait=tall, pan=0, tilt=0
  let hold=0, pause=0, turning=true, retry=0, shelfYaw=0, previous=readerTime
  const share=shelf ? path.length/(path.length+distance(stop,table)) : 0

  function advance(dt:number,p:Pose,t:number,tall:number) {
    // An interrupted route can resume with the reader in a different place.
    // Discard the old plan if the body slides or has been restored elsewhere.
    retry-=dt
    const waiting=t<readerTiming.last && t<=previous
    // An inspection can keep the reader clock running. Skip only elapsed
    // stillness when the visitor continues, preserving the whole exit pan.
    if(shelf && pause && hold<pause-.76 && t-previous>dt+.05){
      hold=min(pause-.76,hold+t-previous-dt)
    }
    // A stopped path may still skirt the old footprint after her last step.
    const planted=previous<readerTiming.last && t>=readerTiming.last
    previous=t
    // Only change shoulders from rest or during the first gentle step.
    const gentle=speed<2.4*dt
    const stuck=!opening && !turning && gentle && (planted || t<readerTiming.last && crossing(p,t))
    const slide=distance(next,p)>1e-7
    if(slide || ((path.length===0||stuck)&&distance(p,goal)>.0001&&retry<=0)){
      opening=false
      // A grazing slide retains its direction. At speed, extend the
      // tangent far enough to brake before the route turns back in.
      let coast:Point|undefined
      if(slide && !gentle && t<readerTiming.last){
        const r=readerPath(t),x=p.x-r.x,z=p.z-r.z
        if(hypot(x,z)<separation(r)+.01){
          const side=x*result.dz-z*result.dx>0?1:-1
          const q={x:p.x-side*z,z:p.z+side*x}
          if(clear(p,q,r,true))coast=q
        }
      }
      path=pathFrom(p,t,coast)
      s=0
      if(!coast)speed=min(speed,.6)
      retry=.24
    }
    const left=path.length-s
    const arrived=left<1e-7 && distance(p,goal)<.0001
    portrait+=(tall-portrait)*(1-Math.exp(-4*dt))
    let yaw=0, pitch=-.09
    if(opening){
      const d=hall.approachZ-p.z
      const light=ease(d,3,6.9)*(1-ease(d,6.9,10.35))
      const reach=ease(d,10.5+portrait*1.25,shelfDistance)
      yaw=(.075*portrait-(1-portrait)*.20*light)*(1-ease(d,7,11))
        +reach*shelfAim
      if(portrait && readerTime>.5){
        const edge=turn(bearing(p,readerPath(t))-yaw)
        yaw+=(edge-clamp(edge,.165))*portrait
      }
      pitch=-Math.PI/45+.032*light-.087*reach
    }else{
      path.sample(s+1.9,ahead)
      yaw=bearing(p,ahead)
      const subject=shelf?slips:dial, range=distance(p,subject)
      const frame=1-ease(shelf?left:range,1.8,4.6)
      yaw+=turn(bearing(p,subject)-yaw)*frame
      if(shelf && beside)yaw+=.45*turn(bearing(p,settledReader)-yaw)
      const end=shelf?-.157:-atan2(hall.eye-anchors.table.look[1],range)
      pitch+=(end-pitch)*frame
      if(!shelf){
        const settle=1-ease(left,0,1.08)
        pitch+=(bronzePitch-pitch)*settle
        yaw+=turn(-yaw)*settle
      }
    }
    // Let the eyes leave the labels before the feet start for bronze. Keep
    // this one pan uninterrupted across the change of walking direction.
    if(arrived && shelf && !pause && abs(turn(yaw-p.yaw))<.22 && abs(pitch-p.pitch)<.22){
      pause=min(8,max(1.65,readerTiming.release+.31-t))
      shelfYaw=yaw
    }
    if(pause && hold<pause+1.74){
      hold+=dt
      const u=ease(hold,pause-.76,pause+1.74)
      yaw=shelfYaw+turn((shelf?bearing(stop,table):yaw)-shelfYaw)*u
      pitch=-.157+.067*u
    }

    const dy=turn(yaw-p.yaw), dp=pitch-p.pitch
    pan=follow(dy,pan,1.5,4.5,dt)
    tilt=follow(dp,tilt,.95,3,dt)
    result.yaw=p.yaw+pan*dt
    result.pitch=p.pitch+tilt*dt
    if(abs(dy)<.53 && abs(dp)<.45)turning=false
    let yieldStep=false
    // Check the encounter along both moving paths. Anticipate a crossing
    // early enough to stop off her line. Never wait for a reader who has
    // herself stopped to let this visitor through.
    if(!opening && t<readerTiming.last && !waiting && !turning && !arrived &&
      distance(p,readerPath(t))<4.2 && !crossing(p,t)){
      for(let d=.3;d<1.5;d+=.3){
        path.sample(s+d*hall.speed,ahead)
        const future=readerPath(t+d)
        // Do not take turns yielding when walking in parallel and diverging.
        const lateral=abs(ahead.x-future.x)
        if(!future.yaw && lateral>=separation(future) && lateral>=abs(p.x-future.x))continue
        if(distance(ahead,future)<separation(future)+.12){yieldStep=true;break}
      }
    }
    const v=turning?0:yieldStep?max(0,speed-2.8*dt):path.pace(s,speed,dt)
    s=min(path.length,s+dt*(v+speed)*.5)
    speed=v
    path.sample(s,next)
    result.dx=next.x-p.x
    result.dz=next.z-p.z
    result.done=arrived && !shelf && abs(dy)<.0001 && abs(dp)<.0001 &&
      abs(pan*dt-dy)<1e-8 && abs(tilt*dt-dp)<1e-8
    const amount=path.length?s/path.length:0
    result.progress=max(result.progress,shelf?amount*share:share+amount*(1-share))
    if(result.done)result.progress=1

    if(arrived && shelf && pause && hold>=pause){
      shelf=opening=false
      goal=table
      path=pathFrom(p,t)
      speed=s=0
    }
    return result
  }
  return {advance}
}
