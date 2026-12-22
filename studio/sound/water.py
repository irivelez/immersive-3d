"""Water, wood and rope one-shots for the harbour of Alexandria at dawn, c. 240 BCE.

The target is a dry, close location recording of a working Mediterranean
harbour, not a game or a synth. Everything is built from physics in the house
style of apps/web/src/sound.ts: damped modal resonators (``_modes``,
``_glide``), constant-peak bandpassed noise grains (``_grain``), stick-slip
friction pulses (``creak``) and Minnaert bubbles after van den Doel
(``_bubbles``). No samples, no music.

Contract for every public function: ``f(rng, ..., sr=48000)`` takes a
``numpy.random.Generator`` first, draws from it in a fixed order (same state,
same sound) and returns mono float64 with peak 1.0, zero mean and a silent
first and last sample. The caller schedules, places and reverberates it.

Peak normalization removes absolute level, so ``strength`` and ``size`` act
here on brightness, splash size, density and length. Scale the gain in the
mix as well; about ``strength ** 1.5`` is a fair start.

Bubble damping follows van den Doel's paper, d = 0.13 / r + 0.0072 r^-1.5
with the radius r in metres. Written with f0 in place of 1 / r it is 4-5 times
heavier than measured bubbles and every bubble becomes a tick (see _bubbles).

``python water.py [outdir]`` renders demo variants and prints checks.
"""
from __future__ import annotations

import sys
import time
import wave
from pathlib import Path

import numpy as np
from scipy import signal

TAU = 2.0 * np.pi
G = 9.81
# An air bubble of radius r (m) in water rings at about 3.26 / r Hz (Minnaert,
# 1 atm): 1 mm sings at 3.3 kHz, a 2 cm pocket of air gulps at 160 Hz.
MINNAERT = 3.26


# ---------------------------------------------------------------- primitives

def _n(seconds, sr):
    return max(1, int(round(seconds * sr)))


def _peak(x):
    p = float(np.max(np.abs(x))) if len(x) else 0.0
    return x / p if p > 0 else x


def _smooth(x):
    x = np.clip(x, 0.0, 1.0)
    return x * x * (3.0 - 2.0 * x)


def _ar(t, at, attack, decay):
    """Exponential rise and fall starting at `at`, zero before it."""
    u = np.maximum(t - at, 0.0)
    return np.where(t >= at, (1.0 - np.exp(-u / attack)) * np.exp(-u / decay), 0.0)


def _band(f, lo, hi):
    """Magnitude of a 2nd-order Butterworth highpass at lo times lowpass at hi."""
    f = np.maximum(f, 1.0)
    return 1.0 / np.sqrt((1.0 + (lo / f) ** 4) * (1.0 + (f / hi) ** 4))


def _bandpass(x, hz, q, sr):
    """RBJ bandpass with a constant 0 dB peak: the filter inside grain() in sound.ts."""
    w = TAU * min(float(hz), 0.45 * sr) / sr
    a = np.sin(w) / (2.0 * q)
    return signal.lfilter([a, 0.0, -a], [1.0 + a, -2.0 * np.cos(w), 1.0 - a], x)


def _sos(kind, hz, sr, order=2):
    hz = np.minimum(hz, 0.45 * sr)
    return signal.butter(order, hz, kind, fs=sr, output='sos')


def _grain(out, rng, at, attack, decay, hz, q, level, sr):
    """Bandpassed noise with an exponential rise and fall, as grain() in sound.ts:
    pressure builds for `attack`, lets go, and the band rings out over `decay`."""
    i = int(round(at * sr))
    if i < 0 or i >= len(out) or level == 0:
        return
    m = min(len(out) - i, int((attack + 8.0 * decay) * sr) + 2)
    t = np.arange(m) / sr
    env = (1.0 - np.exp(-t / attack)) * np.exp(-t / decay)
    out[i:i + m] += level * env * _bandpass(rng.standard_normal(m), hz, q, sr)


def _pulse(out, at, width, amp, sr):
    """Half-sine contact force lasting `width` s with area `amp`. A shorter contact
    (harder bodies, faster blow) reaches higher modes: its spectrum falls above
    about 1 / width."""
    m = max(2, int(round(width * sr)))
    p = np.sin(np.pi * (np.arange(m) + 0.5) / m)
    i = int(round(at * sr))
    e = min(len(out), i + m)
    if e > i:
        out[i:e] += amp * (p / p.sum())[:e - i]
    return out


def _modes(x, hz, decay, gain, sr):
    """Two-pole resonators driven by x, as mode() in sound.ts. A unit impulse rings
    gain * exp(-t / decay) * sin(2 pi hz t); decay is the amplitude time constant."""
    y = np.zeros(len(x))
    for f, d, g in zip(np.atleast_1d(hz), np.atleast_1d(decay), np.atleast_1d(gain)):
        if not 20.0 < f < 0.45 * sr or g == 0:
            continue
        w = TAU * f / sr
        r = np.exp(-1.0 / (d * sr))
        y += signal.lfilter([g * np.sin(w)], [1.0, -2.0 * r * np.cos(w), r * r], x)
    return y


def _glide(out, at, f0, f1, glide, decay, level, attack, sr):
    """A free damped mode whose pitch moves from f0 toward f1 with time constant
    `glide` (mode() with an end pitch): a pocket of air shrinking as water closes."""
    i = int(round(at * sr))
    m = min(len(out) - i, int((attack + 8.0 * decay) * sr) + 2)
    if i < 0 or m <= 0:
        return
    t = np.arange(m) / sr
    f = np.minimum(f1 + (f0 - f1) * np.exp(-t / glide), 0.45 * sr)
    env = (1.0 - np.exp(-t / attack)) * np.exp(-t / decay)
    out[i:i + m] += level * env * np.sin(TAU * np.cumsum(f) / sr)


