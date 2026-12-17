import * as T from 'three'
import {anchors, hall} from './world'
import {greybox} from './greybox'

const canvas = document.querySelector('canvas')!
const renderer=new T.WebGLRenderer({canvas,antialias:true})
const scene=new T.Scene()
const camera=new T.PerspectiveCamera(52,innerWidth/innerHeight,.02,260)
greybox(scene)
let distance=0
function update(){
  renderer.setSize(innerWidth,innerHeight,false)
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
  camera.position.set(0,hall.eye,-distance)
  if(distance===18) camera.lookAt(...anchors.table.look)
  else camera.lookAt(0,.76,-distance-13)
  renderer.render(scene,camera)
  document.querySelector('output')!.textContent='Alejandría   /   ↑ ↓ to walk   /   '+distance+' m of 18 m'
}
window.onresize=update
window.onkeydown=(e)=>{distance=T.MathUtils.clamp(distance+Number(e.key==='ArrowUp')-Number(e.key==='ArrowDown'),0,18); update()}
update()
