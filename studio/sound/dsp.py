"""Shared signal tools for the location sound: noise, filters, placement, rooms and a mix bus.

Everything is 48 kHz float64. Mono signals are 1-D arrays; stereo is shape (2, n).
Beds are periodic by construction (FFT noise, circular filtering), so the same scene code
renders a straight stem or a seamless loop: a periodic Mix also wraps events and reverb
tails round the end.
"""
import numpy as np
from scipy import signal

SR = 48000
TAU = 2 * np.pi


def db(x):
    return 10.0 ** (x / 20.0)


def sos(kind, f, order=2):
    if kind == 'band':
        lo, hi = f
        return signal.butter(order, [max(lo, 10.0), min(hi, SR * 0.45)], 'band', fs=SR, output='sos')
    return signal.butter(order, min(max(f, 10.0), SR * 0.45), kind, fs=SR, output='sos')


def filt(x, kind, f, order=2, circular=False):
    """Butterworth filter. circular=True filters a periodic signal in its steady state."""
    s = sos(kind, f, order)
    if not circular:
        return signal.sosfilt(s, x, axis=-1)
    pad = min(x.shape[-1], SR)
    y = signal.sosfilt(s, np.concatenate([x[..., -pad:], x], axis=-1), axis=-1)
    return y[..., pad:]


def noise(n, rng, slope=0.0, lo=20.0, hi=20000.0):
    """Periodic coloured noise of length n, unit RMS. slope in dB per octave (-3 pink, -6 brown)."""
    k = n // 2 + 1
    spec = rng.standard_normal(k) + 1j * rng.standard_normal(k)
    f = np.fft.rfftfreq(n, 1 / SR)
    g = np.ones(k)
    m = f > 0
    g[m] = (f[m] / 1000.0) ** (slope / 6.0206)
    g[~m] = 0
    g *= 1 / (1 + (lo / np.maximum(f, 1e-3)) ** 4)  # gentle 24 dB/oct high-pass corner
    g *= 1 / (1 + (f / hi) ** 4)
    y = np.fft.irfft(spec * g, n)
    return y / (np.sqrt(np.mean(y ** 2)) + 1e-12)


def wander(n, rng, hz, lo=0.0):
    """A smooth periodic random curve with content between lo and hz, zero mean and unit std."""
    k = n // 2 + 1
    f = np.fft.rfftfreq(n, 1 / SR)
    spec = (rng.standard_normal(k) + 1j * rng.standard_normal(k)) * ((f <= hz) & (f >= lo) & (f > 0))
    y = np.fft.irfft(spec, n)
    s = np.std(y)
    return y / s if s > 0 else y


def env_ar(n, attack, release, sustain=0.0):
    """Attack (s), hold of `sustain` s, then exponential release time constant (s), length n."""
    t = np.arange(n) / SR
    a = np.clip(t / max(attack, 1e-4), 0, 1)
    a = np.sin(a * np.pi / 2) ** 2
    r = np.where(t > attack + sustain, np.exp(-(t - attack - sustain) / max(release, 1e-4)), 1.0)
    return a * r


def fade(x, fin=0.005, fout=0.005):
    x = np.array(x, dtype=float)
    n = x.shape[-1]
    a, b = int(fin * SR), int(fout * SR)
    if a:
        x[..., :a] *= np.sin(np.linspace(0, np.pi / 2, a)) ** 2
    if b:
        x[..., n - b:] *= np.cos(np.linspace(0, np.pi / 2, b)) ** 2
    return x


# ---------------------------------------------------------------------------------------
# Resonators after apps/web/src/sound.ts: grains (constant-peak bandpassed noise with an
# attack and a free decay), modes (a damped partial whose pitch settles) and drags
# (friction noise whose pressure flickers as the surface catches).

