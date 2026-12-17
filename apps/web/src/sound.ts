import { hall, type Phase } from './world'
import { readerPath, readerTiming } from './gait'

/** Entirely local. Even the AudioContext waits for the sound control. */
export function createSound() {
  let room: ReturnType<typeof voices> | undefined
  let enabled = false
  let request = 0

  async function toggle() {
    const id = ++request
    const next = !enabled
    enabled = next
    try {
      room ??= voices(new AudioContext())
      if (next) await room.context.resume()
      if (id === request) {
        enabled = next && room.context.state === 'running'
        room.volume(enabled && !document.hidden)
      }
    } catch {
      if (id === request) enabled = false
    }
    return enabled
  }
  const visibility = () => room?.volume(enabled && !document.hidden)
  document.addEventListener('visibilitychange', visibility)
  return {
    toggle,
    update(dt: number, distance: number, readerTime: number, yaw: number, phase: Phase) {
      if (enabled && !document.hidden) room?.update(dt, distance, readerTime, yaw, phase)
    },
    rub() { if(enabled) room?.rub() },
    dial() { if (enabled) room?.dial() },
    chime() { if (enabled) room?.chime() },
    dispose() {
      document.removeEventListener('visibilitychange', visibility)
      if (room) void room.context.close()
    },
  }
}

