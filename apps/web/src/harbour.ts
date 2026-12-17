import * as THREE from 'three'

// Independent of the gallery fog. A cool aerial perspective beyond the warm stone
// keeps the harbour legible from both the threshold and the central table.
const seaY = -2.35
const V = THREE.Vector3
const colour = (hex: number) => new THREE.Color(hex)
const grove = [[-3.3,-33.5],[.3,-35],[3.7,-33.9]] as const

function daylight(scene: THREE.Scene, random: () => number) {
  const data = new Uint8Array(256 * 256 * 4)
  for (let i = 0; i < data.length; i++) data[i] = random() * 256
  const grain = new THREE.DataTexture(data, 256, 256)
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping
  grain.magFilter = THREE.LinearFilter
  grain.minFilter = THREE.LinearMipmapLinearFilter
  grain.generateMipmaps = true
  grain.needsUpdate = true
  const time = { value: 0 }
  const uniforms = { t: time, grain: { value: grain } }
  const vertexShader = `
    varying vec3 positionWS;
    void main() {
      positionWS = (modelMatrix * vec4(position,1.)).xyz;
      gl_Position = projectionMatrix * viewMatrix * vec4(positionWS,1.);
    }`
  // The sky renders last, so covered pixels of the nave never shade the sky.
  const sky = new THREE.Mesh(new THREE.SphereGeometry(214, 32, 16),
    new THREE.ShaderMaterial({
      uniforms, vertexShader, side: THREE.BackSide, depthWrite: false,
      fragmentShader: `
        varying vec3 positionWS;
        uniform sampler2D grain;
        void main() {
          vec3 ray = normalize(positionWS - cameraPosition);
          float sun = max(0., dot(ray, normalize(vec3(-1.,.55,-.43))));
          float up = max(ray.y,0.);
          vec3 air = mix(vec3(.81,.91,1.), vec3(.22,.59,.95),smoothstep(0.,.29,up));
          air = mix(air,vec3(.07,.27,.61),smoothstep(.22,1.,up));
          vec2 p = ray.xz / (up+.03)*.032;
          p.y *= 1.7;
          float vapor = .52*texture2D(grain,p).r + .25*texture2D(grain,p*2.4).g
                      + .15*texture2D(grain,p*5.).b + .08*texture2D(grain,p*9.).a;
          air = mix(air, vec3(1.,.96,.86),smoothstep(.52,.85,vapor)*.67);
          air += vec3(1.,.83,.56) * (.28*pow(sun,8.) + 1.2*pow(sun,210.));
          gl_FragColor = vec4(air,1.);
          #include <colorspace_fragment>
        }`,
    }))
  sky.renderOrder = 99
  scene.add(sky)
  const water = new THREE.Mesh(new THREE.PlaneGeometry(344,344),
    new THREE.ShaderMaterial({
      vertexShader, uniforms,
      fragmentShader: `
        varying vec3 positionWS;
        uniform sampler2D grain;
        uniform float t;
        void main() {
          vec3 ray = positionWS-cameraPosition;
          float range = length(ray);
          vec2 p = positionWS.xz;
          float glint = max(0., dot(normalize(ray.xz),normalize(vec2(-1.,-.50))));
          vec2 flow = vec2(.003,-.0015)*t;
          vec2 swells = texture2D(grain, p * vec2(.0035,.0018)+flow*.33).rg;
          vec2 ripples = texture2D(grain, p * vec2(.038,.011) + flow + .017*swells).rg;
          vec2 chop = texture2D(grain, p * vec2(.073,.025) - flow*1.2).ba;
          vec3 sea = mix(vec3(.012,.40,.42),vec3(.018,.19,.48),smoothstep(6.,50.,range));
          sea *= .67 + swells.x*.49 + .35*ripples.y;
          float crest = .5*ripples.x+.36*chop.x+.14*swells.y;
          sea += smoothstep(.52,.8,crest)*vec3(.12,.25,.36);
          sea = mix(sea,vec3(.27,.47,.72),smoothstep(26.,140.,range));
          // Texture filtering averages the smallest waves at a distance.
          // The last band gives their glints a projected, almost fixed width.
          vec2 streak = vec2(atan(ray.x,ray.z)*1.8, 4.*ray.y/range);
          vec2 flashes = texture2D(grain,streak+flow).ra;
          float shine = smoothstep(.66,.84,crest)*(.3+1.1*pow(glint,12.));
          shine += smoothstep(.64,.86,dot(flashes,vec2(.46,.54))) *
                   (.28+.83*glint)*smoothstep(6.,20.,range);
          sea += vec3(1.,.92,.77)*(shine + .8*smoothstep(.78,.91,chop.y)*pow(glint,80.));
          gl_FragColor = vec4(sea,1.);
          #include <colorspace_fragment>
        }`,
    }))
  water.rotation.x = -Math.PI/2
  water.position.y = seaY
  water.renderOrder = 8
  scene.add(water)
  return (seconds: number) => { time.value = seconds }
}

