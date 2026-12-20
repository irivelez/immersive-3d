import type { Contact, Ear, SoundFrame } from './world'

// Use the same physical contacts as the score, even when muted. Group an
// uninterrupted cadence into one phrase so a screen reader need not announce
// each footfall. Use the live eye to resolve direction after a turn.
export function direction(ear:Ear, source:Contact) {
  const bearing=Math.atan2(source.x-ear.x,ear.z-source.z)-ear.yaw
  const side=Math.sin(bearing), front=Math.cos(bearing)
  if(Math.abs(side)<.48)return front>0?'ahead':'behind you'
  const where=side>0?'right':'left'
  if(Math.abs(front)<.46)return 'to your '+where
  return (front>0?'ahead on the ':'behind on the ')+where
}

export function createCaptions(container:HTMLElement) {
  let reader:Contact | undefined
  let visitor=-Infinity
  let prior=''
  function set(value:string) {
    if(value===prior)return
    prior=value
    container.textContent=value
  }
  function clear() {
    reader=undefined
    visitor=-Infinity
    set('')
  }
  function update({time,contacts,ear}:SoundFrame) {
    for(const contact of contacts) {
      if(contact.owner==='reader')reader=contact
      else visitor=contact.time
    }
    const footsteps=time-visitor<.79?'Your footsteps':''
    let other=''
    if(reader&&time-reader.time<(reader.foot==='hand'?1.25:.76)) {
      const sound=reader.foot==='hand'?'The reader touches a tag':'The reader’s sandals'
      other=sound+' '+direction(ear,reader)
    }
    set(footsteps&&other?footsteps+' · '+other:footsteps||other)
  }
  return {update,clear}
}
