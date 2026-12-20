import { hall, type Contact, type Ear, type Point, type SoundFrame } from './world'
import { columns, stations, exchangeTime } from './layout'
import { readerFoot, readerTiming } from './gait'

// The authored left heel settles here after any local yield. Wall time
// and the number of audible strikes both change if the visitor interrupts.
const shelfHeel = readerFoot(readerTiming.last, 'left')
export function finalPlant(hit:Contact) {
  return hit.owner === 'reader' && hit.reason === 'gait' && hit.foot === 'left' &&
    Math.hypot(hit.x - shelfHeel.x, hit.z - shelfHeel.z) < .001
}

// The visitor, reader and room have separate random sequences. Silencing one
// track during an offline study cannot change the texture of another.
function sequence(seed:number) {
  return () => {
    seed ^= seed << 13
    seed ^= seed >>> 17
    seed ^= seed << 5
    return (seed >>> 0) / 4294967296
  }
}
type Dice = () => number
const tau = Math.PI * 2
const clamp = (v:number) => Math.max(0, Math.min(1, v))

/** Small one-shot resonators driven by noise or a pulse. Decay is the
 * amplitude time constant in seconds. A new excitation for each gesture. */
function material(ctx:BaseAudioContext, random:Dice, length:number) {
  const rate = ctx.sampleRate
  const buffer = ctx.createBuffer(1, Math.ceil(length * rate), rate)
  const pcm = buffer.getChannelData(0)
  const pitch = .94 + .12 * random()
  function grain(at:number, attack:number, decay:number, hz:number, q:number, level:number) {
    // Constant-peak bandpass. Excitation pressure rises, releases, then
    // the material rings freely. Vary Q independently of the burst length.
    const w = tau * Math.min(.42, hz * pitch / rate)
    const a = Math.sin(w) / (2 * q)
    const k = a / (1 + a), b = 2 * Math.cos(w) / (1 + a), c = (a - 1) / (1 + a)
    const rise = Math.exp(-1 / (attack * rate)), fall = Math.exp(-1 / (decay * rate))
    let y = 0, z = 0, v = 1, u = 1
    const end = Math.min(pcm.length, Math.ceil((at + decay * 8) * rate))
    for (let i = Math.round(at * rate); i < end; i++) {
      const next = b * y + c * z + (2 * random() - 1) * k
      pcm[i] = pcm[i]! + level * (next - z) * (1 - u) * v
      z = y
      y = next
      u *= rise
      v *= fall
    }
  }
  function mode(at:number, hz:number, decay:number, level:number, end=hz) {
    const w = tau * hz / rate, r = Math.exp(-1 / (decay * rate))
    const finish = 2 * r * Math.cos(tau * end / rate), c = -r * r
    const bend = 1 - Math.exp(-1 / (rate * .022)), rise = Math.exp(-1 / (rate * .0012))
    let b = 2 * r * Math.cos(w), attack = 1
    let y = level * Math.sin(w), z = 0
    for (let i = Math.round(at * rate); i < pcm.length; i++) {
      pcm[i] = pcm[i]! + y * (1 - attack)
      attack *= rise
      b += (finish - b) * bend
      const next = b * y + c * z
      z = y
      y = next
    }
  }
  return {buffer, grain, mode}
}

function paper(sound:ReturnType<typeof material>, random:Dice) {
  const {grain, mode} = sound
  // A short bend followed by small clusters of fibre snaps.
  const fold = .024 + random() * .018
  mode(0, 490 + 140 * random(), .009, .019, 392)
  grain(0, .003, .016, 870, 1.8, .2)
  grain(.008, .013, .036, 1900, 1.22, .131)
  grain(fold, .021, .035, 3800, 1.34, .089)
  for (let i = 0; i < 4; i++) {
    const t = fold + i * .026 + .019 * random()
    for (let n = 0; n < 5; n++) {
      grain(t + random() * .016, .00019, .001, 2480 + random() * 3500, .9, .13 * random())
    }
  }
}

