import { expect, test } from '@playwright/test'
import { PerspectiveCamera, Scene } from 'three'
import { build } from 'vite'
import { readerPath } from '../apps/web/src/gait'
import { greybox } from '../apps/web/src/greybox'
import { stations } from '../apps/web/src/layout'
import { bodyRadius, clear, move, readerClear, route, safe, separation } from '../apps/web/src/navigation'
import type { measure } from '../scripts/review/solids'
import { createVisit, idle } from '../apps/web/src/simulation'
import { hall, type Point } from '../apps/web/src/world'

const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z)
const point=(x:number,z:number)=>({x,z})
const shelf=readerPath(17)
const table=point(0,-18)

test('the greybox, detour and solver use the same body at every frame interval',()=>{
  const scene=new Scene()
  const preview=greybox(scene)
  const detour=[
    point(0,-4.5),point(-4.1,-4.5),point(0,-4.5),point(0,-12),point(3.95,-12),
    point(3.95,-12.9),point(1.35,-12.9),point(1.35,-21),point(-1.35,-21),point(-1.35,-18),table,
  ]
  for(const dt of [1/120,1/60,1/30,.1,.4]) {
    let p=point(0,3), total=0
    for(const q of detour) {
      const start=p, span=distance(p,q)
      const steps=Math.ceil(span/(dt*hall.speed))
      for(let i=1;i<=steps;i++) {
        const t=Math.min(1,i*dt*hall.speed/span)
        const next=move(p,start.x+(q.x-start.x)*t-p.x,start.z+(q.z-start.z)*t-p.z,shelf)
        if(!clear(p,next,shelf))throw new Error('Detour clipped at '+JSON.stringify({p,next,dt}))
        total+=next.travel
        p=next
      }
      preview.update({...p,yaw:Math.PI,pitch:0},shelf)
      expect(distance(p,q)).toBeLessThan(1e-7)
      expect(preview.visitor.position.x).toBe(p.x)
      expect(preview.visitor.position.z).toBe(p.z)
    }
    expect(total).toBeCloseTo(45.8,7)
  }
  expect(preview.figure.position.x).toBe(4)
  expect(preview.figure.position.z).toBe(-14)
  expect(preview.visitor.scale.x).toBe(bodyRadius)
  expect(scene.children.filter(o=>o.name==='base')).toHaveLength(8)
  expect(scene.children.filter(o=>o.name==='desk')).toHaveLength(6)
})

test('long sweeps stop at the first surface, wall presses are silent and reversal is immediate',()=>{
  const cases:[string,Point,Point,number,Point?][]=[
    ['base',point(-2.7,-2.6),point(-1,0),.855],
    ['balustrade',point(0,-4.5),point(-1,0),4.523],
    ['rail',point(0,-.3),point(-1,0),1.232],
    ['trim',point(0,-1.56),point(1,0),1.6975],
    ['handle',point(.16,2.2),point(0,1),.885],
    ['bronze',point(0,-16.5),point(0,-1),1.53],
    ['shelf',point(2,-12),point(1,0),2.15],
    ['ladder',point(1.6,-5),point(1,0),1.74],
    ['garden',point(0,-25),point(0,-1),2.54],
    ['observer',point(1.1,-17.35),point(1,0),.637],
    ['reader',point(-.6,-7),point(1,0),.58,readerPath(4.76)],
  ]
  for(const index of [1,2]) {
    const [x,z,angle]=stations[index]!
    const side=index===1?1:-1
    const u=Math.sin(angle)*side,v=Math.cos(angle)*side
    cases.push([index===1?'desk':'chair',point(x+1.3*u,z+1.3*v),point(-u,-v),index===1?.622:.17])
  }
  for(const [name,start,d,span,reader] of cases) {
    const hit=move(start,10*d.x,10*d.z,reader)
    expect(hit.travel,name).toBeCloseTo(span,8)
    expect(clear(start,hit,reader),name).toBe(true)
    expect(clear(hit,point(hit.x+.01*d.x,hit.z+.01*d.z),reader),name).toBe(false)
    expect(move(hit,.5*d.x,.5*d.z,reader),name).toEqual({x:hit.x,z:hit.z,travel:0})
    expect(move(hit,-.15*d.x,-.15*d.z,reader).travel,name).toBeCloseTo(.15,8)
  }
})