def grain(buf, at, attack, decay, hz, q, level, rng, pitch=1.0):
    w = TAU * min(0.42, hz * pitch / SR)
    a = np.sin(w) / (2 * q)
    k, b, c = a / (1 + a), 2 * np.cos(w) / (1 + a), (a - 1) / (1 + a)
    i0 = int(round(at * SR))
    n = min(len(buf) - i0, int(np.ceil(decay * 8 * SR)))
    if n <= 0 or i0 < 0:
        return
    x = signal.lfilter([k, 0, -k], [1, -b, -c], rng.uniform(-1, 1, n))
    i = np.arange(n)
    e = (1 - np.exp(-i / (attack * SR))) * np.exp(-i / (decay * SR))
    buf[i0:i0 + n] += level * x * e


def mode(buf, at, hz, decay, level, end=None, pitch=1.0):
    end = hz if end is None else end
    i0 = int(round(at * SR))
    n = min(len(buf) - i0, int(decay * 9 * SR))
    if n <= 0 or i0 < 0:
        return
    t = np.arange(n) / SR
    f = (end + (hz - end) * np.exp(-t / 0.022)) * pitch
    ph = TAU * np.cumsum(f) / SR
    buf[i0:i0 + n] += level * np.exp(-t / decay) * np.sin(ph) * (1 - np.exp(-t / 0.0012))


def drag(buf, at, length, force, freq, rng, settle=0.0):
    i0 = int(round(at * SR))
    n = min(len(buf) - i0, int(round(length * SR)))
    if n <= 4 or i0 < 0:
        return
    w = TAU * min(0.32, freq / SR)
    d = np.sin(w) / 3.4
    a, b, k = 2 * np.cos(w) / (1 + d), (d - 1) / (1 + d), d / (1 + d)
    x = signal.lfilter([k, 0, -k], [1, -a, -b], rng.uniform(-1, 1, n))
    t = np.arange(n) / n
    release = 1 + settle * (2 * (1 - t) ** 2 - 1)
    pressure = 4 * t * (1 - t) * release
    slow, fast = 1 - np.exp(-TAU * 34 / SR), 1 - np.exp(-TAU * 270 / SR)
    p = signal.lfilter([slow], [1, slow - 1], rng.uniform(0, 1, n) * 15 - 7, zi=[0.25 * (1 - slow)])[0]
    r = signal.lfilter([fast], [1, fast - 1], rng.uniform(0, 1, n) * 7 - 3)
    buf[i0:i0 + n] += x * pressure * force * np.maximum(p, 0) * np.maximum(r, 0)