function step(ctx:BaseAudioContext, hit:Contact, random:Dice) {
  const sound = material(ctx, random, .3)
  const {buffer, grain, mode} = sound
  const left = hit.foot === 'left'
  if (hit.foot === 'hand') {
    paper(sound, random)
  } else if (hit.owner === 'visitor') {
    // A steeper step lands harder on the heel and rolls further before
    // the forefoot bears weight. The inside edge makes a quieter rub.
    const angle = random(), pitch = (left ? .94 : 1.04) * (.95 + random() * .1)
    const heel = .86 + .63 * angle
    const sole = 1.35 - .6 * angle
    const roll = .046 + .051 * angle + .012 * random()
    const rub = (left ? .86 : 1.09) * (.39 + .94 * random() ** 2)
    mode(0, pitch * 98, .022, .065 * heel)
    mode(.004 * random(), pitch * 158, .019, -.046 * heel)
    mode(.0025, pitch * 241, .011, .035 * heel)
    grain(.003, .005, .018, 194 + 36 * angle, 2.17, .52 * heel)
    grain(0, .002, .009, 496, 1.91, .283 * heel)
    grain(.0015, .001, .007, 711 + 273 * random(), 2.46, .167 * heel)
    mode(roll, pitch * 149, .014, .052 * sole)
    grain(roll, .007, .019, 362 + 44 * angle, 1.74, .34 * sole)
    grain(roll + .006, .004, .009, 963 + 166 * random(), 1.94, .159 * sole)
    grain(roll - .016, .012, .017, 1180, 1.72, .104 * rub)
    grain(roll + .009, .005, .013, 721, 2.34, .193 * rub)
    const span = .033 + .035 * random()
    for (let i = 0; i < 16; i++) {
      grain(roll + .001 + random() * span, .0004, .0023, 863 + random() * 1863, 2.4, .128 * random() * rub)
    }
  } else {
    const plant = finalPlant(hit), angle = random(), slide = random()
    const heel = (left ? .9 : 1) * (.91 + .56 * angle)
    // Longer slides catch on the rough stone as the toe takes weight.
    // Keep the bright scrape under the foot and let the pressure fall.
    const grip = clamp(3 * (slide - .45))
    const slip = (left ? 1.08 : .93) * (.71 + .79 * slide) * (plant ? .45 : 1)
    const load = .008 + .015 * random()
    const toe = .032 + .027 * angle + .022 * random()
    const pitch = (left ? .93 : 1.04) * (.94 + .12 * random())

    // A flexible edge touches down before the foot begins to press
    // through the softer leather.
    mode(0, 274 * pitch, .015, .023 * heel)
    mode(.003, 413 * pitch, .007, -.017 * heel)
    grain(0, .004, .012, 654 * pitch, 2.82, .208 * heel)
    mode(load, 157 * pitch, .02, .042 * heel)
    grain(load - .007, .009, .023, 218, 1.83, .536 * heel)
    grain(toe, .009, .024, 368, 1.85, .43 - .16 * angle * grip)
    grain(toe + .003, .004, .017, 791 * pitch, 2.61, .111)

    // Uneven friction across the floor. A broad ridge breaks into
    // finer scratches as the toe comes to rest.
    const rate = ctx.sampleRate, pcm = buffer.getChannelData(0)
    function drag(at:number, length:number, force:number, freq:number, settle=0) {
      const first = Math.round(at * rate)
      const n = Math.min(pcm.length - first, Math.round(length * rate))
      const w = tau * Math.min(.32, freq / rate)
      const d = Math.sin(w) / 3.4
      const a = 2 * Math.cos(w) / (1 + d), b = (d - 1) / (1 + d), k = d / (1 + d)
      const slow = 1 - Math.exp(-tau * 34 / rate), fast = 1 - Math.exp(-tau * 270 / rate)
      let v = 0, u = 0, p = .25, r = 0
      for (let i = 0; i < n; i++) {
        const t = i / n
        const release = 1 + settle * (2 * (1 - t) * (1 - t) - 1)
        const pressure = 4 * t * (1 - t) * release
        p += slow * (random() * 15 - 7 - p)
        r += fast * (random() * 7 - 3 - r)
        const x = a * v + b * u + k * (2 * random() - 1)
        const index = first + i
        pcm[index] = pcm[index]! + (x - u) * pressure * force * Math.max(0,p) * Math.max(0,r)
        u = v
        v = x
      }
    }
    drag(.001, load + .025, .068 * heel, 1247 * pitch)
    drag(.003, toe + .027, .051 * heel, 2220 * pitch)
    drag(toe - .007, .063 + .066 * slide, .064 * slip, 1440 * pitch, .5 * grip)
    drag(toe * (1 - .8 * grip) + .028 * random(), .087 + .085 * slide, .049 * slip, 2893 * pitch, grip)
  }
  return buffer
}

