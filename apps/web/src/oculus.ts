import * as T from 'three'
import { noise, painted } from './room-materials'

// Decorative chasing only. The annulus and its clear aperture stay planar.
// One quadrant serves all four. Work in metres, centred on the opening.
export function oculus(envMap:T.CubeTexture) {
  const map=painted(448,448,c=>{
    const s=448/3.4, a=Math.PI/12, random=noise(714)
    c.setTransform(s,0,0,-s,0,448)
    const bronze=c.createRadialGradient(0,0,0,0,0,3.4)
    for(const [r,hue] of [
      [1.03,'#6a7a87'],[1.08,'#ae9d73'],[1.13,'#596b83'],[1.16,'#a99865'],
      [1.26,'#f3da84'],[1.31,'#607686'],[1.45,'#b5a46b'],[1.9,'#c9b77a'],
      [2.32,'#b9a972'],[2.48,'#8a8a73'],[2.51,'#f2df96'],[2.56,'#bda865'],
      [2.66,'#70898e'],[2.75,'#a39d7f'],[2.93,'#bfb174'],[3.23,'#b7a574'],
      [3.31,'#6b8b89'],[3.35,'#d7c389'],[3.4,'#626d7a']
    ] as const)bronze.addColorStop(r/3.4,hue)
    c.fillStyle=bronze
    c.fillRect(0,0,3.4,3.4)
    function arc(r:number,w:number,color:string,t=0,len=Math.PI/2) {
      c.strokeStyle=color
      c.lineWidth=w
      c.beginPath()
      c.arc(0,0,r,t,t+len)
      c.stroke()
    }
    for(const r of [1.17,1.26,1.31,2.48,2.53,2.61,2.72,3.25]){
      arc(r,.015,'#262c4887')
      arc(r+.013,.009,'#fff4b8bb')
    }
    // Gently tooled lobes follow the long ribs at the outer shoulder.
    for(let i=0;i<6;i++) {
      c.save()
      c.rotate((i+.5)*a)
      const metal=c.createLinearGradient(0,-.27,0,.27)
      for(const [y,col] of [
        [0,'#214465bd'],[.18,'#fffd9259'],[.46,'#fffaa763'],
        [.51,'#34404749'],[.73,'#b49e7804'],[1,'#2a3b5b70']
      ] as const)metal.addColorStop(y,col)
      c.beginPath()
      c.moveTo(1.36,0)
      c.bezierCurveTo(1.76,-.042,2.17,-.456,2.43,0)
      c.bezierCurveTo(2.17,.456,1.76,.042,1.36,0)
      c.fillStyle=metal
      c.fill()
      c.lineWidth=.030
      c.strokeStyle='#263c5088'
      c.stroke()
      c.lineWidth=.011
      c.strokeStyle='#fff2acc5'
      c.stroke()
      c.restore()
    }
    const pearl=c.createRadialGradient(1.226,0,.001,1.216,0,.031)
    pearl.addColorStop(0,'#fff8bd')
    pearl.addColorStop(.47,'#d4b580')
    pearl.addColorStop(.85,'#555459')
    pearl.addColorStop(1,'#58515100')
    for(let i=0;i<24;i++) {
      c.save()
      c.rotate((i+.5)*a/4)
      c.fillStyle=pearl
      c.fillRect(1.184,-.032,.064,.064)
      c.restore()
    }
    // A few scales of mottling under the final circular burnish.
    const grain=document.createElement('canvas')
    grain.width=grain.height=88
    const g=grain.getContext('2d')!, image=g.createImageData(88,88)
    for(let i=0;i<image.data.length;i+=4){
      const v=random()*255
      image.data[i]=v
      image.data[i+1]=v*.76+39
      image.data[i+2]=162
      image.data[i+3]=255
    }
    g.putImageData(image,0,0)
    c.globalAlpha=.077
    for(const w of [3.4,13.7])c.drawImage(grain,0,0,w,w)
    c.globalAlpha=1
    for(let i=0;i<280;i++){
      arc(1+random()*2.4,.003+random()**3*.014,random()>.5?'#ffffdd29':'#33524e26',
        random()*1.78-.21,random()**2*.36)
    }
  })
  map.wrapS=map.wrapT=T.MirroredRepeatWrapping
  map.repeat.set(2,2)
  map.offset.set(-1,-1)
  return new T.MeshBasicMaterial({map,color:new T.Color(3.10,2.00,1.61),envMap,side:T.DoubleSide})
}
