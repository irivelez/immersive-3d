"""The four locations of the arrival, as location recordings at dawn.

Levels: each source is given its rough peak level at 1 m (dB re full scale for a 100 dB SPL
peak), then falls off with distance and air in dsp.place, so the balance inside a scene is
physical. Each scene is then set to a target loudness.

Spaces (hall frame, studio/dimensions.json): the hall is 162 x 44 x 36 m, about 2.6e5 m3; with
an RT60 of 7 s its critical distance is 0.057 * sqrt(V / RT60), about 11 m, so a source in the
hall feeds the reverb at -21 dB re its 1 m level. The colonnaded walk is 9.6 m between column
axes; the west stoa's back wall is 12 m from the axis (70 ms slap-back), the column rows 4.8 m
(28 ms), the east side an open double row. The porch is 14 m deep under a roof.
"""
import numpy as np

from dsp import (SR, TAU, Mix, db, filt, noise, wander, room_ir, step, unroll, scrape, fade)
import water
import voices

# Rough peak levels at 1 m, dB.
L = dict(shout=0, answer=-4, grunt=-8, talk=-9, gull=-6, slap=-16, lap=-30, wash=-8, oar=-20,
         creak=-30, mallet=-2, block=-16, step=-24, walker=-26, unroll=-40, scrape=-24, read=-30,
         sparrow=-20, coo=-30, wings=-18)


def irs(seed=7):
    rng = np.random.default_rng(seed)
    hall = room_ir(rng, {63: 7.8, 125: 8.0, 250: 7.6, 500: 7.2, 1000: 6.6, 2000: 5.4, 4000: 3.8, 8000: 2.2}, 9.5,
                   early=[(0.024, -9, 0.0, 6000), (0.096, -11, -0.8, 5000), (0.099, -11, 0.8, 5000),
                          (0.2, -12, 0.0, 2500), (0.29, -15, -0.4, 3000), (0.31, -15, 0.4, 3000),
                          (0.93, -20, 0.0, 1600)], build=0.07, mix_time=0.4)
    porch = room_ir(rng, {63: 2.2, 125: 2.2, 250: 2.0, 500: 1.9, 1000: 1.7, 2000: 1.4, 4000: 1.1, 8000: 0.7}, 3.0,
                    early=[(0.012, -6, 0.0, 8000), (0.041, -9, 0.4, 6000), (0.084, -10, 0.0, 4000)],
                    build=0.01, mix_time=0.07)
    out = room_ir(rng, {63: 1.4, 125: 1.3, 250: 1.2, 500: 1.1, 1000: 1.0, 2000: 0.8, 4000: 0.6, 8000: 0.4}, 2.2,
                  early=[(0.07, -13, -0.6, 4000), (0.16, -15, 0.5, 3000), (0.31, -17, -0.2, 2500), (0.52, -20, 0.3, 2000)],
                  build=0.02, mix_time=0.2)
    return dict(hall=hall, porch=porch, out=out)


def poisson(rng, dur, rate, lo=0.0):
    t, ts = lo, []
    while True:
        t += rng.exponential(1 / rate)
        if t >= dur:
            return ts
        ts.append(t)


def stereo_bed(n, rng, slope, band, circular=True):
    return np.stack([filt(noise(n, rng, slope), 'band', band, 2, circular) for _ in range(2)])


# ---------------------------------------------------------------------------------------

