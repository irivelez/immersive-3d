import { expect, test } from '@playwright/test'
import { readerPath, readerTiming } from '../apps/web/src/gait'
import { clear } from '../apps/web/src/navigation'
import { createVisit, idle, portrait } from '../apps/web/src/simulation'
import { hall, type Pose } from '../apps/web/src/world'

function atTable(p:Pose) {
  expect(p.x).toBeCloseTo(0,5)
  expect(p.z).toBeCloseTo(-18,5)
  expect(Math.atan2(Math.sin(p.yaw),Math.cos(p.yaw))).toBeCloseTo(0,5)
  expect(p.pitch).toBeCloseTo(-Math.atan2(.58,1.15),5)
}

// Project through the walk lens. This checks framing, not occlusion or the
// actual rendered hand. The latter require viewing the production sequence.
function project(p:Pose, x:number, y:number, z:number, aspect:number, tall:number) {
  const {sin,cos,tan,PI}=Math
  const ray=(x-p.x)*sin(p.yaw)+(p.z-z)*cos(p.yaw)
  const h=(x-p.x)*cos(p.yaw)-(p.z-z)*sin(p.yaw)
  const v=(y-hall.eye)*cos(p.pitch)-ray*sin(p.pitch)
  const depth=(y-hall.eye)*sin(p.pitch)+ray*cos(p.pitch)
  const height=2*tan((54+26*tall)*PI/360)*depth
  return {x:.5+h/(aspect*height),y:.5-v/height,depth}
}

test('the live walk crosses into light, watches both touches at rest and lands at bronze', () => {
  for(const [w,h,dt] of [[1152,720,1/60],[390,844,1/120],[667,375,.4]] as const) {
    const tall=portrait(w,h)
    const {v,explore,join,advance}=createVisit(tall)
    explore()
    advance(1/120,idle,tall)
    const start={...v.pose}
    join(tall)
    expect(v.pose).toEqual(start)
    let left=0, right=0, touches=0, lastPlant=false, peakPan=0, onScreen=true
    let shelf:Pose|undefined
    while(v.time<26 && v.mode==='guided'){
      const previous={...v.pose}
      const {travel,contacts}=advance(dt,idle,tall)
      peakPan=Math.max(peakPan,Math.abs(v.pose.yaw-previous.yaw)/dt)
      if(v.readerTime<readerTiming.touchB){
        const r=readerPath(v.readerTime)
        const head=project(v.pose,r.x,1.74,r.z,w/h,tall)
        const heel=project(v.pose,r.x,0,r.z,w/h,tall)
        onScreen &&= head.depth>0 && head.x>.12 && head.x<.89 && head.y>.11 && heel.y<.93
      }
      left=Math.min(left,v.pose.x)
      right=Math.max(right,v.pose.x)
      for(const impact of contacts) {
        if(impact.reason==='gait' && Math.abs(impact.time-readerTiming.last)<1e-5){
          lastPlant=true
          expect(travel).toBeCloseTo(0,6)
        }
        if(impact.reason!=='tag')continue
        touches++
        expect(travel).toBeCloseTo(0,6)
        if(shelf)expect(v.pose).toEqual(shelf)
        shelf={...v.pose}
        const slip=project(v.pose,impact.x,1.4765,impact.z,w/h,tall)
        expect(slip.depth).toBeGreaterThan(0)
        expect(slip.x).toBeGreaterThan(.35)
        expect(slip.x).toBeLessThan(.65)
        expect(slip.y).toBeGreaterThan(.25)
        expect(slip.y).toBeLessThan(.5)
      }
    }
    expect(left).toBeLessThan(-.2)
    expect(right).toBeGreaterThan(1.5)
    expect(lastPlant).toBe(true)
    expect(touches).toBe(2)
    expect(onScreen).toBe(true)
    expect(peakPan).toBeLessThan(.62)
    expect(v.time).toBeGreaterThan(21)
    expect(v.time).toBeLessThan(23)
    expect(v.phase).toBe('table')
    expect(v.mode).toBe('free')
    atTable(v.pose)
  }
})

test('pause, continue and zero-input takeover keep the displayed pose', () => {
  for(const time of [5.8,13.5]){
    const {v,join,pause,explore,advance}=createVisit(1)
    join(1)
    for(let i=0;i<time*60;i++)advance(1/60,idle,1)
    const before={...v.pose}
    pause(true)
    expect(v.mode).toBe('paused')
    pause(false)
    expect(v.mode).toBe('guided')
    expect(v.pose).toEqual(before)
    explore()
    expect(v.pose).toEqual(before)
    const oldClock=v.readerTime
    for(let i=0;i<90;i++)advance(1/60,idle,1)
    expect(v.readerTime).toBeGreaterThan(oldClock+1)
    expect(v.mode).toBe('free')
    expect(v.pose).toEqual(before)
  }
})