def _bubbles(out, at, f0, amp, xi, sr):
    """Minnaert bubbles after van den Doel (2005), all at once:
    amp * exp(-d t) * sin(2 pi f0 (t + sigma t^2 / 2)), with
    d = 0.13 / r + 0.0072 r^-1.5 (r = 3.26 / f0 in m; viscous, thermal and
    radiation damping, as the paper writes it) and sigma = xi * d (the pitch
    climbs as the bubble rises toward the surface). Written with f0 in place of
    1 / r the damping comes out 4-5 times heavier than measured bubbles (Q 5-7,
    a tick); in r a 1-3 mm bubble rings at Q 25-35, nearer the Q 15-25 of real
    ones. Bubbles of similar length are rendered together and scattered."""
    at, f0, amp, xi = np.broadcast_arrays(*(np.atleast_1d(np.asarray(v, float))
                                            for v in (at, f0, amp, xi)))
    n = len(out)
    start = np.round(at * sr).astype(np.int64)
    keep = (start >= 0) & (start < n) & (f0 > 20.0) & (f0 < 0.45 * sr) & (amp != 0)
    if not keep.any():
        return
    start, f0, amp, xi = start[keep], f0[keep], amp[keep], xi[keep]
    r = MINNAERT / f0
    d = 0.13 / r + 0.0072 * r ** -1.5
    sigma = xi * d
    life = 5.76 / d                                               # down to -50 dB...
    length = np.ceil(life * sr).astype(np.int64) + 2
    bucket = np.ceil(np.log2(length)).astype(int)
    for b in np.unique(bucket):
        idx = np.nonzero(bucket == b)[0]
        t = np.arange(1 << b) / sr
        for c in range(0, len(idx), max(1, (1 << 21) >> b)):     # bounded memory
            k = idx[c:c + max(1, (1 << 21) >> b)]
            fa, sa, da, la = f0[k, None], sigma[k, None], d[k, None], life[k, None]
            fade = 0.5 + 0.5 * np.cos(np.pi * np.clip((t / la - 0.8) / 0.2, 0.0, 1.0))  # ...smoothly
            wave_ = amp[k, None] * np.exp(-da * t) * fade * np.sin(TAU * fa * (t + 0.5 * sa * t * t))
            wave_ *= np.clip((0.45 * sr - fa * (1.0 + sa * t)) / (0.05 * sr), 0.0, 1.0)  # fade before Nyquist
            _scatter(out, start[k], wave_)


def _scatter(out, start, wave_):
    """Add rows of wave_ into out at the given start samples."""
    n = len(out)
    pos = start[:, None] + np.arange(wave_.shape[1])
    ok = pos < n
    lo = int(pos[:, 0].min())
    hi = min(n, int(pos[:, -1].max()) + 1)
    out[lo:hi] += np.bincount(pos[ok] - lo, weights=wave_[ok], minlength=hi - lo)[:hi - lo]


def _radii(rng, k, rmin, rmax, beta):
    """k bubble radii (m) with density ~ r^-beta: many small, a few large."""
    u = rng.random(k)
    a, b = rmin ** (1.0 - beta), rmax ** (1.0 - beta)
    return (a + u * (b - a)) ** (1.0 / (1.0 - beta))


def _poisson(rng, rate, sr):
    """Event times (s) of a Poisson process whose rate (1/s) is given per sample."""
    cum = np.cumsum(rate) / sr
    total = float(cum[-1]) if len(cum) else 0.0
    k = rng.poisson(max(total, 0.0))
    u = np.sort(rng.random(k)) * total
    return np.searchsorted(cum, u) / sr


def _wander(rng, m, rate, hz):
    """m points of smooth random motion with unit deviation and a Gaussian spectrum
    of width hz, sampled `rate` times a second: gusts, swirls, uneven pressure."""
    m = int(m)
    x = np.fft.rfft(rng.standard_normal(max(m, 8)))
    f = np.fft.rfftfreq(max(m, 8), 1.0 / rate)
    y = np.fft.irfft(x * np.exp(-0.5 * (f / hz) ** 2), max(m, 8))[:m]
    y -= y.mean()
    s = y.std()
    return y / s if s > 0 else y


def _drift(rng, n, sr, hz):
    """_wander at audio rate, interpolated from a control signal."""
    rate = max(50.0, 20.0 * hz)
    m = int(n / sr * rate) + 4
    w = _wander(rng, m, rate, hz)
    return np.interp(np.arange(n) / sr * rate, np.arange(m), w)


def _spectral_noise(rng, n, sr, shape, nfft=1024):
    """Gaussian noise whose short-time amplitude spectrum is shape(t, f).

    t is a column of frame-centre times (s), f a row of bin frequencies (Hz).
    Independent Hann-windowed frames overlap-add at 75 %, so a constant shape gives
    stationary noise of unit variance and a changing one (a lowpass that opens and
    closes, a band that swells) moves smoothly, with ~10 ms time resolution."""
    hop = nfft // 4
    frames = int(np.ceil(n / hop)) + 3
    t = ((np.arange(frames) - 1) * hop / sr)[:, None]
    f = np.fft.rfftfreq(nfft, 1.0 / sr)[None, :]
    amp = np.asarray(shape(t, f), float) * np.ones((frames, f.shape[1]))
    amp[:, 0] = 0.0
    spec = amp * (rng.standard_normal(amp.shape) + 1j * rng.standard_normal(amp.shape))
    block = np.fft.irfft(spec, nfft, axis=1) * (np.hanning(nfft + 1)[:-1] * np.sqrt(nfft / 3.0))
    out = np.zeros((frames + 3) * hop)
    rows = out.reshape(-1, hop)
    for j in range(4):
        rows[j:j + frames] += block[:, j * hop:(j + 1) * hop]
    return out[3 * hop:3 * hop + n]


def _drips(out, rng, times, level, sr, plink=0.65):
    """Drops falling from a few cm into water. Each lands with a tiny tick; most
    pinch off a 0.9-2.6 mm bubble a few ms later, whose rising 'plink' is the drip."""
    times = np.atleast_1d(np.asarray(times, float))
    level = np.broadcast_to(np.asarray(level, float), times.shape)
    k = len(times)
    if k == 0:
        return
    for t, a in zip(times, level):
        _grain(out, rng, t, 0.00008, 0.00025 + 0.0004 * rng.random(),
               min(2200.0 + 4000.0 * rng.random(), 0.28 * sr), 0.7, 0.35 * a, sr)
    r = rng.uniform(0.9e-3, 2.6e-3, k)
    lag = rng.uniform(0.003, 0.012, k)
    xi = rng.uniform(0.1, 0.3, k)
    amp = level * rng.uniform(0.5, 1.0, k) * (rng.random(k) < plink)
    _bubbles(out, times + lag, MINNAERT / r, amp, xi, sr)


