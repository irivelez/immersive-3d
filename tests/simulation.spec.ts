import { expect, test } from '@playwright/test'
import { createVisit, idle } from '../apps/web/src/simulation'
import { readerPath } from '../apps/web/src/gait'
import { clear } from '../apps/web/src/navigation'
import type {Contact} from '../apps/web/src/world'

test('visitor leaves the aisle, stops by the portico and can hear a complete independent gait',()=>{
  const sim=createVisit(0), {v}=sim
  const contacts:Contact[]=[]
  sim.explore()
  for(let i=0;i<140;i++) {
    const input=i<30?{...idle,forward:1}:i>=32&&i<45?{...idle,right:-1}:idle
    const old={...v.pose}
    const frame=sim.advance(.2,input,0)
    expect(clear(old,v.pose)).toBeTruthy()
    contacts.push(...frame.contacts)
    if(i===69) sim.look(-Math.PI/2,0)
  }
  expect(v.pose.x).toBeLessThan(-3)
  expect(v.pose.z).toBeLessThan(-4)
  expect(readerPath(v.readerTime)).toMatchObject({x:4,z:-14})
  expect(contacts.filter(c=>c.reason==='gait')).toHaveLength(24)
  expect(contacts.filter(c=>c.reason==='tag')).toHaveLength(2)
  expect(contacts.filter(c=>c.owner==='visitor').at(-1)!.time).toBeLessThan(9.15)
  expect(contacts.filter(c=>c.reason==='gait').at(-1)!.time).toBeCloseTo(12.69,6)
  const saved=sim.inspect()
  v.phase='measure'
  expect(sim.advance(.4,{...idle,right:1},0).travel).toBe(0)
  sim.restore(saved)
  expect(v.pose).toEqual(saved.pose)
})

test('manual visitor, guided visitor and inspection camera never add a step on transfer',()=>{
  for(const tall of [0,1]){
    const sim=createVisit(tall),{v}=sim
    sim.join(tall)
    for(let i=0;i<32;i++)sim.advance(.4,idle,tall)
    const pose={...v.pose}, readerTime=v.readerTime
    sim.explore()
    expect(v.pose).toEqual(pose)
    const transfer=sim.advance(.04,idle,tall)
    expect(transfer.travel).toBe(0)
    expect(v.readerTime).toBeGreaterThan(readerTime)
    expect(v.pose).toEqual(pose)
    expect(v.mode).toBe('free')
    sim.join(tall)
    for(let i=0;i<150&&v.mode==='guided';i++)sim.advance(.2,idle,tall)
    expect(v.phase).toBe('table')
    expect(v.pose.z).toBeCloseTo(-18,2)
    expect(v.pose.x).toBeCloseTo(0,2)
    sim.home(tall,false)
    expect(v.readerTime).toBeGreaterThan(15.47)
    sim.home(tall,true)
    expect(v.readerTime).toBe(0)
    sim.direct()
    expect(v.readerTime).toBe(0)
    expect(sim.advance(.1,idle,tall).contacts).toEqual([])
  }
})

test('a command in the last 50 ms of a 400 ms frame leaves the reader clock intact',()=>{
  const visit=createVisit(0)
  visit.explore()
  const frame=visit.advance(.4,{...idle,forward:1,turn:1},0,.35)
  expect(visit.v.time).toBeCloseTo(.4,9)
  expect(visit.v.readerTime).toBeCloseTo(.4,9)
  expect(visit.v.pose.yaw).toBeCloseTo(.05*1.58,8)
  expect(frame.travel).toBeGreaterThan(.01)
  expect(frame.travel).toBeLessThan(.02)
  expect(frame.contacts).toHaveLength(1)
  expect(frame.contacts[0]!.owner).toBe('reader')
  expect(frame.contacts[0]!.time).toBeCloseTo(.27,8)
  const held=visit.advance(.4,{...idle,forward:1},0)
  expect(held.travel).toBeGreaterThan(.42)
  expect(held.contacts.filter(c=>c.owner==='visitor')).toHaveLength(1)
})
