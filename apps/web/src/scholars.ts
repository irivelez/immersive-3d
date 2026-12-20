import { layout, obscurance } from './occlusion-data'
import { illuminateFabric } from './actor-surface'
import * as T from 'three'
import {noise, painted} from './room-materials'
import { exchangeTime, stations, observer as observerPoint, observerAngle } from './layout'

type Point = [number, number, number]
type Pose = (t: number) => void
const up = new T.Vector3(0, 1, 0)
const complexions=new Set<number>()
const tau = 2 * Math.PI

// Tables and bodies share one opaque material. Each animated joint is its own
// batch, so tiny details like the rivets and the quill add no draw calls.
function group(parent: T.Group | T.Scene, x=0, y=0, z=0) {
  const node = new T.Group()
  node.position.set(x,y,z)
  parent.add(node)
  return node
}

function solid(parent: T.Group, geo: T.BufferGeometry, color:number, x=0, y=0, z=0) {
  const mesh = new T.Mesh(geo, paint)
  mesh.userData.pigment = new T.Color(color)
  mesh.userData.skin=complexions.has(color)
  mesh.position.set(x,y,z)
  parent.add(mesh)
  return mesh
}

// One atlas for the grain, exposed roll and plain pigments. Tiny uneven pen
// strokes give the sheet scale without inventing a text or transcription.
function writingAtlas() {
  const random=noise(470)
  return painted(512,512,p=>{
    p.fillStyle='#fff'
    p.fillRect(0,0,512,512)
    p.fillStyle='#f8efde'
    p.fillRect(0,0,512,286)
    for(let i=0;i<730;i++){
      const crossed=i%4===0
      p.fillStyle=i%3?'rgba(128,74,38,.06)':'rgba(255,255,235,.31)'
      p.fillRect(random()*512,random()*286,crossed?.6:random()*150,crossed?random()*103:.8)
    }
    const shade=p.createLinearGradient(0,0,512,0)
    shade.addColorStop(0,'rgba(111,66,25,.67)')
    shade.addColorStop(.082,'rgba(198,115,56,.005)')
    shade.addColorStop(.917,'rgba(188,94,52,.008)')
    shade.addColorStop(1,'rgba(110,62,30,.79)')
    p.fillStyle=shade
    p.fillRect(0,0,512,286)
    for(let c=0;c<2;c++) {
      for(let row=0;row<(c?18:12);row++){
        const y=247-row*11.9+random()*.9
        let x=232*(c+1)-random()*4
        const end=x-(row===11&&!c?68:167+random()*32)
        if(row===0){
          p.fillStyle='#9b301b'
          p.fillRect(x-58,y-8,56,1)
          p.fillRect(x-58,y-6,38,1)
        }
        while(x>end) {
          p.strokeStyle=row===0&&x>232*(c+1)-55?'#922813':random()>.08?'#43240e':'#804328'
          p.lineWidth=1+random()*.75
          p.beginPath()
          p.moveTo(x,y+random()*2)
          const w=2+random()*4
          p.lineTo(x-w*.32,y-3-random()*3)
          p.lineTo(x-w,y-random()*2)
          if(random()>.44)p.lineTo(x-w-.6,y-3)
          p.stroke()
          x-=w+.68+random()*1.3+(random()>.84?3:0)
        }
      }
    }
    p.fillStyle='#ece4d7'
    p.fillRect(0,307,512,156)
    for(let i=0;i<860;i++){
      const x=random()*512,y=307+156*random()
      p.strokeStyle=i%3?'rgba(105,50,16,.10)':'rgba(255,244,211,.22)'
      p.lineWidth=random()*1.2+.23
      p.beginPath()
      p.moveTo(x,y)
      p.bezierCurveTo(x+44,y+1,x+73,y-2,x+103+random()*174,y-.6)
      p.stroke()
    }
    // Scriptorium. Thin cross fibres over the dark marks, no simulated tears.
    const fibreMark=noise(6826)
    for(let j=0;j<1290;j++){
      const v=j%5===0
      p.fillStyle=j%3?'rgba(123,75,21,.095)':'rgba(255,248,212,.20)'
      p.fillRect(512*fibreMark(),285*fibreMark(),v?.55:fibreMark()*92,v?43*fibreMark():.76)
    }
    // Knots, worn edges and plane marks stay registered to the planks.
    p.save()
    p.beginPath()
    p.rect(0,307,512,156)
    p.clip()
    for(const [x,y] of [[80,329],[305,395],[441,359],[255,436]] as const){
      for(let i=0;i<45;i++){
        const b=fibreMark()-.5,w=fibreMark()*60,d=(4+13*fibreMark())*b
        p.strokeStyle=i%3?'rgba(67,34,8,.14)':'rgba(255,237,161,.27)'
        p.lineWidth=.45+fibreMark()
        p.beginPath()
        p.moveTo(x-32-w,y+d)
        p.bezierCurveTo(x-5,y+d,x-7,y+d*1.8,x+5,y+d*1.8)
        p.bezierCurveTo(x+20,y+d*1.8,x+14,y+d,x+58+w,y+d)
        p.stroke()
      }
    }
    for(let i=0;i<580;i++){
      const x=512*fibreMark(),y=i<200?449+4*fibreMark():311+139*fibreMark()
      p.strokeStyle=i%3?'rgba(64,27,8,.18)':'rgba(255,238,195,.54)'
      p.lineWidth=.45+fibreMark()
      p.beginPath()
      p.moveTo(x,y)
      p.lineTo(x+fibreMark()*32,y+fibreMark()*(i%5?1.2:7))
      p.stroke()
    }
    p.restore()
    // Narrow strip unused by the writing sheet. Papyrus spiral, clean fibres,
    // then a half repeat of the painted grape scroll (CEAlex, Cricket Ground).
    p.fillStyle='#f5e3bd'
    p.fillRect(0,286,512,20)
    for(let i=0;i<340;i++){
      p.fillStyle=i%2?'rgba(255,255,220,.36)':'rgba(119,69,19,.19)'
      p.fillRect(23+fibreMark()*202,286+fibreMark()*20,fibreMark()*32,.8)
    }
    p.strokeStyle='#956035'
    p.lineWidth=1
    p.beginPath()
    for(let i=0;i<90;i++){
      const a=i*.29,r=1+.105*i
      p.lineTo(11+r*Math.cos(a),296+r*Math.sin(a))
    }
    p.stroke()
    p.fillStyle='#442918'
    p.fillRect(9,294,4,4)
    p.fillStyle='#f5dbb6'
    p.fillRect(260,286,252,20)
    p.lineWidth=.86
    p.strokeStyle='#84442b'
    p.beginPath()
    for(let i=0;i<252;i++)p.lineTo(260+i,294+3*Math.sin(i*.16))
    p.stroke()
    for(let i=270;i<512;i+=39){
      p.fillStyle='#ae6540'
      p.beginPath()
      p.ellipse(i,293,4,3,-.56,0,tau)
      p.fill()
      p.fillStyle='#68342a'
      for(let j=0;j<6;j++){
        p.beginPath()
        p.arc(i+18+[0,3,6,1.5,4.5,3][j]!,295+Math.floor((j+1)/3)*2.5,1.29,0,tau)
        p.fill()
      }
    }
    // End scriptorium.

    // Two small islands in the unused lower margin. Pigment streaks follow
    // the locks. The iris can shift behind an almond-shaped opening.
    p.lineWidth=1.15
    for(let x=2;x<199;x++){
      p.strokeStyle='rgba(34,16,8,'+(random()>.72?.76:random()*.21)+')'
      p.beginPath()
      p.moveTo(x,468)
      p.bezierCurveTo(x+5,476,x-4,498,x+1,511)
      p.stroke()
    }
    p.fillStyle='#dac5ab'
    p.fillRect(350,466,100,46)
    for(const [x,y,r,c] of [[400,492,11,'#2d1812'],[400,493,8,'#63311c'],
      [400,492,6,'#130c0b'],[396,489,2.3,'#f9eede']] as const) {
      p.fillStyle=c
      p.beginPath()
      p.arc(x,y,r,0,tau)
      p.fill()
    }
    // Tiny broken arcs across the hair atlas. Curled fibres have light
    // ends and deep roots rather than the parallel lines of combed hair.
    const lock=noise(15)
    p.fillStyle='#c6c1bc'
    p.fillRect(1,467,142,45)
    p.lineWidth=.92
    for(let i=0;i<1740;i++){
      p.strokeStyle=lock()<.55?'rgba(18,11,8,.55)':'rgba(255,252,246,.73)'
      const a=lock()*tau
      p.beginPath()
      p.arc(5+lock()*134,471+lock()*37,.56+lock()*2.4,a,a+1.56+2*lock())
      p.stroke()
    }
    for(const y of [348,385,421]){
      p.fillStyle='rgba(69,37,21,.44)'
      p.fillRect(0,y,512,.8)
      p.fillStyle='rgba(255,244,209,.36)'
      p.fillRect(0,y+1,512,.7)
    }
    // Narrow islands of skin and woven flax. Leave the white swatch
    // at (256,492) free, including room for the smaller mip levels.
    const speck=noise(913)
    for(let i=0;i<460;i++){
      p.fillStyle=speck()<.38?'rgba(136,41,25,.03)':'rgba(50,24,22,.032)'
      p.fillRect(205+speck()*37,470+speck()*40,.7+speck()*1.2,1.2)
    }
    const grain=p.createImageData(70,42)
    for(let i=0;i<2940;i++){
      const thread=(i%2)*18+(Math.floor(i/70)%2)*16
      const a=256-Math.pow(speck(),4)*26-thread*.51
      grain.data.set([a+4,a+2,a,255],4*i)
    }
    p.putImageData(grain,272,470)
  })
}

const paint = new T.MeshStandardMaterial({vertexColors:true, roughness:.84, side:T.DoubleSide})
// Gentle cool fill on the backlit side, using the same sky opening and
// reflected floor contribution as the rest of the room.
illuminateFabric(paint, 'scholar')
const ovoid = new T.SphereGeometry(1, 8, 6)
const detail = new T.SphereGeometry(1,6,4)
// Give the leather a rounded toe in plan while keeping the sides shallow.
const sole = new T.SphereGeometry(1,16,4)
const cube = new T.BoxGeometry()
function ball(parent:T.Group, color:number, x:number, y:number, z:number, rx:number, ry:number, rz:number) {
  const mesh = solid(parent,rz>=.11?sole:Math.max(rx,ry,rz)<.031?detail:ovoid,color,x,y,z)
  mesh.scale.set(rx,ry,rz)
  return mesh
}
function box(parent:T.Group, color:number, x:number, y:number, z:number, sx:number, sy:number, sz:number) {
  const mesh = solid(parent,cube,color,x,y,z)
  mesh.scale.set(sx,sy,sz)
  return mesh
}
// Rods only differ by their taper and circular profile. Reuse the unit
// meshes while assembling each rigid batch.
const tapers=new Map<number,T.CylinderGeometry>()
function rod(parent:T.Group,color:number,a:Point,b:Point,radius:number,tip=radius) {
  const start = new T.Vector3(...a)
  const d = new T.Vector3(...b).sub(start)
  const sides=radius<.016?5:radius>=.028&&radius<=.029?14:radius<.036?8:10
  const key=10*sides+tip/radius
  let shape=tapers.get(key)
  if(!shape){
    shape=new T.CylinderGeometry(tip/radius,1,1,sides)
    tapers.set(key,shape)
  }
  const mesh = solid(parent,shape,color)
  mesh.scale.set(radius,d.length(),radius)
  mesh.position.copy(start).addScaledVector(d,.5)
  mesh.quaternion.setFromUnitVectors(up,d.normalize())
  return mesh
}

// The gradient is generated in memory. Soft contact stays on the local
// surface, independent of whether architectural shadow maps are active.
function occlusion() {
  const n=64, pixels=new Uint8Array(n*n*4)
  for(let i=0;i<n*n;i++) {
    const r=Math.hypot((i%n+.5)/n-.5,(Math.floor(i/n)+.5)/n-.5)
    pixels.set([255,255,255,Math.round(174*Math.max(0,1-r*2)**1.4)],i*4)
  }
  const map = new T.DataTexture(pixels,n,n)
  map.magFilter=T.LinearFilter
  map.needsUpdate=true
  return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,color:0x1a0e06})
}
const shadePaint=occlusion()
function shade(parent:T.Group,x:number,y:number,z:number,w:number,d:number) {
  const footprint=new T.Mesh(new T.PlaneGeometry(w,d),shadePaint)
  footprint.rotation.x=-Math.PI/2
  footprint.position.set(x,y+.001,z)
  parent.add(footprint)
  return footprint
}

