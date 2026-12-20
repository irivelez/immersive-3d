import * as T from 'three'
import { bakedSurface } from './baked-surfaces'
import { noise } from './room-materials'

// A repeating 5.5 m square of red, burnished signinum. A single texture holds
// the aggregates, trowel marks, pores and thin patches of red wash.
function proceduralSigninum() {
  const n = 576
  const rnd = noise(39783)
  // Wrap the sample indices through both axes to avoid seams at every octave.
  function grain(scale: number) {
    const data = Float32Array.from({ length: scale * scale }, () => rnd() - 0.5)
    return (x: number, y: number) => {
      const u = x * scale / n, v = y * scale / n
      const i = Math.floor(u), j = Math.floor(v)
      const k = (i + 1) % scale, l = (j + 1) % scale
      const a = u - i, b = v - j
      return (data[j * scale + i]! * (1-a) + data[j * scale + k]! * a) * (1-b)
           + (data[l * scale + i]! * (1-a) + data[l * scale + k]! * a) * b
    }
  }
  const stain = grain(10), drift = grain(28), fines = grain(98), pores = grain(280)
  const wear = grain(4)
  const pigment = new Uint8ClampedArray(n * n * 4)
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const p = (y * n + x) * 4
      const s = stain(x,y), d = drift(x,y), f = fines(x,y), b = pores(x,y), w=wear(x,y)
      const grit = rnd() - 0.5
      const grainSize=grit+.26*f+.21*b
      // Trowel arcs, shell inclusions and rare, branching shrinkage cracks.
      const inclusion=grainSize>.51?36:grainSize<-.55?-28:0
      const fracture=Math.max(0,1-Math.abs(w+.22*s+.07*d+.038*f+.013*b)*220)
      const pale=Math.max(0,Math.min(1,(w+.64*s+.43*d+.37*f+.17*b+.21*grit-.075)*2))
      const tone = 17*w+19*s+18*d+16*f+10*b+8*grit+inclusion-44*fracture
      pigment[p]   = 156 + tone*.9 + pale*13
      pigment[p+1] = 101 + tone*.86 + pale*27 + 7*d
      pigment[p+2] = 76 + tone*.78 + pale*34 + 8*d
      pigment[p+3] = 255
    }
  }

  const map = new T.DataTexture(new Uint8Array(pigment.buffer), n, n)
  return map
}

function signinumMap() {
  const map = bakedSurface('paving') ?? proceduralSigninum()
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(2, 32 / 5.5)
  map.offset.set(1/12, 0)
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.anisotropy = 2
  map.needsUpdate = true
  map.colorSpace = T.SRGBColorSpace
  return map
}

function signinum(){
  return new T.MeshLambertMaterial({map:signinumMap()})
}

export function createFloor(scene: T.Scene): void {
  const slab = new T.PlaneGeometry(11, 32)
  slab.rotateX(-Math.PI / 2)
  slab.translate(0, 0, -12)
  const floor = new T.Mesh(slab, signinum())
  floor.name = 'Red signinum'
  scene.add(floor)
}

// A separate bed of pebbles at the threshold. The six pale petals and
// lozenges are an interpretation of the House of the Rosette, Brucheion.
// The pattern follows individual stones so it breaks at the mortar joints.
export function threshold() {
  const n=384, unit=2.5/n, rnd=noise(247110)
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=n
  const ctx=canvas.getContext('2d')!
  ctx.fillStyle='#836854'
  ctx.fillRect(0,0,n,n)
  const tau=2*Math.PI
  function stone(x:number,y:number,r:number,angle:number) {
    const a=Math.atan2(x,y)
    const radius=Math.hypot(x,y)
    const edge=Math.max(Math.abs(x),Math.abs(y))
    const diamond= Math.abs(x)<.64&&y>.82
    let pigment=0
    if(radius<.36){
      const theta=(a+tau*7/12)%(tau/6)-tau/12
      const arm=radius*Math.cos(theta),width=radius*Math.abs(Math.sin(theta))
      const petal=width<.052*Math.sin(arm*Math.PI/.302)
      pigment=(radius<.019||petal||radius>.31&&radius<.335)?1:-1
    }else if(diamond){
      const tile=(v:number)=>Math.abs(v-Math.round(v))
      pigment=tile(x/.34)+tile((y-.84)/.265)<.5?1:-1
    }else if(Math.abs(edge-.80)<.022||Math.abs(edge-1.20)<.016||y>.81&&Math.abs(Math.abs(x)-.66)<.018) pigment=2
    const [red,green,blue]=pigment===1?[215,192,151]:pigment===-1?[52,56,54]:
      pigment===2?[141,67,47]:rnd()<.34?[156,130,102]:[180,157,127]
    const v=Math.round(63*(rnd()-.5))
    ctx.fillStyle='rgb('+(red+v)+','+(green+v)+','+(blue+v)+')'
    ctx.beginPath()
    ctx.ellipse(n*.5+x/unit,n*.5+y/unit,r/unit,r*(.67+.3*rnd())/unit,angle,0,tau)
    ctx.fill()
  }
  for(let j=-70;j<=70;j++)for(let i=-70;i<=70;i++){
    const x=(i+(rnd()-.5)*.69)*.018, y=(j+(rnd()-.5)*.75)*.018
    if(Math.hypot(x,y)>.355)stone(x,y,.009+.005*rnd(),tau*rnd())
  }
  for(let i=0;i<22;i++){
    const r=.01645*i, count=Math.max(1,Math.round(tau*r/.018))
    for(let j=0;j<count;j++){
      const a=(j+.42*rnd())*tau/count
      stone(r*Math.cos(a),r*Math.sin(a),.009+.002*rnd(),a+tau/4)
    }
  }
  const map=new T.CanvasTexture(canvas)
  map.anisotropy=4
  map.colorSpace=T.SRGBColorSpace
  return map
}