def step(rng, kind='visitor', foot='left', weight=1.0):
    """One footstep on limestone in soft leather soles, after sound.ts. kind 'visitor' is our own
    step heard from the ears (heel, roll, rub); 'walker' is someone else's, with the toe
    sliding as it takes weight."""
    buf = np.zeros(int(0.34 * SR))
    left = foot == 'left'
    u = rng.random
    if kind == 'visitor':
        angle = u()
        pitch = (0.94 if left else 1.04) * (0.95 + u() * 0.1)
        heel = (0.86 + 0.63 * angle) * weight
        sole = (1.35 - 0.6 * angle) * weight
        roll = 0.046 + 0.051 * angle + 0.012 * u()
        rub = (0.86 if left else 1.09) * (0.39 + 0.94 * u() ** 2)
        mode(buf, 0, pitch * 98, 0.022, 0.065 * heel)
        mode(buf, 0.004 * u(), pitch * 158, 0.019, -0.046 * heel)
        mode(buf, 0.0025, pitch * 241, 0.011, 0.035 * heel)
        grain(buf, 0.003, 0.005, 0.018, 194 + 36 * angle, 2.17, 0.52 * heel, rng)
        grain(buf, 0, 0.002, 0.009, 496, 1.91, 0.283 * heel, rng)
        grain(buf, 0.0015, 0.001, 0.007, 711 + 273 * u(), 2.46, 0.167 * heel, rng)
        mode(buf, roll, pitch * 149, 0.014, 0.052 * sole)
        grain(buf, roll, 0.007, 0.019, 362 + 44 * angle, 1.74, 0.34 * sole, rng)
        grain(buf, roll + 0.006, 0.004, 0.009, 963 + 166 * u(), 1.94, 0.159 * sole, rng)
        grain(buf, roll - 0.016, 0.012, 0.017, 1180, 1.72, 0.104 * rub, rng)
        grain(buf, roll + 0.009, 0.005, 0.013, 721, 2.34, 0.193 * rub, rng)
        span = 0.033 + 0.035 * u()
        for _ in range(16):
            grain(buf, roll + 0.001 + u() * span, 0.0004, 0.0023, 863 + u() * 1863, 2.4, 0.128 * u() * rub, rng)
    else:
        angle, slide = u(), u()
        heel = (0.9 if left else 1.0) * (0.91 + 0.56 * angle) * weight
        grip = np.clip(3 * (slide - 0.45), 0, 1)
        slip = (1.08 if left else 0.93) * (0.71 + 0.79 * slide)
        load = 0.008 + 0.015 * u()
        toe = 0.032 + 0.027 * angle + 0.022 * u()
        pitch = (0.93 if left else 1.04) * (0.94 + 0.12 * u())
        mode(buf, 0, 274 * pitch, 0.015, 0.023 * heel)
        mode(buf, 0.003, 413 * pitch, 0.007, -0.017 * heel)
        grain(buf, 0, 0.004, 0.012, 654 * pitch, 2.82, 0.208 * heel, rng)
        mode(buf, load, 157 * pitch, 0.02, 0.042 * heel)
        grain(buf, load - 0.007 if load > 0.007 else 0, 0.009, 0.023, 218, 1.83, 0.536 * heel, rng)
        grain(buf, toe, 0.009, 0.024, 368, 1.85, 0.43 - 0.16 * angle * grip, rng)
        grain(buf, toe + 0.003, 0.004, 0.017, 791 * pitch, 2.61, 0.111, rng)
        drag(buf, 0.001, load + 0.025, 0.068 * heel, 1247 * pitch, rng)
        drag(buf, 0.003, toe + 0.027, 0.051 * heel, 2220 * pitch, rng)
        drag(buf, toe - 0.007, 0.063 + 0.066 * slide, 0.064 * slip, 1440 * pitch, rng, 0.5 * grip)
        drag(buf, toe * (1 - 0.8 * grip) + 0.028 * u(), 0.087 + 0.085 * slide, 0.049 * slip, 2893 * pitch, rng, grip)
    return fade(buf, 0.0005, 0.02)


def paper(rng, buf=None, at=0.0, level=1.0):
    """A short bend of papyrus followed by small clusters of fibre snaps (sound.ts `paper`)."""
    own = buf is None
    if own:
        buf = np.zeros(int(0.3 * SR))
    u = rng.random
    fold = 0.024 + u() * 0.018
    mode(buf, at, 490 + 140 * u(), 0.009, 0.019 * level, 392)
    grain(buf, at, 0.003, 0.016, 870, 1.8, 0.2 * level, rng)
    grain(buf, at + 0.008, 0.013, 0.036, 1900, 1.22, 0.131 * level, rng)
    grain(buf, at + fold, 0.021, 0.035, 3800, 1.34, 0.089 * level, rng)
    for i in range(4):
        t = at + fold + i * 0.026 + 0.019 * u()
        for _ in range(5):
            grain(buf, t + u() * 0.016, 0.00019, 0.001, 2480 + u() * 3500, 0.9, 0.13 * u() * level, rng)
    return buf if own else None


def unroll(rng, duration=2.4):
    """A papyrus roll opened across a table: the outer turn lifts with a crackle, then the sheet
    rolls off its core in uneven pulls, each a run of fibre snaps over a dry slide of sheet on
    sheet, and the reader's hands settle it flat."""
    n = int(duration * SR)
    buf = np.zeros(n)
    paper(rng, buf, 0.02, 1.2)
    t = 0.25 + 0.1 * rng.random()
    while t < duration - 0.35:
        pull = 0.18 + 0.3 * rng.random()
        drag(buf, t, pull, 0.05 + 0.05 * rng.random(), 2300 + 1500 * rng.random(), rng, 0.4)
        for _ in range(rng.integers(3, 9)):
            if t + 0.3 < duration:
                paper(rng, buf, t + pull * rng.random(), 0.25 + 0.5 * rng.random())
        t += pull + 0.05 + 0.35 * rng.random()
    paper(rng, buf, duration - 0.3, 0.7)
    return fade(buf / (np.max(np.abs(buf)) + 1e-12), 0.002, 0.05)