// Bake direct light and haze into vertex colours, accumulating distant buildings
// and sails into one indexed mesh without a shadow pass or per-object updates.
function scenery(scene: THREE.Scene) {
  const coords: number[] = [], colours: number[] = [], indices: number[] = []
  const sun = new V(-1,.83,-.46).normalize()
  const skyHaze = colour(0x89b0e0)
  function add(g: THREE.BufferGeometry, color: number, x: number, y: number, z: number, yaw = 0) {
    g.rotateY(yaw).translate(x,y,z)
    const pos = g.getAttribute('position'), norm = g.getAttribute('normal')
    const start = coords.length/3
    const haze = THREE.MathUtils.smoothstep(Math.hypot(x,z+9), 13, 135) * .53
    const tint = colour(color)
    const n = new V()
    const rgb = new THREE.Color()
    const shading = g.getAttribute('shade')
    for (let i = 0; i < pos.count; i++) {
      coords.push(pos.getX(i),pos.getY(i),pos.getZ(i))
      n.fromBufferAttribute(norm,i)
      const lit = Math.max(n.dot(sun),0)
      // Reflected warm harbour light gives far facades subtle vertical relief.
      const bounce = haze * (.15 + .56 * n.z + .24 * n.y)
      const shade = THREE.MathUtils.clamp((pos.getY(i)-seaY)/6,0,1)
      const local = shading?.getX(i) ?? 1
      rgb.copy(tint).multiplyScalar((.43+.18*n.y+lit*1.2+bounce)*(.74+.26*shade)*local)
        .lerp(skyHaze,haze)
      colours.push(rgb.r,rgb.g,rgb.b)
    }
    if (g.index) {
      for (let i=0; i<g.index.count; i++) indices.push(start+g.index.getX(i))
    } else {
      for (let i=0; i<pos.count; i++) indices.push(start+i)
    }
    g.dispose()
  }
  function box(c: number, x: number,y: number,z: number,w: number,h: number,d: number,yaw=0) {
    add(new THREE.BoxGeometry(w,h,d),c,x,y,z,yaw)
  }
  function finish() {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position',new THREE.Float32BufferAttribute(coords,3))
    g.setAttribute('color',new THREE.Float32BufferAttribute(colours,3))
    g.setIndex(indices)
    scene.add(new THREE.Mesh(g,new THREE.MeshBasicMaterial({
      vertexColors:true, fog:false, side:THREE.DoubleSide, toneMapped:false,
    })))
  }
  return {box,add,finish}
}
type Batch = ReturnType<typeof scenery>

function coast({box,add}: Batch, random: () => number) {
  // A discontinuous arc of low harbour buildings, leaving a channel out to sea.
  for (let i=0; i<112; i++) {
    const a = (i-56)*.031
    if (a>.13 && a<.38) continue
    const r = 117 + 8 * Math.sin(8*a)
    const point = (depth:number) => [-Math.cos(a)*(r+depth), -Math.sin(a)*(r+depth)-9] as const
    const [x,z] = point(0)
    box(0x927660,x,seaY-.6,z,20,2.8,5.6,-a)
    for(let j = 0; j < 3; j++) {
      const [bx,bz] = point(j * 8)
      const h = .75+random()*3.85 + j*(1.5 + Math.cos(a*5.5))
      const limestone = random()>.24 ? 0xffe3bc : 0xecad7a
      box(limestone,bx,seaY+h/2,bz,6.3,h,5.5,-a)
      if(random()>.55) box(0xffe9cb,bx,seaY+h,bz,7,.34,5.8,-a)
      if(random()>.62) add(new THREE.ConeGeometry(.8,h*1.3,5),0x415746,bx+3,seaY+h*.78,bz)
      if(j===0 && h>2.5) {
        const [wx,wz]=point(-3.2)
        box(0x493123,wx,seaY+1.3,wz,.3,2.2,.94,-a)
        box(0xffd2a3,wx,seaY+2.52,wz,.9,.25,2.4,-a)
      }
    }
  }
  const x = -51, z = -104
  box(0xd2b997,x,seaY+.4,z,15,2,14)
  box(0xe6ceac,x,2.85,z,4.2,8,4.2,-.17)
  box(0xfff3d8,x,6.86,z,4.8,.67,4.8,-.17)
  add(new THREE.CylinderGeometry(1.24,1.65,4.5,8),0xffe7bb,x,9.4,z)
  add(new THREE.CylinderGeometry(1.64,1.4,.48,8),0xffebc9,x,11.65,z)
  add(new THREE.CylinderGeometry(.69,.82,2.1,12),0xf9e7c7,x,12.76,z)
  add(new THREE.CylinderGeometry(.92,.95,.6,12),0x6d5347,x,14,z)
  add(new THREE.ConeGeometry(1.15,1.36,10),0xc77746,x,14.9,z)
  for (let i=0; i<4; i++) box(0x61413a,x+.38,i*1.5,z+2.1,.43,.85,.28)
}