def harbour(dur, seed=1, periodic=False, at='ship', composed=False):
    """at='ship': aboard, drifting in on the swell (the film). at='quay': standing on the quay."""
    rng = np.random.default_rng(seed)
    m = Mix(dur, periodic)
    n = m.n
    t = np.arange(n) / SR
    k = max(1, round(dur / 6.8))
    period = dur / k if periodic else 6.8
    phase = rng.random() * TAU
    swell = 0.5 + 0.5 * np.sin(TAU * t / period + phase)
    # The sea itself: a low swell rumble, distant surf on the moles and a little air.
    rumble = filt(noise(n, rng, -6), 'low', 220, 2, True) * (0.55 + 0.45 * swell)
    m.bed(np.stack([rumble, rumble]) * 0.7 + stereo_bed(n, rng, -6, (30, 220)) * 0.3 * (0.55 + 0.45 * swell), -40)
    surf = stereo_bed(n, rng, -3, (300, 4500)) * (0.6 + 0.4 * np.roll(swell, int(1.3 * SR)))
    m.bed(surf * (1 + 0.25 * wander(n, rng, 0.3)), -50)
    near = 3.0 if at == 'ship' else 6.0
    crest = [((j + 0.25) * period - phase / TAU * period) % dur for j in range(int(np.ceil(dur / period)) + 1)]
    for c in crest:
        for j in range(rng.integers(1, 3)):
            s = 0.55 + 0.45 * rng.random()
            m.add(water.hull_slap(rng, strength=s), (c + 0.5 * j + 0.3 * rng.random()) % dur, az=rng.uniform(-0.35, 0.35),
                  dist=near + rng.random() * 2, gain=L['slap'] + 30 * np.log10(s), sends={'out': -26})
    for ts in poisson(rng, dur, 1.3):
        m.add(water.lap(rng, size=0.5 + 0.5 * rng.random()), ts, az=rng.uniform(-0.6, 0.6), dist=near + 1 + rng.random() * 3,
              gain=L['lap'], sends={'out': -30})
    wash_d = 220.0 if at == 'ship' else 14.0
    for c in crest:
        d = 3.2 + 1.5 * rng.random()
        m.add(water.quay_wash(rng, strength=0.6 + 0.4 * rng.random(), duration=d), (c + 0.9) % dur, az=0.45,
              dist=wash_d * (0.8 + 0.4 * rng.random()), gain=L['wash'], sends={'out': -22})
    # Rigging and oars. Aboard, the rowers pull at about 24 strokes a minute.
    if at == 'ship':
        stroke = dur / max(1, round(dur / 2.5)) if periodic else 2.5
        for j in range(int(dur / stroke) + 1):
            t0 = j * stroke + 0.04 * rng.standard_normal()
            for side in (-1, 1):
                for oar in range(3):
                    tt = (t0 + 0.03 * rng.standard_normal()) % dur
                    m.add(water.oar_stroke(rng), tt, az=side * (0.5 + 0.15 * oar), dist=4 + 2.5 * oar, gain=L['oar'] - 3 * oar,
                          sends={'out': -28})
                    if rng.random() < 0.6:
                        m.add(water.creak(rng, kind='oar', duration=0.35, tension=0.5 + 0.4 * rng.random()), (tt - 0.15) % dur,
                              az=side * 0.6, dist=3 + 2 * oar, gain=L['creak'] + 2, sends={'out': -30})
    else:
        # From the quay: a boat rowed past, 40 m off at the ends of its run and 18 m abeam.
        t0, stroke = 0.15 * dur, 2.4
        for j in range(int(0.45 * dur / stroke)):
            f = j * stroke / (0.45 * dur)
            d = 18 + 22 * abs(2 * f - 1)
            for side in (-1, 1):
                tt = (t0 + j * stroke + 0.03 * rng.standard_normal()) % dur
                m.add(water.oar_stroke(rng), tt, az=-0.7 + 1.4 * f + 0.05 * side, dist=d, gain=L['oar'], sends={'out': -22})
                m.add(water.creak(rng, kind='oar', duration=0.35, tension=0.4 + 0.5 * rng.random()), (tt - 0.15) % dur,
                      az=-0.7 + 1.4 * f, dist=d, gain=L['creak'] + 4, sends={'out': -24})
    for ts in poisson(rng, dur, 0.35):
        kind = 'rope' if rng.random() < 0.7 else 'timber'
        m.add(water.creak(rng, kind=kind, duration=0.5 + 0.9 * rng.random(), tension=rng.random()), ts,
              az=rng.uniform(-0.5, 0.5), dist=5 + 10 * rng.random(), gain=L['creak'], sends={'out': -28})
    for ts in poisson(rng, dur, 0.06):
        m.add(water.knock(rng, kind='block'), ts, az=rng.uniform(-0.4, 0.4), dist=8 + 6 * rng.random(), gain=L['block'],
              sends={'out': -26})
    # Shipwrights at work on a slip across the water.
    for ts in poisson(rng, dur, 0.07):
        for j in range(rng.integers(3, 9)):
            m.add(water.knock(rng, kind='mallet'), (ts + j * (0.55 + 0.15 * rng.random())) % dur, az=-0.55,
                  dist=260 + 40 * rng.random(), gain=L['mallet'], sends={'out': -14})
    # Gulls, and the crew on the quay calling to each other.
    for ts in poisson(rng, dur, 0.09):
        kind = rng.choice(['long', 'single', 'single', 'mew'])
        m.add(voices.gull(rng, kind=str(kind)), ts, az=rng.uniform(-0.8, 0.8), dist=70 + 220 * rng.random(), gain=L['gull'],
              sends={'out': -18})
    crew = 140.0 if at == 'ship' else 70.0
    for ts in poisson(rng, dur, 0.11):
        az = rng.uniform(0.1, 0.8)
        d = crew * (0.7 + 0.6 * rng.random())
        m.add(voices.crew_call(rng, kind='shout'), ts, az=az, dist=d, gain=L['shout'], sends={'out': -14})
        if rng.random() < 0.7:
            m.add(voices.crew_call(rng, kind='answer'), (ts + 1.2 + rng.random()) % dur, az=az - 0.3, dist=d * 1.3,
                  gain=L['answer'], sends={'out': -14})
    for ts in poisson(rng, dur, 0.05):
        for j in range(rng.integers(2, 5)):
            m.add(voices.crew_call(rng, kind='grunt'), (ts + j * 1.6) % dur, az=0.5, dist=crew, gain=L['grunt'], sends={'out': -14})
    if composed:
        # The film's eight seconds: a near gull, our hull, then the foreman's call and its answer.
        # Times scale with the shot (written for 8 s).
        k = min(1.0, (dur - 1.0) / 8.0)
        m.add(voices.gull(np.random.default_rng(51), kind='long'), 1.2 * k, az=0.55, dist=60, gain=L['gull'], sends={'out': -18})
        m.add(water.hull_slap(np.random.default_rng(52), strength=0.9), 2.7 * k, az=-0.1, dist=3, gain=L['slap'], sends={'out': -26})
        m.add(voices.crew_call(np.random.default_rng(53), kind='shout'), 4.2 * k, az=0.3, dist=120, gain=L['shout'], sends={'out': -14})
        m.add(voices.crew_call(np.random.default_rng(54), kind='answer'), 5.9 * k, az=0.1, dist=160, gain=L['answer'], sends={'out': -14})
    return m


