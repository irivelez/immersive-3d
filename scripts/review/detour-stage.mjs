// Both studies use the live simulation and the same stage. Only the
// supplemental harbour study supplies an explicit free-walk score.
import {createVisit,idle} from '../../apps/web/src/simulation'
import {createStudy as stage} from './stage.mjs'
import {createDetour,marks} from './detour.mjs'

export async function createStudy(guided=false) {
  if(!guided)return {...await stage(false,false,createDetour),marks}
  // Match the original walk study at 60 Hz. Find the end using the
  // actual simulation before opening an encoder for the last part.
  const fps=60,lead=42,tail=96
  const test=createVisit(0)
  let arrival=0
  for(;arrival<35*fps;arrival++) {
    if(arrival===lead)test.join(0)
    test.advance(arrival?1/fps:0,idle,0)
    if(test.v.phase==='table')break
  }
  if(arrival>=35*fps)throw Error('The guide did not reach the table')
  const study=await stage()
  let frame=0
  return {
    duration:(arrival+tail)/fps,lead,arrival,
    marks:[[0,'Doorway'],[lead/fps,'Join the reader'],[arrival/fps,'The solar dial']],
    advance(dt,kind){
      if(frame++===lead)study.join()
      return study.advance(dt,kind)
    }
  }
}
