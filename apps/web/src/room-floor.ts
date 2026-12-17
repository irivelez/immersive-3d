import * as T from 'three'
import { hall } from './world'
import { noise } from './room-materials'

// A repeating 5.5 m square of red, burnished signinum. A single texture holds
// the aggregates, long veins, pores and slight colour changes between slabs.
function signinum() {
  const n = 576, slab = n / 6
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
  const tiles = Float32Array.from({ length: 36 }, () => rnd() - 0.5)
  const pigment = new Uint8ClampedArray(n * n * 4)
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const p = (y * n + x) * 4
      const tile = tiles[Math.floor(y / slab) * 6 + Math.floor(x / slab)]!
      const s = stain(x,y), d = drift(x,y), f = fines(x,y), b = pores(x,y)
      const grit = rnd() - 0.5
      const dx = Math.abs((x+0.5) % slab - slab/2), dy = Math.abs((y+0.5) % slab - slab/2)
      const edge = slab / 2 - Math.max(dx, dy) + b * 0.9 + f * 1.2
      const seam = Math.max(0, 1 - edge * 0.72)
      const lip = Math.max(0, 1 - Math.abs(edge-1.6) * 0.8)
      const vein = Math.max(0, 1 - Math.abs(s + d*0.23 + f*0.13 + b*0.068) * 110)
      const tone = 22*tile + 21*s + 17*d + 15*f + 12*b + 6*grit + (grit > 0.492 ? 43 : 0)
        + 32*vein + 10*lip - 41*seam
      pigment[p]   = 147 + tone
      pigment[p+1] = 81 + tone*0.84 + 14*d
      pigment[p+2] = 64 + tone*0.78 + 18*d
      pigment[p+3] = 255
    }
  }

  const map = new T.DataTexture(new Uint8Array(pigment.buffer), n, n)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(2, 32 / 5.5)
  map.offset.set(1/12, 0)
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  map.colorSpace = T.SRGBColorSpace
  return new T.MeshBasicMaterial({
    map, lightMap: sunlight(), lightMapIntensity: 6 * Math.PI,
  })
}