function batch(root:T.Group, stationary=false, animated=false) {
  root.updateWorldMatrix(true,true)
  const inverse=root.matrixWorld.clone().invert()
  const meshes:T.Mesh[]=[]
  root.traverse(child=>{ if(child instanceof T.Mesh && !child.userData.isBatch) meshes.push(child) })
  let body:T.BufferGeometry|undefined
  for(const material of [paint,shadePaint]) {
    // Allocate the final attributes once. Keep traversal order so the
    // animated face still starts at the front of the position and UV buffers.
    let count=0,elements=0
    for(const mesh of meshes)if(mesh.material===material) {
      const g=mesh.geometry,n=g.getAttribute('position').count
      count+=n
      elements+=g.index?.count??n
    }
    if(!count)continue
    const position=new T.Float32BufferAttribute(3*count,3)
    const uv=new T.Float32BufferAttribute(2*count,2)
    const shaded=material===paint?3*count:0
    const normal=new T.Float32BufferAttribute(shaded,3)
    const color=new T.Float32BufferAttribute(shaded,3)
    const indices=count>65535?new T.Uint32BufferAttribute(elements,1):new T.Uint16BufferAttribute(elements,1)
    let offset=0,cursor=0
    const p=new T.Vector3()
    const transform=new T.Matrix4(),rotate=new T.Matrix3()
    for (const mesh of meshes) {
      if(mesh.material!==material) continue
      const geo=mesh.geometry
      transform.multiplyMatrices(inverse,mesh.matrixWorld)
      rotate.getNormalMatrix(transform)
      const coords=geo.getAttribute('position'), normals=geo.getAttribute('normal')
      const c=geo.attributes.color,tex=geo.attributes.uv
      const tint=mesh.userData.pigment as T.Color | undefined
      for(let i=0;i<coords.count;i++) {
        const j=offset+i
        p.fromBufferAttribute(coords,i).applyMatrix4(transform)
        position.setXYZ(j,p.x,p.y,p.z)
        if(tint) {
          p.fromBufferAttribute(normals,i).applyNormalMatrix(rotate)
          normal.setXYZ(j,p.x,p.y,p.z)
          const light=(.871+.129*p.y)*(geo.attributes.ao?.getX(i)??1)
          if(mesh.userData.paper&&tex&&normals.getY(i)>.8){
            uv.setXY(j,.012+.976*tex.getX(i),.453+.533*tex.getY(i))
          }else if(mesh.userData.wood&&tex){
            const vertical=mesh.scale.y>mesh.scale.x
            const a=vertical?tex.getY(i):tex.getX(i)
            const b=vertical?tex.getX(i):tex.getY(i)
            uv.setXY(j,.006+.988*a,.117+(normals.getY(i)>.8?.27:.04)*b)
          }else if(c&&tex)uv.setXY(j,tex.getX(i),tex.getY(i))
          else if(mesh.userData.skin){
            // Position on the original part keeps freckles fixed to the skin.
            const u=coords.getX(i),v=coords.getY(i),w=coords.getZ(i)
            uv.setXY(j,(224+15*Math.sin(49*u+32*w))/512,(21+17*Math.sin(38*v-29*w))/512)
          }else uv.setXY(j,.5,.039)
          color.setXYZ(j,(c?.getX(i)??tint.r)*light,(c?.getY(i)??tint.g)*light,(c?.getZ(i)??tint.b)*light)
        } else {
          const tex=geo.getAttribute('uv')
          uv.setXY(j,tex.getX(i),tex.getY(i))
        }
      }
      mesh.userData.follow?.(position,offset,normal)
      if (geo.index) {
        const ids=geo.index.array
        for(let i=0;i<ids.length;i++)indices.array[cursor++]=offset+ids[i]!
      } else for(let i=0;i<coords.count;i++)indices.array[cursor++]=offset+i
      offset+=coords.count
    }
    const output=new T.BufferGeometry()
    output.setAttribute('position',position)
    output.setAttribute('uv',uv)
    if(shaded) {
      output.setAttribute('normal',normal)
      output.setAttribute('color',color)
    }
    output.setIndex(indices)
    if(material===paint)body=output
    const merged=new T.Mesh(output,material)
    merged.userData.isBatch=true
    if(animated){
      merged.name='Scholar • gesture'
      merged.userData.animated=true
    }
    merged.castShadow=stationary && material===paint
    merged.receiveShadow=material===paint
    root.add(merged)
  }
  // The pose nodes still carry their rigid batches. Drop empty modelling
  // pivots so the scene update and pointer ray skip them during the visit.
  for(const mesh of meshes){
    let node=mesh.parent
    mesh.removeFromParent()
    while(node && node!==root && !node.children.length){
      const parent:T.Object3D|null=node.parent
      node.removeFromParent()
      node=parent
    }
  }
  return body
}
// Sculpt in millimetres, relative to the original neck joint. Keep the tiny
// moving features first, so their updates never stream the whole head.
function face(parent:T.Group,poses:Pose[],person:Scholar,phase:number,act:Act|'observer',cue?:Beat) {
  const {skin,hair,beard,bun}=person
  const {cos,sin,abs,PI,exp,max}=Math
  const bell=(x:number)=>exp(-x*x)
  const age=person.elder, speaking=act==='speaker', down=act==='scribe'
  const shade=(hex:number,k:number)=>new T.Color(hex).multiplyScalar(k).getHex()
  const geo=new T.BufferGeometry()
  solid(parent,geo,0xffffff)
  const xyz:number[]=[],uv:number[]=[],color:number[]=[],idx:number[]=[],drops:number[]=[]
  const distant:number[]=[]
  function patch(hex:number,n:number,height:number,vertex:(t:number,i:number)=>(number|undefined)[],wrap=false) {
    const p=new T.Color(hex),count=wrap?n:n+1
    // A second set of indices reuses the same moving vertices, sampled
    // normals and baked occlusion. At the far end of the aisle, trace the
    // hair coat without drawing individual flyaways or every facial ring.
    if(n>2) {
      const start=xyz.length/3, step=height>5?2:1
      for(let i=0;i<height;i+=step)for(let j=0;j<n;j+=2) {
        const a=start+i*count+j
        const b=wrap&&j+2>=n?start+i*count:a+Math.min(2,n-j)
        const next=count*Math.min(step,height-i)
        distant.push(a,b,a+next,b,b+next,a+next)
      }
    }
    for(let i=0;i<=height;i++)for(let j=0;j<count;j++){
      const [x=0,y=0,z=0,k=1,u=256,v=20,drop,warmth=0]=vertex(j/n,i)
      const a=xyz.length/3-count
      xyz.push(.001*x,.001*y,.001*z)
      uv.push(u/512,v/512)
      color.push(p.r*k*(1+warmth),p.g*k*(1-warmth),p.b*k)
      if(drop!==undefined)drops.push(.001*drop)
      if(i){
        const b=j===n-1&&wrap?a+1-n:a+1
        if(wrap||j<n)idx.push(a,b,a+count,b,b+count,a+count)
      }
    }
  }

  // Facial landmarks measured from the pupil line. Resolve the front of the
  // head more densely than the cranium, sharing the surface with the lids,
  // the folds and the roots of the beard so they track the changing profile.
  const lead=!!cue, random=noise((phase*1307+177)|0)
  const {min}=Math
  const clamp=(v:number)=>min(1,max(0,v))
  const jaw=(beard?2:-3)+3*sin(phase), bridge=beard?1:.85
  const sunburn=new T.Color(skin).lerp(new T.Color(0xd8a186),age?.35:.085)
  const flesh=sunburn.getHex()
  const oval=(x:number)=>x*x*.0063+x**4*.00000118
  const nose=(r:number,y:number)=>{
    const wing=bell((r-11)/5.6)*bell((y+37)/5.4)
    const tip=bell(r/(10.8+sin(phase)))*bell((y+35.5)/7.4)
    const naris=bell((r-8)/3.2)*bell((y+41)/2.3)
    const bone=bell(r/(8.6+1.1*cos(phase)))*bell((y+25)/19)
    return bridge*((age?17:14)*bone+10*tip+11*wing-4*naris-4.5*bell((r-16)/3)*bell((y+39)/5))
  }
  function planes(r:number,y:number){
    const orbit=bell((r-31)/17)*bell((y+2)/9)
    const cheek=bell((r-39)/19)*bell((y+24)/15)
    const arch=bell((r-25)/21)*bell((y-11)/7)
    const lip=bell((r-4)/2.9)*bell((y+52)/7)
    const fold=bell((r-16+.47*(y+40))/3.5)*bell((y+49)/14)
    const hollow=bell((r-48)/11)*bell((y+51)/23)
    const pouch=bell((r-31)/14)*bell((y+12)/4)
    return 4.7*cheek+4.1*arch-7.8*orbit+1.7*lip-(age?3.1:1.6)*fold-4*hollow+(age?2.3:.7)*pouch+nose(r,y)
  }
  const front=(x:number,y:number)=>89-oval(x)+planes(abs(x),y)
  const lids=age?6.4:down?5.4:bun?7:6.5
  let gaze=0
  for(const [index,part] of [0xffffff,0x311917,flesh,flesh].entries())for(const side of [-1,1]){
    const lid=index===2, iris=index===0, lash=index===1
    patch(part,12,index>1?3:1,(t,i)=>{
      const dx=(t-.5)*29, u=dx*side
      const x=side*31+dx, arch=1-(dx/14.5)**2
      const offset=iris?i*lids:lash?lids+i*1.4:lid?[-6,-2,-1,0][i]!:lids+[1.4,4.2,5.7,10][i]!
      const y=.068*u+(offset-3)*arch
      const weight=lid?i/3:index===3?1-i/3:1
      const height=front(x,y-3)
      const z=height+(1.5+6.7*weight-1.9*(y/7)**2)*arch-.8
      const k=iris?(.33+.47*arch)*(i?.62:1):lash?.52:lid?[.86,1.16,.71,.48][i]!:[.41,.88,.36,.8][i]!
      return [x,y-3,z,k,iris?400+2*dx+side*.9:225,iris?(age?17.7:cue?20:23)+2*y:20,
        (iris?i*lids-1.1:lid?-1.1:lids-1.1)*arch*weight]
    })
    if(iris)gaze=drops.length
  }
  const eyes=drops.length
  const lip=sunburn.clone().lerp(new T.Color(0xa94d44),.58).getHex()
  patch(lip,14,6,(t,i)=>{
    const x=47*t-23.5, arc=1-(x/23.5)**2
    const y=-62+(speaking?1.8:0)*(1-arc)+([-7,-4,-1.2,-.4,.6,3,5.5+1.55*sin(abs(x)*.36)][i]!)*arc
    return [x,y,front(x,y)+[.9,5.7,5.1,4.2,4.3,5.2,.25][i]!*arc,
      [.76,1.14,.81,.049,.066,.64,1][i]!,225,20,i<4?arc:0]
  })

  const rows:Point[]=[
    [-106,1,67],[-102,28,80],[-95,43,86],[-85,53,88],[-74,57,86],[-69,59,88],[-62,61,89],
    [-54,63,89],[-49,64,89],[-45,65,89],[-42,66,89],[-40,66,89],[-37,67,89],[-34,68,89],
    [-31,69,89],[-26,70,89],[-20,71,89],[-16,72,89],[-12,73,89],[-9,73,89],[-6,73,89],
    [-2,73,89],[3,73,89],[7,73,89],[12,73,89],[18,74,89],[27,75,90],[39,75,89],
    [52,71,86],[67,65,78],[80,56,65],[95,41,44],[103,28,32],[109,0,0]
  ]
  const faceWidth=(y:number,w:number)=>w+jaw*bell((y+75)/26)
  patch(flesh,lead?48:30,rows.length-1,(t,i)=>{
    const [y,w,f]=rows[i]!
    const a=t*tau-.69*sin(t*tau),c=cos(a)
    const x=faceWidth(y,w)*sin(a),r=abs(x)
    const back=max(-55,102-abs(y-18)**2*.0103)
    const z=f-(1-c)*(f+back)*.5
    if(c<0)return [x,y,z,.74]
    const socket=bell((r-31)/19)*bell((y+1)/11)
    const cheek=bell((r-39)/15)*bell((y+24)/13)
    const tip=bell((y+33)/8.3)*bell(x/10.5)
    const groove=bell((r-16+.47*(y+40))/3.2)*bell((y+49)/14)
    const pocket=bell((r-30)/14)*bell((y+16)/4)
    const brown=bell((r-26)/20)*bell((y-11)/6)
    const temple=bell((r-61)/13)*bell(y/18)
    const relief=planes(r,y)+.49*sin(r*.37+y*.23)*cos(y*.54)
    const k=1.07-.58*socket+.19*cheek+.21*tip-.72*bell((y+43)/4)*bell(x/16)
      -.35*groove-.29*bell((y+69)/4)*bell(x/17)-.34*(1-c)-.36*bell((y+105)/13)
      -.32*bell((y-73)/32)-(age?.41:.18)*pocket+.045*brown-.21*temple+.087*(random()-.5)
    return [x,y,z+30*c*(1-c)+relief*clamp(c*4),
      max(.14,k),225+15*sin(x*.072),21+14*sin(y*.133),undefined,.092*cheek+.061*tip+.041*socket-.045]
  },true)

  for(const side of [-1,1]){
    // Wet tear line, brow hairs, nostril, and the creases beneath the eye.
    patch(0x421e17,9,2,(t,i)=>{
      const x=side*(3.6+t*9.4), y=-41.9+2.7*t+(i-1)*1.73*sin(t*PI)
      return [x,y,front(x,y)+1.7*sin(t*PI),[.9,.45,.59][i]!]
    })
    const brow=shade(hair,age?.69:2.1)
    patch(brow,16,4,(t,i)=>{
      const a=side*(t-.5)+.5,x=side*(10+44*a),arc=sin(a*PI)
      const y=9.1+(4.5+cos(phase))*arc-2.7*a+1.45*side*sin(phase)+(speaking?1.5:0)+.6*side
      const b=y+(i-2)*(bun?1.38:1.92)*arc**.5+(random()-.5)*1.3
      return [x,b,front(x,b)+(.5+2.1*sin(i*PI/4))*arc,.56+.25*i+.3*random(),6+t*126,5+8*i]
    })
    if(age)for(let j=0;j<3;j++){
      patch(flesh,12,2,(t,i)=>{
        const x=side*(17+t*32), y=(10+side*.41+j*3)*(-1)+5*t*t-3*sin(t*PI)+i
        return [x,y,front(x,y)+.84*sin(t*PI),[.64,.83,1.07][i]!,225,20]
      })
    }
    // Outer helix folds forward around a recessed concha and ear lobe.
    patch(flesh,16,7,(t,i)=>{
      const a=side*t*tau,d=[.03,.77,1,.98,.83,.74,.52,.015][i]!
      const y=-12+(age?30:27)*d*cos(a),lobe=bell((cos(a)+1)/.32),canal=bell((sin(a)-.61)/.41)
      return [side*([67,74,80,82,82,77,80,76][i]!+2.6*cos(a)+1.9*lobe+i*.27*canal),y,(14.8+2.6*cos(a)+1.8*cos(3*a))*d*sin(a)-.27*y+2.2*cos(a)+1,
        [.57,.79,.95,1.09,1.06,.48,.91,.25][i]!*(1-.38*canal*bell((i-6)/2))+.19*lobe,225,20,undefined,.065]
    },true)
    if(bun)solid(parent,new T.TorusGeometry(.009,.0017,3,8),gold,side*.08,-.044,.008)
  }

  if(age){
    // Uneven transverse folds break either side of the glabella. Their
    // relief tapers into the forehead, avoiding a drawn straight line.
    for(let i=0;i<4;i++) {
      const width=40-2*i
      patch(flesh,24,2,(t,j)=>{
        const x=(t*2-1)*width, arc=sin(t*PI)
        const y=23+i*5.2+2.4*(1-arc)+.31*sin(x*.42+i*.61)+.59*sin(x*.21+i*1.8)+(j-1)*1.1
        const c=Math.sqrt(1-(x/(74+clamp((y-18)/9)))**2)
        const f=89+clamp((y-18)/9)-clamp((y-27)/12)-3*clamp((y-39)/13)
        const z=f-(1-c)*(f+102-(y-18)**2*.0103)*.5+30*c*(1-c)+planes(abs(x),y)
        const depth=arc*(.73+.17*cos(x*.42+i))*(j===1?.68:.22)
        return [x,y,z+depth,1+[-.11,-.19,.06][j]!*arc,225,20]
      })
    }
  }

  // A dense inner coat carries shape and shade even at a distance. Stagger
  // short locks and tapered flyaways across it in the actual direction of
  // growth. Only the metal comb and the linen band keep a regular contour.
  const close=!bun&&!beard,bound=person.fillet
  const knot=.021+.037*sin(phase)
  const youth=lead&&act==='listener'
  const dark=youth?0x735341:age?0xe0d6c6:shade(hair,phase>10?1.7:close?4.05:4.95)
  function fibres(hue:number,bearded:boolean,count:number,field:(a:number,t:number,h:number)=>Point){
    const limit=bearded?1.53:PI
    const slices=lead?48:32
    patch(hue,slices,12,(u,i)=>{
      const a=(2*u-1)*limit,t=i/12
      const curl=sin(15*a+4*t+phase)+.61*cos(27*a-14*t)+.43*sin(45*a+7*t)
      const h=i===0?(youth&&!bearded?-19:-12):i===1?-1:curl*(youth?1.55:.96)
      // At the thinner margins a little of the warm cheek shows through.
      if(youth){
        const pale=bearded?bell((t-.104)/.15)*bell((abs(a)-.86)/.54):0
        const k=.86+.13*curl+.28*random()+.14*sin(9*a+6*t)
        return [...field(a,t,h),k*(i===0?.51:i===1?.68:1)+pale*.59,6+130*abs(1-(u*(bearded?4:8))%2),6+32*abs(1-(i/3)%2),undefined,pale*.14]
      }
      return [...field(a,t,h),(.86+.096*curl+.31*random())*(i===0?.26:i===1?.48:i===2?.77:1),6+130*abs(1-(u*(bearded?4:8))%2),6+32*abs(1-(i/3)%2)]
    },!bearded)
    for(let j=0;j<count;j++){
      const a=(2*random()-1)*limit
      const thin=j>count*.33
      const start=j%3?random()*(thin?.86:.81)-.024:random()*.15-.078
      const span=(.12+.17*random())*(age?.84:1),width=thin?.005+.01*random():.018+.036*random()
      const sway=random()*tau, gain=(.62+random()*(age?1.2:.92))*(thin?1.46:1)
      const height=(thin?5:3)+4*random(),offset=random()*114
      patch(hue,thin?1:2,6,(u,i)=>{
        const v=i/6,r=2*u-1,arc=sin(PI*v)
        const t=min(.985,start+v*span)
        const turn=(bearded?.041:.035)*sin(sway+(age?7:4)*v)
        const b=a+turn+width*r*arc*(youth?(bearded?1.26:1.76):1)
        const elevation=-3+height*arc-(thin?0:2*r*r)-6*clamp(1-abs(t)*14)-(youth&&!bearded?2:0)*(1-arc)
        return [...field(b,t,elevation+(youth?(bearded?1:3.4)*arc:0)),gain*(.6+.4*arc)*(1+.19*sin(sway+v*7)),7+offset+u*11,5+32*v]
      })
    }
  }
  if(beard){
    const length=age?11:down?7:3
    // Sweep from the hollow under the mouth to the jaw. Sideburns grow
    // down the cheek, narrowing as they turn under the chin.
    fibres(youth?0x7b5641:dark,true,lead?(age?111:48):19,(a,t,h)=>{
      const r=abs(a), c=cos(a), w=sin(a), p=clamp(t)
      let edge=-77+38*r+8*bell((r-.81)/.37)+36*bell((r-1.31)/.24)+2*sin(20*r+phase)
      if(youth)edge+=1.5*sin(a*17+1.1)+2.5*sin(a*9)-13*bell((r-.83)/.28)+4.5*bell((r-.31)/.15)
      const path=clamp(p/.83), wrap=clamp((p-.75)/.25)
      const end=-104-length+22*(1-c)+16*bell((r-1.58)/.39)
      const y=edge+(end-edge)*path+24*wrap*wrap
      let thickness=1.9+4*sin(PI*p)+h+2.4*bell((r-1.28)/.16)*bell(p/.28)
      if(youth)thickness+=1.46*sin(12*a+6*t)+1.8*bell(r/.38)-2.15*bell((r-.99)/.44)
      const width=faceWidth(y,67+6*bell((y+21)/33))-6*p*p+thickness
      const z=87-78*(1-c)+30*c*(1-c)+(thickness+2.5)*c-3*p*p-(34*c+7)*wrap*wrap
      const taper=clamp((r-1.34)/.19)
      return [(width-17*taper**2-18*wrap*wrap)*w,y+1.5*sin(18*a+6*p)-p*h*.5,z+1.3*sin(11*a+p*6)]
    })
    for(const side of [-1,1]){
      patch(dark,27,5,(t,i)=>{
        const a=.5+side*(t-.5),x=side*(.1+30*a),arc=sin(PI*a),u=i/5
        const y=-54.5-10*a*a+(u-.52)*(9+arc*3)+.58*cos(34*a)
        return [x,y,front(x,y)+1+sin(PI*u)*(5+arc*1.9),.61+.31*u+.52*random(),6+124*t,6+6*i]
      })
    }
  }
  const scalp=(a:number,t:number,h:number):Point=>{
    const c=cos(a), p=max(0,c), curl=sin(5*a+phase)+.53*cos(9*a)
    if(youth){
      // A swept hairline recedes either side of the forehead. Follow
      // the skull in behind the ear, tapering short curls into the nape.
      const edge=-.15+.57*c+.11*p+.25*bell(c/.19)-.19*bell((c-.28)/.14)
        +.096*bell((c-.64)/.23)+.055*curl+.046*sin(17*a)-.069*bell((c+1)/.23)
      const v=edge+(PI/2-edge)*t,cap=cos(v)
      const angle=a+.48*t+.058*sin(11*t+2*a),b=cos(angle)
      const locks=2.9*sin(10*a+9*t)+2.1*cos(17*a-7*t)+2.8*curl
      const lift=h+locks*cap-1.25+3.5*p*cap+7.8*bell(c/.67)*clamp(12*t)*cap
      const y=8+(111+lift)*sin(v)
      const taper=clamp((12-y)/83)*clamp(-b*1.6)
      return [(82+lift-5*taper)*sin(angle)*cap+5*t,y,
        -4+((111+lift)*b+23*max(0,b)**.6*(1-b))*cap-16*t+41*taper*taper]
    }
    const edge=-.12+.57*c+(age?.23:close?.08:0)*p+.23*bell(c/.18)-.22*bell((c-.29)/.14)+.022*cos(a*27+phase)
      +(bun?bound?.014:.027:.034)*curl
    const v=edge+(PI/2-edge)*t
    const angle=a+.33*t+.047*sin(11*t+phase+2*a)
    const lift=h+(bun?1.8:2.2)*curl*(1-t)+(close?-3:age?-.9:0),b=cos(angle)
    return [(85+lift)*sin(angle)*cos(v)+3*t,8+(111+lift)*sin(v),-4+((111+lift)*b+23*max(0,b)**.6*(1-b))*cos(v)-16*t]
  }
  fibres(dark,false,lead?119:32,scalp)
  if(bound){
    patch(person.mantle,46,3,(u,i)=>{
      const a=u*tau
      return [...scalp(a,.174+.018*i,i===0||i===3?0:6),i===2?1.38:.82]
    },true)
  }
  if(bun){
    patch(dark,18,8,(u,i)=>{
      const v=i*PI/8, a=u*tau+.59*v, wave=cos(6*u*tau)
      const r=(50+wave*5)*sin(v)
      return [r*sin(a),knot*1000+.88*r*cos(a),-107+45*cos(v),
        1.13+.46*wave,5+188*u,6+4*i]
    },true)
    const y=knot+.008
    rod(parent,gold,[-.057,y-.028,-.115],[.057,y+.028,-.115],.0026,.004)
    ball(parent,gold,.057,y+.028,-.115,.006,.006,.006)
  }

  geo.setIndex(idx)
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(color,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.computeVertexNormals()
  const output=batch(parent,true,true)!
  const full=output.index!
  // Hairpins occupy the tail of the batch. Keep those silhouettes.
  for(let i=idx.length;i<full.count;i++)distant.push(full.getX(i))
  const far=new T.Uint16BufferAttribute(distant,1)
  const skull=parent.children.find(o=>o instanceof T.Mesh&&o.geometry===output)!
  const reference=new T.Vector3()
  skull.onBeforeRender=(r,_,camera)=>{
    const depth=-reference.setFromMatrixPosition(skull.matrixWorld).applyMatrix4(camera.matrixWorldInverse).z
    // Keep full detail to 7 m, and longer if a 24 cm head would still
    // cover 28 vertical pixels. Ignore temporary reductions in render size.
    const height=(camera as T.PerspectiveCamera).view?.fullHeight??r.domElement.clientHeight
    const limit=Math.max(7,height*Math.min(devicePixelRatio,2)*camera.projectionMatrix.elements[5]!/234)
    // A 40 cm overlap prevents small nods continually crossing the boundary.
    const useFar=depth>limit+(output.index===far?-.2:.2)
    output.setIndex(useFar?far:full)
  }
  const position=output.getAttribute('position') as T.BufferAttribute
  const tex=output.getAttribute('uv') as T.BufferAttribute
  uv.length=2*gaze
  xyz.length=3*drops.length
  let last=1,offset=0,lower=0
  poses.push(time=>{
    const t=time+phase
    // A quicker close, slower opening. Pauses between glances leave
    // the small iris texture range untouched on most frames.
    const d=(t+1.21)%(4.5+.71*sin(phase))-2.76
    const blink=max(0,1-abs(d)*(d<0?11:6))
    const phrase=cue
      ? speaking?cue(.1,2.4)+cue(4.3,6.1)+cue(10.1,12):cue(7.1,9.2)
      : speaking?max(0,sin(1.05*t)):0
    const word=phrase?(2+1.9*sin(t*18+.7*sin(t*7)))*phrase:0
    if(last||blink||word){
      for(let i=0;i<drops.length;i++)position.setY(i,xyz[3*i+1]!-drops[i]!*(i<eyes?blink:word))
      position.clearUpdateRanges()
      position.addUpdateRange(0,drops.length*3)
      position.needsUpdate=true
      last=blink+word
    }
    // Eyes find the passage just before the head turns.
    const page=cue?cue(speaking?2:2.86,speaking?4.54:5.92,.24):0
    const follow=cue?cue(3.51,5.84,.52):0
    const glance=(down?3:cue?.83:1.6)*T.MathUtils.clamp(sin(t*(down?2.73:1.07))*6,-1,1)
      +(speaking?-3.7:1.1)*page+(speaking?-2:1.35)*follow
    const drop=page*(speaking?4.4:2.3)
    if(glance!==offset||drop!==lower){
      for(let i=0;i<gaze;i++)tex.setXY(i,uv[2*i]!-glance/512,uv[2*i+1]!+drop/512)
      tex.clearUpdateRanges()
      tex.addUpdateRange(0,2*gaze)
      tex.needsUpdate=true
      offset=glance
      lower=drop
    }
  })
}
// Built in seat space, with the scribe at -Z and the writing surface at 760 mm.
// A flat roll touches the desk along its full edge. Stretch just the
// centre of the falloff. The corners still feather in both directions.
function contact(parent:T.Group,x:number,z:number,w:number,d:number,blur:number) {
  const geo=new T.PlaneGeometry(w+blur,d+blur,3,3)
  const p=geo.getAttribute('position'),uv=geo.getAttribute('uv')
  for(let i=0;i<16;i++) {
    if(i%4===1||i%4===2) {
      p.setX(i,Math.sign(p.getX(i))*w*.5)
      uv.setX(i,.5)
    }
    if(i>3&&i<12) {
      p.setY(i,Math.sign(p.getY(i))*d*.5)
      uv.setY(i,.5)
    }
  }
  const patch=new T.Mesh(geo,shadePaint)
  patch.rotation.x=-Math.PI/2
  patch.position.set(x,.761,z)
  parent.add(patch)
}

function desk(parent: T.Group, variant: number): void {
  const oak = variant % 2 ? 0x794834 : 0x85563b
  const walnut = 0x49291c, rim = 0x9a603a, brass = 0xb28348
  const block = (color: number, x: number, y: number, z: number, w: number, h: number, d: number) =>
    box(parent, color, x, y, z, w, h, d)
  const turn = (color: number, x: number, z: number, y: number, top: number, r: number, end = r) =>
    rod(parent, color, [x, y, z], [x, top, z], r, end)

  // Shoulders and shallow turned collars below a worn lip. Retain the exact
  // clearances under the original table and the same surface for both hands.
  block(oak, 0, .732, 0, 1.25, .056, .79).userData.wood=true
  block(rim, 0, .753, 0, 1.256, .008, .796).userData.wood=true
  block(walnut, 0, .705, 0, 1.24, .013, .781)
  block(walnut, 0, .678, 0, 1.065, .052, .607)
  block(oak, 0, .17, .304, 1.066, .041, .04).userData.wood=true
  for (const s of [-1, 1]) {
    block(oak, .533 * s, .17, 0, .04, .042, .61).userData.wood=true
    for (const e of [-1, 1]) {
      const x = .533 * s, z = .304 * e
      const leg=group(parent,x,0,z)
      leg.scale.setScalar(.001)
      const n=8, post=weave(leg,oak,[[0,33,33,0,.4],[14,36,36,0,.9],
        [32,25,25,0,.72],[110,33,33,0],[126,27,27,0,.56],[138,38,38,0],
        [209,40,40,0],[223,31,31,0,.64],[521,40,40,0],[537,34,34,0,.47],
        [555,47,47,0],[577,47,47,0],[588,34,34,0,.52],[611,37,37,0]],0,n)
      // Keep the grain running vertically and let the light catch a collar.
      const pos=post.getAttribute('position'), tint=new T.Color()
      const uv=new T.Float32BufferAttribute(2*pos.count,2)
      const rgb=new T.Float32BufferAttribute(3*pos.count,3)
      for(let i=0;i<pos.count;i++){
        const y=pos.getY(i)
        tint.set(y===209||y===577?rim:oak)
        rgb.setXYZ(i,tint.r,tint.g,tint.b)
        uv.setXY(i,(y+e*12+30)/680,.14+.039*Math.abs((i%n)-4))
      }
      post.setAttribute('color',rgb)
      post.setAttribute('uv',uv)
      block(oak,x,.65,z,.087,.10,.087).userData.wood=true
      shade(parent, x, .003, z, .24, .23)
    }
    // A small gilt fish appliqué at either end of the first table,
    // after the reliefs from the Cricket Ground, Alexandria.
    if(!variant) {
      const f=group(parent,s*.6245,.727,0)
      f.rotation.y=s*Math.PI/2
      f.scale.set(.001,.001,.00065)
      solid(f,detail,0xd29c55,-4,0,-1).scale.set(29,10,5)
      solid(f,detail,brass,0,7,-1).scale.set(11,5,4)
      solid(f,detail,0x60361c,-22,2,3).scale.set(1.4,1.4,1)
      solid(f,detail,0xb07138,-4,-2,3).scale.set(9,3,2)
      for(const i of [-1,1])solid(f,detail,brass,24,3*i,0).scale.set(8,4.2,3.5)
    }
    // Raked chair stiles and small bronze finials.
    const x = .202 * s
    block(oak, x, .219, -.419, .037, .438, .04)
    block(oak, x, .219, -.754, .037, .438, .04)
    block(walnut, x, .155, -.586, .029, .035, .34)
    rod(parent, oak, [x, .425, -.754], [x, .94, -.82], .023, .018)
    ball(parent, brass, x, .945, -.82, .022, .015, .022)
  }
  block(oak, 0, .426, -.59, .466, .044, .411)
  block(0x976837, 0, .454, -.59, .435, .012, .39)
  block(walnut, 0, .728, -.793, .406, .042, .023)
  block(oak, 0, .87, -.812, .434, .101, .028).userData.wood=true
  block(brass, 0, .897, -.797, .365, .006, .003)
  for (let i = -2; i <= 2; i++) block(oak, i * .068, .78, -.801, .025, .09, .02)

  // A rolled sheet is hollow. The end grain winds inwards to a shadowed core.
  function roll(owner:T.Group,x:number,y:number,z:number,r:number,d:number,tint:number) {
    const geo=new T.CylinderGeometry(r,r,d,r>.02?12:10)
    const uv=geo.getAttribute('uv'),n=geo.getAttribute('normal')
    const c=new T.Color(tint),rgb=new T.Float32BufferAttribute(3*n.count,3)
    for(let j=0;j<n.count;j++){
      const cap=Math.abs(n.getY(j))>.5
      const u=uv.getX(j),v=uv.getY(j)
      uv.setXY(j,(cap?2+18*u:24+199*v)/512,1-(cap?287+18*v:288+16*u)/512)
      const k=cap?.93:.89+.18*Math.sin(u*6+1)
      rgb.setXYZ(j,k*c.r,k*c.g,k*c.b)
    }
    geo.setAttribute('color',rgb)
    solid(owner,geo,tint,x,y,z).rotation.x=Math.PI/2
  }
  block(0xfadfab, 0, .762, -.1, .546, .004, .32).userData.paper=true
  contact(parent,0,-.1,.528,.308,.044)
  for (const s of [-1, 1]) {
    const r = s > 0 ? .016 : .011
    roll(parent,s*.27,.764+r,-.1,r,.32,0xfce7bc)
    contact(parent,s*.27,-.1,.01,.294,.076)
  }

  // Recessed brush slot, two ink cakes. Length after The Met 23.2.37.
  const side = variant % 2 ? 1 : -1
  const px = .399 * side
  block(0x865737, px, .767, -.103, .047, .014, .332).userData.wood=true
  contact(parent,px,-.103,.044,.317,.056)
  block(0x321d14, px, .774, -.151, .025, .001, .208)
  for (const s of [-1, 1]) {
    const pz = .006+.021*s
    turn(0x47261d,px,pz,.774,.775,.016)
    turn(s<0?0x211f1d:0x933622,px,pz,.775,.776,.013)
    rod(parent, s<0?0xd2a560:0xb08140, [px+.006*s, .7765,-.257], [px+.003*s, .7775,-.096+.036*s], .002,.003)
  }
  for (let i = 0; i < 2; i++) {
    const spare=group(parent,-side*(.414+.078*i),0,-.134+.041*i)
    spare.rotation.y=.048*Math.cos(variant-2.8*i)
    contact(spare,0,0,.024,.289,.107)
    roll(spare,0,.788,0,.028,.312,i?0xffe8bd:0xf5d7ad)
    const tie=i?.017:-.009
    const thread=new T.CylinderGeometry(.029,.029,.005,12,1,true)
    for(const t of [-.0035,.0035])solid(spare,thread,i?0x87492b:0xad7744,0,.788,tie+t).rotation.x=Math.PI/2
    ball(spare,walnut,0,.817,tie,.005,.003,.006)
    rod(spare,rim,[0,.819,tie],[-.012,.813,tie+.028],.0018)
    rod(spare,rim,[0,.819,tie],[.016,.811,tie-.017],.0021)
  }

  const x=.46*side,z=.23+.015*Math.sin(variant)
  // Millimetres from the tabletop, with the last two fields used to
  // project a lamp's wick channel towards the roll.
  type Ring=[height:number,radius:number,light?:number,length?:number,offset?:number]
  function vessel(at:number,tone:number,rows:Ring[],n=12) {
    const pot=group(parent,at,.76,z)
    pot.scale.setScalar(.001)
    pot.rotation.y=-Math.PI/2
    return weave(pot,tone,rows.map(([h,r,k,d=r,t=0])=>[h,r,d,t,k]),0,n)
  }

  // Local comparandum, CEAlex, Cricket Ground, fig. 3. Painted slip, a
  // broad rolled lip, raised strap and vine border above two red lines.
  if(side<0){
    contact(parent,x,z,.071,.071,.169)
    const rows:Ring[]=[[0,30,.31],[3,32],[7,31],[9,27,.5],[32,49],[60,65],
      [66,67],[68,68],[79,71],[82,72],[84,72],[88,73],[95,73],[110,70],
      [120,63],[126,56],[148,56,.64],[149,69,.7],[154,69],[156,65],
      [155,54],[151,51,.67],[128,50,.18],[118,54,.12],[97,56,.08],[95,0,.04]]
    const n=variant?16:20,geo=vessel(x,0xe9c9a0,rows,n)
    const uv=new T.Float32BufferAttribute(2*n*rows.length,2)
    const rgb=new T.Float32BufferAttribute(3*n*rows.length,3)
    const pigment=new T.Color()
    rows.forEach(([h],i)=>{
      for(let j=0;j<n;j++){
        const a=Math.abs(j*2/n-1),k=i*n+j
        const y=i>15?288:i<11?304:302-(h-88)*.35
        uv.setXY(k,(268+234*a)/512,1-y/512)
        const red=i===7||i===8||i===10||i===17||i===18||i===2
        pigment.set(red?0xb4684e:variant===2?0xe9caad:0xfff2e3)
        pigment.multiplyScalar(.96+.055*Math.sin(7*i+13*j+variant))
        rgb.setXYZ(k,pigment.r,pigment.g,pigment.b)
      }
    })
    geo.setAttribute('uv',uv)
    geo.setAttribute('color',rgb)
    const handle=group(parent,x,.76,z)
    handle.rotation.y=variant===2?-.61:.32
    handle.scale.set(.001,.001,.0014)
    const strap:Point[]=[[-69,103,0],[-86,162,0],[-81,172,0],[-71,172,0],[-64,154,0]]
    for(let i=1;i<strap.length;i++)rod(handle,0xe3bd91,strap[i-1]!,strap[i]!,4,5)
    rod(handle,0xae633f,[-74,163,-6],[-74,163,6],9)
    rod(handle,0xe3bd91,[-74,163,-7],[-74,163,7],5)
  }

  // Greek clay lamps. Low reservoir, shallow filling well and short, sooted
  // nozzle after The Met 241701 and 241699. No flame in the afternoon sun.
  const at=side>0?x:-x
  const high=side>0&&variant!==3, h=high?268:16
  contact(parent,at,z,.08,.08,.155)
  if(high) {
    vessel(at,0x957040,[[0,58,.4],[4,58],[8,47],[17,31],[34,11],[45,13,.45],
      [211,7,.55],[222,14],[231,14],[249,22,.6],[261,61],[271,65],
      [272,60],[268,50,.6],[268,0,.3]])
  } else {
    vessel(at,0x7a4130,[[0,45,.4],[4,45],[7,39,.5],[12,59],[25,82],[32,86],
      [33,83],[27,78,.7],[17,55,.5],[16,0,.3]])
  }
  const slip=variant%3?0xbb8059:0x593c2c
  vessel(at,slip,[[h,21,.24],[h+5,25],[h+17,32],[h+28,30],[h+36,22],
    [h+38,19],[h+36,17,.5],[h+36,12],[h+29,10,.1],[h+28,0,.04]])
  vessel(at,slip,[[h+6,0,.4,0,19],[h+13,9,.55,18,28],[h+24,13,1,19,36],
    [h+31,9,.8,17,39],[h+33,7,.46,8,48],[h+33,4,.09,4,48],[h+31,0,.04,0,48]],10)
  rod(parent,walnut,[at-.048,.79+h/1000,z],[at-.053,.80+h/1000,z],.003,.002)

  if(side>0){
    // Pair of wax tablets on a leather hinge.
    contact(parent,-x+.003,z,.243,.168,.052)
    for(let i=0;i<2;i++)block(i?rim:oak,-x+i*.006,.77+i*.019,z,.248,.019,.175).userData.wood=true
    block(0x43291b,-x+.006,.799,z,.221,.002,.149)
    for(const dz of [-.044,.044])block(leather,-x-.112,.781,z+dz,.032,.043,.009)
    rod(parent,0xae8354,[-x-.084,.802,z-.06],[-x+.088,.806,z-.01],.001,.005)
  }
}


// Cloth folds run across elliptical sections so the folds follow shoulder,
// waist and bent knee contours without simulating cloth on every frame.
// Mirror a small field of flax threads between gathers. The remnant
// of cloth at an edge turns under with the last pair of rows.
function flax(uv:number[],column:number,row:number) {
  uv.push((307+30*(1-Math.abs(2-column%4)))/512,(row%2?6:35)/512)
}

type Row=[height:number,width:number,depth:number,offset:number,light?:number]
function weave(parent:T.Group,tone:number,rows:Row[],amplitude=.009,n=26,skirt=false) {
  const verts:number[]=[],tri:number[]=[],ao:number[]=[],uv:number[]=[]
  for (const [i,[y,w,d,z,k=1]] of rows.entries()) {
    for (let j=0;j<n;j++) {
      const a=tau*j/n
      let x=0,fall=0,fold=0
      if(amplitude){
        flax(uv,j,i)
        const {sin,cos,max,min}=Math
        const knee=skirt&&n===44
        if(knee){
          // The right foot is planted farther forward. Relief descends
          // from the sash, curving over each knee to a free lower edge.
          const t=min(1,(1-y)*1.52), f=4*a+1.92*cos(a)*t
          const q=a+.062*sin(f)*t+.036*t*cos(a+2)
          fold=.86*cos(9*q+.6)+.62*sin(15*q+1.1)+.53*cos(5*q-1)
            +.53*sin(3*a-9*y)*max(0,1-4*Math.abs(y-.73))
          fold=min(1.28,fold)*min(1,(.97-y)*16)
          x=.013*t*sin(5*y-2.1)
          fall=.016*sin(a+.5)*t+.01*sin(4*a)*t+.004*fold
        }else{
          const q=a+.084*sin(3*a+y*4)+.041*cos(a-5*y)
          fold=cos(8*q+3*y)+.45*sin(5*q-4*y)+.42*sin(12*q+5*y)
          if(skirt){
            fold=sin(8*a+y*5)+.45*cos(5*a+y*7)
            if(y<.26)fall=.006*sin(3*a)+.002*fold
          }
        }
      }
      const r=Math.min(amplitude,.25*w,.25*d)*fold
      verts.push(x+(w+r)*Math.sin(a),y+fall,z+(d+r)*Math.cos(a))
      ao.push(k*(amplitude===0?1:Math.max(.37,1+.33*fold)))
      if(i===0) continue
      const l=(i-1)*n+j, h=(i-1)*n+(j+1)%n
      tri.push(l,h,l+n,h,h+n,l+n)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  geo.setAttribute('ao',new T.Float32BufferAttribute(ao,1))
  if(amplitude){
    const c=new T.Color(tone), pigment=new T.Float32BufferAttribute(ao.length*3,3)
    for(let i=0;i<ao.length;i++)pigment.setXYZ(i,c.r,c.g,c.b)
    geo.setAttribute('color',pigment)
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  }
  geo.setIndex(tri)
  geo.computeVertexNormals()
  solid(parent,geo,tone)
  return geo
}

// Both elbow surfaces turn around the same origin. Ease their normals
// towards that shared radius, even when the wrist turns to point.
function limb(parent:T.Group,skin:number,rows:Row[],sides:number,bend=0) {
  const geo=weave(parent,skin,rows,0,sides)
  const p=geo.getAttribute('position'), n=geo.getAttribute('normal')
  // A bracing hand bends back. Ease the rotation over both sides of
  // the wrist so the surfaces, and their highlights, stay continuous.
  if(bend){
    for(let i=0;i<p.count;i++){
      const y=p.getY(i)-.226,z=p.getZ(i)
      const a=bend*T.MathUtils.smoothstep(y,-.037,.029)
      const s=Math.sin(a),c=Math.cos(a)
      p.setY(i,.226+y*c-z*s)
      p.setZ(i,y*s+z*c)
    }
    geo.computeVertexNormals()
  }
  const shade=new T.Float32BufferAttribute(3*n.count,3), c=new T.Color(skin)
  const r=new T.Vector3(), v=new T.Vector3()
  for(let i=0;i<n.count;i++){
    r.fromBufferAttribute(p,i)
    const t=Math.max(0,1-12*Math.abs(r.y))
    v.fromBufferAttribute(n,i).lerp(r.normalize(),t)
    n.setXYZ(i,v.x,v.y,v.z)
    const warm=.048*t+.071*T.MathUtils.smoothstep(p.getY(i),.239,.286)
    shade.setXYZ(i,c.r*(1+.4*warm),c.g*(1-warm),c.b*(1-.5*warm))
  }
  geo.setAttribute('color',shade)
}

// One panel runs from belt to shoulder. Four columns are cut away
// for each armhole and stitched to the first sleeve ring.
function robe(parent:T.Group,neck:Point,waist:number,tone:number,trim:number,phase:number,loaded=false) {
  const {sin,cos,min,max}=Math
  const [nx,ny,nz]=neck
  const cloth=new T.Color(tone), band=new T.Color(trim), braid=new T.Color(gold)
  const xyz:number[]=[],colors:number[]=[],idx:number[]=[],uv:number[]=[]
  function vertex(x:number,y:number,z:number,c:T.Color,k:number) {
    colors.push(c.r*k,c.g*k,c.b*k)
    xyz.push(x,y,z)
  }
  function join(a:number,b:number,c:number,d:number) {
    idx.push(a,b,c,b,d,c)
  }
  // Height above the neck base, half-width, depth and fold relief in mm.
  const rows:[number,number,number,number,T.Color?][]=[
    [-362,138,102,3],[-331,149,112,5],[-316,179,140,10],[-296,175,137,12],
    [-281,168,129,9],[-267,173,133,12],[-236,163,134,10],[-191,155,129,9],
    [-128,148,131,4],[-105,151,136,6],[-69,153,135,9],[-26,138,122,7],
    [5,128,109,6],[27,114,93,4],[29,112,91,4,band],[37,94,80,3,band],
    [39,88,77,3,braid],[42,82,74,2,band],[52,49,48,1,band]
  ]
  // Finer gathering between the armholes on the two nearest figures.
  const half=phase<1?24:14, width=half*2, fine=half===24
  const sideColumn=half/2
  for(const [i,[h,w,d,r,c=cloth]] of rows.entries())for(let j=0;j<width;j++){
    const col=j%half-sideColumn
    const a=(j>=half?Math.PI:0)+(7+col-(fine?.5:0)*(col-min(2,max(-2,col))))*tau/28
    const u=sin(a),v=cos(a), t=min(1,max(0,1+h/340))
    // The long folds spread out under the collar, then turn sharply
    // at the waist as fabric is pulled back through the belt.
    const pinch=(1-t)**2, side=u**6
    const q=a+.073*sin(3*a+phase+2*t)+.113*cos(5*t-2*a)+.131*t*u
    const pull=sin(4*a+12*t+phase)*side
    const dart=sin((fine?16:9)*q+phase+u*pinch*1.1)
    const pleat=.87*sin(6*q+.75*phase)+.47*cos(4*a-5*t+.78)+.54*dart+.28*sin(10*q+phase)
    const fold=pleat*(1-.76*side)+.46*pull
    // Leaning into the table draws the loose tunic from the
    // shoulder toward the opposite hip. Keep both armholes attached.
    const bias=loaded ? Math.sin(11*a+9*t+.5*pull)*v*v*t*(1-t) : 0
    const relief=r*fold+19*bias
    const lift=(nz-waist)*.215*v*t
    const gather=(11*sin(2*a+phase+1)+5*sin(a-1))*min(1,pinch*1.4)
    const light=i===0?.45:i===1?.44:i===2?.71:i===4?.63:i===13?.73:i===18?.34:1
    flax(uv,j,i)
    vertex(nx*t+.001*u*(w+relief)*(waist?1:.88),
      ny+(waist?0:.03)*(1-t)+.001*(h+gather+5*sin(3*a+2*t)+8*u*t-max(0,v)*max(0,h)*.43)-lift,
      nz*t+waist*(1-t)+.001*((d+relief)*v-14*sin(t*Math.PI)+.38*max(0,h)),
      c,light*max(.25,1+.53*bias+.048*r*fold-.4*side*sin(t*Math.PI)))
    const l=(i-1)*width+j,b=j===width-1?l-width+1:l+1
    if(i&&!(i>8&&i<=13&&col>=-2&&col<2))join(l,b,l+width,b+width)
  }
  return (s:number,elbow:Point,skin:number)=>{
    const start=new T.Vector3(nx+s*.179,ny-.048,nz-.012)
    const axis=new T.Vector3(...elbow).sub(start)
    const front=new T.Vector3(0,axis.z,-axis.y).normalize()
    const side=new T.Vector3().crossVectors(front,axis).normalize().multiplyScalar(s)
    const p=new T.Vector3()
    const seam=(j:number)=>{
      const u=min(j,18-j)
      return width*(8+max(0,min(5,u-2)))+(s>0?sideColumn:3*sideColumn)+s*(j>9?1:-1)*min(2,u,9-u)
    }
    // Ease the fabric over the shoulder joint. The inside seam runs
    // straight into the armpit. Turn the cuff under the upper arm.
    const sections:[number,number,T.Color?][]=[
      [.18,0],[.39,1],[.54,10],[.63,4],[.77,9],[.94,6],[1,0],[1.014,0,band],
      [1.074,1,band],[1.084,1,braid],[1.094,0,band],[1.107,-1,band],[1.09,-18,band]
    ]
    const length=.58+.04*sin(phase+s)
    for(const [i,[f,r,c=cloth]] of sections.entries())for(let j=0;j<18;j++) {
      const t=min(f,1),a=j*tau/18,u=-cos(a),v=sin(a)
      const fold=sin(5*a+phase+2*t)+.51*cos(3*a-6*t)+.51*sin(a+11*t)+.46*cos(7*a+t+s)
      const draw=loaded?Math.sin(Math.PI*t):0
      const crease=draw*Math.sin(5*a+9*t+.71*s)*Math.cos(2*a-2*t)
      const wave=.012*fold+.018*crease
      const radius=.064+.001*r+.0062*fold+.005*cos(a-.71)+.009*crease-.007*draw
      flax(uv,j,i)
      const k=xyz.length/3, l=j===17?k-17:k+1
      const b=i?k-18:seam(j),d=i?l-18:seam((j+1)%18)
      const q=1-t, stem=q*q*q, arch=3*t*q*q, arm=3*t*t*q
      const cap=max(0,u)
      p.copy(start).addScaledVector(axis,length+f-t+.019*sin(3*a+phase)+.008*cos(5*a))
        .addScaledVector(side,-radius*cos(a-.39)).addScaledVector(front,radius*sin(a-.39))
        .multiplyScalar(arm+t*t*t).addScaledVector(axis,-arm*(.084+.24*cap))
      const m=seam(j)*3
      vertex(xyz[m]!*stem+(nx*(.72+.28*cap)+s*(.194-.015*v+(.041+wave-(loaded?.032:0))*cap))*arch+p.x+s*.016*arm*(1-v),
        xyz[m+1]!*stem+(ny-.049+(loaded?.059:.08)*u+.013*v+wave*cap+s*.009)*arch+p.y,
        xyz[m+2]!*stem+(nz-.031-.11*(nz-waist)+((loaded?.090:.118)+wave)*v)*arch+p.z,
        c,i===12?.28:max(.24,1+.37*fold+.36*u+.34*crease)*(i===3||i===6?.56:1))
      if(s>0)join(d,b,l,k)
      else join(b,d,k,l)
    }
    const joint=group(parent,...elbow)
    const reach=axis.length()*(.939-length)
    joint.quaternion.setFromUnitVectors(up,axis.normalize())
    limb(joint,skin,[[-reach,.049,.049,0,.41],[-.72*reach,.051,.05,0,.75],
      [-.36*reach,.046,.044,0],[-.018,.043,.043,0],[0,.042,.042,0],[.021,.037,.037,0],
      [.036,.024,.024,0],[.042,.006,.006,0]],fine?14:10)
    if(s>0) {
      const geo=new T.BufferGeometry()
      geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
      geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
      geo.setIndex(idx)
      geo.computeVertexNormals()
      solid(parent,geo,tone)
    }
  }
}

// Wrist-local finger paths in millimetres. A tapered skin follows each bend,
// including the curled fingers around the reed and the pads on the page.
function handPose(hand:T.Group,skin:number,s:number,writing:boolean,gesture:boolean) {
  const xyz:number[]=[],idx:number[]=[]
  const axis=new T.Vector3(),u=new T.Vector3(),v=new T.Vector3()
  function digit(...joints:[number,number,number,number][]) {
    for(const [i,[x,y,z,r]] of joints.entries()) {
      const a=joints[i-1]??joints[i]!,b=joints[i+1]??joints[i]!
      axis.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize()
      u.set(0,axis.z,-axis.y).normalize()
      v.crossVectors(axis,u)
      const k=xyz.length/3
      for(let j=0;j<6;j++) {
        const p=r*Math.cos(j*tau/6),q=r*Math.sin(j*tau/6)
        xyz.push(.001*(x+p*u.x+q*v.x),.001*(y+p*u.y+q*v.y),.001*(z+p*u.z+q*v.z))
        const l=k+j,h=k+(j+1)%6
        if(i)idx.push(l-6,h-6,l,h-6,h,l)
        if(i===joints.length-1)idx.push(l,h,k+6)
      }
      if(i===joints.length-1)xyz.push(.001*(x+4*axis.x),.001*(y+4*axis.y),.001*(z+4*axis.z))
    }
  }
  if(writing){

    digit([18,-6,22,14],[35,-7,39,12],[40,-4,63,8])
    digit([13,6,26,11],[14,23,44,9.2],[23,17,62,8],[28,0,73,7],[28,-9,76,5.5])
    for(let f=1;f<4;f++){
      const x=15-14*f,reach=80-7*f
      digit([x,4,24,10],[x-2,17-f*4,48-f*2,9],[x+5,15-f*8,reach,8.2],
        [x+10,-4-11*f,reach-4,7.4],[x+9,-12-9.5*f,reach-16,5.4])
    }
  }else{
    digit([-s*22,gesture?1:-1,23,15],[-s*35,gesture?1:-2,33,13],[-s*48,gesture?2:-3,49,10],[-s*58,gesture?9:-9,68,6])
    for(let f=0;f<4;f++){
      const x=s*(f-1.5)*15,reach=119-14*Math.abs(f-1.13)
      const spread=gesture?1.64:1.34
      const tip=gesture?[-3.4,7,-3,-12][f]!:f===0?-11.7:-12
      const r=f===3?.88:1
      digit([x,1,41,10],[x*1.11,3,59,9*r],
        [x*(1+spread)*.5,5+tip*.33,42+reach*.32,8*r],
        [x*spread,tip*.65,reach-13,7*r],[x*spread,tip,reach,6.5*r])
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  const c=new T.Color(skin)
  const tint=new T.Float32BufferAttribute(xyz.length,3)
  for(let i=0;i<xyz.length;i+=3){
    const t=T.MathUtils.smoothstep(xyz[i+2]!,.046,.08)
    tint.setXYZ(i/3,c.r*(.87+.27*t),c.g*(.82+.12*t),c.b*(.86+.17*t))
  }
  geo.setAttribute('color',tint)
  solid(hand,geo,skin)
}

// The mantle crosses the chest, gathers at a bronze pin, then opens
// over the shoulder before falling behind the seated scholar. Each
// pair of edges supports a shallow trough in the heavier wool.
function wrap(parent:T.Group,tone:number){
  const wool=new T.Color(tone),border=wool.clone().lerp(new T.Color(gold),.57)
  const v:number[]=[],tri:number[]=[],colors:number[]=[],uv:number[]=[]
  const edges=[
    [68,706,125,142,734,79,21],[31,768,191,138,824,147,30],
    [-28,801,211,129,893,178,31],[-78,813,205,108,946,208,34],
    [-117,859,240,58,976,247,22],[-155,915,253,-6,991,245,18],
    [-179,994,249,-64,1028,243,10],[-182,1031,242,-97,1059,237,9],
    [-220,1054,225,-115,1085,192,7],[-255,1056,179,-123,1101,157,3],
    [-277,1049,116,-114,1106,113,0],[-287,1032,54,-91,1105,67,0],
    [-279,1004,2,-39,1101,17,0],[-261,965,-57,6,1065,-33,0],
    [-248,921,-89,38,1017,-59,0],[-220,867,-115,41,960,-74,0],
    [-189,802,-136,17,892,-103,0],[-181,703,-142,0,805,-124,0],
    [-183,610,-139,-11,731,-137,0],[-188,586,-145,-15,707,-142,0],
    [-191,578,-147,-15,699,-143,0],[-193,557,-142,-15,677,-139,0]
  ] as const
  for(const [i,[a,b,c,x,y,z,bow]] of edges.entries()){
    const {sin,cos,min,max}=Math
    const t=T.MathUtils.smoothstep(i,7,14)
    const top=sin(Math.PI*t)
    for(let j=0;j<=24;j++){
      const u=j/24,g=sin(Math.PI*u)
      const q=u+.052*sin(i*.58+u*5)*g
      const fold=sin(q*24-1)+.42*cos(q*37+i*.2)+.34*sin(q*11+3.8)
      const roll=i===7?4:i<8?8:10
      const relief=roll*fold+top*(13*g-35*(1-u)**6)
      v.push(.001*(a+(x-a)*u),
        .001*(b+(y-b)*u+.46*bow*g+top*relief+min(1,max(0,(i-15)/3))*5*fold),
        .001*(c+(z-c)*u+bow*g+cos(Math.PI*t)*roll*fold))
      const k=max(.35,.94+.31*fold-.13*(1-g))
      const dye=(j===1||j===23||i===19)?border:wool
      colors.push(dye.r*k,dye.g*k,dye.b*k)
      flax(uv,j,i)
      const l=i*25+j
      if(i&&j)tri.push(l-26,l-25,l-1,l-25,l,l-1)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(v,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(tri)
  g.computeVertexNormals()
  solid(parent,g,tone)
}

interface Scholar {
  skin:number
  tunic:number
  mantle:number
  hair:number
  bun?:boolean
  beard?:boolean
  elder?:boolean
  fillet?:boolean
  posture?:[lean:number,reach:number]
}
type Act='speaker'|'listener'|'scribe'
// A shared clock for the first table. Vary the time spent on each passage
// while keeping the gesture, the listener's delayed glance and reply together.
type Beat=(from:number,until:number,ease?:number)=>number
function exchange(poses:Pose[]):Beat {
  let t=0
  const {smoothstep}=T.MathUtils
  poses.push(time=>{t=exchangeTime(time)})
  return (a,b,d=.5)=>smoothstep(t,a,a+d)-smoothstep(t,b,b+d)
}
const ink=0x342013, leather=0x63371e, gold=0xc89453
function figure(stage:T.Group,poses:Pose[],person:Scholar,act:Act,phase:number,cue?:Beat) {
  const standing=act==='listener'
  const speaker=act==='speaker'
  const secondDiscussion=phase>9
  const {skin,tunic,mantle}=person
  complexions.add(skin)
  const costume=group(stage)
  const knee = standing?.075:.395
  for(const s of [-1,1]) {
    const x=s*.098
    const toe=standing?.05*s:.31-s*.026
    rod(costume,skin,[x,.060,toe],[x,.285,(toe+knee)/2],.033,.056)
    rod(costume,skin,[x,.285,(toe+knee)/2],[x,.5,knee],.056,.047)
    ball(costume,leather,x,.017,toe+.064,.051,.015,.136)
    ball(costume,skin,x,.037,toe+.06,.047,.032,.115)
    ball(costume,leather,x,.047,toe+.116,.05,.022,.015)
    box(costume,leather,x,.069,toe+.025,.088,.012,.018)
    shade(costume,x,.001,toe+.054,.38,.57)
  }
  shade(costume,0,.001,.04,1.2,1.3)

  if(standing) {
    weave(costume,tunic,[[.404,.224,.15,.04],[.415,.227,.155,.04],[.444,.223,.155,.041],
      [.461,.219,.161,.034],[.566,.205,.163,.019],[.686,.196,.16,.012],[.759,.192,.162,.009],
      [.824,.192,.159,.01],[.889,.175,.144,.018],[.941,.153,.118,.035,.62],[.978,.148,.108,.045,.42]],.015,44,true)
    weave(costume,mantle,[[.944,.169,.132,.036,.52],[.95,.172,.137,.037],[.981,.173,.14,.05],
      [1.007,.172,.14,.055,.73],[1.004,.13,.094,.052,.53]],.003)
    weave(costume,mantle,[[.38,.226,.152,.04],[.386,.228,.154,.04],[.409,.227,.156,.04]],.015,44,true)
  } else {
    // A turned hem with a narrow crease above it, hanging loose below the knee.
    weave(costume,tunic,[[.20,.201,.144,.346,.69],[.207,.204,.147,.347,1.06],
      [.222,.204,.147,.348,.86],[.228,.202,.145,.349,.71],[.238,.203,.146,.351],
      [.352,.205,.15,.367],[.432,.205,.151,.374,.81],[.46,.216,.331,.175,.85],
      [.543,.21,.337,.184,.92],[.615,.184,.248,.139],[.662,.16,.117,.027],[.698,.151,.115,.031]],.011,30,true)
    weave(costume,mantle,[[.68,.171,.129,.028],[.715,.171,.13,.032],[.713,.135,.102,.032,.53]],.003)
    // Dyed wool on one shoulder, folded behind the seated reader.
    if(speaker) {
      wrap(costume,mantle)
      ball(costume,gold,-.138,1.043,.254,.026,.025,.011)
      ball(costume,0x236467,-.138,1.043,.264,.015,.014,.008)
    }
  }
  const [tilt,reach]=person.posture??[0,0]
  const neckX=-.034*reach
  const neckZ=standing?.277:.11+.037*tilt
  const neckY=standing?1.34:1.041
  const neck:Point=[neckX,neckY,neckZ]
  // Rock forward from the belt, keeping both palms on the table.
  const leanTorso=standing&&cue
  const elbows:{side:number,elbow:T.Vector3,wrist:T.Vector3,fore:T.Mesh}[]=[]
  const torso=leanTorso?group(stage):costume
  const sleeve=robe(torso,neck,standing?.05:.032,tunic,mantle,phase,standing)
  if(cue){
    // The jaw rests forward of the nape. Tendons run from the base
    // of the ear toward the collar, widening as they meet the shoulder.
    const throat=group(torso,...neck)
    const neckSurface=weave(throat,skin,[
      [-.015,.076,.071,-.018,.53],[.024,.072,.068,-.003,.65],
      [.046,.060,.059,.009,.96],[.075,.054,.061,.026,1],
      [.091,.053,.063,.034,.85],[.109,.057,.069,.043,.79],
      [.131,.060,.073,.052,.58],[.161,.046,.051,.063,.42],
    ],0,24)
    const positions=neckSurface.getAttribute('position')
    for(let i=0;i<positions.count;i++){
      const h=positions.getY(i),a=(i%24)*tau/24
      const nearEar=Math.max(0,1-Math.abs(h-.082)/.071)
      const tendon=.0041*nearEar*Math.exp(-((Math.cos(a)-1.12+8.6*h)**2)*26)
      positions.setX(i,positions.getX(i)+Math.sin(a)*tendon)
      positions.setZ(i,positions.getZ(i)+Math.cos(a)*tendon)
    }
    neckSurface.computeVertexNormals()
  }else rod(torso,skin,neck,[neckX,neckY+.143,neckZ+.067],.065,.057)
  // Anticipation starts in the near shoulder, before the elbow turns.
  // The page and palm are locked to the table throughout the weight shift.
  const weight=cue&&speaker?()=>cue(1.92,5.42,.85)-.37*cue(6.13,8.36,.98)+.31*cue(10.55,11.8,.62):undefined
  const head=group(leanTorso?torso:stage,neckX,neckY+.174,neckZ+.078)
  face(head,poses,person,phase,act,cue)
  const pitch=standing?.395:speaker?-.25:.563+.086*tilt
  poses.push(time=>{
    // The near pair work from the original opening pose. This also keeps
    // the cast shadows and reduced-motion portrait exactly as drawn.
    const t=phase+(cue?0:time), speaking=(1+Math.sin(t*1.05))*.5
    head.rotation.x=pitch+.049*Math.sin(t*3.4)*speaking+(standing?.18:speaker?.145:.039)*Math.sin(t*1.05)
    // Follow the stroke, then glance at the next column as the reed rises.
    const line=t%4.6
    const glance=speaker||standing?.12*Math.sin(.97*t):
      -.2+.025*reach+.08*(.446-line/4.6+T.MathUtils.smoothstep(line,4.1,4.6))
    head.rotation.y=glance+.049*Math.sin(t*2.3)
    head.rotation.z=.045*Math.cos(1.3*t)+.096*reach
    if(cue) {
      const linger=.34*Math.sin(.23*time), breath=(1+phase)*time
      const page=standing?cue(3.05,6.3+linger,.78):cue(2.2,5.1-linger,.89)
      const nod=standing?cue(7.48,7.82,.31):cue(9.3,9.66,.34)
      const lean=page+.41*nod, start=T.MathUtils.smoothstep(time,0,.8)
      const trace=cue(3.8,5.55,1.1)
      if(leanTorso) {
        // Catch his hand before it lands. The gaze switches first, then the
        // near shoulder takes the weight. Settle across the other palm as
        // the finger follows the line, and ease back before replying.
        const ask=cue(.95,2.42,.58)+.68*cue(10.94,11.8,.36)
        const settle=cue(2.97,4.22,.86)+.67*cue(11.97,13.41,.63)
        const across=cue(4.32,6.42,.96)
        const press=cue(3.21,6.67,.92)+.53*cue(11.89,13.72,.84)
        const x=.079*press+.012*settle-.015*ask+.008*Math.sin(1.76*time)
        torso.rotation.set(x,.047*settle-.036*across-.014*ask,-.056*settle+.029*across+.009*ask)
        torso.position.set(0,1,.056).applyQuaternion(torso.quaternion).negate()
        torso.position.y+=1
        torso.position.z+=.056
        head.rotation.x+=.078*cue(.59,1.11,.37)-.117*ask-.033*press+.012*settle
        head.rotation.y+=.169*cue(.65,1.5,.34)-.098*ask-.116*across
        head.rotation.z+=.093*ask+.059*settle
      }
      head.position.set((standing?.008:-.012)*page,neckY+.163-.009*lean,neckZ+.072+.014*lean)
      if(weight){
        const advance=weight()
        head.position.z+=.029*advance
        head.position.x-=.009*advance
        head.position.y-=.011*advance
        head.rotation.y-=.062*advance
      }
      head.rotation.x+=(standing?.61:1.18)*page+.17*nod+.031*Math.sin(2*breath)-(standing?.105:.05)*start
      head.rotation.y+=(standing?1:-1)*(.164*page-.093*trace)-(standing?.04:-.05)*start+.021*Math.sin(2.3*breath)
      head.rotation.z-=.11*page+.04*Math.sin(1.3*breath)+(standing?.07:-.09)*cue(6.52,9.6,.68)
    }
  })

  for(const s of [-1,1]) {
    const considers=standing&&secondDiscussion&&s===1
    const elbow:Point=considers?[.217,1.079,.478]:standing?[s*.225-.024,.981,.333-.011*s]:
      s<0?[-.226-.013*reach,.812,.275+.022*tilt]:[.221+.008*reach,.812,.287-.032*reach]
    sleeve(s,elbow,skin)
    const arm=group(stage,...elbow)
    const gesturing=speaker && s===(secondDiscussion?1:-1)
    const writing=act==='scribe' && s===-1
    const forearm=group(arm)
    forearm.rotation.x=Math.PI/2
    // Tuck the open end of the moving forearm inside the elbow.
    const joint=writing?.035:leanTorso?.039:.040
    const bend=standing&&!considers?-.98:0
    limb(forearm,skin,[[0,joint,joint,0],[.025,.043,.041,0],[.054,.046,.042,0],
      [.082,.046,.040,0],[.101,.044,.0386,0],[.139,.037,.035,0],[.171,.032,.033,0],
      [.197,.028,.026,0],[.216,.027,.022,0],[.231,.029,.020,0],
      [.244,.034,.020,0],[.262,.038,.020,-.001],[.278,.036,.016,-.001],
      [.288,.032,.011,-.001],[.292,.024,.004,-.001]],cue?16:12,bend)
    if(person.bun) rod(arm,gold,[0,.002,.202],[0,.002,.216],.032,.030)
    // Hands rest flat on the table while the reader leans in.
    const hand=group(arm,0,0,.226)
    hand.rotation.x=bend
    handPose(hand,skin,s,writing,gesturing)
    arm.rotation.order='YXZ'
    if(gesturing) {
      arm.rotation.z=s*.98
      poses.push(time=>{
        if(cue) {
          // With the elbow planted, roll the palm flat over the ink,
          // follow one column, then give the listener room to answer.
          const point=cue(2.46,5.97,.86)
          const sweep=cue(3.7,5.93,1.1)
          const rest=cue(6.27,9.66,.97)+cue(12.14,13.72,.92)
          const accent=cue(.63,1.54,.45)+(.62+.31*Math.sin(.44*time))*cue(10.77,11.42,.48)
          arm.rotation.set(.076*point-(1-point)*(1.06-.44*accent-.86*rest+.047*Math.sin(2.7*time)),
            .28+.19*(1-point)+.28*sweep-.21*accent+.09*rest,
            -.98+.605*point-.24*accent+.31*rest,'YXZ')
          return
        }
        const t=time+phase, emphasis=.5+.5*Math.cos(1.05*t)
        arm.rotation.x=(secondDiscussion?-.36:-.63)-.43*emphasis-.07*Math.sin(t*4)
        arm.rotation.y=-s*(.28+.19*Math.cos(2*t))
      })
    } else if(considers) {
      arm.rotation.set(-.912,-1.42,.42,'YXZ')
    } else if(writing) {
      rod(arm,0xa96e36,[.014,.131,.203],[.033,-.036,.309],.004,.0028)
      rod(arm,ink,[.033,-.036,.309],[.034,-.045,.315],.0028,.0008)
      arm.rotation.x=.0079
      poses.push(time=>{
        const t=(time+phase)%4.6
        const lift=T.MathUtils.smoothstep(t,4.1,4.6)
        // The writer faces +Z. Advance a word towards −X, tracking the ink
        // along rows 1, 4, 2 and 3. Ease the elbow to flatten the nib's arc.
        const word=.446-t/4.6+lift, stroke=tau*(person.bun?9:12)*t/4.6
        arm.rotation.y=(person.bun?.227:.267+.015*tilt)+.118*word+.007*Math.sin(stroke)
        arm.position.z=elbow[2]+.012*word+.0015*Math.cos(stroke)
        arm.rotation.x=.0079+.0002*Math.sin(tau*13*t/4.6)-.072*Math.sin(lift*Math.PI)
      })
    } else {
      arm.rotation.y=-s*(standing?.15+.060*s:.32-.103*reach)
      arm.rotation.x=standing?1.04:.087
      if(leanTorso)elbows.push({side:s,elbow:arm.position.clone(),
        wrist:hand.position.clone().applyQuaternion(arm.quaternion).add(arm.position),
        fore:forearm.children[0] as T.Mesh})
    }
    if(gesturing||writing) {
      const fore=batch(arm,false,true)
      if(gesturing&&cue&&fore){
        // A small flex runs from little finger to index when the hand is
        // clear of the paper. Restore the measured fingertips before contact.
        const p=fore.getAttribute('position') as T.BufferAttribute
        const rest=p.array.slice()
        const tips:number[]=[]
        for(let i=0;i<p.count;i++)if(p.getZ(i)>.285)tips.push(i)
        poses.push(time=>{
          const raised=1-cue(2.03,6.45,.34)
          const flex=raised*(.42+.32*Math.sin(4.7*time)+.13*Math.sin(8*time))
          for(const i of tips){
            const x=rest[3*i]!,y=rest[3*i+1]!,z=rest[3*i+2]!
            const a=flex*T.MathUtils.smoothstep(z,.285,.336)*(.85-7*x)
            p.setXYZ(i,x*(1-.13*a),y-.021*a,z-.007*a*a)
          }
          p.needsUpdate=true
        })
      }
    }else costume.add(arm)
    if(!gesturing&&!considers) {
      const wrist=standing?.11:.21
      const angle=arm.rotation.y,dx=Math.sin(angle),dz=Math.cos(angle)
      const y=standing?.76:.764
      if(!writing) {
        const reach=standing?.217:.323
        shade(costume,elbow[0]+reach*dx,y,elbow[2]+reach*dz,.125,.094)
      }
      for(const [r,w,d] of [[wrist,.198,.218],[wrist+.064,.136,.116]] as const) {
        const stamp=shade(costume,elbow[0]+r*dx,y,elbow[2]+r*dz,w,d)
        // Follow the pen inside the table's existing contact-shadow batch.
        // Rebuild from its rest pose to avoid drift over a long visit.
        if(writing) stamp.userData.follow=(p:T.BufferAttribute,start:number)=>{
          const rest=p.array.slice(3*start,3*start+12)
          let last=angle,depth=elbow[2]
          poses.push(()=>{
            const a=arm.rotation.y
            if(a===last&&arm.position.z===depth)return
            last=a
            depth=arm.position.z
            const x=r*(Math.sin(a)-dx),z=r*(Math.cos(a)-dz)+depth-elbow[2]
            for(let i=0;i<4;i++){
              p.setX(start+i,rest[3*i]!+x)
              p.setZ(start+i,rest[3*i+2]!+z)
            }
            p.needsUpdate=true
          })
        }
      }
    }
  }
  if(weight){
    const tunic=batch(costume,true)
    if(tunic){
      const p=tunic.getAttribute('position') as T.BufferAttribute
      const rest=p.array.slice()
      const upper:number[]=[]
      for(let i=0;i<p.count;i++){
        const f=T.MathUtils.smoothstep(p.getY(i),.875,1.09)
        if(f)upper.push(i,f)
      }
      let last=0
      poses.push(()=>{
        const q=weight()
        if(last===q)return
        last=q
        for(let k=0;k<upper.length;k+=2){
          const i=upper[k]!,w=upper[k+1]!*q
          const x=rest[3*i]!
          p.setXYZ(i,x-.009*w,rest[3*i+1]!-.011*w,rest[3*i+2]!+(.029-.052*x)*w)
        }
        p.needsUpdate=true
      })
    }
  }
  if(leanTorso){
    // Each wrist stays planted. Solve the intersection of two spheres
    // about the shoulder and wrist, bending towards the original elbow.
    const body=batch(torso,true)!
    const p=body.getAttribute('position') as T.BufferAttribute
    const n=body.getAttribute('normal') as T.BufferAttribute
    const rest=p.array.slice(),base=n.array.slice()
    const {smoothstep}=T.MathUtils
    for(const {side,elbow,wrist,fore} of elbows){
      const shoulder=new T.Vector3(side*.179,neckY-.048,neckZ-.012)
      const upper=elbow.clone().sub(shoulder), lower=elbow.clone().sub(wrist)
      const a2=upper.lengthSq(),b2=lower.lengthSq()
      const pole=upper.clone().projectOnPlane(wrist.clone().sub(shoulder).normalize())
      const arm=upper.normalize(),ulna=lower.normalize()
      const start=new T.Vector3(),axis=start.clone(),joint=start.clone(),pt=start.clone(),ref=start.clone()
      const flex=new T.Quaternion(),turn=new T.Quaternion(),inverse=new T.Quaternion()
      const entries:number[]=[]
      for(let i=0;i<p.count;i++){
        const x=side*p.getX(i),y=p.getY(i)
        const w=(1-smoothstep(y,1.066,1.304))*smoothstep(x,.072,.151)*smoothstep(p.getZ(i),.14,.249)
        if(w>0)entries.push(i,w)
      }
      poses.push(()=>{
        start.copy(shoulder).applyQuaternion(torso.quaternion).add(torso.position)
        const d=axis.copy(wrist).sub(start).length()
        axis.divideScalar(d)
        const reach=(d*d+a2-b2)/(2*d)
        const height=Math.sqrt(Math.max(0,a2-reach*reach))
        joint.copy(pole).projectOnPlane(axis).setLength(height).addScaledVector(axis,reach).add(start)
        flex.setFromUnitVectors(ulna,pt.copy(joint).sub(wrist).normalize())
        inverse.copy(torso.quaternion).invert()
        turn.setFromUnitVectors(arm,pt.copy(joint).sub(start).normalize()).premultiply(inverse)
        joint.sub(torso.position).applyQuaternion(inverse)
        for(let k=0;k<entries.length;k+=2){
          const i=entries[k]!,w=entries[k+1]!
          pt.copy(ref.fromArray(rest,3*i)).sub(elbow).applyQuaternion(turn).add(joint).lerp(ref,1-w)
          p.setXYZ(i,pt.x,pt.y,pt.z)
          pt.copy(ref.fromArray(base,3*i)).applyQuaternion(turn).lerp(ref,1-w).normalize()
          n.setXYZ(i,pt.x,pt.y,pt.z)
        }
        p.needsUpdate=n.needsUpdate=true
      })
      // The forearm is already merged into the desk. Transform its first
      // rings in that batch, leaving the wrist crease and hand stationary.
      fore.userData.follow=(pos:T.BufferAttribute,offset:number,normal:T.BufferAttribute)=>{
        const count=fore.geometry.getAttribute('position').count
        const at=pos.array.slice(3*offset,3*(offset+count))
        const light=normal.array.slice(3*offset,3*(offset+count))
        const pin=wrist.clone().applyQuaternion(stage.quaternion).add(stage.position)
        const world=new T.Quaternion(),back=stage.quaternion.clone().invert()
        const weights=Array.from({length:count},(_,i)=>1-smoothstep(fore.geometry.attributes.position!.getY(i),.152,.219))
        poses.push(()=>{
          world.copy(stage.quaternion).multiply(flex).multiply(back)
          for(let i=0;i<count;i++){
            const w=weights[i]!
            if(!w)continue
            pt.copy(ref.fromArray(at,3*i)).sub(pin).applyQuaternion(world).add(pin).lerp(ref,1-w)
            pos.setXYZ(i+offset,pt.x,pt.y,pt.z)
            pt.copy(ref.fromArray(light,3*i)).applyQuaternion(world).lerp(ref,1-w).normalize()
            normal.setXYZ(i+offset,pt.x,pt.y,pt.z)
          }
          pos.needsUpdate=normal.needsUpdate=true
        })
      }
    }
  }
}

// A scholar waits beside the last writing table, reading from her roll.
function observer(stage:T.Group,poses:Pose[]) {
  const root=group(stage,observerPoint.x,0,observerPoint.z)
  root.rotation.y=observerAngle
  const skin=0xb7794e, linen=0xe3c998, sash=0xae4e33
  complexions.add(skin)
  const head=group(root,0,1.535,.056)
  face(head,poses,{skin,hair:0x301b16,tunic:linen,mantle:sash,bun:true},7,'observer')
  poses.push(t=>{
    const look=T.MathUtils.smoothstep(Math.sin(t*.67),.37,.88)
    head.rotation.y=.41*look+.112*Math.sin(2*t)
    head.rotation.x=.60-.44*look+.039*Math.cos(1.3*t)
  })
  rod(root,skin,[0,1.36,0],[0,1.485,.051],.06,.045)
  weave(root,linen,[[.088,.259,.22,0],[.25,.236,.204,0],[.625,.193,.148,0],[.72,.169,.123,0],
    [.915,.164,.112,0],[1.028,.132,.108,0]])
  const sleeve=robe(root,[0,1.36,0],0,linen,sash,7)
  weave(root,sash,[[.629,.208,.166,.004],[.87,.197,.145,.005],
    [1.019,.161,.138,0],[1.063,.154,.134,.005],[1.061,.121,.099,.004,.59]],.009)
  weave(root,gold,[[1.033,.163,.141,.002],[1.047,.162,.14,.003]],.009)
  for(const s of [-1,1]) {
    const foot=s*.055
    ball(root,leather,s*.091,.021,foot+.046,.052,.018,.119)
    ball(root,skin,s*.091,.047,foot+.043,.043,.023,.116)
    rod(root,skin,[s*.091,.041,foot],[s*.099,.182,foot],.032,.049)
    const elbow:Point=[s*.236,1.056,.093]
    sleeve(s,elbow,skin)
    rod(root,skin,elbow,[s*.175,1.153,.314],.039,.026)
    const grip=group(root,s*.156,1.166,.336)
    grip.rotation.x=-.916
    ball(grip,skin,s*.023,.003,.006,.029,.03,.043)
    rod(grip,skin,[s*.016,.018,.009],[-s*.029,.014,.056],.015,.01)
    for(let f=0;f<4;f++) {
      const z=(f-1)*.015
      const q:Point=[s*.035,-.015,z]
      const r:Point=[s*.008,-.031,z+.004]
      rod(grip,skin,[s*.041,.007,z],q,.011,.009)
      rod(grip,skin,q,r,.009,.008)
      rod(grip,skin,r,[-s*.018,-.026,z+.005],.008,.006)
    }
    rod(root,0xd4ac77,[s*.156,1.126,.305],[s*.156,1.295,.435],.024)
    rod(root,0x502f1f,[s*.156,1.125,.304],[s*.156,1.296,.436],.015)
  }
  const sheet=box(root,0xffe0ab,0,1.21,.37,.31,.006,.213)
  sheet.rotation.x=-.916
  sheet.userData.paper=true
  shade(root,0,0,0,1.03,.94)
  batch(root,true)
}

export function createScholars(scene:T.Scene) {
  // Unpainted faces share one white texel. Keep the atlas isotropic,
  // since anisotropic filtering of that zero-area footprint can return
  // black fragments on some drivers. Paper and wood still use mipmaps.
  paint.map??=writingAtlas()
  const root=group(scene)
  root.name='The Mouseion • working tables'
  root.userData.observation='A reader studies an open roll.'
  const poses:Pose[]=[]
  const elder:Scholar={skin:0xaf7050,hair:0x998577,tunic:0xefe1bf,mantle:0x993d21,beard:true,elder:true}
  const pupil:Scholar={skin:0x93512e,hair:0x2c180e,tunic:0x837a4e,mantle:0x4b3928,beard:true}
  const readers:Scholar[]=[
    {skin:0x955331,hair:0x341b12,tunic:0xd9cec1,mantle:0x455867,bun:true,fillet:true,posture:[.92,.9]},
    {skin:0xc1865a,hair:0x48332c,tunic:0x83939a,mantle:0x844a32,beard:true,posture:[-.84,-.86]},
    {skin:0x70402c,hair:0x211916,tunic:0xb47d4e,mantle:0x52352e,posture:[.54,-.69]},
    {skin:0xb87543,hair:0x2d160c,tunic:0xceb08a,mantle:0x954723,bun:true,posture:[-.33,.34]}
  ]
  function station(x:number,z:number,angle:number,index:number) {
    const table=group(root,x,0,z)
    table.rotation.y=angle
    const wood=group(table)
    desk(wood,index)
    shade(wood,0,.001,0,2.25,1.67)
    const debate=index===0||index===5
    table.userData.observation=debate?'Two scholars weigh a passage on the roll.':'A scribe copies the text with a reed pen.'
    const scribe=group(table,0,0,-.59)
    const speaker:Scholar={skin:0xad683d,hair:0x372318,tunic:0xe2c28b,mantle:0x455a5e,bun:true,fillet:true}
    const scholar=index===0?elder:index===5?speaker:readers[index-1]!
    const cue=index?undefined:exchange(poses)
    figure(scribe,poses,scholar,debate?'speaker':'scribe',index*1.94,cue)
    if(debate) {
      const listener=group(table,.04,0,.658)
      listener.rotation.y=Math.PI
      figure(listener,poses,index?{...pupil,skin:0xb27c4e,tunic:0xb15c3e,hair:0x5b3620}:pupil,'listener',index*1.94+.43,cue)
    }
    batch(table,true)
    if(cue) {
      const contact=shade(table,0,.764,-.082,.215,.16)
      poses.push(()=>{
        const weight=cue(3,5.97,.32)
        contact.visible=weight>0
        if(!weight)return
        contact.scale.setScalar(weight)
        const sweep=cue(3.7,5.93,1.1)
        contact.position.set(-.15+.073*sweep,.765,-.066-.035*sweep)
      })
    }
  }
  stations.forEach(([x,z,angle],index)=>station(x,z,angle,index))
  observer(root,poses)
  // Static local visibility on the figures. The data follows draw order,
  // including separate joints. Suppress stale patches during art revisions.
  const bytes=atob(obscurance)
  let index=0,offset=0
  root.traverse(child=>{
    if(!(child instanceof T.Mesh)||child.material.transparent)return
    const geometry=child.geometry as T.BufferGeometry
    const n=geometry.attributes.position!.count
    const baked=layout[index++]??0
    const values=new Uint8Array(n)
    if(n===baked)for(let j=0;j<n;j++){
      const k=offset+j
      values[j]=((bytes.charCodeAt(k>>1)>>((k&1)*4))&15)*17
    }
    geometry.setAttribute('skyOcc',new T.Uint8BufferAttribute(values,1,true))
    offset+=baked
  })
  for(const pose of poses) pose(0)
  return (time:number,reduced:boolean)=>{
    for (const pose of poses) pose(reduced?0:time)
  }
}