function voices(context: AudioContext) {
  const master = context.createGain()
  master.gain.value = 0
  master.connect(context.destination)
  const noise = context.createBuffer(1, 6 * context.sampleRate, context.sampleRate)
  const samples = noise.getChannelData(0)
  const random = () => Math.random() * 2 - 1
  for (let i = 0; i < samples.length; i++) samples[i] = random()

  // Early stone reflections. Keep the delay path separate from the dry signal.
  const reflection = context.createDelay(.2)
  reflection.delayTime.value = .066
  const echo = context.createGain()
  echo.gain.value = .24
  const dull = context.createBiquadFilter()
  dull.frequency.value = 1850
  reflection.connect(dull).connect(echo)
  echo.connect(reflection)
  echo.connect(master)

  function bed(frequency: number) {
    const sea = context.createBufferSource()
    sea.buffer = noise
    sea.loop = true
    const filter = context.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = frequency
    const gain = context.createGain()
    gain.gain.value = 0
    const pan = context.createStereoPanner()
    sea.connect(filter).connect(gain).connect(pan).connect(master)
    sea.start(0, Math.random() * 5)
    return { pan: pan.pan, gain: gain.gain }
  }
  const water = bed(360)
  const foam = bed(1650)

  function play(at: number, level: number, pan: number, duration: number,
    frequency: number, finish?: number, texture = false) {
    const envelope = context.createGain()
    const position = context.createStereoPanner()
    position.pan.value = pan
    const gain = envelope.gain
    gain.setValueAtTime(0, at)
    gain.linearRampToValueAtTime(level, at + Math.min(.018, duration * .08))
    gain.exponentialRampToValueAtTime(.00001, at + duration)
    envelope.connect(position)
    position.connect(master)
    position.connect(reflection)
    if (texture) {
      const source = context.createBufferSource()
      source.buffer = noise
      const filter = context.createBiquadFilter()
      filter.type = 'bandpass'
      filter.Q.value = 1.6
      filter.frequency.setValueAtTime(frequency, at)
      filter.frequency.exponentialRampToValueAtTime(finish ?? frequency, at + duration)
      source.connect(filter).connect(envelope)
      source.start(at, Math.random() * 4)
      source.stop(at + duration)
    } else {
      const tone = context.createOscillator()
      tone.frequency.setValueAtTime(frequency, at)
      if (finish) tone.frequency.exponentialRampToValueAtTime(finish, at + duration)
      tone.connect(envelope)
      tone.start(at)
      tone.stop(at + duration)
    }
  }

  function step(volume: number, pan: number, light: boolean) {
    const t = context.currentTime
    const pitch = (light ? 1.28 : 1) * (1 + .09 * random())
    play(t, .055 * volume, pan, .112, 139 * pitch, 58 * pitch)
    play(t, .36 * volume, pan, .118, 415 * pitch, 186 * pitch, true)
    play(t + .043, .095 * volume, pan, .146, 1830 * pitch, 880 * pitch, true)
  }

  let lastDial = -1
  let previous = NaN
  let visitorTravel = .42
  let lastStride = -1
  let nextGull = context.currentTime + 4
  let nextPen = 0
  let ink = 0
  // Leaves about 10 dB of peak headroom on the approach and alignment.
  const masterLevel = 3.2
  return {
    context,
    rub() {play(context.currentTime,.045,.18,.098,3080+270*random(),960,true)},
    volume(on: boolean) {
      master.gain.setTargetAtTime(on ? masterLevel : 0, context.currentTime, .025)
      previous = NaN
      lastStride = -1
    },
    update(dt: number, distance: number, readerTime: number, yaw: number, phase: Phase) {
      const t = context.currentTime
      const close = phase === 'compare' || phase === 'measure'
      const shore = (1 - .69 * distance / hall.length) * (close ? .48 : 1)
      const swell = .5 + .27 * Math.sin(.72 * t) + .23 * Math.sin(1.16 * t + 2)
      const seaPan = -.69 * Math.cos(yaw)
      water.pan.setTargetAtTime(seaPan, t, .085)
      foam.pan.setTargetAtTime(seaPan * .86, t, .085)
      water.gain.setTargetAtTime(shore * (.11 + .11 * swell), t, .18)
      foam.gain.setTargetAtTime(shore * (.014 + .075 * swell ** 2), t, .18)

      // Track each set of feet independently. Never synthesize missed steps
      // after teleporting, resuming from a hidden tab or unmuting.
      const change = Math.abs(distance - previous)
      previous = distance
      if (!close && change > 0 && change < Math.min(.55, hall.speed * dt * 2 + .01)) {
        const before = Math.floor(visitorTravel / .71)
        visitorTravel += change
        if (Math.floor(visitorTravel / .71) !== before) step(1, before % 2 ? -.13 : .13, false)
      }
      const { first, last, step: interval } = readerTiming
      const stride = Math.floor((Math.min(readerTime, last) - first) / interval + 1e-8) + 1
      if (stride === lastStride + 1 && lastStride >= 0 && !close) {
        const { x, z } = readerPath(readerTime)
        const forward = hall.approachZ - distance - z
        const level = .85 / (1 + .16 * Math.hypot(x, forward))
        step(level, .88 * Math.sin(Math.atan2(x, forward) - yaw), true)
      }
      lastStride = stride

      if (t > nextGull) {
        nextGull = t + 19 + random() * 6
        const cry = 977 + random() * 75
        play(t, shore * .011, seaPan, .42, cry, cry * .66)
        play(t + .32, shore * .006, seaPan, .47, cry * .87, cry * .53)
      }
      if (distance > 16 && t > nextPen && !close) {
        const side = -.5 * Math.cos(yaw)
        const pitch = 3620 + random() * 980
        play(t, .038, side, .17, pitch, pitch * .6, true)
        ink = (ink + 1) % 4
        nextPen = t + (ink ? .15 + random() * .065 : 1.9 + random())
      }
    },
    dial() {
      const t = context.currentTime
      if (t < lastDial + .067) return
      lastDial = t
      play(t, .08, 0, .1, 2240, 960, true)
      play(t, .022, 0, .08, 1120 + random() * 55)
    },
    chime() {
      const t = context.currentTime
      // Inharmonic partials decay at different rates, like struck bronze.
      play(t, .057, 0, 2.5, 438)
      play(t, .027, -.11, 1.95, 661)
      play(t, .019, .15, 1.26, 1199)
      play(t, .009, 0, .58, 1974)
    },
  }
}
