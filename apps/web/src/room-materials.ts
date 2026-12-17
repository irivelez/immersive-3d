import * as T from 'three'
import { bakedSurface } from './baked-surfaces'

export function noise(seed: number) {
  return () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296)
}

export function painted(width: number, height: number, draw: (p:CanvasRenderingContext2D)=>void) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d')!)
  const m = new T.CanvasTexture(canvas)
  m.colorSpace = T.SRGBColorSpace
  m.wrapS = m.wrapT = T.RepeatWrapping
  m.anisotropy = 1
  return m
}

// Stippled lime plaster. Keep the grain continuous both along and across the flutes.
function proceduralLimestone() {
  const random = noise(912)
  const map = painted(512,512,p => {
    p.fillStyle = '#dbc6ac'
    p.fillRect(0,0,512,512)
    for (let i=0; i<22000; i++) {
      const x=random()*512, y=random()*512
      const r= .25+random()**4 * (i<950? 60 : 4)
      p.fillStyle = random()>.37 ? 'rgba(255,245,212,.104)' : 'rgba(110,67,41,.08)'
      p.beginPath()
      p.ellipse(x,y,r,r*(random()+.23),.23,0,Math.PI*2)
      p.fill()
    }
    for (let i=0; i<570; i++) {
      p.fillStyle = 'rgba(78,44,22,.3)'
      p.fillRect(random()*512,random()*512,1.2*random()+.3,1.6*random())
    }
  })
  return map
}

export function limestone() {
  const map = bakedSurface('lime') ?? proceduralLimestone()
  return new T.MeshLambertMaterial({map})
}

// Repeated palmettes with a gold central stalk. Wrap once around each flared capital.
export function palmette(repeats: number) {
  const map = painted(256,256,p => {
    p.fillStyle = '#1e485a'
    p.fillRect(0,0,256,256)
    p.translate(128,238)
    for (let i=-2;i<=2;i++) {
      p.save()
      p.rotate(i*.39)
      p.scale(1,1-.132*Math.abs(i))
      p.beginPath()
      p.moveTo(0,0)
      p.bezierCurveTo(-5,-120,-70,-150,0,-219)
      p.bezierCurveTo(70,-150,5,-120,0,0)
      p.fillStyle=i%2?'#b66130':'#dfa548'
      p.strokeStyle='#ffd695'
      p.lineWidth=3
      p.fill()
      p.stroke()
      p.fillStyle='#fbe2a1'
      p.fillRect(-2,-196,4,190)
      p.restore()
    }
    p.beginPath()
    p.arc(0,0,22,0,Math.PI*2)
    p.fillStyle='#e5b45f'
    p.fill()
    for (const y of [-238,1]) {
      p.fillStyle='#d58848'
      p.fillRect(-128,y,256,16)
      p.fillStyle='#ffd98e'
      p.fillRect(-128,y+7,256,3)
    }
  })
  map.repeat.x = repeats
  return new T.MeshLambertMaterial({map})
}

// A painted room in a small, prefiltered cube. Directional streaks reflect in the
// burnished rail and the hammered canopy, without a second camera or PMREM pass.
export function bronzeSky() {
  const n = 96
  const faces = Array.from({length:6},(_,face)=>{
    const canvas=document.createElement('canvas')
    canvas.width=canvas.height=n
    const c=canvas.getContext('2d')!
    const img=c.createImageData(n,n)
    for (let row=0;row<n;row++) for (let col=0;col<n;col++) {
      const u=2*(col+.5)/n-1, v=2*(row+.5)/n-1
      const [x,y,z]=([[1,-v,-u],[-1,-v,u],[u,1,v],[u,-1,-v],[u,-v,1],[-u,-v,-1]] as const)[face]!
      const h=y/Math.hypot(x,y,z), a=Math.atan2(x,z)
      const ripple=Math.sin(16*a)*.018+Math.cos(29*a)*.009
      const windows=Math.sin(14*a)>.22?1:.16
      const lobe=(w:number,s:number)=>Math.exp(-(((h-w+ripple)*s)**2))
      const k=.008+.1*(1-h)+.72*windows*lobe(.19,6)+.18*lobe(.34,14)
        +.06*Math.sin(a*7)+.87*lobe(-.07,23)+.72*lobe(.64,37)
        +.67*lobe(-.4,46)*windows+.11*Math.cos(a*16)*lobe(-.18,3)
      const i=(row*n+col)*4
      img.data[i]=255*k
      img.data[i+1]=255*(k**2*.63+Math.max(0,k)*.37)
      img.data[i+2]=255*(Math.max(k,0)**2.2)
      img.data[i+3]=255
    }
    c.putImageData(img,0,0)
    return canvas
  })
  const map=new T.CubeTexture(faces)
  map.needsUpdate=true
  return map
}