def outdoor_air(m, rng, wind=-46, city=-62, harbour_behind=True):
    """Light morning wind, the distant city waking, sparrows and a dove in the stoa."""
    n, dur = m.n, m.dur
    gust = np.exp(0.45 * wander(n, rng, 0.12))
    gust /= np.mean(gust)
    low = stereo_bed(n, rng, -6, (25, 380)) * gust
    hiss = stereo_bed(n, rng, -3, (900, 7000)) * gust ** 1.5
    m.bed(low, wind)
    m.bed(hiss, wind - 16)
    # The city: many people far off, a murmur with no words, and building work.
    for ts in poisson(rng, dur, 1.4):
        kind = str(rng.choice(['talk', 'talk', 'shout', 'answer']))
        m.add(voices.crew_call(rng, kind=kind), ts, az=rng.uniform(-0.9, 0.9), dist=300 + 400 * rng.random(),
              gain=L['talk'] + city + 62, sends={'out': -10})
    for ts in poisson(rng, dur, 0.05):
        for j in range(rng.integers(3, 8)):
            m.add(water.knock(rng, kind='mallet'), (ts + j * 0.6) % dur, az=rng.uniform(-0.8, 0.8), dist=420,
                  gain=L['mallet'] + city + 62, sends={'out': -12})
    if harbour_behind:
        for ts in poisson(rng, dur, 0.12):
            m.add(water.quay_wash(rng, strength=0.7, duration=3.5), ts, az=0.0, dist=150, gain=L['wash'] - 6, sends={'out': -20})
        for ts in poisson(rng, dur, 0.05):
            m.add(voices.gull(rng, kind=str(rng.choice(['single', 'mew']))), ts, az=rng.uniform(-0.6, 0.6), dist=260,
                  gain=L['gull'], sends={'out': -18})
    for ts in poisson(rng, dur, 0.05):
        m.add(voices.sparrow(rng, n=int(rng.integers(2, 5))), ts, az=rng.uniform(-0.8, 0.8), dist=9 + 8 * rng.random(),
              gain=L['sparrow'], sends={'out': -16})
    for ts in poisson(rng, dur, 0.025):
        m.add(voices.dove(rng, kind='coo'), ts, az=rng.uniform(-0.6, 0.6), dist=11, gain=L['coo'], sends={'out': -14})