test('rejoining from the colonnade, a moving reader or either side of bronze uses the real floor', () => {
  const cases=[
    [-4.1,-4.5,-Math.PI/2,.6,26], [-4.1,-9.65,2.8,-1.1,23],
    [3.95,-12.9,.2,-.04,18], [0,-21,-1.1,.45,25],
    [-1.28,-19.15,-1.3,.7,29], [1.28,-19.15,1.3,-.7,29],
    [0,-18,Math.PI,1.2,22], [0,-6,Math.PI,-.35,3.2],
    [.84,-11.3,1,-.08,7.5], [2.69,-13.7,1.7,-.54,10.15], [4.12,-14.4,-.8,.2,10.72],
    // The narrow exits behind the first debating chair and the second scribe.
    [-3.547299428922618,-7.044854530048114,-3.14,.32,17],
    [-3.8187999262577716,-13.735469039978133,-3.14,-.45,17],
  ] as const
  for(const [x,z,yaw,pitch,clock] of cases){
    const {v,join,advance}=createVisit(0)
    v.pose={x,z,yaw,pitch}
    v.readerTime=clock
    const start={...v.pose}
    expect(clear(start,start,readerPath(clock))).toBe(true)
    join(0)
    expect(v.pose).toEqual(start)
    let valid=true, maxSpeed=0, maxPan=0, shelf=false, maxAccel=0, vx=0, vz=0
    const dt=1/60
    while(v.mode==='guided'&&v.time<32) {
      const before={...v.pose}, t=v.readerTime
      advance(dt,idle,0)
      const p=v.pose
      valid &&= v.readerTime>=t && clear(before,p,readerPath(v.readerTime))
      const dx=(p.x-before.x)/dt, dz=(p.z-before.z)/dt
      maxAccel=Math.max(maxAccel,Math.hypot(dx-vx,dz-vz)/dt)
      vx=dx
      vz=dz
      maxSpeed=Math.max(maxSpeed,Math.hypot(vx,vz))
      maxPan=Math.max(maxPan,Math.abs(before.yaw-p.yaw)/dt)
      const tag=project(p,4.54,1.4765,-14.05,1.6,0)
      shelf ||= tag.depth>2 && tag.depth<4.6 && Math.abs(tag.x-.5)<.1 && Math.abs(tag.y-.4)<.1
    }
    expect(valid,JSON.stringify(start)).toBe(true)
    expect(maxSpeed).toBeLessThan(hall.speed+.001)
    expect(maxAccel,JSON.stringify(start)).toBeLessThan(12)
    expect(maxPan).toBeLessThan(1.56)
    if(z>-10)expect(shelf,JSON.stringify(start)).toBe(true)
    expect(v.phase).toBe('table')
    atTable(v.pose)
  }
})

test('at the table coordinates the guide can face the dial without phantom walking', () => {
  const {v,direct,explore,look,join,advance}=createVisit(0)
  direct()
  explore()
  look(Math.PI,1.5)
  join(0)
  let metres=0, visitors=0
  while(v.time<5 && v.mode==='guided'){
    const {travel,contacts}=advance(.1,idle,0)
    metres+=travel
    visitors+=contacts.filter(c=>c.owner==='visitor').length
  }
  expect(v.phase).toBe('table')
  expect(metres).toBe(0)
  expect(visitors).toBe(0)
  expect(v.readerTime).toBeGreaterThan(1)
  expect(v.readerTime).toBeLessThan(readerTiming.last)
  atTable(v.pose)
})

test('a close rejoin gives the moving reader room for the same two touches', () => {
  const {v,join,advance}=createVisit(1)
  v.pose={x:3.95,z:-13.48,yaw:.3,pitch:-.05}
  v.readerTime=10.36
  join(1)
  const touches:number[]=[]
  let furthest=v.pose.z, still=true
  while(v.mode==='guided' && v.time<18) {
    const {travel,contacts}=advance(1/60,idle,1)
    furthest=Math.max(furthest,v.pose.z)
    for(const impact of contacts) {
      if(impact.reason!=='tag')continue
      touches.push(v.readerTime)
      still &&= travel<1e-7
      const slip=project(v.pose,impact.x,1.4765,impact.z,390/844,1)
      expect(slip.depth).toBeGreaterThan(1)
      expect(slip.x).toBeGreaterThan(.25)
      expect(slip.x).toBeLessThan(.9)
    }
  }
  expect(furthest).toBeGreaterThan(-13)
  expect(still).toBe(true)
  expect(touches).toHaveLength(2)
  expect(touches[0]).toBeCloseTo(readerTiming.touchA,1)
  expect(touches[1]).toBeCloseTo(readerTiming.touchB,1)
  atTable(v.pose)
})

