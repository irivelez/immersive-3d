import * as T from 'three'
import { bakedSurface } from './baked-surfaces'
import { noise } from './room-materials'

// A repeating 5.5 m square of red, burnished signinum. A single texture holds
// the aggregates, long veins, pores and slight colour changes between slabs.
function proceduralSigninum() {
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
  slab.setAttribute('uv1', slab.getAttribute('uv'))
  const floor = new T.Mesh(slab, signinum())
  floor.name = 'Red signinum'
  scene.add(floor)

  // Bronze fillets share sun visibility and indirect lighting with the floor.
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
  const inlay = new T.Mesh(bands, new T.MeshLambertMaterial({
    color: 0xc39554,
  }))
  inlay.name = 'Bronze fillets'
  scene.add(inlay)
}