function direction(ear:Ear, point:Point, y:number) {
  const dx = point.x - ear.x, dz = point.z - ear.z, dy = y - ear.y
  const distance = Math.max(.05, Math.hypot(dx, dy, dz))
  const s = Math.sin(ear.yaw), c = Math.cos(ear.yaw)
  const pan = .91 * (c * dx + s * dz) / distance
  const front = ((s * dx - c * dz) * Math.cos(ear.pitch) + dy * Math.sin(ear.pitch)) / distance
  return {distance, pan, front}
}

// A distant two-part call over the water. Related pitches, breath noise,
// a slow upturn and a quicker fall on the shorter answering note.
function seabird(ctx:BaseAudioContext, random:Dice) {
  const rate = ctx.sampleRate
  const {buffer, grain} = material(ctx, random, 1.12)
  const samples = buffer.getChannelData(0)
  const pitch = 726 + 70 * random()
  for (let part = 0; part < 2; part++) {
    const start = part ? .49 + random() * .07 : 0
    const n = Math.floor(rate * (part ? .34 : .45))
    const offset = Math.round(rate * start)
    let phase = 0, drift = 0
    for (let i = 0; i < n; i++) {
      const t = i / n
      const arch = .86 + .26 * Math.sin(Math.PI * Math.sqrt(t)) - .24 * t * t
      drift += .03 * ((random() - .5) - drift)
      phase += tau * pitch * (part ? .87 : 1) * (arch + .16 * drift + .01 * Math.sin(39 * t)) / rate
      const voice = Math.sin(phase) + .46 * Math.sin(2 * phase) + .28 * Math.sin(3 * phase)
      samples[offset + i] = (part ? .54 : 1) * Math.sin(Math.PI * t) ** 2 * (1 - .3 * t) * voice
    }
    grain(start, .075, .106, 1270, 2.8, 1.4)
  }
  return buffer
}

/** Generated diffuse field after the early specular returns. Two independent,
 * progressively darker channels, normalized by energy, never by peak. */
function stone(ctx:BaseAudioContext, random:Dice) {
  const rate = ctx.sampleRate
  const ir = ctx.createBuffer(2, Math.ceil(rate * .83), rate)
  for (let channel = 0; channel < 2; channel++) {
    const pcm = ir.getChannelData(channel)
    let low = 0, energy = 0
    for (let i = Math.round(rate * .035); i < pcm.length; i++) {
      const t = i / rate - .035
      low += (.58 / (1 + 8 * t)) * (2 * random() - 1 - low)
      const x = low * Math.min(1, t * 60) * Math.exp(-t * 7.1)
      energy += x * x
      pcm[i] = x
    }
    const scale = .71 / Math.sqrt(energy)
    for (let i = 0; i < pcm.length; i++) pcm[i] = pcm[i]! * scale
  }
  const room = ctx.createConvolver()
  room.normalize = false
  room.buffer = ir
  return room
}

const focus = (p:AudioParam, x:number, at:number, seconds=.055) => p.setTargetAtTime(x, at, seconds)

/** The same renderer accepts a live or offline Web Audio clock. Every update
 * carries a simulation stamp and the matching audio time of the visible pose. */
