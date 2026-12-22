"""Arrival mix v3: a quiet, simple ambience that sounds real (creative director's call after
Neon's review of v2, 2026-12-21). No voices and no footsteps: the camera floats.

- Harbour: gentle surf on irregular swells (cadence varied +/-35 %), built as a cloud of water
  grains (spray fizz and bubble plops on a wave body) with small 15-40 ms laps at 1.5-6 kHz.
- Walk and steps: a soft open-air bed, light wind with the harbour far behind.
- Hall: a wide, low room tone, the outside bleeding in through the door, in a decorrelated room
  of RT60 about 5 s damped above 3.5 kHz with 70 ms pre-delay; notches at 104, 170, 240, 451 Hz.
- Tone: high-pass 50 Hz (12 dB/oct), -7 dB around 100-250 Hz; +4 dB above 4 kHz on the water.
"""
import numpy as np
from scipy import signal

from dsp import SR, TAU, db, filt, noise, wander

# ---------------------------------------------------------------------------------------
# EQ (RBJ cookbook biquads).


def biquad(kind, f0, gain=0.0, q=0.707):
    A = 10 ** (gain / 40)
    w = TAU * f0 / SR
    cw, sw = np.cos(w), np.sin(w)
    if kind == 'peak':
        al = sw / (2 * q)
        b = [1 + al * A, -2 * cw, 1 - al * A]
        a = [1 + al / A, -2 * cw, 1 - al / A]
    elif kind == 'highshelf':
        al = sw / 2 * np.sqrt(2)
        sa = 2 * np.sqrt(A) * al
        b = [A * ((A + 1) + (A - 1) * cw + sa), -2 * A * ((A - 1) + (A + 1) * cw), A * ((A + 1) + (A - 1) * cw - sa)]
        a = [(A + 1) - (A - 1) * cw + sa, 2 * ((A - 1) - (A + 1) * cw), (A + 1) - (A - 1) * cw - sa]
    else:
        raise ValueError(kind)
    return np.array(b) / a[0], np.array(a) / a[0]


def eq(x, kind, f0, gain, q=0.707, circular=False):
    b, a = biquad(kind, f0, gain, q)
    if not circular:
        return signal.lfilter(b, a, x, axis=-1)
    pad = min(x.shape[-1], SR)
    return signal.lfilter(b, a, np.concatenate([x[..., -pad:], x], axis=-1), axis=-1)[..., pad:]


def tone(x, circular=False):
    """High-pass 50 Hz, 12 dB/oct, and a broad -7 dB dip centred on 160 Hz (100 to 250 Hz)."""
    y = filt(x, 'high', 50, 2, circular)
    return eq(y, 'peak', 160, -7.0, 1.0, circular)


def sweep_lowpass(x, fc):
    """Low-pass with a cutoff that moves (fc per sample): crossfade between fixed filters spaced
    a third of an octave apart, so the sweep has no zipper noise."""
    grid = np.geomspace(1500, 20000, 12)
    lf = np.log(np.clip(fc, grid[0], grid[-1]))
    pos = np.interp(lf, np.log(grid), np.arange(len(grid)))
    y = np.zeros_like(x)
    for i, f in enumerate(grid):
        w = np.clip(1 - np.abs(pos - i), 0, 1)
        if np.any(w > 0):
            y += (x if f >= 19999 else filt(x, 'low', f, 2)) * w
    return y


# ---------------------------------------------------------------------------------------
# Water.


def swell_times(dur, rng, mean=5.2, spread=0.35, start=-6.0):
    t, out = start, []
    while t < dur + 2:
        out.append((t, 0.55 + 0.45 * rng.random()))
        t += mean * (1 + spread * (2 * rng.random() - 1))
    return out


def swell_env(n, swells, rise=1.3, p=2.2, floor=0.2, period=None):
    t = np.arange(n) / SR
    e = np.full(n, floor)
    for t0, s in swells:
        for shift in ((0.0,) if period is None else (-period, 0.0, period)):
            x = np.clip((t - t0 - shift) / rise, 0, None)
            e += s * x ** p * np.exp(p * (1 - x))
    return e