def walker_steps(m, rng, t0, t1, speed=1.3, step_len=0.72, weight=1.0, slap=True, y0=0.0, sends=None):
    """Our own steps from t0 to t1. Slap-back from the colonnade: 28 ms from each column row,
    strongest when a column stands abreast (every 3.6 m), 70 ms from the west stoa's back wall,
    weaker 70 ms from the east outer row, and a little flutter between the rows."""
    period = step_len / speed
    t, foot = t0, 0
    while t < t1:
        y = y0 + (t - t0) * speed
        x = step(rng, 'visitor', 'left' if foot % 2 == 0 else 'right')
        x *= weight * (0.85 + 0.25 * rng.random()) / np.max(np.abs(x))
        pan = -0.08 if foot % 2 == 0 else 0.08
        tt = t + 0.008 * rng.standard_normal()
        m.add(x, tt, az=pan, dist=1.5, gain=L['step'], sends=sends)
        if slap:
            abreast = 0.5 + 0.5 * np.cos(TAU * y / 3.6)
            for d, g, az in ((0.028, -15 + 5 * abreast, -0.75), (0.029, -15 + 5 * (1 - abreast), 0.75),
                             (0.070, -9, 0.8), (0.071, -19, -0.8), (0.098, -20, 0.6), (0.126, -24, 0.0)):
                m.add(filt(x, 'low', 7000 - 30000 * d, 1), tt + d, az=az, dist=1.5, gain=L['step'] + g)
        t += period
        foot += 1


def walk(dur, seed=2, periodic=False, steps=True):
    rng = np.random.default_rng(seed)
    m = Mix(dur, periodic)
    outdoor_air(m, rng)
    if steps:
        walker_steps(m, rng, 0.2, dur, sends={'out': -30})
    return m


def crossing(m, rng, t, steps=12, d=(45, 60), az=(-0.6, -0.2), S=None):
    """Someone walking across the far floor, in leather soles."""
    for j in range(steps):
        f = j / steps
        x = step(rng, 'walker', 'left' if j % 2 else 'right')
        m.add(x * (0.8 + 0.3 * rng.random()) / np.max(np.abs(x)), t + j * 0.6, az=az[0] + (az[1] - az[0]) * f,
              dist=d[0] + (d[1] - d[0]) * f, gain=L['walker'], sends=S)