export function createScore(ctx:BaseAudioContext, seed = 0x41e7a) {
  const ambient = sequence(seed ^ 57), visitor = sequence(seed ^ 131), reader = sequence(seed ^ 79)
  const desk = sequence(seed ^ 207), hands = sequence(seed ^ 211), bird = sequence(seed ^ 329)
  const master = ctx.createGain()
  master.gain.value = 0
  master.connect(ctx.destination)
  const room = stone(ctx, sequence(seed ^ 297))
  room.connect(master)
  function gain(level:number) {
    const g = ctx.createGain()
    g.gain.value = level
    return g
  }
  function source(buffer:AudioBuffer) {
    const s = ctx.createBufferSource()
    s.buffer = buffer
    return s
  }
  function place(signal:AudioNode, level:number, pan:number) {
    const p = ctx.createStereoPanner()
    p.pan.value = pan
    const g = gain(level)
    signal.connect(g).connect(p).connect(master)
    return {pan:p.pan, gain:g.gain}
  }
  // Short sounds keep their world positions as the listener moves. Keep
  // their original delays to avoid pitch sweeps on inspection cuts.
  const moving: {until:number; aim:(ear:Ear, at:number, close:boolean)=>void}[] = []
  function hit(contact:Contact, ear:Ear, at:number, close:boolean) {
    const own = contact.owner === 'visitor', hand = contact.foot === 'hand'
    const random = own ? visitor : reader
    const y = hand ? 1.4765 : .02
    const {distance, pan, front} = direction(ear, contact, y)
    const weight = .91 + .17 * random()
    const falloff = (d:number, close:boolean) =>
      weight * (close ? .35 : 1) * (hand ? 1.63 : 2.42) / (1 + .2 * d)
    const tone = (d:number, side:number) =>
      Math.min(ctx.sampleRate * .44, (8000 + side * 2100) / (1 + .053 * d))
    const level = own ? weight : falloff(distance, close)
    const s = source(step(ctx, contact, random))
    const filter = ctx.createBiquadFilter()
    filter.frequency.value = own ? 5100 : tone(distance, front)
    const direct = s.connect(filter)
    const dry = place(direct, level, own ? (contact.foot === 'left' ? -.085 : .085) : pan)
    if (!own) moving.push({until:at + .3, aim(ear, now, close) {
      const p = direction(ear, contact, y)
      focus(dry.pan, p.pan, now, .027)
      focus(dry.gain, falloff(p.distance, close), now)
      focus(filter.frequency, tone(p.distance, p.front), now)
    }})

    // Image sources at the shelf wall and under the lintel / high ceiling.
    // Delay is path DIFFERENCE. Attacks stay on the visible contact.
    const wall = contact.z > -1.7 ? 2.1 : hall.shelfX
    const height = contact.z > -1.7 ? hall.lintel : hall.ceiling
    const late = own ? .141 : .20 + .25 * clamp(distance / 13)
    direct.connect(gain(level * late)).connect(room)
    function reflect(point:Point, height:number) {
      const image = direction(ear, point, height)
      const copy = ctx.createDelay(.1)
      copy.delayTime.value = Math.max(.002, (image.distance - distance) / 343)
      const shelf = ctx.createBiquadFilter()
      shelf.frequency.value = 2480
      const wet = place(direct.connect(copy).connect(shelf),
        level * (own ? .18 : .20) * distance / image.distance, image.pan)
      moving.push({until:at + .35, aim(ear, now) {
        focus(wet.pan, direction(ear, point, height).pan, now)
      }})
    }
    reflect({x:2 * wall - contact.x, z:contact.z}, y)
    reflect(contact, 2 * height - y)
    s.start(at)
  }

  const noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 6.7), ctx.sampleRate)
  const white = noise.getChannelData(0)
  for (let i = 0; i < white.length; i++) white[i] = ambient() * 2 - 1
  function bed(hz:number, rate:number) {
    const s = source(noise)
    s.loop = true
    s.playbackRate.value = rate
    const f = ctx.createBiquadFilter()
    f.frequency.value = hz
    f.Q.value = -3
    const p = place(s.connect(f), 0, 0)
    s.start(0, ambient() * 6)
    return {...p, cutoff:f.frequency}
  }
  const water = bed(380, .87), foam = bed(2080, 1.13), air = bed(660, .71)
  const farWash = bed(990, .64)
  const quay = {x:-14,z:-6}, inlet = {x:-11,z:-22}
  let nextPen = 0, lastDial = -1, lastRub = -1, lastChime = -1
  let nextCall = 4.37, previous = -1
  function update(frame:SoundFrame, at:number) {
    const {ear, time, close} = frame
    if (time < previous) {
      nextPen = time
      nextCall = time + 4.37
    }
    // One small, localised contact. The finger lands, then the page
    // brushes as it moves sideways. Never replay a missed sweep on resume.
    if(previous>=0&&time>previous&&time-previous<.4&&!close&&!frame.still) {
      const before=exchangeTime(previous),phase=exchangeTime(time)
      const press=before<3.35&&phase>=3.35
      const sweep=before<4.07&&phase>=4.07
      if(press||sweep){
        const [x,z]=stations[0]!
        const {distance,pan}=direction(ear,{x,z},.764)
        if(distance<4.5){
          const voice=material(ctx,desk,press?.19:.44)
          if(press){
            voice.mode(.004,336,.022,.037)
            voice.grain(.001,.002,.014,1110,1.3,.24)
            voice.grain(.012,.004,.026,2860,1.1,.16)
          }else{
            for(let k=0;k<7;k++){
              const t=k*.04+.014*desk()
              voice.grain(t,.015,.035,2030+1480*desk(),1.35,.12-.009*k)
              voice.grain(t+.012,.004,.026,880+420*desk(),.7,.09)
            }
          }
          const s=source(voice.buffer), level=.94*(1-distance/4.5)**2
          place(s,level,pan)
          s.connect(gain(level*.17)).connect(room)
          s.start(at)
        }
      }
    }
    previous = time
    for (let i = moving.length - 1; i >= 0; i--) {
      const voice = moving[i]!
      if (at > voice.until) moving.splice(i, 1)
      else voice.aim(ear, at, close)
    }
    for (const contact of frame.contacts) {
      hit(contact, ear, Math.max(ctx.currentTime, at + (contact.time - time)), close)
    }
    // A broad shore through narrow openings. Shafts chiefly attenuate spray
    // when passing close to them. Lower waves carry through the entrance.
    const door = clamp((ear.z + 3.4) / 3.8)
    let pier = 0
    if (ear.x < -1) {
      for (const c of columns) if (c.x < 0) {
        pier = Math.max(pier, clamp((1.58 - Math.abs(c.z - ear.z)) / 1.15))
      }
      pier *= clamp((-ear.x - 1) / 2.2)
    }
    const shore = (close ? .34 : 1) * (1 - .5 * door) * 5 / (9.3 + ear.x)
    const swell = .52 + .26 * Math.sin(time * .84) + .22 * Math.sin(1.43 * time + 2)
    const wash = .5 + .28 * Math.sin(time * .61 + 1) - .22 * Math.sin(time * 1.56)
    const near = direction(ear, quay, .45), far = direction(ear, inlet, .45)
    focus(water.pan, .44 * (near.pan + far.pan), at)
    focus(foam.pan, near.pan, at)
    focus(farWash.pan, far.pan, at)
    focus(water.gain, shore * (.143 + .13 * swell), at, .17)
    focus(foam.gain, shore * (.015 + .036 * swell * swell) * (1 - .46 * pier), at, .14)
    focus(foam.cutoff, (1710 + 860 * swell + 380 * near.front) * (1 - .43 * pier - .31 * door), at, .2)
    focus(farWash.gain, shore * (.03 + .06 * wash) * (1 - .32 * pier), at, .2)
    focus(air.gain, close ? .012 : .024, at, .1)
    if (time >= nextCall) {
      nextCall = time + 22 + 17 * bird()
      if (!close) {
        const s = source(seabird(ctx, bird))
        const site = bird() > .46 ? quay : inlet
        const call = place(s, shore * .02, direction(ear, site, 3).pan)
        s.connect(gain(shore * .007)).connect(room)
        moving.push({until:at + 1.12, aim(ear, now, close) {
          focus(call.pan, direction(ear, site, 3).pan, now)
          focus(call.gain, close ? .001 : shore * .02, now)
        }})
        s.start(at)
      }
    }
    if (time >= nextPen) {
      nextPen = time + .19 + ambient() * .3
      for (let i = 1; i < stations.length - 1; i++) {
        const [x,z] = stations[i]!
        const {distance, pan} = direction(ear, {x,z}, .76)
        if (distance > 5.7 || (time + i * 1.94) % 4.6 > 4 || ambient() < .33) continue
        const nib = material(ctx, ambient, .17)
        nib.grain(0, .015, .042, 3040 + 1600 * ambient(), 1.3, .13)
        const s = source(nib.buffer)
        place(s, (close ? .12 : .42) * (1 - distance / 5.7) ** 2, pan)
        s.start(at)
      }
    }
  }
  function dial(at:number) {
    if (at - lastDial < .063) return
    lastDial = at
    const {buffer, mode, grain} = material(ctx, hands, .13)
    mode(0, 1160 + hands() * 55, .013, .029)
    grain(0, .002, .023, 2210, 1.6, .1)
    const s = source(buffer)
    place(s, 1, 0)
    s.start(at)
  }
  function rub(at:number) {
    if (at - lastRub < .058) return
    lastRub = at
    const sound = material(ctx, hands, .22)
    paper(sound, hands)
    const s = source(sound.buffer)
    place(s, .71, .12)
    s.start(at)
  }
  function chime(at:number) {
    if (at - lastChime < .45) return
    lastChime = at
    const {buffer, mode, grain} = material(ctx, hands, 2.5)
    grain(0, .0008, .012, 2410, 1, .092)
    mode(0, 438, .36, .062)
    mode(0, 441.2, .31, .02)
    mode(0, 674, .31, .031)
    mode(0, 1199, .19, .029)
    mode(0, 1974, .094, .018)
    mode(0, 3060, .042, .01)
    const s = source(buffer)
    s.connect(master)
    s.connect(gain(.13)).connect(room)
    s.start(at)
  }
  function volume(on:boolean, at:number) {
    master.gain.cancelScheduledValues(at)
    focus(master.gain, on ? 1.8 : 0, at, on ? .022 : .01)
    if (!on) master.gain.setValueAtTime(0, at + .11)
  }
  return {update, volume, rub, dial, chime}
}