def grain_cloud(n, rng, rate, kernels, amp_sigma=0.9, periodic=False):
    """A cloud of short grains: Poisson times at rate(t) (per second), lognormal amplitudes,
    each grain one of `kernels`. One independent cloud per call."""
    lam_max = float(np.max(rate))
    m = rng.poisson(lam_max * n / SR)
    idx = np.sort(rng.integers(0, n, m))
    keep = rng.random(m) < rate[idx] / lam_max
    idx = idx[keep]
    amps = np.minimum(rng.lognormal(0, amp_sigma, len(idx)), 3.0) * (2 * (rng.random(len(idx)) < 0.5) - 1)
    which = rng.integers(0, len(kernels), len(idx))
    y = np.zeros(n)
    for k, ker in enumerate(kernels):
        s = np.zeros(n)
        sel = which == k
        np.add.at(s, idx[sel], amps[sel])
        c = signal.oaconvolve(s, ker)
        y += c[:n]
        if periodic and len(c) > n:
            y[:len(c) - n] += c[n:]
    return y


def fizz_kernels(rng):
    """Spray and foam: short decaying noise bursts, 1.5 to 9 kHz."""
    ks = []
    for f in (1300, 1800, 2500, 3400, 4600, 6200):
        for tau in (0.002, 0.005, 0.011):
            m = int(tau * 7 * SR)
            t = np.arange(m) / SR
            b = filt(rng.standard_normal(m), 'band', (f / 1.35, f * 1.35), 1) * np.exp(-t / tau)
            ks.append(b / np.sqrt(np.sum(b ** 2)))
    return ks


def bubble_kernels():
    """Bubble plops after van den Doel: a damped sine whose pitch rises a little, the damping
    from the bubble's radius (f0 ~ 3.26 m/s / r)."""
    ks = []
    for f0 in np.geomspace(380, 3200, 10):
        r = 3.26 / f0
        d = 0.13 / r + 0.0072 * r ** -1.5
        m = int(6 / d * SR)
        t = np.arange(m) / SR
        ph = TAU * np.cumsum(f0 * (1 + 0.9 * d * t / 6)) / SR
        b = np.sin(ph) * np.exp(-d * t) * (1 - np.exp(-t / 0.0004))
        ks.append(b / np.sqrt(np.sum(b ** 2)))
    return ks


def laps(n, rng, env, rate=2.2, periodic=False):
    """Small water laps: 15-40 ms transients, 1.5-6 kHz, after the swells' peaks."""
    out = np.zeros((2, n))
    lag = int(0.7 * SR)
    drive = np.roll(env, lag)
    drive = drive / np.max(drive)
    m = rng.poisson(rate * n / SR * 1.6)
    for i in rng.integers(0, n, m):
        if rng.random() > drive[i] ** 1.5:
            continue
        dur = 0.015 + 0.025 * rng.random()
        k = int(dur * SR)
        t = np.arange(k) / SR
        f = np.exp(rng.uniform(np.log(1500), np.log(6000)))
        x = filt(rng.standard_normal(k), 'band', (f / 1.5, f * 1.5), 1)
        x *= (1 - np.exp(-t / 0.0015)) * np.exp(-t / (dur / 3.5))
        if rng.random() < 0.3:
            # a little bubble under the lap
            f0 = rng.uniform(700, 1800)
            x += 0.6 * np.std(x) * 3 * np.sin(TAU * f0 * (1 + 2 * t) * t) * np.exp(-t / 0.012)
        x /= np.max(np.abs(x)) + 1e-12
        a = rng.lognormal(0, 0.45)
        th = (rng.uniform(-0.65, 0.65) + 1) * np.pi / 4
        for ch, g in ((0, np.cos(th)), (1, np.sin(th))):
            j = (i + np.arange(k)) % n if periodic else np.arange(i, min(n, i + k))
            out[ch, j] += a * g * x[:len(j)]
    return out


