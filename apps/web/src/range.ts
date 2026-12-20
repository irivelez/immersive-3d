// A touch may land on a range even just outside its box. Some browsers
// move the thumb on touchstart, before the finger starts scrolling. Keep
// that tentative input out of the model, chime and reading history.
export function guardRange(range:HTMLInputElement) {
  let touch:{id:number;x:number;y:number;start:string;pending:string;scroll:boolean}|undefined
  range.addEventListener('pointerdown',e=>{
    if(!e.isPrimary)return
    touch=e.pointerType==='touch'?{
      id:e.pointerId,x:e.clientX,y:e.clientY,start:range.value,pending:range.value,scroll:false,
    }:undefined
  })
  range.addEventListener('input',e=>{
    if(!touch||!e.isTrusted)return
    e.stopImmediatePropagation()
    touch.pending=range.value
    range.value=touch.start
  },true)
  function commit() {
    const t=touch
    touch=undefined
    if(!t||t.scroll||t.pending===t.start)return
    range.value=t.pending
    range.dispatchEvent(new Event('input',{bubbles:true}))
  }
  range.addEventListener('pointermove',e=>{
    if(!touch||e.pointerId!==touch.id||touch.scroll)return
    const dx=Math.abs(e.clientX-touch.x),dy=Math.abs(e.clientY-touch.y)
    if(Math.max(dx,dy)<6)return
    if(dy>=dx) touch.scroll=true
    else commit()
  })
  range.addEventListener('pointerup',e=>{if(touch?.id===e.pointerId)commit()})
  range.addEventListener('pointercancel',e=>{if(touch?.id===e.pointerId)touch=undefined})
  range.addEventListener('keydown',()=>{touch=undefined})
}