test('continuing after a long reading keeps the pose and skips only elapsed stillness', () => {
  const {v,join,inspect,restore,pause,advance}=createVisit(0)
  join(0)
  for(let i=0;i<13*60;i++)advance(1/60,idle,0)
  const saved=inspect()
  v.shelf=true
  for(let i=0;i<20;i++)advance(.4,idle,0)
  restore(saved)
  expect(v.mode).toBe('paused')
  expect(v.pose).toEqual(saved.pose)
  expect(v.readerTime).toBeGreaterThan(readerTiming.settled)
  pause(false)
  advance(1/60,idle,0)
  expect(Math.abs(v.pose.yaw-saved.pose.yaw)).toBeLessThan(.001)
  let travel=0, tags=0
  for(let i=0;i<60;i++){
    const step=advance(1/60,idle,0)
    travel+=step.travel
    tags+=step.contacts.filter(c=>c.reason==='tag').length
  }
  expect(travel).toBeGreaterThan(0)
  expect(tags).toBe(0)
})

test('the guide clears the door trim, a head-on pass and the inside of the reader’s bend', () => {
  // Failing seeds from review/rejoin. Preserve the original tangencies.
  const cases=[
    [2.133183788588672,-13.327666561400449,-4.952991041354835,-0.5848669760674239,7.782829097192734,0.8745464181993157],
    // Rejoining parallel to the trim inside the floating-point safety margin.
    [1.6974926392035559,-1.1735133532155306,3.4290267946198583,-.07749046675860893,.03638435778208077,.8466630561742932],
    // A forward step is blocked here. The diagonal tangent also needs the margin.
    [1.6981571796890074,-1.5107417721647411,-3.639001490548253,-.48126754220575096,.32357444818362435,0],
    [1.6975,-1.5738908672102776,3.1912577049806714,-0.21211497806012636,0.22755932146683333,0.3375916744116694],
    [1.6983655245196245,-1.5080012591656786,-5.038773226551712,-0.26567833773791794,0.28131876280531287,0.8260962052736431],
    [2.316955563806225,-12.784465770715567,2.385700134560466,-0.8274931484088303,10.097213460621424,0.9151653228327632],
    [1.550308601260185,-13.169533676975409,1.6306739849969745,-0.8051896403729916,7.258204470388591,0.719104056013748],
    [4.019630260337144,-13.045341190900654,3.014899268746376,0.4619751667603851,7.49294953198405,0.006087027955800295],
    [1.1634071728447453,-12.353050212711096,-4.086084564216435,-0.6973256491124631,6.477991880546324,0.9213293984066695],
    [1.1689007801562548,-12.27377804292366,-5.1704459600150585,-1.2985231019929053,6.853626976127271,0.4984412300400436],
    [0.7377770835953832,-9.405867635802498,-5.236484021879733,0.9670271641016008,5.433681671274826,0.47515849373303354],
    [1.73,-1.391875739535317,-3.8425261666998267,-0.4612236804515124,0.18506145540624858,0.3438975487370044],
    [1.6992092176399411,-1.6208907826612788,-3.3686817213892937,-0.024815430380404013,0.42721528715686874,0.7418569647707045],
    [2.432434559096582,-12.956451961919665,-1.053525977768004,0.567725514471531,9.19433271412272,0.7478237540926784],
    [2.843772399923764,-12.259241961203516,-5.167741279117763,-0.8431564392894507,7.116550199268386,0.6433811078313738],
    [2.1431137724872675,-12.648564591351896,-2.2702965606004,1.2353973198309542,9.06055016744649,0.6639325385913253],
    [-0.0014856806718636095,-11.599147695230354,-5.057527223601937,-1.2849847438558937,8.155326192965731,0.40122726280242205],
  ] as const
  for(const [x,z,yaw,pitch,clock,tall] of cases)for(const hz of [60,120,144,174,240]){
    const {v,join,advance}=createVisit(tall)
    v.pose={x,z,yaw,pitch}
    v.readerTime=clock
    const start={...v.pose}
    join(tall)
    expect(v.pose).toEqual(start)
    let valid=clear(start,start,readerPath(clock)),progress=0,fast=0,accel=0,vx=0,vz=0
    while(v.mode==='guided'&&v.time<32){
      const p={...v.pose}, t=v.readerTime
      advance(1/hz,idle,tall)
      const q=v.pose,dx=hz*(q.x-p.x),dz=hz*(q.z-p.z)
      valid &&= v.readerTime>=t && clear(p,q,readerPath(v.readerTime))
      valid &&= hz*Math.abs(q.yaw-p.yaw)<=1.50001 && hz*Math.abs(q.pitch-p.pitch)<=.95001
      valid &&= v.phase==='table' || v.progress>=progress
      progress=v.progress
      fast=Math.max(fast,Math.hypot(dx,dz))
      accel=Math.max(accel,hz*Math.hypot(dx-vx,dz-vz))
      vx=dx;vz=dz
    }
    const label=JSON.stringify({start,clock,tall,hz})
    expect(valid,label).toBe(true)
    expect(fast,label).toBeLessThan(hall.speed+.0001)
    expect(accel,label).toBeLessThan(12)
    expect(v.phase,label).toBe('table')
    atTable(v.pose)
  }
})
