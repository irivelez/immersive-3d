import { EXTRA, TARGET, TRACK_MM, trialAngle } from './evidence'
import { bed, outer, pitch, turningRing } from './instrument'

// Use the same engraver and millimetre coordinates as the live bronze.
// Canvas 2D stays available if the WebGL eye cannot be created or is lost.
const turn=2*Math.PI
const centre=-Math.PI/2
const lens=109, full=822
export function illustrate(canvas:HTMLCanvasElement,detail:boolean,comparison:boolean,mm:number,trial:number) {
  const size=Math.round(Math.min(1800,canvas.clientWidth*Math.min(2,devicePixelRatio||1)))
  if(!size)return
  if(canvas.width!==size)canvas.width=canvas.height=size
  const brush=canvas.getContext('2d')
  if(!brush)return
  const c=brush
  const scale=size/(2*(detail?lens:full))
  c.resetTransform()
  c.clearRect(0,0,size,size)
  c.setTransform(scale,0,0,scale,size/2,size/2)
  if(!detail) outer(c)
  c.save()
  c.rotate(-turn*mm/pitch)
  turningRing(c)
  c.restore()
  c.save()
  c.beginPath()
  c.arc(0,0,100,0,turn)
  c.clip()
  bed(c)
  c.restore()
  function shape(color:string,points:[number,number][]) {
    c.fillStyle=color
    c.beginPath()
    for(const [x,y] of points)c.lineTo(x,y)
    c.closePath()
    c.fill()
  }
  shape('#160d0a',[[0,-2.1],[TARGET,-.65],[TARGET,.65],[0,2.1]])
  const stylus=c.createLinearGradient(-2,0,2,0)
  stylus.addColorStop(0,'#442511')
  stylus.addColorStop(.6,'#ffd381')
  stylus.addColorStop(1,'#724122')
  c.fillStyle=stylus
  c.beginPath()
  c.moveTo(-2,0)
  c.lineTo(-1.1,-57)
  c.lineTo(0,-62)
  c.lineTo(1.1,-57)
  c.lineTo(2,0)
  c.fill()
  shape('#065565',[[mm,0],[mm-4,9],[mm,15],[mm+4,9]])
  c.fillStyle='#ffdb7d'
  c.beginPath()
  c.arc(mm,9,1.25,0,turn)
  c.fill()
  if(!comparison)return
  function ring(r:number,color:string,a=0,b=turn) {
    c.lineWidth=b===turn?12:30
    c.strokeStyle=color
    c.beginPath()
    c.arc(0,0,r,centre+a,centre+b)
    c.stroke()
  }
  ring(530,'#ffde87')
  ring(TRACK_MM,'#6ce7e0')
  ring(TRACK_MM,'#fef7de',0,EXTRA*Math.PI/180)
  c.save()
  c.rotate(trialAngle(trial)*Math.PI/180)
  shape('#132d34',[[0,-557],[-25,-612],[0,-638],[25,-612]])
  shape('#ff6443',[[0,-560],[-18,-612],[0,-638],[18,-612]])
  c.restore()
}
export function scaleDrag(canvas:HTMLCanvasElement,pixels:number) {
  return pixels*2*lens/Math.max(1,canvas.getBoundingClientRect().width)
}
export function rulePoint(canvas:HTMLCanvasElement,x:number,y:number) {
  const {left,top,width,height}=canvas.getBoundingClientRect()
  return {mm:((x-left)/width-.5)*2*lens,offset:((y-top)/height-.5)*2*lens}
}
export function gapPixels(canvas:HTMLCanvasElement) {
  return canvas.clientWidth*TRACK_MM*Math.sin(EXTRA*Math.PI/180)/(2*full)
}