test('slides resolve the travelled path and stay free to move tangent to the rim',()=>{
  const slide=move(point(-4.423,-4.5),-.3,.4)
  expect(slide.x).toBeCloseTo(-4.523,8)
  expect(slide.z).toBeCloseTo(-4.1,8)
  expect(slide.travel).toBeCloseTo(.5/3+.4*2/3,8)
  expect(slide.travel).toBeGreaterThan(Math.hypot(.1,.4))
  const tangent=point(-1.12,hall.tableZ)
  expect(clear(tangent,point(tangent.x,-18))).toBe(true)
  expect(move(tangent,0,.5).travel).toBeCloseTo(.5,8)
  expect(clear(point(-1.119,-18),point(-1.119,-21))).toBe(false)
  expect(clear(point(0,-21),table)).toBe(false)
  expect(clear(point(0,hall.tableZ),point(0,hall.tableZ))).toBe(false)
  expect(clear(point(0,-28.1),point(0,-28.1))).toBe(false)
})

test('restore resolves an occupied pose locally without a step or reader displacement',()=>{
  const reader=readerPath(6)
  const saved=point(reader.x-.04,reader.z)
  const q=safe(saved,reader)
  expect(distance(saved,q)).toBeCloseTo(separation(reader)-.04,8)
  expect(clear(q,q,reader)).toBe(true)
  expect(move(saved,0,0,reader)).toEqual({...q,travel:0})
  expect(reader).toEqual(readerPath(6))
  const wall=point(4.15,-14)
  const corner=safe(wall,shelf)
  expect(corner.x).toBeCloseTo(4.15,8)
  expect(distance(wall,corner)).toBeCloseTo(Math.sqrt(.70**2-.15**2),8)
  expect(safe(corner,shelf)).toEqual(corner)
  expect(clear(shelf,shelf,shelf)).toBe(false)
  expect(clear(point(3.3,-14),point(3.3,-14),shelf)).toBe(true)
  expect(clear(point(3.95,-12.9),point(3.95,-15),shelf)).toBe(false)
})

test('all alcoves, both far column backs and two tight chair returns can rejoin',()=>{
  const starts=[
    ...[-4.5,-8.6,-12.6,-16,-20.6,-24.6].map(z=>point(-4.32,z)),
    point(-4.2,-27.5),point(3.82,-27.5),point(4.7,-2.03),point(3.95,-12.9),
    point(4.1,-15.1),point(3.85,-22),point(-1.14,-19.15),point(1.14,-19.15),point(0,-22),
    point(-3.547299428922618,-7.044854530048114),point(-3.8187999262577716,-13.735469039978133),
  ]
  for(const start of starts) {
    const path=route(start,table,shelf)
    expect(path.at(-1),JSON.stringify(start)).toEqual(table)
    let p=start
    for(const q of path) {
      expect(clear(p,q,shelf)).toBe(true)
      const actual=move(p,q.x-p.x,q.z-p.z,shelf)
      expect(distance(actual,q)).toBeLessThan(1e-7)
      p=actual
    }
  }
  expect(route(table,point(0,hall.tableZ),shelf)).toEqual([])
})

