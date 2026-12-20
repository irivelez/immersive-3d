// A visitor's choice. Free analog walk and drag only, on the live floor.
import {hall} from '../../apps/web/src/world.ts'

export const marks=[
  [0,'The reader walks on'],
  [2.5,'Into the light'],
  [9,'The harbour'],
  [17.5,'The debate'],
  [23.5,'A scribe'],
  [27.5,'Beside the reader'],
  [36,'Under the oculus'],
  [44.75,'Around the bronze'],
  [63,'The doorway'],
]

// Each cue gives the midpoint and duration of a change in seconds, then
// its target pair. Overlap quintic eases in order of both start and end.
function part(cues,x=0,y=0) {
  return time=>{
    let a=x,b=y,lastX=x,lastY=y
    for(const [mid,width,u,v] of cues) {
      const t=.5+(time-mid)/width
      if(t<=0)break
      if(t>=1-1e-10) {
        a=u
        b=v
      } else {
        const eased=t*t*t*(10+t*(6*t-15))
        a+=(u-lastX)*eased
        b+=(v-lastY)*eased
      }
      lastX=u
      lastY=v
    }
    return [a,b]
  }
}

// Metres per second toward the stacks and down the hall.
const walk=part([
  [3.2,1.4,-.045,1.18], [8.4,2.15,-.62,1.05], [9.45,1.95,-1.12,.13],
  [11.3,1.9,-1.145,-.01], [12.56,1.5,0,0],

  [19.22,1.6,.923,.064], [22.9,2.45,.6,.97], [26.05,1.9,.36,1.14],
  [28.65,2.45,.84,.61], [30.75,1.8,.41,.87], [31.79,1.6,0,0],

  [37.35,1.4,-1.062,.499], [39.35,2.15,-.75,.92], [42.15,1.9,-.38,.85],
  [43.6,1.6,0,0],

  // Slower steps around the far side as the doorway comes into view.
  [45.55,1.6,.83,.025], [47,2.1,.595,.445], [48.45,2.1,.165,.68],
  [49.85,2,-.36,.65], [51.35,2.4,-.47,.175], [53.55,2.55,-.52,-.095],
  [55.65,2.35,-.39,-.56], [57.2,2.15,.155,-.655], [58.55,1.95,.55,-.665],
  [60,2.1,.6,.08], [61.45,1.85,0,0],

  [67.45,1.6,-.04,-1.11], [70.65,1.75,0,0],
])

const rad=Math.PI/180
export function createDetour(sim,tall) {
  sim.explore()
  // Pan and tilt in degrees. Look before moving off.
  const eyes=part([
    [5.5,5,-1,2], [8.5,4,-27,-4], [10.35,4.2,-82,-6.5],
    [12.8,2.35,-73,-9], [15.8,1.6,-55.7,-4.8], [18.13,4.24,32,-14],
    [20.85,3.46,-2,-13], [22.98,3.1,21,9],
    [24.95,3,54,-14], [27.08,2.8,31,-5],
    [29.25,3.2,33,-10], [31.25,3.35,14,-3.4],
    [34.55,3.2,12,-3.7], [37.15,3.15,-36,-3.5],
    [39.05,3.48,-22.2,42], [41.93,4.32,1.4,69],
    [44.73,4.65,20,-26],
    [46.35,4.6,-10,-16], [48.45,4.65,-66,-14], [50.7,4.95,-145,-31],
    [53.18,4.87,-182,-8], [56.3,5.45,-249,-10],
    [59.13,5.2,-321,-24], [61.1,3.8,-367,-38],
    [64.6,3.84,-300.5,-15], [66.54,3.78,-240.5,-4],
    [68.43,3.78,-189,2], [70.05,3.8,-180,3.5],
  ],.075*tall/rad,-4)
  let t=0
  function advance(dt) {
    const [x,n]=walk(t+dt/2)
    const [yaw,pitch]=eyes(t)
    t+=dt
    const [a,b]=eyes(t)
    sim.look((a-yaw)*rad,(b-pitch)*rad)
    // Project the floor velocity onto the two controls after looking.
    const s=Math.sin(a*rad),c=Math.cos(a*rad)
    const forward=(s*x+c*n)/hall.speed,right=(c*x-s*n)/hall.speed
    return sim.advance(dt,{forward,right,turn:0,tilt:0},tall)
  }
  return {duration:74,advance}
}