def hall_life(m, rng, t0, t1, readers=True, dove_at=None, composed=()):
    """composed: (kind, time, az, dist) for 'unroll', 'scrape' or 'crossing', placed for sure."""
    for kind, t, az, d in composed:
        if kind == 'unroll':
            m.add(unroll(rng, 2.6), t, az=az, dist=d, gain=L['unroll'], sends={'hall': -21})
        elif kind == 'scrape':
            m.add(scrape(rng, 0.5), t, az=az, dist=d, gain=L['scrape'], sends={'hall': -21})
        elif kind == 'crossing':
            crossing(m, rng, t, 12, (d, d * 1.3), (az, az + 0.4), {'hall': -21})
    """The hall at work in near silence: readers in the far aisles, someone crossing far off, a
    roll opened, a stool pushed back. Everything feeds the hall at -21 dB (critical distance)."""
    S = {'hall': -21}
    dur = t1 - t0
    if readers:
        for side, d, voice in ((-0.7, 70, 'male'), (0.75, 95, 'male'), (-0.4, 120, 'female'), (0.5, 60, 'male')):
            t = t0 + rng.random() * 3
            while t < t1:
                ln = 4 + 6 * rng.random()
                m.add(voices.reading_aloud(rng, duration=ln, voice=voice), t, az=side, dist=d, gain=L['read'], sends=S)
                t += ln + 2 + 5 * rng.random()
    for ts in poisson(rng, dur, 1 / 14.0):
        d0, d1 = 40 + 40 * rng.random(), 40 + 40 * rng.random()
        az0, az1 = rng.uniform(-0.8, 0.8), rng.uniform(-0.8, 0.8)
        k = int(rng.integers(8, 20))
        for j in range(k):
            f = j / k
            x = step(rng, 'walker', 'left' if j % 2 else 'right')
            m.add(x * (0.8 + 0.3 * rng.random()) / np.max(np.abs(x)), t0 + ts + j * 0.6, az=az0 + (az1 - az0) * f,
                  dist=d0 + (d1 - d0) * f, gain=L['walker'], sends=S)
    for ts in poisson(rng, dur, 1 / 30.0):
        m.add(unroll(rng, 1.6 + 1.6 * rng.random()), t0 + ts, az=rng.uniform(-0.7, 0.7), dist=18 + 15 * rng.random(),
              gain=L['unroll'], sends=S)
    for ts in poisson(rng, dur, 1 / 45.0):
        m.add(scrape(rng, 0.35 + 0.4 * rng.random()), t0 + ts, az=rng.uniform(-0.8, 0.8), dist=25 + 20 * rng.random(),
              gain=L['scrape'], sends=S)
    if dove_at is not None:
        m.add(voices.dove(np.random.default_rng(61), kind='wings'), dove_at, az=-0.3, dist=30, gain=L['wings'], sends=S)


def hall_tone(m, rng, gain=-60):
    """The hall's own hush: the morning outside, heard through the door and the clerestory and
    turned into the room's long dark reverberation."""
    n = m.n
    gust = np.exp(0.4 * wander(n, rng, 0.1))
    outside = filt(noise(n, rng, -4.5), 'band', (40, 900), 2, True) * gust
    m.send_bed('hall', outside, gain)


def hall(dur, seed=4, periodic=False):
    rng = np.random.default_rng(seed)
    m = Mix(dur, periodic)
    hall_tone(m, rng)
    # Each of the hall's sounds at least once a minute, the rest at random.
    k = dur / 60.0
    hall_life(m, rng, 0.0, dur, composed=[('crossing', 3 * k, -0.6, 50), ('unroll', 13 * k, 0.4, 20),
                                          ('scrape', 26 * k, -0.5, 32), ('crossing', 35 * k, 0.2, 65),
                                          ('unroll', 44 * k, -0.3, 26), ('scrape', 53 * k, 0.6, 38)])
    return m