test('a visitor standing on the route holds the reader locally and can leave under their own power',()=>{
  const {v,advance,explore,look}=createVisit(0)
  explore()
  Object.assign(v.pose,point(.84,-5))
  for(let i=0;i<14;i++) advance(.4,idle,0)
  expect(v.waiting).toBe(true)
  const before={...v.pose}, clock=v.readerTime
  expect(advance(.4,idle,0).contacts).toEqual([])
  expect(v.pose).toEqual(before)
  expect(v.readerTime).toBe(clock)
  look(Math.PI/2,0)
  for(let i=0;i<4;i++) {
    advance(.4,{...idle,forward:1},0)
    expect(readerClear(v.pose,readerPath(v.readerTime))).toBe(true)
  }
  expect(v.pose.x).toBeGreaterThan(before.x+1)
  expect(v.pose.z).toBeCloseTo(before.z,8)
  expect(v.readerTime).toBeGreaterThan(clock)
  expect(v.waiting).toBe(false)
  for(let i=0;i<10;i++) advance(.4,{...idle,forward:1},0)
  const stopped=advance(.4,{...idle,forward:1},0)
  expect(stopped.travel).toBe(0)
  expect(stopped.contacts.filter(c=>c.owner==='visitor')).toEqual([])
})

test('opaque room instances, scholars and bronze fit their physical footprints',async ({page})=>{
  const built=await build({
    configFile:false, logLevel:'error',
    build:{write:false,lib:{entry:'scripts/review/solids.ts',formats:['iife'],name:'Solids'}},
  })
  const bundle=Array.isArray(built)?built[0]:built
  if(!bundle||!('output' in bundle))throw Error('Footprint probe did not build')
  const entry=bundle.output.find(file=>file.type==='chunk'&&file.isEntry)
  if(entry?.type!=='chunk')throw Error('Footprint probe missing')
  await page.addScriptTag({content:entry.code})
  const result=await page.evaluate<Awaited<ReturnType<typeof measure>>>('Solids.measure()')
  await test.info().attach('footprints.json',{body:JSON.stringify(result,null,2),contentType:'application/json'})
  expect(result.room.instances).toBeGreaterThan(500)
  expect(result.scholars.poses).toBeGreaterThan(60)
  expect(result.scholars.vertices).toBeGreaterThan(50000)
  expect(result.dial.poses).toBe(5)
  for(const [group,report] of Object.entries(result)) {
    expect(report.vertices,group).toBeGreaterThan(10000)
    expect(report.outside,group+' '+JSON.stringify(report.worst)).toBeLessThan(.00001)
  }
})

test('yaw rotates walking and strafing, diagonal travel keeps the same speed and turning alone is silent',()=>{
  for(const [turn,forward,right] of [[Math.PI/2,1,0],[0,0,1],[Math.PI/4,1,1]] as const) {
    const sim=createVisit(0), {v}=sim
    sim.explore()
    Object.assign(v.pose,point(0,-10))
    v.readerTime=20
    sim.look(turn,0)
    sim.advance(.4,{...idle,forward,right},0)
    const before=v.pose.x
    const walking=sim.advance(.4,{...idle,forward,right},0)
    expect(walking.travel).toBeCloseTo(.4*hall.speed,8)
    expect(v.pose.x-before).toBeCloseTo(.4*hall.speed,8)
    expect(v.pose.z).toBeCloseTo(-10,8)
    sim.advance(.4,{...idle,forward:-forward,right:-right},0)
    sim.advance(.4,{...idle,forward:-forward,right:-right},0)
    expect(v.pose.x).toBeLessThan(before)
    sim.brake()
    const still={...v.pose}
    const turnOnly=sim.advance(.4,{...idle,turn:1,tilt:-1},0)
    expect(v.pose.yaw).toBeGreaterThan(still.yaw)
    expect(v.pose.pitch).toBeLessThan(still.pitch)
    expect(v.pose.x).toBe(still.x)
    expect(v.pose.z).toBe(still.z)
    expect(turnOnly).toEqual({travel:0,contacts:[]})
  }
})