def _finish(x, sr, fade_in=0.001, fade_out=0.02, hp=25.0):
    """Remove DC and rumble, give the edges a raised-cosine fade so the first and
    last samples are exactly zero, zero the mean and normalize the peak to 1."""
    x = signal.sosfilt(_sos('highpass', hp, sr), x)
    n = len(x)
    a = min(n // 2, max(2, int(fade_in * sr)))
    b = min(n // 2, max(2, int(fade_out * sr)))
    w = np.ones(n)
    w[:a] = 0.5 - 0.5 * np.cos(np.pi * np.arange(a) / a)
    w[n - b:] = 0.5 + 0.5 * np.cos(np.pi * (np.arange(b) + 1) / b)
    x = x * w
    h = np.sin(np.pi * np.arange(n) / (n - 1)) ** 2
    h[0] = h[-1] = 0.0                                           # keep both ends at zero
    x = x - x.sum() / h.sum() * h
    return np.ascontiguousarray(_peak(x), dtype=np.float64)


# ---------------------------------------------------------------- sounds

def hull_slap(rng, strength=1.0, sr=48000):
    """A low swell slaps the planking of a moored wooden hull, 0.4-1.5 s.

    Impact: the wave face loads the planks for 2-6 ms (harder is shorter and
    brighter). Hull: water-loaded planking and the air in the hold ring at
    60-430 Hz, a little differently each time. Splash: spray thrown up the side
    falls back after 2 sqrt(2h/g), 0.05-0.35 s, and the impact entrains bubbles.
    Trickle: water runs back off the wales into the sea.
    """
    s = float(np.clip(strength, 0.1, 2.0))
    b = min(s, 1.6) / 1.6                       # violence: brightness and spray
    dur = float(np.clip(0.4 + 0.6 * s + 0.2 * rng.random(), 0.4, 1.5))
    n = _n(dur, sr)
    t = np.arange(n) / sr
    at = 0.0015

    # The wave face loads the planks for a few ms. A broken face arrives
    # unevenly, so some rough force rides on the smooth push.
    contact = (6.0 - 3.2 * b) * 1e-3 * rng.uniform(0.85, 1.15)
    force = _pulse(np.zeros(n), at, contact, 1.0, sr)
    rough = np.zeros(n)
    _grain(rough, rng, at, 0.0004, 0.6 * contact, 900.0, 0.5, 1.0, sr)
    force += (0.25 + 0.35 * b) * force.max() * _peak(rough)

    # Planking between frames and the hold air ring at 60-430 Hz. A plate's
    # modes are inharmonic, so their ratios are drawn afresh (a harmonic set
    # would sound like a drum). Water on one side and caulked seams damp them
    # hard: loss factor 0.1-0.18, the water loading alone adds ~0.09 at 70 Hz.
    # Ship size scales every mode; where the wave lands decides which it drives.
    scale = rng.uniform(0.85, 1.3)
    ratios = np.r_[1.0, np.sort(np.exp(rng.uniform(np.log(1.3), np.log(5.6), 7)))]
    hz = np.clip(72.0 * scale * ratios, 55.0, 430.0)
    decay = 1.0 / (np.pi * hz * rng.uniform(0.1, 0.18, 8))
    gain = rng.uniform(0.4, 1.2, 8) * (hz / hz[0]) ** -0.15 * rng.choice([-1.0, 1.0], 8)
    # Local plank and seam modes give it wood; a harder slap drives them more.
    phz = rng.uniform(480.0, 1350.0, 4)
    pdecay = rng.uniform(0.004, 0.012, 4)
    pgain = rng.uniform(0.2, 0.6, 4) * (0.5 + b) * rng.choice([-1.0, 1.0], 4)
    hull = _modes(force, np.r_[hz, phz], np.r_[decay, pdecay], np.r_[gain, pgain], sr)

    # The slap itself: water meeting a flat face, a smack with a body thump.
    slap = np.zeros(n)
    _grain(slap, rng, at, 0.0007, 0.007 + 0.008 * b, 600.0 + 700.0 * b, 0.7, 1.0, sr)
    _grain(slap, rng, at + 0.0006, 0.0003, 0.002 + 0.004 * b, 1600.0 + 2400.0 * b, 0.9,
           0.3 + 0.5 * b, sr)
    _grain(slap, rng, at + 0.002, 0.003, 0.025 + 0.02 * b, 260.0, 0.7, 0.6, sr)

    # The swell runs on along the hull: a low wash that rises and settles.
    wash = _spectral_noise(rng, n, sr, lambda tt, f: _band(f, 90.0, 650.0 + 500.0 * b))
    wash *= _ar(t, at, 0.012, 0.12 + 0.18 * s) * np.clip(1 + 0.4 * _drift(rng, n, sr, 12.0), 0.2, None)

    # Spray falling back on the water: a hiss of many tiny impacts...
    top = 2400.0 + 4200.0 * b
    spray = _spectral_noise(rng, n, sr, lambda tt, f: _band(f, 800.0, top))
    spray *= _ar(t, at + 0.01, 0.015, 0.06 + 0.14 * s) * np.clip(1 + 0.6 * _drift(rng, n, sr, 30.0), 0.0, None)
    # ...and the larger drops one by one, landing after twice sqrt(2h/g).
    drops = np.zeros(n)
    kd = int(25 + 120 * s)
    h = 0.004 + (0.02 + 0.12 * s) * rng.random(kd) ** 2
    land = at + 0.006 + 2.0 * np.sqrt(2.0 * h / G) * rng.uniform(0.85, 1.15, kd)
    level = rng.uniform(0.3, 1.0, kd) * (h / h.max()) ** 0.3
    for tl, a in zip(land, level):
        _grain(drops, rng, tl, 0.00006, 0.0002 + 0.0005 * rng.random(),
               min(2500.0 + 4500.0 * rng.random(), 0.28 * sr), 0.8, a, sr)
    r = rng.uniform(0.4e-3, 1.3e-3, kd)
    _bubbles(drops, land + 0.004, MINNAERT / r, 1.5 * level * (rng.random(kd) < 0.3),
             rng.uniform(0.05, 0.3, kd), sr)

    # Bubbles entrained at the waterline: many small, one to three big blubs.
    bub = np.zeros(n)
    kb = int(15 + 70 * s)
    r = _radii(rng, kb, 0.4e-3, 4.5e-3, 2.4)
    tb = at + 0.003 + rng.exponential(0.03 + 0.05 * s, kb)
    amp = (r / 1e-3) ** 0.8 * rng.lognormal(0.0, 0.4, kb)
    xi = rng.uniform(0.02, 0.15, kb)
    big = int(rng.integers(1, 3 + int(s)))
    r2 = rng.uniform(4.5e-3, 11e-3, big)
    tb2 = at + rng.uniform(0.015, 0.1, big)
    amp2 = 0.5 * (r2 / 1e-3) ** 0.6 * rng.uniform(0.5, 1.0, big)
    _bubbles(bub, np.r_[tb, tb2], MINNAERT / np.r_[r, r2], np.r_[amp, amp2],
             np.r_[xi, rng.uniform(0.1, 0.3, big)], sr)

    # Trickle back off the wales: small bubbles thinning out, a few drips and
    # the rough hiss of runnels.
    trickle = np.zeros(n)
    t_tr = at + 0.1 + 0.12 * s
    rate = np.where(t > t_tr, (20.0 + 30.0 * s) * np.exp(-(t - t_tr) / (0.2 + 0.2 * s)), 0.0)
    tk = _poisson(rng, rate, sr)
    r = _radii(rng, len(tk), 0.6e-3, 2.8e-3, 2.0)
    _bubbles(trickle, tk, MINNAERT / r, (r / 1e-3) ** 0.8 * rng.uniform(0.3, 1.0, len(tk)),
             rng.uniform(0.03, 0.15, len(tk)), sr)
    nd = int(rng.integers(2, 5 + int(3 * s)))
    td = np.sort(rng.uniform(t_tr + 0.05, max(t_tr + 0.06, dur - 0.06), nd))
    _drips(trickle, rng, td, rng.uniform(1.0, 2.5, nd), sr)
    runnel = _spectral_noise(rng, n, sr, lambda tt, f: _band(f, 1300.0, 4200.0))
    runnel *= rate / max(rate.max(), 1e-9) * np.maximum(_drift(rng, n, sr, 25.0), 0.0)
    trickle += 0.25 * _peak(runnel) * np.max(np.abs(trickle))

    mix = (0.8 * _peak(hull) + (0.45 + 0.4 * b) * _peak(slap) + 0.3 * _peak(wash)
           + (0.06 + 0.12 * b) * _peak(spray) + (0.1 + 0.12 * b) * _peak(drops)
           + 0.22 * _peak(bub) + 0.1 * _peak(trickle))
    return _finish(mix, sr, 0.001, 0.03)


def lap(rng, size=1.0, sr=48000):
    """A small wavelet clucks in a confined gap by stone or timber, 0.15-0.8 s.

    The water rises into the gap and traps a pocket of air. As the pocket closes it
    rings like one large bubble (3.26 / r Hz for an equivalent radius r, so 1-3 cm
    gives 110-330 Hz) and its pitch climbs as it shrinks: the gulp. The broken
    surface then lets go a few plops and small bubbles, and the slosh settles.
    """
    z = float(np.clip(size, 0.2, 2.5))
    dur = float(np.clip((0.14 + 0.36 * z ** 0.8) * rng.uniform(0.75, 1.25), 0.15, 0.8))
    n = _n(dur, sr)
    t = np.arange(n) / sr
    span = dur - 0.03

    # The slosh: water pushing into the gap and falling back.
    slosh = _spectral_noise(rng, n, sr, lambda tt, f: _band(f, 120.0, 650.0 + 450.0 * z ** -0.3))
    slosh *= _ar(t, 0.003, 0.02 + 0.02 * z, 0.04 + 0.08 * z) * np.clip(1 + 0.5 * _drift(rng, n, sr, 15.0), 0.1, None)
    _grain(slosh, rng, 0.003, 0.002, 0.012, rng.uniform(500.0, 900.0), 0.8, 0.6 * z ** 0.3, sr)

    # The gulp: an air pocket of 1-3 cm closing over, pitch rising as it shrinks.
    # Open to the gap, it radiates faster than a free bubble: shorter decay.
    gulp = np.zeros(n)
    t_g = min(rng.uniform(0.02, 0.06) * z ** 0.5, 0.4 * span)
    f0 = MINNAERT / (rng.uniform(0.012, 0.026) * z ** (1.0 / 3.0))
    d = 0.13 * f0 + 0.0072 * f0 ** 1.5
    _glide(gulp, t_g, f0, f0 * rng.uniform(1.4, 2.1), 0.025, rng.uniform(0.6, 1.0) / d, 1.0, 0.0025, sr)
    # The water faces meet with a smack, and air and water rushing through
    # the closing mouth make the gulp breathy rather than a pure bloop.
    _grain(gulp, rng, t_g, 0.0008, 0.006, rng.uniform(800.0, 1500.0), 0.6, 0.8, sr)
    _grain(gulp, rng, t_g, 0.002, 0.012, 2.5 * f0, 1.2, 0.9, sr)
    _grain(gulp, rng, t_g + 0.002, 0.004, 0.018, 1.6 * f0, 2.5, 1.0, sr)
    if rng.random() < 0.4:                       # glug-lug: the pocket splits in two
        t2 = t_g + rng.uniform(0.04, 0.12)
        f2 = f0 * rng.uniform(1.15, 1.5)
        d2 = 0.13 * f2 + 0.0072 * f2 ** 1.5
        _glide(gulp, t2, f2, f2 * rng.uniform(1.3, 1.9), 0.02, 0.8 / d2, rng.uniform(0.4, 0.7), 0.002, sr)

    # Plops and small bubbles from the broken surface.
    bub = np.zeros(n)
    kp = int(rng.integers(1, 3 + int(2 * z)))
    rp = rng.uniform(2e-3, 7e-3, kp)
    tp = np.minimum(t_g + rng.uniform(0.005, 0.15 * z ** 0.5, kp), span)
    _bubbles(bub, tp, MINNAERT / rp, rng.uniform(0.25, 0.6, kp) * (rp / 4e-3) ** 0.6,
             rng.uniform(0.15, 0.45, kp), sr)
    ks = int(rng.integers(4, 10 + int(8 * z)))
    rs = _radii(rng, ks, 0.5e-3, 2e-3, 2.0)
    ts = np.minimum(t_g + rng.exponential(0.06 * z ** 0.5, ks), span)
    _bubbles(bub, ts, MINNAERT / rs, 0.15 * (rs / 1e-3) ** 0.8 * rng.lognormal(0.0, 0.4, ks),
             rng.uniform(0.03, 0.2, ks), sr)
    if dur > 0.35:                               # water falling back off the lip
        k = int(rng.integers(0, 3))
        _drips(bub, rng, rng.uniform(0.5 * dur, dur - 0.04, k), 0.3, sr)

    mix = 0.6 * _peak(slosh) + _peak(gulp) + 0.65 * _peak(bub)
    return _finish(mix, sr, 0.002, 0.02)


def quay_wash(rng, strength=1.0, duration=4.0, sr=48000):
    """One wave washes up the stone face of the quay and drains, `duration` s.

    Surge: broadband noise rising as the wave runs up, its lowpass opening as the
    crest steepens and breaks on the stone, closing as the sheet slows; the
    running edge claps into the joints on the way up. Foam: the broken crest
    entrains a crowd of sub-millimetre bubbles that ring 2-8 kHz and burst at the
    surface, thinning as the water drains. Drain: runnels gurgle off the joints,
    a few thin streams run, then drips fall from the ledges, ever sparser, until
    it is quiet at the end.
    """
    s = float(np.clip(strength, 0.1, 2.0))
    b = min(s, 1.6) / 1.6
    D = float(max(duration, 1.0))
    n = _n(D, sr)
    t = np.arange(n) / sr
    t_top = D * rng.uniform(0.22, 0.32)          # the crest at the top of its run-up
    t_fall = D * rng.uniform(0.09, 0.13)         # the sheet slows and drains back
    f_top = (1100.0 + 1900.0 * b) * rng.uniform(0.85, 1.15)   # above it, foam does the hiss

    def env(tt):
        rise = (0.5 - 0.5 * np.cos(np.pi * np.clip(tt / t_top, 0.0, 1.0))) ** 1.6
        after = np.exp(-np.maximum(tt - t_top - 0.04 * D, 0.0) / t_fall)
        floor = 0.02 * (1.0 - _smooth((tt - 0.5 * D) / (0.3 * D)))
        return floor + np.where(tt < t_top, rise, after)

    ctrl = np.arange(int(D * 200) + 8) / 200.0
    wl, wm, wh = (_wander(rng, len(ctrl), 200.0, hz) for hz in (2.0, 5.0, 14.0))

    def shape(tt, f):
        a = env(tt)
        fc = 260.0 * (f_top / 260.0) ** (np.minimum(a, 1.0) ** 0.8)
        mix = np.clip(np.log2(np.maximum(f, 1.0) / 300.0) / 4.0, 0.0, 1.0)
        mod = np.exp((1.0 - mix) * 0.2 * np.interp(tt, ctrl, wl) + 0.12 * np.interp(tt, ctrl, wm)
                     + mix * 0.22 * np.interp(tt, ctrl, wh))
        body = 1.0 + 0.9 * np.sqrt(a) * np.exp(-0.5 * np.log2(np.maximum(f, 1.0) / 160.0) ** 2)
        tilt = 1.0 / np.sqrt(1.0 + f / 700.0)
        return a * _band(f, 50.0, fc) * tilt * body * mod

    surge = _spectral_noise(rng, n, sr, shape)

    # The running edge claps into joints and hollows of the stone on its way up.
    claps = np.zeros(n)
    tcl = _poisson(rng, (4.0 + 8.0 * b) * np.where((t > 0.35 * t_top) & (t < t_top + 0.03 * D), 1.0, 0.0), sr)
    for tc in tcl:
        _grain(claps, rng, tc, 0.0015, rng.uniform(0.008, 0.025), rng.uniform(300.0, 1400.0), 0.8,
               rng.uniform(0.3, 1.0) * env(tc), sr)
    rc = rng.uniform(1.5e-3, 6e-3, len(tcl))
    _bubbles(claps, tcl + rng.uniform(0.003, 0.02, len(tcl)), MINNAERT / rc,
             0.5 * rng.uniform(0.2, 1.0, len(tcl)) * env(tcl), rng.uniform(0.05, 0.25, len(tcl)), sr)

    # The water mass meeting the stone at the top: a low whump and, harder, a slap.
    hit = np.zeros(n)
    t_hit = t_top - 0.03 * D
    _grain(hit, rng, t_hit, 0.025, 0.09, 85.0, 0.6, 1.0, sr)
    _grain(hit, rng, t_hit + 0.01, 0.006, 0.04, 700.0, 0.6, 0.5 * b, sr)

    # Foam fizz. Thousands of 0.4-1.6 mm bubbles (2-8 kHz), born as the crest
    # breaks, thinning as the sheet drains; the films crackle as they burst.
    fizz = np.zeros(n)
    tau = 0.16 * D * rng.uniform(0.8, 1.2)
    born = _smooth((t - (t_top - 0.06 * D)) / (0.06 * D)) * np.exp(-np.maximum(t - t_top, 0.0) / tau)
    tf = _poisson(rng, 1800.0 * s * born, sr)
    k = len(tf)
    r = _radii(rng, k, 0.4e-3, 1.6e-3, 2.6)
    _bubbles(fizz, tf, MINNAERT / r, (r / 1e-3) * rng.lognormal(0.0, 0.5, k), rng.uniform(0.0, 0.12, k), sr)
    tc = _poisson(rng, 1200.0 * s * born, sr)
    clicks = np.zeros(n)
    np.add.at(clicks, np.minimum((tc * sr).astype(np.int64), n - 1),
              rng.choice([-1.0, 1.0], len(tc)) * (1.0 + rng.pareto(2.5, len(tc))))
    crackle = signal.sosfilt(_sos('bandpass', [2500.0, min(8000.0, 0.33 * sr)], sr), clicks)

    # Draining: runnels off the joints gurgle in clusters of bubbles.
    drain = _smooth((t - t_top) / (0.08 * D)) * np.exp(-np.maximum(t - t_top - 0.08 * D, 0.0) / (0.2 * D))
    cl = _poisson(rng, 9.0 * np.sqrt(s) * drain, sr)
    size = rng.integers(2, 8, len(cl))                     # bubbles per cluster
    offsets = [np.cumsum(rng.exponential(0.012, m)) for m in size]
    tb = np.repeat(cl, size) + (np.concatenate(offsets) if offsets else 0.0)
    rb = rng.uniform(1e-3, 4.5e-3, len(tb))
    gurgle = np.zeros(n)
    _bubbles(gurgle, tb, MINNAERT / rb, rng.uniform(0.4, 1.0, len(tb)) * (rb / 1e-3) ** 0.8
             * np.repeat(rng.lognormal(0.0, 0.4, len(cl)), size) * np.interp(tb, t, drain),
             rng.uniform(0.03, 0.2, len(tb)), sr)
    rush = _spectral_noise(rng, n, sr, lambda tt, f: _band(f, 700.0, 3500.0))
    rush *= drain * np.maximum(_drift(rng, n, sr, 18.0), 0.0)

    # Thin streams from the joints, then drips off the ledges, ever sparser.
    tail = np.zeros(n)
    for _ in range(int(rng.integers(1, 4))):
        t0 = rng.uniform(t_top + 0.1 * D, 0.65 * D)
        ln = rng.uniform(0.15, 0.5)
        rate = rng.uniform(50.0, 120.0) * _ar(t, t0, 0.03, ln)
        ts = _poisson(rng, rate, sr)
        rs = rng.uniform(0.7e-3, 2.2e-3, len(ts))
        _bubbles(tail, ts, MINNAERT / rs, 0.3 * rng.uniform(0.3, 1.0, len(ts)), rng.uniform(0.03, 0.15, len(ts)), sr)
        _grain(tail, rng, t0, 0.03, ln / 3.0, rng.uniform(2000.0, 3000.0), 1.5, 0.05, sr)
    kd = int(rng.integers(5, 10 + int(6 * s)))
    t1 = t_top + 0.2 * D
    td = t1 + (0.95 * D - t1) * np.sort(rng.random(kd)) ** 1.8      # thinning out
    _drips(tail, rng, td, np.linspace(1.0, 0.5, kd) * rng.uniform(0.4, 1.0, kd), sr)

    mix = (_peak(surge) + 0.25 * _peak(claps) + 0.35 * min(s, 1.5) ** 0.8 * _peak(hit)
           + 0.55 * _peak(fizz) + 0.22 * _peak(crackle) + 0.22 * _peak(gurgle)
           + 0.06 * _peak(rush) + 0.22 * _peak(tail))
    return _finish(mix, sr, 0.02, 0.06)


def creak(rng, kind='rope', duration=0.8, tension=0.5, sr=48000):
    """Wood and rope under strain, as stick-slip friction, `duration` s.

    The contact sticks, strain builds, then lets go in a slip that strikes the
    wood like a tiny blow. Slips come faster as the load (and sliding speed)
    rises, and irregularly, because fibres and grain are uneven; the contact
    point wanders, so the wood never rings the same way twice. 'rope': hemp or
    palm-fibre rope working on a yard or mooring post, 10-220 slips/s with a
    dry fibre crunch. 'timber': planking or a mast step working, 5-75 slips/s,
    the big timbers answer low and alternate slips groan. 'oar': the loom
    turning against a wooden thole under a leather strap: a short creak as the
    blade is squared at the catch and another as it is feathered at the
    finish, soft and even. `tension` 0-1 raises rate, regularity and
    brightness. The first slip comes within ~15 ms; the sound fills `duration`.
    """
    if kind not in ('rope', 'timber', 'oar'):
        raise ValueError(f"kind must be 'rope', 'timber' or 'oar', not {kind!r}")
    D = float(np.clip(duration, 0.08, 6.0))
    x = float(np.clip(tension, 0.0, 1.0))
    n = _n(D, sr)
    t = np.arange(n) / sr
    u = t / D
    knock = 0.0
    if kind == 'oar':
        # Square at the catch, steady pull (few slips), feather at the finish.
        c, f = rng.uniform(0.12, 0.2), rng.uniform(0.72, 0.85)
        load = (np.exp(-((u - c) / 0.09) ** 2) + 0.8 * np.exp(-((u - f) / 0.08) ** 2)
                + 0.3 * _smooth((u - c) / 0.1) * _smooth((f - u) / 0.1))
        drift, r0, r1 = (4.0, 0.1), 18.0 + 8.0 * x, 40.0 + 70.0 * x
        jitter, width, groan = 0.12, 0.0005, 0.1
        hz = [rng.uniform(170, 250), rng.uniform(400, 620), rng.uniform(950, 1350), rng.uniform(1800, 2500)]
        decay = np.array([0.014, 0.008, 0.005, 0.003])
        gain = np.array([0.8, 1.0, 0.65, 0.35])
        crunch = (rng.uniform(1000.0, 1500.0), 0.6, 0.2)
        knock = 1.0
    else:
        # Already under some load; the swell (or the hull working) takes up
        # more, then lets it go before the end.
        top = rng.uniform(0.25, 0.6)
        bump = np.where(u < top, np.sin(0.5 * np.pi * u / top),
                        np.cos(0.5 * np.pi * (u - top) / (1.0 - top)))
        base = rng.uniform(0.3, 0.5)
        load = (base + (1.0 - base) * bump) * _smooth((1.0 - u) / 0.12)
        if kind == 'rope':
            drift, r0, r1 = (3.0, 0.25), 10.0 + 10.0 * x, 50.0 + 170.0 * x
            jitter, width, groan = 0.32 - 0.16 * x, 0.0003 - 0.00016 * x, 0.0
            hz = [rng.uniform(260, 420), rng.uniform(520, 820), rng.uniform(900, 1400), rng.uniform(1500, 2500)]
            decay = np.array([0.009, 0.006, 0.004, 0.0025])
            gain = np.array([0.7, 1.0, 0.8, 0.45])
            crunch = (rng.uniform(1800.0, 3200.0), 0.8, 0.6)
        else:
            drift, r0, r1 = (1.5, 0.2), 5.0 + 4.0 * x, 20.0 + 55.0 * x
            jitter, width, groan = 0.28 - 0.1 * x, 0.0008 - 0.0003 * x, rng.uniform(0.25, 0.5)
            hz = [rng.uniform(105, 160), rng.uniform(180, 270), rng.uniform(300, 460),
                  rng.uniform(520, 780), rng.uniform(950, 1500)]
            decay = np.array([0.024, 0.016, 0.011, 0.007, 0.004])
            gain = np.array([1.0, 0.9, 0.75, 0.5, 0.25])
            crunch = (rng.uniform(600.0, 1100.0), 0.7, 0.3)
    hz = np.asarray(hz)
    decay = decay * rng.uniform(0.75, 1.3, len(decay))
    load = np.clip(load * (1.0 + drift[1] * _drift(rng, n, sr, drift[0])), 0.0, None)
    load /= max(load.max(), 1e-9)
    pressure = np.clip(0.7 + 0.3 * _drift(rng, n, sr, 6.0), 0.2, None)   # strands bear unevenly

    # Stick, slip, stick: one slip per interval of the load-dependent rate.
    thr, end = 0.12, D - min(0.04, 0.1 * D)
    times, amps = [], []
    tp = rng.uniform(0.004, 0.015)
    while tp < end:
        i = min(int(tp * sr), n - 1)
        if load[i] <= thr:
            tp += 0.003
            continue
        e = (load[i] - thr) / (1.0 - thr)
        a = e ** 0.7 * pressure[i] * rng.lognormal(0.0, 0.3)
        if rng.random() > 0.05:                  # sometimes the grain holds
            times.append(tp)
            amps.append(a)
        if rng.random() < 0.07:                  # sometimes the slip breaks in two
            times.append(tp + rng.uniform(0.0006, 0.002))
            amps.append(a * rng.uniform(0.25, 0.6))
        tp += rng.lognormal(0.0, jitter) / (r0 + (r1 - r0) * e ** 0.8)
    amps = np.asarray(amps, float)
    times = np.asarray(times, float)
    if groan and len(amps):                      # alternate slips: a period-doubled groan
        amps *= 1.0 + groan * (-1.0) ** np.arange(len(amps))

    # Each slip is a brief soft blow, its width set by how hard the contact
    # is. The contact point wanders over three spots of the wood, each with
    # its own slightly different modes.
    m = max(2, int(round(width * (1.25 - 0.5 * x) * sr)))
    shape = np.sin(np.pi * (np.arange(m) + 0.5) / m)
    shape /= shape.sum()
    spot = rng.integers(0, 3, len(amps))
    wood = np.zeros(n)
    for j in range(3):
        sel = spot == j
        drive = np.zeros(n)
        if sel.any():
            pos = (times[sel] * sr).astype(np.int64)[:, None] + np.arange(m)
            ok = pos < n
            drive = np.bincount(pos[ok], weights=(amps[sel, None] * shape)[ok], minlength=n)[:n]
        if knock and j == 0:                     # the loom seats against the thole
            _pulse(drive, 0.003, 0.0015, 2.0 * (amps.mean() if len(amps) else 1.0), sr)
        g = gain * rng.uniform(0.6, 1.4, len(gain)) * rng.choice([-1.0, 1.0], len(gain))
        wood += _modes(drive, hz * (1.0 + 0.04 * rng.standard_normal(len(hz))), decay, g, sr)
    # Fibre or leather noise in each slip, dying in ~1.2 ms.
    impulses = np.zeros(n)
    np.add.at(impulses, np.minimum((times * sr).astype(np.int64), n - 1), amps)
    env = signal.lfilter([1.0], [1.0, -np.exp(-1.0 / (0.0012 * sr))], impulses)
    rub = _bandpass(rng.standard_normal(n), crunch[0], crunch[1], sr) * env
    mix = _peak(wood) + crunch[2] * _peak(rub)
    mix = signal.sosfilt(_sos('lowpass', 6500.0, sr), mix)
    return _finish(mix, sr, 0.003, 0.02, hp=80.0)


def oar_stroke(rng, sr=48000):
    """One oar stroke heard from a few tens of metres, 1.6-2.4 s.

    Catch: the blade goes in edge first and the air it drags down pinches off as
    one large bubble, a soft low plunge, with a small splash. Pull: the blade
    sheds vortices (a swirl that throbs at a few Hz) and its low-pressure face
    draws down air that gurgles. Release: the blade lifts out, a sheet of water
    runs off it and breaks into drips that slow as the film thins. At this
    distance the close crackle is gone and the top end is softened.
    """
    dur = rng.uniform(1.6, 2.4)
    n = _n(dur, sr)
    t = np.arange(n) / sr
    t_in = 0.01 + rng.uniform(0.0, 0.02)
    t_out = t_in + rng.uniform(0.6, 0.9)

    # Catch: plunge, splash, a handful of bubbles.
    catch = np.zeros(n)
    f0 = rng.uniform(150.0, 260.0)
    _glide(catch, t_in + 0.012, f0, f0 * rng.uniform(1.4, 2.0), 0.03, rng.uniform(0.02, 0.035), 1.0, 0.004, sr)
    _grain(catch, rng, t_in, 0.003, 0.03, rng.uniform(900.0, 1500.0), 0.6, 1.0, sr)
    _grain(catch, rng, t_in + 0.004, 0.002, 0.018, rng.uniform(2200.0, 3200.0), 0.8, 0.5, sr)
    k = int(rng.integers(6, 14))
    r = rng.uniform(1.5e-3, 6e-3, k)
    _bubbles(catch, t_in + 0.01 + rng.exponential(0.04, k), MINNAERT / r,
             0.3 * (r / 1e-3) ** 0.7 * rng.uniform(0.3, 1.0, k), rng.uniform(0.1, 0.35, k), sr)

    # Pull: the swirl, throbbing with shed vortices, and air drawn down behind.
    pull = _smooth((t - t_in) / 0.12) * (1.0 - _smooth((t - t_out + 0.15) / 0.2))
    swirl = _spectral_noise(rng, n, sr, lambda tt, f: _band(f, 110.0, 800.0)
                            * (1.0 + 1.5 * np.exp(-0.5 * (np.log2(np.maximum(f, 1.0) / 350.0) / 0.8) ** 2)))
    swirl *= pull * np.clip(1.0 + 0.55 * _drift(rng, n, sr, 7.0), 0.15, None)
    gurgle = np.zeros(n)
    tg = _poisson(rng, 8.0 * pull, sr)
    rg = rng.uniform(2.5e-3, 9e-3, len(tg))
    _bubbles(gurgle, tg, MINNAERT / rg, (rg / 1e-3) ** 0.6 * rng.uniform(0.3, 1.0, len(tg)),
             rng.uniform(0.05, 0.25, len(tg)), sr)
    if rng.random() < 0.5:                       # one deeper glug
        rr = rng.uniform(10e-3, 16e-3)
        _bubbles(gurgle, rng.uniform(t_in + 0.15, t_out - 0.1), MINNAERT / rr, (rr / 1e-3) ** 0.6, 0.3, sr)

    # Release: the blade comes out with a short suck, the sheet runs off.
    release = np.zeros(n)
    f1 = rng.uniform(260.0, 420.0)
    _glide(release, t_out, f1, f1 * rng.uniform(1.5, 2.2), 0.02, 0.016, 0.6, 0.003, sr)
    _grain(release, rng, t_out + 0.005, 0.004, 0.05, rng.uniform(1400.0, 2200.0), 0.6, 0.6, sr)
    k = int(rng.integers(15, 30))
    tr = t_out + 0.02 + rng.exponential(0.07, k)
    r = _radii(rng, k, 0.7e-3, 2.5e-3, 1.8)
    _bubbles(release, tr, MINNAERT / r, 0.25 * (r / 1e-3) ** 0.8 * np.exp(-(tr - t_out) / 0.12),
             rng.uniform(0.05, 0.3, k), sr)
    _grain(release, rng, t_out + 0.01, 0.01, 0.08, rng.uniform(2200.0, 3000.0), 0.9, 0.2, sr)

    # Drips off the blade as the oar swings forward: the film thins, they slow.
    drips = np.zeros(n)
    times, levels = [], []
    tp, iv, j = t_out + rng.uniform(0.1, 0.16), rng.uniform(0.03, 0.055), 0
    while tp < dur - 0.06:
        times.append(tp)
        levels.append(0.92 ** j * rng.uniform(0.45, 1.0))
        iv *= rng.uniform(1.06, 1.2)
        tp += iv * rng.lognormal(0.0, 0.3)
        j += 1
    _drips(drips, rng, times, levels, sr, plink=0.7)

    mix = (0.9 * _peak(catch) + 0.45 * _peak(swirl) + 0.28 * _peak(gurgle)
           + 0.6 * _peak(release) + 0.3 * _peak(drips))
    mix = signal.sosfilt(_sos('lowpass', 5500.0, sr), mix)
    return _finish(mix, sr, 0.002, 0.04, hp=40.0)


def knock(rng, kind='mallet', sr=48000):
    """A wooden knock, under 0.5 s.

    'mallet': a shipwright's hardwood mallet drives a treenail or sets a timber.
    Hard wood on wood touches for about a millisecond, so the blow reaches the
    timber's modes up to 2-3 kHz; oak loses 1-3 % of its energy per cycle, so it
    rings briefly, one mode a little longer. 'block': a rigged pulley block swings
    against the mast or rail: a hollow tok from the shell around the sheave, a
    bounce and a weaker second knock, and the sheave rattling on its pin.
    """
    if kind not in ('mallet', 'block'):
        raise ValueError(f"kind must be 'mallet' or 'block', not {kind!r}")
    at = 0.0015
    if kind == 'mallet':
        n = _n(rng.uniform(0.34, 0.44), sr)
        tc = 0.0011 / rng.uniform(0.8, 1.25)
        drive = _pulse(np.zeros(n), at, tc, 1.0, sr)
        # Body of the struck timber, its local bending, the mallet head and surface.
        hz = np.r_[rng.uniform(110, 190), rng.uniform(210, 330), rng.uniform(380, 520),
                   rng.uniform(560, 780), rng.uniform(820, 1150), rng.uniform(1200, 1600),
                   rng.uniform(1900, 2600), rng.uniform(2800, 3600)]
        # Oak alone loses ~1 % per cycle; a timber pinned into a frame loses
        # far more through its joints (loss factor 0.03-0.06), so it thuds.
        decay = 1.0 / (np.pi * hz * rng.uniform(0.03, 0.06, 8))
        ring = int(rng.integers(2, 6))                                    # the little ring:
        decay[ring] = 1.0 / (np.pi * hz[ring] * rng.uniform(0.011, 0.02))   # oak's own Q
        gain = (np.array([0.4, 0.55, 1.0, 0.9, 0.75, 0.55, 0.35, 0.25]) * rng.uniform(0.6, 1.4, 8)
                * rng.choice([-1.0, 1.0], 8))
        wood = _modes(drive, hz, decay, gain, sr)
        click = np.zeros(n)
        _grain(click, rng, at, 0.00006, rng.uniform(0.0006, 0.0011), rng.uniform(2500.0, 4000.0), 0.8, 1.0, sr)
        mix = _peak(wood) + 0.25 * _peak(click)
        return _finish(mix, sr, 0.001, 0.03, hp=60.0)

    # Block: a knock, a bounce, maybe a third touch. Each lands on a new spot of
    # the shell, so its modes are driven differently.
    gap = rng.uniform(0.05, 0.12)
    hits = [(at, 1.0), (at + gap, rng.uniform(0.35, 0.7))]
    if rng.random() < 0.35:
        hits.append((at + gap * (1.0 + rng.uniform(0.4, 0.6)), hits[1][1] * rng.uniform(0.2, 0.45)))
    n = _n(hits[-1][0] + rng.uniform(0.22, 0.28), sr)
    shell = np.r_[rng.uniform(480, 850), rng.uniform(1100, 1600), rng.uniform(1800, 2600), rng.uniform(2900, 3800)]
    sdecay = np.r_[rng.uniform(0.012, 0.02), 0.008, 0.005, 0.003] * rng.uniform(0.8, 1.25, 4)
    mast = np.r_[rng.uniform(140, 240), rng.uniform(260, 420)]
    mdecay = np.r_[0.02, 0.012] * rng.uniform(0.8, 1.25, 2)
    wood = np.zeros(n)
    rattle = np.zeros(n)
    for th, a in hits:
        drive = _pulse(np.zeros(n), th, rng.uniform(0.0004, 0.0008), a, sr)
        g = np.r_[1.0, 0.7, 0.5, 0.3, 0.25, 0.2] * rng.uniform(0.6, 1.4, 6) * rng.choice([-1.0, 1.0], 6)
        wood += _modes(drive, np.r_[shell, mast], np.r_[sdecay, mdecay], g, sr)
        for _ in range(int(rng.integers(1, 4))):  # the sheave knocks about on its pin
            _grain(rattle, rng, th + rng.uniform(0.004, 0.02), 0.00005, rng.uniform(0.0003, 0.0007),
                   rng.uniform(2500.0, 4500.0), 1.2, a * rng.uniform(0.5, 1.0), sr)
    mix = _peak(wood) + 0.15 * _peak(rattle)
    return _finish(mix, sr, 0.001, 0.03, hp=60.0)


# ---------------------------------------------------------------- demo

def _metrics(x, sr):
    """Numbers to check a render without listening."""
    n = len(x)
    spec = np.abs(np.fft.rfft(x))
    freqs = np.fft.rfftfreq(n, 1.0 / sr)
    hop, win = int(0.005 * sr), int(0.01 * sr)
    frames = max(1, (n - win) // hop + 1)
    idx = np.arange(win)[None, :] + hop * np.arange(frames)[:, None]
    env = 10 * np.log10(np.mean(x[np.minimum(idx, n - 1)] ** 2, axis=1) + 1e-20)
    top = int(np.argmax(env))
    last = int(np.nonzero(env >= env[top] - 20.0)[0][-1])
    hf = signal.sosfilt(_sos('highpass', 14000.0, sr, 4), x)
    return dict(
        dur=n / sr, peak=float(np.max(np.abs(x))), rms=20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-20),
        centroid=float(np.sum(freqs * spec) / np.sum(spec)), t20=(last - top) * hop / sr,
        first=float(x[0]), last=float(x[-1]), head=float(np.max(np.abs(x[:int(0.001 * sr)]))),
        tail=float(np.max(np.abs(x[-int(0.005 * sr):]))), jump=float(np.max(np.abs(np.diff(x)))),
        hf=float(np.max(np.abs(hf))), mean=float(np.mean(x)), nan=bool(np.isnan(x).any()))


def _write(path, x, sr):
    """24-bit mono WAV at -1 dBFS peak."""
    q = np.round(np.clip(x * 10 ** (-1 / 20), -1.0, 1.0) * 8388607).astype('<i4')
    with wave.open(str(path), 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(3)
        w.setframerate(sr)
        w.writeframes(q.view(np.uint8).reshape(-1, 4)[:, :3].tobytes())


def _demo_dir():
    """.scratch/sound/dev/water of the project, also from a .scratch/wt/<name> worktree."""
    root = Path(__file__).resolve().parents[2]
    if root.parent.name == 'wt' and root.parent.parent.name == '.scratch':
        return root.parent.parent / 'sound' / 'dev' / 'water'
    return root / '.scratch' / 'sound' / 'dev' / 'water'


DEMOS = [
    ('hull_slap', hull_slap, [dict(strength=0.3), dict(strength=0.7), dict(strength=1.0), dict(strength=1.5)]),
    ('lap', lap, [dict(size=0.4), dict(size=0.8), dict(size=1.0), dict(size=1.6)]),
    ('quay_wash', quay_wash, [dict(strength=0.5, duration=3.0), dict(strength=1.0, duration=4.0),
                              dict(strength=1.5, duration=6.0)]),
    ('creak', creak, [dict(kind='rope', tension=0.3), dict(kind='rope', tension=0.8, duration=1.2),
                      dict(kind='timber', tension=0.4, duration=1.2), dict(kind='timber', tension=0.8),
                      dict(kind='oar', tension=0.5, duration=0.6), dict(kind='oar', tension=0.8, duration=0.8)]),
    ('oar_stroke', oar_stroke, [dict(), dict(), dict()]),
    ('knock', knock, [dict(kind='mallet'), dict(kind='mallet'), dict(kind='block'), dict(kind='block')]),
]


def main(argv):
    out = Path(argv[1]) if len(argv) > 1 else _demo_dir()
    out.mkdir(parents=True, exist_ok=True)
    sr = 48000
    print(f"{'file':34s} {'dur':>5s} {'peak':>5s} {'rms':>6s} {'cent':>6s} {'t-20':>5s} "
          f"{'first':>8s} {'last':>8s} {'head1ms':>7s} {'tail5ms':>7s} {'jump':>5s} {'hf14k':>6s} {'ms':>5s}")
    for name, fn, variants in DEMOS:
        reel = []
        for i, kw in enumerate(variants):
            seed = 1000 + 17 * i
            t0 = time.perf_counter()
            x = fn(np.random.default_rng(seed), sr=sr, **kw)
            ms = 1000 * (time.perf_counter() - t0)
            y = fn(np.random.default_rng(seed), sr=sr, **kw)
            assert np.array_equal(x, y), f'{name} is not deterministic'
            tag = '_'.join(f'{k}{v}' for k, v in kw.items())
            fname = f"{name}_{i}{'_' + tag if tag else ''}_seed{seed}.wav"
            _write(out / fname, x, sr)
            m = _metrics(x, sr)
            print(f"{fname:34.34s} {m['dur']:5.2f} {m['peak']:5.2f} {m['rms']:6.1f} {m['centroid']:6.0f} "
                  f"{m['t20']:5.2f} {m['first']:8.1e} {m['last']:8.1e} {m['head']:7.3f} {m['tail']:7.4f} "
                  f"{m['jump']:5.2f} {m['hf']:6.3f} {ms:5.0f}" + ('  NaN!' if m['nan'] else ''))
            reel += [x, np.zeros(int(0.6 * sr))]
        _write(out / f'{name}_reel.wav', np.concatenate(reel), sr)
    print(f'wrote {out}')


if __name__ == '__main__':
    main(sys.argv)