def surf(dur, rng, periodic=False, peaks=None, offset=0.0):
    """Gentle surf on the harbour's moles and hulls, wide and wet. Stereo, unit-free.
    peaks: optional [(time of a swell's peak, strength)] in the caller's time (minus offset)."""
    n = int(round(dur * SR))
    if peaks is not None:
        env = swell_env(n, [(p + offset - 1.3, s) for p, s in peaks])
    elif periodic:
        k = max(1, round(dur / 5.2))
        # irregular but periodic: k swells per loop at jittered times
        base = np.sort((np.arange(k) + rng.uniform(-0.3, 0.3, k)) * dur / k)
        sw = [(float(t), 0.55 + 0.45 * rng.random()) for t in base]
        env = swell_env(n, sw, period=dur)
    else:
        env = swell_env(n, swell_times(dur, rng))
    env /= np.max(env)
    fk, bk = fizz_kernels(rng), bubble_kernels()
    out = np.zeros((2, n))
    for ch in range(2):
        # Each ear hears its own grains: the field is wide and decorrelated.
        jitter = np.exp(0.25 * wander(n, rng, 2.0))
        fizz = grain_cloud(n, rng, 40 + 1500 * env ** 1.8 * jitter, fk, 0.9, periodic)
        bub = grain_cloud(n, rng, 4 + 70 * env ** 1.3 * jitter, bk, 0.8, periodic)
        body = filt(noise(n, rng, -4.0), 'band', (90, 2200), 2, True)
        body *= (0.12 + env) * np.exp(0.2 * wander(n, rng, 4.0))
        out[ch] = 0.36 * fizz / np.std(fizz) + 0.36 * bub / np.std(bub) + 0.75 * body / np.std(body)
    return out, env


def wind(dur, rng, periodic=False):
    """Light morning wind in the open: broadband and soft, in slow gusts, each ear its own."""
    n = int(round(dur * SR))
    gust = np.exp(0.14 * wander(n, rng, 0.12))
    out = np.zeros((2, n))
    for ch in range(2):
        g = gust * np.exp(0.06 * wander(n, rng, 0.5))
        main = filt(noise(n, rng, -3.0), 'band', (70, 6000), 2, True) * g
        air = filt(noise(n, rng, -1.0), 'band', (1800, 9000), 2, True) * g ** 1.8
        out[ch] = main + 0.2 * air
    return out


# ---------------------------------------------------------------------------------------
# The hall.


def hall_ir(rng, length=7.0, predelay=0.07):
    """Decorrelated diffuse field: independent noise per ear, RT60 about 5 s, damped above
    3.5 kHz, a 70 ms pre-delay and a smooth 40 ms build-up. No discrete early reflections,
    which made v2 sound boxy."""
    rt = {63: 5.4, 125: 5.5, 250: 5.3, 500: 5.0, 1000: 4.8, 2000: 4.2, 4000: 2.4, 8000: 1.2}
    n = int(length * SR)
    t = np.arange(n) / SR
    out = np.zeros((2, n))
    for ch in range(2):
        x = rng.standard_normal(n)
        y = np.zeros(n)
        bands = sorted(rt)
        for i, f in enumerate(bands):
            lo, hi = f / np.sqrt(2), f * np.sqrt(2)
            if i == 0:
                b = filt(x, 'low', hi, 4)
            elif i == len(bands) - 1:
                b = filt(x, 'high', lo, 4)
            else:
                b = filt(x, 'band', (lo, hi), 2)
            y += b * np.exp(-6.9078 * t / rt[f])
        y *= 1 - np.exp(-t / 0.04)
        out[ch] = y
    out[:, -int(0.1 * SR):] *= np.cos(np.linspace(0, np.pi / 2, int(0.1 * SR))) ** 2
    out /= np.sqrt(np.sum(out ** 2, axis=1, keepdims=True))
    return np.concatenate([np.zeros((2, int(predelay * SR))), out], axis=1)


def hall_room(outside, rng, periodic=False):
    """Room tone from the outside bleeding in: each ear's outside signal through its own tail,
    plus a dull direct bleed through the door. Notches at v2's ringing modes."""
    ir = hall_ir(rng)
    n = outside.shape[1]
    wet = np.zeros((2, n))
    src = outside.mean(0)
    for ch in range(2):
        c = signal.oaconvolve(src, ir[ch])
        wet[ch] = c[:n]
        if periodic:
            tail = c[n:]
            while len(tail):
                k = min(n, len(tail))
                wet[ch, :k] += tail[:k]
                tail = tail[k:]
    for f in (104, 170, 240, 451):
        wet = eq(wet, 'peak', f, -5.0, 6.0, periodic)
    bleed = filt(outside, 'low', 2200, 2, periodic)
    return wet / np.sqrt(np.mean(wet ** 2)), bleed / np.sqrt(np.mean(bleed ** 2))