// Project the static arcade along the same sun direction as the hall. The
// second UV set spans the entire room so the shadow pattern never tiles.
function sunlight() {
  const rng = noise(5402)
  const canvas = document.createElement('canvas')
  const scale = 56
  canvas.width = 11 * scale
  canvas.height = 32 * scale
  const g = canvas.getContext('2d')!
  g.scale(scale, scale)
  g.translate(5.5, 28)
  const shade = 'rgb(14,24,36)'
  g.fillStyle = shade
  g.fillRect(-5.5,-28,11,32)
  g.save()
  g.transform(1,0.6,0,1,0,4.42*0.6)
  for (let i=0;i<6;i++) {
    const z = -2.6 - i*4 - 3.43
    const path = g.createLinearGradient(-3.3,0,5,0)
    path.addColorStop(0,'#847d60')
    path.addColorStop(.42,'#6b634d')
    path.addColorStop(1,'#4c4034')
    g.fillStyle=path
    g.fillRect(-3.3,z,8.5,2.86)
  }
  g.restore()

  // Each olive spray has a core of shade and individually turned leaflets.
  for(let i=0; i<138; i++) {
    const x=10*rng()-5, z=-28*rng()
    const r=0.3+rng()*0.99
    const patch=g.createRadialGradient(x,z,0,x,z,r)
    patch.addColorStop(0,'rgba(12,18,23,.89)')
    patch.addColorStop(1,'rgba(12,18,23,0)')
    g.fillStyle=patch
    g.fillRect(x-r,z-r,r*2,r*2)
    g.fillStyle='rgba(15,22,29,0.56)'
    for(let j=0;j<80;j++) {
      const a=rng()*Math.PI*2, d=r*rng()
      g.beginPath()
      g.ellipse(x+Math.cos(a)*d,z+Math.sin(a)*d,.04+.10*rng(),.02+.03*rng(),a+rng()*2,0,Math.PI*2)
      g.fill()
    }
  }
  // Low branches cross the middle of each shaft of sunlight.
  const branch = noise(8319)
  g.fillStyle='rgba(15,24,34,.56)'
  for (let bay=0; bay<6; bay++) {
    for (let cluster=0; cluster<19; cluster++) {
      const x = branch()*6 - 3
      const z = -4.6 - 4*bay + .6*(x+4.42) + 2*(branch()-.5)
      for(let j=0;j<34;j++) {
        const a=branch()*Math.PI*2, d=branch()*.74
        g.beginPath()
        g.ellipse(x+Math.cos(a)*d,z+Math.sin(a)*d,.045+.11*branch(),.024+.02*branch(),a,0,Math.PI*2)
        g.fill()
      }
    }
  }
  // Glossy wear catches intermittent warm streaks of reflected light.
  for(let i=0;i<170;i++) {
    const x=9*rng()-4.5, z=-27*rng()
    const r=0.075+0.5*rng()
    const glint=g.createRadialGradient(x,z,0,x,z,r)
    glint.addColorStop(0,'rgba(205,226,255,.26)')
    glint.addColorStop(1,'rgba(205,226,255,0)')
    g.fillStyle=glint
    g.fillRect(x-r,z-r,r*2,r*2)
    g.fillStyle='rgba(255,247,224,.5)'
    for(let j=0;j<16;j++) {
      const a=rng()*Math.PI*2, d=r*rng()
      g.beginPath()
      g.ellipse(x+Math.cos(a)*d,z+Math.sin(a)*d,.008+.048*rng(),.007+.02*rng(),a,0,Math.PI*2)
      g.fill()
    }
  }
  // A post at the entrance projects its shadow onto the first band.
  g.strokeStyle='rgba(12,20,31,.66)'
  for (const y of [.19,.84,.95]) {
    const dx = y/.75
    g.lineWidth = y===.95 ? .095 : .032
    g.beginPath()
    g.moveTo(-1.59+dx,-3+dx*.6)
    g.lineTo(-1.59+dx,.45+dx*.6)
    g.stroke()
  }
  g.lineWidth=.084
  for (let i=0;i<4;i++) {
    const z = .45 - i*1.15
    g.beginPath()
    g.moveTo(-1.59,z)
    g.lineTo(-1.59+.95/.75,z+.95/.75*.6)
    g.stroke()
  }
  // The posts, cabinet and instrument cast short contact shadows. Bake once
  // in the same texture as the arcade so the floor needs only two triangles.
  function contact(x:number, z:number, inner:number, outer:number) {
    const ao = g.createRadialGradient(x,z,inner,x,z,outer)
    ao.addColorStop(0,'rgba(0,0,0,.89)')
    ao.addColorStop(0.32,'rgba(0,0,0,.39)')
    ao.addColorStop(1,'rgba(0,0,0,0)')
    g.fillStyle=ao
    g.fillRect(x-outer,z-outer,2*outer,2*outer)
  }
  for (let i=0; i<4; i++) contact(-1.59, .45 - i*1.15, .045, .34)
  for (let i=0; i<7; i++) contact(-4.42, -2.6 - i*4, .48, 1.41)
  contact(3.65, -26.6, .48, 1.41)
  contact(0, hall.tableZ, .46, 1.32)
  const cabinet = g.createLinearGradient(hall.shelfX-1.17,0,hall.shelfX,0)
  cabinet.addColorStop(0,'rgba(0,0,0,0)')
  cabinet.addColorStop(.65,'rgba(0,0,0,.25)')
  cabinet.addColorStop(1,'rgba(0,0,0,.87)')
  g.fillStyle=cabinet
  g.fillRect(hall.shelfX-1.17,-28,2,32)

  const map = new T.CanvasTexture(canvas)
  map.channel = 1
  return map
}

export function createFloor(scene: T.Scene): void {
  const slab = new T.PlaneGeometry(11, 32)
  slab.rotateX(-Math.PI / 2)
  slab.translate(0, 0, -12)
  slab.setAttribute('uv1', slab.getAttribute('uv'))
  const floor = new T.Mesh(slab, signinum())
  floor.name = 'Red signinum'
  scene.add(floor)

  // Bronze fillets share the room-space light map with the floor.
  const verts:number[] = [], uv:number[] = [], indices:number[] = []
  for (const side of [-1,1]) {
    for (const [pos,width] of [[1.85,.017],[1.89,.006]] as const) {
      const i = verts.length / 3
      for (const z of [-28,4]) {
        for (const dx of [-width/2,width/2]) {
          const x = pos*side + dx
          verts.push(x,.001,z)
          uv.push(x/11+.5,(4-z)/32)
        }
      }
      indices.push(i,i+2,i+1,i+1,i+2,i+3)
    }
  }
  const bands = new T.BufferGeometry()
  bands.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  bands.setAttribute('uv1',new T.Float32BufferAttribute(uv,2))
  bands.setIndex(indices)
  const inlay = new T.Mesh(bands, new T.MeshBasicMaterial({
    color: 0xc39554, lightMap: floor.material.lightMap, lightMapIntensity: 6*Math.PI,
  }))
  inlay.name = 'Bronze fillets'
  scene.add(inlay)
}