/** No context, buffers or audio nodes before a deliberate gesture. The
 * simulation continues to consume contacts while this output is closed. */
export function createSound(onChange?:(enabled:boolean)=>void) {
  let ctx:AudioContext | undefined
  let score:ReturnType<typeof createScore> | undefined
  let enabled = false, wanted = false, paused = false, request = 0, disposed = false
  const audible = () => enabled && !paused && !document.hidden && ctx?.state === 'running'
  function volume() {
    if (ctx && score) score.volume(audible(), ctx.currentTime)
  }
  function set(on:boolean) {
    wanted = enabled = on
    volume()
    onChange?.(on)
  }
  async function toggle() {
    if (disposed) return false
    const id = ++request
    if (wanted) {
      set(false)
      return false
    }
    wanted = true
    try {
      if (!ctx || ctx.state === 'closed') {
        ctx = new AudioContext({latencyHint:'interactive'})
        score = undefined
        // Follow the default device. If a sink change interrupts playback,
        // clear the switch so the next gesture can start the context again.
        ctx.onstatechange = () => {
          if (enabled && !document.hidden && ctx?.state !== 'running') set(false)
        }
      }
      score ??= createScore(ctx)
      await ctx.resume()
      if (request === id) set(ctx.state === 'running')
    } catch {
      if (request === id) set(false)
    }
    return enabled
  }
  const visibility = () => {
    if (enabled && !document.hidden && ctx && ctx.state !== 'running') {
      const id = request
      ctx.resume().then(() => { if (id === request) set(ctx?.state === 'running') },
        () => { if (id === request) set(false) })
    } else volume()
  }
  document.addEventListener('visibilitychange', visibility)
  return {
    toggle,
    update(frame:SoundFrame) {
      if (ctx && audible()) score?.update(frame, ctx.currentTime)
    },
    pause(value:boolean) {
      if (paused !== value) {
        paused = value
        volume()
      }
    },
    dial() { if (ctx && audible()) score?.dial(ctx.currentTime) },
    rub() { if (ctx && audible()) score?.rub(ctx.currentTime) },
    chime() { if (ctx && audible()) score?.chime(ctx.currentTime) },
    dispose() {
      disposed = true
      request++
      wanted = enabled = false
      document.removeEventListener('visibilitychange', visibility)
      if (ctx && ctx.state !== 'closed') void ctx.close().catch(() => {})
    },
  }
}