def scrape(rng, duration=0.55):
    """A wooden stool pushed back on stone paving: stick-slip judder of the legs (a pulse train
    whose rate follows the push) through the stool's wooden modes, friction noise from the
    grit under the feet, and the knock as it is set down."""
    n = int((duration + 0.25) * SR)
    m = int(duration * SR)
    t = np.arange(m) / SR
    push = np.sin(np.pi * np.clip(t / duration, 0, 1)) ** 0.7
    rate = (38 + 55 * push) * (1 + 0.15 * filt(rng.standard_normal(m), 'low', 6))
    ph = np.cumsum(rate) / SR
    pulses = np.diff(np.floor(ph), prepend=0) > 0
    exc = pulses * (0.4 + 0.6 * rng.random(m)) * push
    body = np.zeros(m)
    for f, q in ((210, 9), (470, 12), (830, 10), (1460, 8)):
        body += signal.sosfilt(sos('band', (f / (1 + 0.5 / q), f * (1 + 0.5 / q)), 2), exc) * (0.6 + 0.8 * rng.random())
    grit = filt(rng.standard_normal(m), 'band', (1400, 5200)) * push * (0.2 + filt(rng.random(m), 'low', 40))
    buf = np.zeros(n)
    buf[:m] = body + 0.35 * grit
    mode(buf, duration + 0.01, 176 * (0.9 + 0.2 * rng.random()), 0.03, 0.6 * np.max(np.abs(body)))
    grain(buf, duration + 0.01, 0.002, 0.02, 820, 1.6, 0.8 * np.max(np.abs(body)), rng)
    return fade(buf / (np.max(np.abs(buf)) + 1e-12), 0.01, 0.05)


# ---------------------------------------------------------------------------------------
# Placement and rooms.

def air(x, dist):
    """Air absorption over `dist` metres: a low-pass whose corner falls from about 20 kHz near
    the source to 6 kHz at 100 m and 1.5 kHz at 1 km (ISO 9613-1 at 20 C, 50 % RH, roughly)."""
    if dist < 14:
        return x
    fc = 6000.0 * (100.0 / dist) ** 0.6
    return filt(x, 'low', fc, 2)


def place(x, az=0.0, dist=1.0, ref=1.0):
    """Mono to stereo: constant-power pan (az -1 left .. +1 right), a small interaural delay,
    inverse-distance level relative to `ref` metres and air absorption."""
    y = air(x, dist) * (ref / max(dist, 0.3))
    th = (np.clip(az, -1, 1) + 1) * np.pi / 4
    lag = int(abs(az) * 0.00063 * SR)
    l, r = np.cos(th) * y, np.sin(th) * y
    if lag:
        if az > 0:
            l = np.concatenate([np.zeros(lag), l[:-lag]])
        else:
            r = np.concatenate([np.zeros(lag), r[:-lag]])
    return np.stack([l, r])


BANDS = (63, 125, 250, 500, 1000, 2000, 4000, 8000)


