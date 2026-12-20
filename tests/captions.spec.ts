import {test,expect} from '@playwright/test'
import {createCaptions} from '../apps/web/src/captions'
import type {Contact,SoundFrame} from '../apps/web/src/world'

test('captions separate the walkers, resolve direction after a turn, and group a cadence',()=>{
  let text='',updates=0
  const listener=createCaptions({set textContent(v:string){text=v;updates++}} as HTMLElement)
  const reader:Contact={time:.27,owner:'reader',foot:'right',reason:'gait',x:3,z:-3}
  const visitor:Contact={time:.27,owner:'visitor',foot:'left',reason:'free',x:-.095,z:0}
  const hand:Contact={...reader,foot:'hand',reason:'tag',time:13.48}
  const f:SoundFrame={time:.28,dt:.02,contacts:[reader,visitor],ear:{x:0,y:1.6,z:0,yaw:0,pitch:0},close:false}
  listener.update(f)
  expect(text).toEqual('Your footsteps · The reader’s sandals ahead on the right')
  listener.update({...f,contacts:[{...reader,time:.81}],time:.82})
  expect(updates).toBe(1)
  listener.update({...f,contacts:[],time:1.12,ear:{...f.ear,yaw:Math.PI}})
  expect(text).toEqual('The reader’s sandals behind on the left')
  listener.update({...f,contacts:[hand],time:13.49})
  expect(text).toContain('touches a tag')
  listener.update({...f,contacts:[],time:14.8})
  expect(text).toEqual('')
  listener.clear()
  listener.update({...f,contacts:[],time:0})
  expect(text).toEqual('')
})