test('one submitted frame keeps the full tangent without wrapping a rounded corner',()=>{
  const controls=[
    [0,-18.03,1,1], [3.34,-4.74,-1,1], [1.737,-17.35,1,1],
    [3.3,-14,-1,1], // planted reader
  ] as const
  for(const [x,z,forward,right] of controls) {
    const {v,explore,advance}=createVisit(0)
    explore()
    v.readerTime=20
    const start=point(x,z)
    Object.assign(v.pose,start)
    const frame=advance(.4,{...idle,forward,right},0)
    expect(clear(start,v.pose,shelf)).toBe(true)
    // .4125 m after acceleration, with only the inward component removed.
    expect(frame.travel).toBeCloseTo(.4125/Math.SQRT2,6)
    expect(distance(start,v.pose)).toBeCloseTo(frame.travel,7)
    expect(frame.contacts).toEqual([])
    const slide={...v.pose}
    const next=advance(.4,{...idle,forward,right},0)
    expect(clear(slide,v.pose,shelf)).toBe(true)
    expect(next.travel).toBeGreaterThan(.31)
    expect(next.contacts.filter(c=>c.owner==='visitor')).toHaveLength(1)
  }
})

test('a late brake at bronze clears the rim in the submitted camera matrices',()=>{
  const {v,explore,advance}=createVisit(0)
  explore()
  v.readerTime=20
  Object.assign(v.pose,{x:-1.19365748,z:-18.09574189,yaw:-1.09863e-7,pitch:-.32})
  const camera=new PerspectiveCamera()
  function submitted() {
    camera.position.set(v.pose.x,hall.eye,v.pose.z)
    camera.rotation.set(v.pose.pitch,-v.pose.yaw,0,'YXZ')
    camera.updateMatrixWorld()
    const m=camera.matrixWorldInverse.elements.map(Math.fround)
    const at=(i:number)=>-(m[i]!*m[12]!+m[i+1]!*m[13]!+m[i+2]!*m[14]!)
    return point(at(0),at(8))
  }
  let prior=submitted()
  for(const [dt,right,lead] of [[.3833,1,.0174],[.2667,1,0],[.25,1,0],[.25,0,0]] as const){
    const before={...v.pose}
    const frame=advance(dt,{...idle,right},0,lead)
    const eye=submitted()
    expect(clear(before,v.pose)).toBe(true)
    expect(clear(prior,eye)).toBe(true)
    if(!right)expect(frame.travel).toBeGreaterThan(.048)
    prior=eye
  }
  expect(advance(.4,idle,0)).toEqual({travel:0,contacts:[]})
})

test('slow guide rejoins clear the whole frame from both sides of the dial',()=>{
  for(const dt of [.4,.25,.1,1/60,1/240]){
    for(const side of [-1,1]) {
      const {v,join,advance}=createVisit(0)
      Object.assign(v.pose,{x:1.28*side,z:hall.tableZ,yaw:1.3*side,pitch:-.7*side})
      v.readerTime=29
      join(0)
      let valid=true
      while(v.mode==='guided'&&v.time<12){
        const before={...v.pose}
        const {travel}=advance(dt,idle,0)
        valid &&= clear(before,v.pose,shelf)&&travel<=hall.speed*dt+1e-8
      }
      expect(valid).toBe(true)
      expect(v.phase).toBe('table')
      expect(distance(table,v.pose)).toBeLessThan(1e-6)
    }
  }
})

test('the first sideways step clears a reader who is yielding',()=>{
  const {v,explore,advance}=createVisit(0)
  explore()
  v.readerTime=3
  const reader=readerPath(3)
  const start=point(reader.x,reader.z-separation(reader))
  Object.assign(v.pose,start)
  const {travel,contacts}=advance(.125,{...idle,forward:-1,right:1},0)
  expect(v.waiting).toBe(true)
  expect(v.readerTime).toBe(3)
  expect(clear(start,v.pose,reader)).toBe(true)
  expect(travel).toBeGreaterThan(.049)
  expect(travel).toBeCloseTo(distance(start,v.pose),6)
  expect(contacts).toEqual([])
})