def room_ir(rng, rt60, length, early=(), build=0.03, mix_time=0.12, width=1.0, lf_mono=160.0):
    """A stereo impulse response: discrete early reflections, then a diffuse field whose echo
    density grows from sparse to dense by `mix_time` and whose decay follows `rt60`, a dict of
    octave band to seconds. Unit energy per channel."""
    n = int(length * SR)
    t = np.arange(n) / SR
    density = np.clip((t / mix_time) ** 2, 0.002, 1.0)
    out = np.zeros((2, n))
    mono = rng.standard_normal(n)
    for ch in range(2):
        x = rng.standard_normal(n)
        keep = rng.random(n) < density
        x = np.where(keep, x / np.sqrt(density), 0.0)
        x = filt(x, 'high', lf_mono) + filt(mono, 'low', lf_mono) if width > 0 else x
        y = np.zeros(n)
        for i, f in enumerate(BANDS):
            lo, hi = f / np.sqrt(2), f * np.sqrt(2)
            if i == 0:
                b = filt(x, 'low', hi, 4)
            elif i == len(BANDS) - 1:
                b = filt(x, 'high', lo, 4)
            else:
                b = filt(x, 'band', (lo, hi), 2)
            y += b * np.exp(-6.9078 * t / rt60[f])
        y *= 1 - np.exp(-t / build)
        out[ch] = y
    for (d, g, az, fc) in early:
        i = int(d * SR)
        if i < n:
            th = (az + 1) * np.pi / 4
            imp = np.zeros(n)
            imp[i] = 1.0
            imp = filt(imp, 'low', fc, 1) if fc else imp
            e = np.sqrt(np.sum(out[0] ** 2))
            out[0] += imp * np.cos(th) * db(g) * e * 1.4
            out[1] += imp * np.sin(th) * db(g) * e * 1.4
    out[:, -int(0.05 * SR):] *= np.cos(np.linspace(0, np.pi / 2, int(0.05 * SR))) ** 2
    return out / np.sqrt(np.sum(out ** 2, axis=1, keepdims=True))


def convolve(x, ir, periodic=False):
    """Mono x through a stereo IR, same length as x. Periodic wraps the tail round to the start."""
    n = len(x)
    out = np.zeros((2, n))
    for ch in range(2):
        y = signal.oaconvolve(x, ir[ch])
        out[ch] = y[:n]
        if periodic:
            tail = y[n:]
            while len(tail):
                k = min(n, len(tail))
                out[ch, :k] += tail[:k]
                tail = tail[k:]
    return out


class Mix:
    """A stereo bus with mono reverb sends. Times in seconds; periodic mixes wrap round."""

    def __init__(self, dur, periodic=False):
        self.n = int(round(dur * SR))
        self.dur = dur
        self.periodic = periodic
        self.out = np.zeros((2, self.n))
        self.sends = {}

    def _acc(self, dst, x, t):
        i0 = int(round(t * SR))
        m = x.shape[-1]
        if self.periodic:
            idx = (i0 + np.arange(m)) % self.n
            np.add.at(dst, (..., idx), x) if dst.ndim == 1 else [np.add.at(dst[c], idx, x[c]) for c in range(2)]
            return
        a, b = max(0, i0), min(self.n, i0 + m)
        if b > a:
            dst[..., a:b] += x[..., a - i0:b - i0]

    def add(self, x, t, az=0.0, dist=1.0, gain=0.0, ref=1.0, sends=None):
        """x mono. gain in dB. sends: {bus: dB} fed with the source level, not its distance,
        because a diffuse field is about as loud everywhere in a room."""
        self._acc(self.out, place(x, az, dist, ref) * db(gain), t)
        for bus, g in (sends or {}).items():
            buf = self.sends.setdefault(bus, np.zeros(self.n))
            # Outdoors there is no diffuse field: the reflections off nearby walls and hulls
            # fall off with the source's distance like its direct sound.
            far = ref / max(dist, 0.3) if bus == 'out' else 1.0
            self._acc(buf, air(x, dist * 0.5) * db(gain + g) * far, t)

    def bed(self, y, gain=0.0):
        self.out += y[..., :self.n] * db(gain)

    def send_bed(self, bus, x, gain=0.0):
        buf = self.sends.setdefault(bus, np.zeros(self.n))
        buf += x[:self.n] * db(gain)

    def render(self, irs):
        y = self.out.copy()
        for bus, x in self.sends.items():
            y += convolve(x, irs[bus], self.periodic)
        return y
