// Drawing units are metres, in the simulation’s XZ plane. Keep the
// static visitor print and film companion on the same floor plan.
const n=x=>+x.toFixed(5)
function ticks(count,radius,length) {
  return Array.from({length:count},(_,i)=>
    `<path transform="rotate(${i*360/count})" d="M${radius} 0h-${length}"/>`).join('')
}
function footprint({kind,x,z,width,depth,angle,rim}) {
  const w=width+2*rim, d=depth+2*rim
  let fill='#e1d3b9', stroke='#8a795f', detail=''
  switch (kind) {
    case 'wall': case 'vestibule': case 'back': case 'jamb': case 'garden':
      fill='url(#stone)'
      break
    case 'leaf': case 'trim': case 'handle': case 'boss':
      fill='#6c8885'
      stroke='#486765'
      break
    case 'base':
      fill='#f1e6d1'
      detail=`<circle r=".495" fill="#e1d3b9"/><circle r=".406"/>${ticks(24,.48,.043)}`
      break
    case 'bronze':
      fill='#dbb873'
      stroke='#715327'
      detail=`<circle r=".756"/><circle r=".54"/>${ticks(48,.738,.087)}`
      break
    case 'seat': case 'listener': case 'observer':
      fill='#d2ccba'
      detail='<circle r=".122" fill="#988e74"/>'
      break
    case 'desk':
      fill='#d0b592'
      detail='<rect x="-.30" y="-.236" width=".6" height=".29" fill="#fdf8ec"/><path d="M-.228 -.23V.05 M.228 -.23V.05"/>'
      break
    case 'stacks':
      fill='#dcc5a5'
      detail=Array.from({length:17},(_,i)=>`<path d="M-.35 ${n(12.5-i*25/16)}h.7"/>`).join('')
      break
    case 'ladder':
      fill='#f7eddc'
      detail='<path d="M-.2 -.26v.52M0 -.26v.52M.2 -.26v.52"/>'
      break
    case 'rail':
      fill='#ae8752'
      break
    case 'sea':
      fill='#c3d8d3'
      stroke='#728e89'
  }
  return `<g transform="translate(${n(x)} ${n(z)}) rotate(${n(-angle*180/Math.PI)})" stroke="${stroke}" fill="none">
  <rect x="${n(-w/2)}" y="${n(-d/2)}" width="${n(w)}" height="${n(d)}" rx="${rim}" fill="${fill}"/>${detail}
</g>`
}
export const patterns=`  <pattern id="stone" width=".17" height=".17" patternUnits="userSpaceOnUse">
    <rect width=".17" height=".17" fill="#e2dccc"/>
    <path d="M0 .17L.17 0" stroke="#c8bfaa" stroke-width=".017"/>
  </pattern>
  <pattern id="floor" width=".9167" height=".9167" patternUnits="userSpaceOnUse">
    <rect width=".9167" height=".9167" fill="#f7efe1"/>
    <path d="M0 .9167V0H.9167" fill="none" stroke="#ddd0b8" stroke-width=".018"/>
  </pattern>
`
export const floorGeometry=footprints=>`    <path d="M-5.15 -28H5.55V-1.65H5.12V4H-5.12V-1.65H-5.15Z" fill="url(#floor)"/>
    <path d="M-1.85 4V-28M1.85 4V-28" stroke="#bf9c61" stroke-width=".021"/>
    ${footprints.map(footprint).join('\n    ')}
`