def arrival_interior(dur, seed=3, door=7.0, ramp=(6.5, 8.0), steps_end=13.0):
    """The threshold as one move: up the last podium steps, through the porch's shade and the
    door into the hall, then a few slow steps and stillness. t = 0 is the start of the climb;
    the door is passed at `door` s. The outside air crossfades to the hall's tone over `ramp`."""
    rng = np.random.default_rng(seed)
    m = Mix(dur)
    n = m.n
    t = np.arange(n) / SR
    out = Mix(dur)
    outdoor_air(out, np.random.default_rng(seed + 10), wind=-47, harbour_behind=False)
    inside = np.clip((t - ramp[0]) / (ramp[1] - ramp[0]), 0, 1)
    inside = np.sin(inside * np.pi / 2) ** 2
    porch = np.clip((t - (door - min(4.6, 0.6 * door))) / 1.2, 0, 1)
    # Outside: full in the open, a little duller under the porch roof, then from inside only a
    # far, dark wash through the door behind us.
    o = out.render(irs())
    keep = 1 - 0.35 * porch
    o_dark = filt(o, 'low', 700, 2)
    m.out += o * keep * (1 - inside) + o_dark * db(-16) * inside
    hall_tone(m, rng, gain=-60)
    m.sends['hall'] *= 0.15 + 0.85 * inside
    # Steps: the last six risers of the podium (a heavier tread), the porch, the door, the hall.
    climb_end = door - min(4.6, 0.6 * door)
    tt, foot = 0.25, 0
    events = []
    while tt < climb_end:
        events.append((tt, 1.25))
        tt += 0.62
    while tt < steps_end:
        slow = np.clip((tt - door) / (steps_end - door), 0, 1)
        events.append((tt, 1.0 - 0.15 * slow))
        tt += 0.56 + 0.3 * slow ** 1.5
    for tt, w in events:
        x = step(rng, 'visitor', 'left' if foot % 2 == 0 else 'right', w)
        x *= w * (0.85 + 0.25 * rng.random()) / np.max(np.abs(x))
        foot += 1
        in_porch = float(np.clip((tt - climb_end) / 1.0, 0, 1)) * (tt < door + 0.3)
        hall_amt = float(np.clip((tt - (door - 3.0)) / 3.2, 0, 1))
        sends = {'out': -30 * (1 - in_porch) - 60 * in_porch if tt < door else -80,
                 'porch': -14 if in_porch > 0.5 else -40,
                 'hall': -12 - 30 * (1 - hall_amt)}
        m.add(x, tt, az=-0.08 if foot % 2 else 0.08, dist=1.5, gain=L['step'], sends=sends)
        if abs(tt - door) < 0.45:
            for d, g, az in ((0.009, -10, -0.8), (0.0095, -10, 0.8), (0.019, -16, 0.0)):
                m.add(x, tt + d, az=az, dist=1.5, gain=L['step'] + g)
    return m


# ---------------------------------------------------------------------------------------

def loudness(x):
    """Integrated loudness, ITU-R BS.1770-4 (K-weighting, 400 ms blocks, gated), in LUFS."""
    from scipy.signal import lfilter
    y = lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, 0.73248077421585], x, axis=-1)
    y = lfilter([1.0, -2.0, 1.0], [1, -1.99004745483398, 0.99007225036621], y, axis=-1)
    blk, hop = int(0.4 * SR), int(0.1 * SR)
    ms = np.array([np.sum(np.mean(y[:, i:i + blk] ** 2, axis=1)) for i in range(0, y.shape[1] - blk + 1, hop)])
    lk = -0.691 + 10 * np.log10(ms + 1e-20)
    g = ms[lk > -70]
    if not len(g):
        return -70.0
    rel = -0.691 + 10 * np.log10(np.mean(g)) - 10
    g = ms[(lk > -70) & (lk > rel)]
    return float(-0.691 + 10 * np.log10(np.mean(g)))


def at_loudness(x, target):
    return x * db(target - loudness(x))