test('the guide leaves a tight chair and grazes bronze without braking mid-stride',()=>{
  // Exact contact and two nearby positions shifted along the seat normal.
  const angle=stations[0]![2]
  const starts=[0,.00001,.00002].map(offset=>({
    x:-3.547299428922618+Math.cos(angle)*offset,z:-7.044854530048114-Math.sin(angle)*offset,
    yaw:-3.14,pitch:.32,
  }))
  // A straight approach exactly tangent to the physical rim.
  const nz=1.12/1.15,nx=Math.sqrt(1-nz*nz)
  const graze={x:1.25*nz,z:table.z-1.25*nx,yaw:-1.5,pitch:-.3}
  expect(clear(graze,table)).toBe(true)
  for(const start of [...starts,graze]) {
    const {v,join,advance}=createVisit(0)
    v.pose={...start}
    v.readerTime=17
    join(0)
    let peak=0,vx=0,vz=0,valid=true
    while(v.mode==='guided'&&v.time<28) {
      const before={...v.pose}
      advance(1/240,idle,0)
      const dx=(v.pose.x-before.x)*240,dz=(v.pose.z-before.z)*240
      peak=Math.max(peak,240*Math.hypot(dx-vx,dz-vz))
      vx=dx
      vz=dz
      valid &&= clear(before,v.pose,shelf)
    }
    expect(peak,JSON.stringify(start)).toBeLessThan(12)
    expect(valid).toBe(true)
    expect(v.phase).toBe('table')
  }
})

test('the route planner still accepts a legal destination exactly on a boundary',()=>{
  const wall=point(-4.523,-4.5)
  expect(route(point(0,-4.5),wall,shelf)).toEqual([wall])
  const rim=point(0,hall.tableZ+1.12)
  let p=point(-1.4,hall.tableZ)
  for(const q of route(p,rim,shelf)) {
    expect(clear(p,q,shelf)).toBe(true)
    p=q
  }
  expect(p).toEqual(rim)
  expect(route(table,point(0,hall.tableZ+1.119),shelf)).toEqual([])
})

test('two people turning near the shelf stay apart between delayed draws',()=>{
  // The separated end poses previously hid a 65 mm crossing of their
  // simultaneous paths during the last 400 ms interval.
  const {v,explore,advance}=createVisit(0)
  v.readerTime=9.642390156369656
  v.pose={x:2.231758108611741,z:-12.644851634768031,yaw:-.7324444246478379,pitch:-.59}
  explore()
  const action={forward:.4317186940461397,right:-.9686569035984576,turn:.8396737230941653,tilt:0}
  let minimum=Infinity, movement=0
  for(const dt of [.033,.1,.25,.4]){
    const p={...v.pose},a=readerPath(v.readerTime)
    const {travel}=advance(dt,action,0)
    movement+=travel
    const q=v.pose,b=readerPath(v.readerTime)
    for(let i=0;i<=256;i++){
      const t=i/256
      const lerp=(u:Point,w:Point)=>point(u.x+t*(w.x-u.x),u.z+t*(w.z-u.z))
      const r=lerp(a,b)
      minimum=Math.min(minimum,distance(lerp(p,q),r)-separation(r))
    }
  }
  expect(minimum).toBeGreaterThan(-1e-8)
  expect(movement).toBeGreaterThan(.48)
  expect(v.readerTime).toBeGreaterThan(10)
})

test('near coincident tangents stay on the same side of the first stack',()=>{
  for(const reduced of [true,false]) {
    const {v,explore,advance}=createVisit(0,reduced)
    v.readerTime=20
    v.pose={x:4.212191196016189,z:-2.2410473485454308,yaw:2.79790171422877,pitch:0}
    explore()
    const start={...v.pose}
    const {travel}=advance(.3994437629473396,{...idle,forward:-.9635903905145824,
      right:.1773646604269743,turn:.383533155079931},0)
    expect(clear(start,v.pose)).toBe(true)
    expect(travel).toBeGreaterThan(.33)
  }
})