def loudness_of(x, a=None, b=None):
    from scenes import loudness
    i0 = 0 if a is None else int(a * SR)
    i1 = x.shape[1] if b is None else int(b * SR)
    return loudness(x[:, i0:i1])


# ---------------------------------------------------------------------------------------
# v4 (Neon on v3): water weight in place of spray.


def water_eq(x):
    """6 dB/oct low-pass at 2.5 kHz and -5 dB across 1-4 kHz (a broad dip centred on 2 kHz)."""
    return eq(filt(x, 'low', 2500, 1), 'peak', 2000, -5.0, 0.7)


def water_weight(x, t, rng, trim=(3.8, 5.4), trim_db=-3.5):
    """The surf with weight: water_eq, the 3.8-5.4 s peaks trimmed, and +5 dB at 60-110 Hz
    riding slow swells of 2-3 s (the mass of water moving under the hull)."""
    y = water_eq(x)
    a, b = trim
    ramp = np.clip(np.minimum((t - a) / 0.25, (b - t) / 0.25), 0, 1)
    y = y * db(trim_db * ramp)
    n = y.shape[1]
    m = np.zeros(n)
    s = t[0]
    while s < t[-1]:
        d = rng.uniform(2.0, 3.0)
        u = np.clip((t - s) / d, 0, 1)
        m += (0.55 + 0.45 * rng.random()) * np.sin(np.pi * u) ** 2 * ((t >= s) & (t < s + d))
        s += d
    band = filt(y, 'band', (60, 110), 2)
    e_band = np.mean(band ** 2)
    low = np.stack([filt(rng.standard_normal(n), 'band', (60, 110), 2) for _ in range(2)])
    low = (0.6 * low + 0.4 * low.mean(0)) * m
    low *= np.sqrt((10 ** 0.5 - 1) * e_band / (np.mean(low ** 2) + 1e-20))
    return y + low


def circ_smooth(p, hz):
    """Zero-phase first-order smoothing of a periodic signal (FFT), for envelopes of loops."""
    n = len(p)
    f = np.fft.rfftfreq(n, 1 / SR)
    return np.fft.irfft(np.fft.rfft(p) / np.sqrt(1 + (f / hz) ** 2), n)


def water_weight_loop(x, rng):
    """water_weight for a loop: circular filters, and 2-3 s swell bumps that tile the loop."""
    y = eq(filt(x, 'low', 2500, 1, True), 'peak', 2000, -5.0, 0.7, True)
    n = y.shape[1]
    dur = n / SR
    k = max(1, int(round(dur / 2.5)))
    d = rng.uniform(2.0, 3.0, k)
    d *= dur / d.sum()
    t = np.arange(n) / SR
    m = np.zeros(n)
    s = 0.0
    for di in d:
        u = np.clip((t - s) / di, 0, 1)
        m += (0.55 + 0.45 * rng.random()) * np.sin(np.pi * u) ** 2 * ((t >= s) & (t < s + di))
        s += di
    band = filt(y, 'band', (60, 110), 2, True)
    e_band = np.mean(band ** 2)
    low = np.stack([filt(noise(n, rng, 0.0), 'band', (60, 110), 2, True) for _ in range(2)])
    low = (0.6 * low + 0.4 * low.mean(0)) * m
    low *= np.sqrt((10 ** 0.5 - 1) * e_band / (np.mean(low ** 2) + 1e-20))
    return y + low


def level_still(x, strength=0.8, hz=0.25, periodic=False):
    """Slow leveller: remove `strength` of the slow level swings (the room stays still)."""
    p = np.mean(x ** 2, axis=0)
    env = np.sqrt(np.maximum(circ_smooth(p, hz) if periodic else filt(p, 'low', hz, 1), 1e-20))
    return x * (np.sqrt(np.mean(p)) / env) ** strength