function sailboat({box,add}:Batch, x:number, z:number, s:number, yaw:number) {
  const point = (u:number,h:number,d=0) => new V(
    x+s*(u*Math.cos(yaw)+d*Math.sin(yaw)),seaY+h*s,z+s*(d*Math.cos(yaw)-u*Math.sin(yaw)))
  const mast = point(0,1.96)
  box(0x694029,mast.x,mast.y,mast.z,.045*s,4*s,.045*s,yaw)
  const hull = new THREE.CylinderGeometry(1,.68,.48,12).scale(1.82*s,s,.49*s)
  add(hull,0x78371b,x,seaY+.10*s,z,yaw)
  add(new THREE.CylinderGeometry(1,1,.065,12).scale(1.86*s,s,.5*s),0xffcc8a,x,seaY+.325*s,z,yaw)
  function sail(side:number, width:number, height:number, shade:number) {
    const g = new THREE.BufferGeometry()
    const points = [point(0,height)]
    const index: number[] = []
    for(let i=0;i<=7;i++){
      points.push(point(side*(.048+width*i/7),.57+.085*i/7,.25*Math.sin(i*Math.PI/7)))
      if(i) index.push(0,i+1,i)
    }
    g.setFromPoints(points).setIndex(index)
    g.computeVertexNormals()
    add(g,shade,0,0,0)
  }
  sail(1,1.48,3.85,0xfffcef)
  sail(-1,1.24,3.05,0xffdeb1)
}

function courtyard({box,add}:Batch, random:()=>number) {
  box(0xd6ad85,-1,-.23,-38,22,.45,20)
  // A low stone plinth and thin seams break up the bright courtyard paving.
  for(let i=-3;i<=3;i++) {
    for(let j=0;j<4;j++) {
      const stone = random()>.5 ? 0xe2b686 : 0xdeaf79
      const slab = new THREE.PlaneGeometry(1.52,1.48,7,7).rotateX(-Math.PI/2)
      const coords = slab.getAttribute('position')
      const shade = new Float32Array(coords.count)
      const x0 = i*1.55, z0 = -28.75-1.5*j
      for(let k=0;k<coords.count;k++){
        const x = x0+coords.getX(k), z = z0+coords.getZ(k)
        let light = .97
        for(const [ox,oz] of grove) {
          const ao = THREE.MathUtils.smoothstep(Math.hypot(x-ox,z-oz),1.4,2.2)
          const shadow = THREE.MathUtils.smoothstep(Math.hypot(x-ox-3.8,z-oz-1.5),1.6,2.8)
          light *= (.32+.68*ao) * THREE.MathUtils.lerp(.23+.49*random(),1,shadow)
        }
        shade[k] = light
      }
      slab.setAttribute('shade',new THREE.BufferAttribute(shade,1))
      add(slab,stone,x0,.004,z0)
    }
  }
  for (const [x,z] of grove) {
    add(new THREE.CylinderGeometry(1.54,1.5,.44,16),0xc88856,x,.21,z)
    add(new THREE.CylinderGeometry(1.61,1.59,.11,16),0xffe3bf,x,.46,z)
    add(new THREE.CylinderGeometry(1.47,1.48,.06,16),0x836e36,x,.51,z)
    for(let i=0;i<28;i++) {
      const a = i*2.4
      const color = random()>.5 ? 0x83a233 : 0xa0a33b
      const r = random()*1.1
      const shrub = new THREE.IcosahedronGeometry(.37+random()*.22)
      add(shrub,color,x+r*Math.cos(a),.48+random()*.33,z+r*Math.sin(a))
    }
  }
  for (const side of [-1,1]) {
    box(0xe1b784,7.9*side,5,-38,2.42,.37,20.2)
    box(0x8e4d23,7.9*side,4.65,-38,2.24,.26,20.1)
    for (let i=0;i<5;i++) {
      const z = -29.22-i*3.3
      box(0xa16c4b,7*side,2.34,z,.11,3.96,2.52)
      box(0xffd5a6,7*side,2.34,z,.17,3.6,2.24)
      add(new THREE.CylinderGeometry(.31,.39,4.57,12),0xffddae,6.71*side,2.31,z+1.6)
      box(0xffdcaa,6.71*side,4.45,z+1.6,.84,.26,.84)
    }
  }
  for(const x of [-8,8]) box(0xd7b898,x,2.5,-38,2,5,20)
  box(0x84593d,0,2.6,-47,18,5.2,.5)
  for(let i = -3; i<=3; i++){
    add(new THREE.CylinderGeometry(.35,.48,5,16),0xffddae,i*2.6,2.5,-43)
    box(0xffe7c2,i*2.6,4.8,-43,1,.45,1)
  }
  box(0xffe4bb,0,5.44,-43,18,.87,2)
  box(0xbf6945,0,5.89,-43,18,.14,2.06)
  box(0x8d552c,0,5.15,-43,18,.13,2.05)
  box(0xffdcaa,0,6.02,-43,18.2,.15,2.17)
}

export function createHarbour(scene: THREE.Scene) {
  let seed = 594
  const random = () => ((seed = Math.imul(seed,1664525)+1013904223 >>> 0)/4294967296)
  const ripple = daylight(scene,random)
  const batch = scenery(scene)
  coast(batch,random)
  sailboat(batch,-22.1,-43.5,.93,.37)
  sailboat(batch,-25,-13.7,1.07,.66)
  sailboat(batch,-42,-4,1.3,1.29)
  sailboat(batch,-49,27,1.25,1.8)
  sailboat(batch,-58,-67,1.62,1.15)
  courtyard(batch,random)
  batch.box(0xdcb184,-5.56,-1.47,-12.8,2.1,2.65,32.5)
  batch.box(0xffefce,-5.52,-.29,-12.8,2.5,.20,32.6)
  createGarden(scene)
  batch.finish()
  return (time:number, reduced:boolean) => {
    if(!reduced) ripple(time)
  }
}

/** Fixed, sunlit coastal planting. Two batches for wood and alpha-tested leaf sprays. */
function createGarden(scene: THREE.Scene): void {
  let seed = 19657
  const rand = () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296)
  const tau = 2 * Math.PI
  const tile = document.createElement('canvas')
  tile.width = tile.height = 512
  const ctx = tile.getContext('2d')!
  // A branching spray with pointed leaves. The base of each plane meets a twig.
  function shoot(x: number, y: number, direction: number, len: number, depth: number) {
    const dx = len * Math.sin(direction)
    const dy = -len * Math.cos(direction)
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + dx, y + dy)
    ctx.lineWidth = 1.25 + depth * 1.25
    ctx.strokeStyle = '#685132'
    ctx.stroke()
    for (let i = 0; i < 7; i++) {
      const side = (i % 2 ? 1 : -1)
      const a = direction + side * (0.35 + rand() * 0.86) * (1 - i * 0.06)
      const t = 0.18 + 0.129 * i
      const px = x + dx * t, py = y + dy * t
      if (depth && i > 1) {
        shoot(px, py, a, len * (0.38 + rand() * 0.28), depth - 1)
      } else {
        const h = 18 + rand() * 29, w = h * (0.17 + rand() * 0.19)
        const light = Math.round(32 + rand() * 31 + (280 - py) / 18)
        ctx.save()
        ctx.translate(px, py)
        ctx.rotate(a)
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.quadraticCurveTo(-w, -h * 0.6, 0, -h)
        ctx.quadraticCurveTo(w, -h * 0.55, 0, 0)
        ctx.fillStyle = 'hsl(' + (48 + rand() * 34) + ' 51% ' + light + '%)'
        ctx.fill()
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.quadraticCurveTo(w, -h * 0.55, 0, -h)
        ctx.fillStyle = 'rgba(57,59,14,0.36)'
        ctx.fill()
        ctx.restore()
      }
    }
  }
  for (let i = 0; i < 3; i++) shoot(256, 458, (i - 1) * 0.68, i === 1 ? 205 : 146, 2)
  const spray = new THREE.CanvasTexture(tile)
  spray.colorSpace = THREE.SRGBColorSpace
  spray.anisotropy = 2
  const wood = new THREE.CylinderGeometry(0.54, 1, 1, 7, 1, true)
  const stems: THREE.Matrix4[] = []
  const point = THREE.Vector3
  const up = new point(0, 1, 0)
  function branch(a: THREE.Vector3, b: THREE.Vector3, r: number) {
    const axis = b.clone().sub(a)
    const scale = new point(r, axis.length() + r * 0.5, r)
    stems.push(new THREE.Matrix4().compose(
      a.clone().lerp(b, 0.5),
      new THREE.Quaternion().setFromUnitVectors(up, axis.normalize()), scale))
  }
  const positions: number[] = [], uv: number[] = [], colors: number[] = [], indices: number[] = []
  function foliage(p: THREE.Vector3, width: number, rotation: number, tilt: number, bright: number) {
    const normal = new THREE.Euler(tilt, rotation, (rand() - 0.5) * 1.3, 'YXZ')
    const start = positions.length / 3
    for (let j = 0; j < 4; j++) {
      const x = j % 2, y = j < 2 ? 0 : 1
      const v = new point(x - 0.5, y - 0.1, 0).multiplyScalar(width).applyEuler(normal).add(p)
      positions.push(v.x, v.y, v.z)
      uv.push(x, y)
      const shine = bright * (y ? 1.52 : 0.32)
      colors.push(shine, shine * 0.86, shine * 0.55)
    }
    indices.push(start, start + 1, start + 2, start + 1, start + 3, start + 2)
  }
  function tree(x: number, y: number, z: number, crownBase: number, size: number) {
    const foot = new point(x, y - 0.1, z)
    const knot = new point(x + 0.17, crownBase - 0.65 * size, z - 0.11)
    const fork = new point(x - 0.07, crownBase, z + 0.05)
    branch(foot, knot, 0.16 * size)
    branch(knot, fork, 0.11 * size)
    const azimuth = rand() * tau
    for (let i = 0; i < 11; i++) {
      const angle = azimuth + 2.4 * i + rand() * 0.3
      const spread = (1.2 - i * 0.085) * size
      const rise = (0.24 + i * 0.13 + rand() * 0.32) * size
      const root = i < 4 ? knot.clone().lerp(fork, 0.18 + i * 0.2) : fork
      const limb = fork.clone().add(new point(Math.sin(angle) * spread, rise, Math.cos(angle) * spread))
      const joint = root.clone().lerp(limb, 0.61).add(new point(0.08, -size * 0.21, 0))
      branch(root, joint, 0.073 * size)
      branch(joint, limb, 0.048 * size)
      for (let j = 0; j < 5; j++) {
        const a = angle + (j - 2) * 0.78
        const tip = limb.clone().add(new point(0.49 * Math.sin(a), 0.45 * rand() - 0.14, 0.49 * Math.cos(a)).multiplyScalar(size))
        branch(limb, tip, 0.021 * size)
        const light = (0.28 + i * 0.105 + rand() * 0.55) * (x < -5 ? 0.63 : 1.02)
        for (let k = 0; k < 4; k++) {
          foliage(tip, size * (0.75 + rand() * 0.46), a + k * 1.49, rand() * 1.96 - 0.76, light)
        }
      }
    }
  }
  for (const z of [-1.7, -8.8, -21.5]) tree(-5.9, -2.5, z, 2.32 + rand() * 0.4, 1.15)
  tree(grove[1][0], 0, grove[1][1], 1.38, 1.88)
  tree(grove[0][0], 0, grove[0][1], 1.15, 1.23)
  tree(grove[2][0], 0, grove[2][1], 1.12, 1.04)
  const bark = new THREE.InstancedMesh(wood, new THREE.MeshLambertMaterial({ color: 0x634326 }), stems.length)
  stems.forEach((matrix, i) => bark.setMatrixAt(i, matrix))
  bark.name = 'Olive grove'
  scene.add(bark)
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geo.setIndex(indices)
  const leaves = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
    map: spray, side: THREE.DoubleSide, alphaTest: 0.33, vertexColors: true,
  }))
  leaves.name = 'Sunlit foliage'
  scene.add(leaves)
}
