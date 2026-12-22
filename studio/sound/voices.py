"""Voices and birds for the Alexandria location recording, c. 240 BCE.

Dawn at a working harbour, then a colonnaded walk, then the stone hall.
Every source is built physically and kept dry and close: the scene scripts
add distance, air absorption and the room. No music anywhere: pitch only
moves the way speech and real calls move, never in tuned steps.

Public functions take ``rng`` (numpy.random.Generator) first and ``sr``
(default 48000) as a keyword. They are deterministic for a given generator
state and return mono float64 audio with peak 1.0, no DC and faded edges.
Pass ``info={}`` to receive what was intended (pitch, formants, speaker).

Voices are a source-filter model: glottal flow pulses with jitter, shimmer
and aspiration, through a cascade of formant resonators whose frequencies
glide sample by sample, with consonant noise in a parallel branch. The
syllables are random and Greek-like, so nothing is ever intelligible.

``speaker`` (voices): None draws a new person from ``rng``; an int is a seed
for the same person on every call; a dict from :func:`make_speaker` (or a
partial one, completed from its ``seed``) fixes or adjusts the person.

    crew_call(rng, kind='shout'|'answer'|'grunt'|'talk', speaker=None)
    reading_aloud(rng, duration=6.0, voice='male'|'female', speaker=None)
    gull(rng, kind='long'|'single'|'mew')
    sparrow(rng, n=3)
    dove(rng, kind='coo'|'wings')
"""
from __future__ import annotations

import numpy as np
from scipy import signal
from scipy.ndimage import gaussian_filter1d

__all__ = ['crew_call', 'reading_aloud', 'gull', 'sparrow', 'dove', 'make_speaker']

SR = 48000
CR = 1000           # control rate of articulatory tracks: one value per ms
TAU = 2 * np.pi


# ------------------------------------------------------------------ helpers

def _finish(x, sr, hp=40.0, fade=0.005):
    """High-pass below hearing, fade the edges, remove DC, peak 1."""
    x = np.asarray(x, dtype=np.float64)
    if not np.all(np.isfinite(x)):
        raise FloatingPointError('non-finite samples in synthesis')
    if hp:
        x = signal.sosfiltfilt(signal.butter(2, hp, 'highpass', fs=sr, output='sos'), x)
    n = len(x)
    f = max(2, min(int(fade * sr), n // 4))
    w = np.ones(n)
    w[:f] = 0.5 - 0.5 * np.cos(np.pi * np.arange(f) / f)
    w[n - f:] = w[:f][::-1]
    x = x * w
    # Zero mean without lifting the edges: subtract it in the window's shape.
    x -= w * (x.sum() / w.sum())
    peak = np.abs(x).max()
    return x / peak if peak > 0 else x


def _filt(x, kind, hz, sr, order=2):
    if np.ndim(hz):
        hz = (hz[0], min(hz[1], 0.45 * sr))
    else:
        hz = min(hz, 0.45 * sr)
    return signal.sosfilt(signal.butter(order, hz, kind, fs=sr, output='sos'), x)


def _rms(x):
    return float(np.sqrt(np.mean(np.square(x)))) + 1e-12 if len(x) else 1.0


def _env(n, sr, attack, release):
    """Raised-cosine attack and release, exactly zero at both ends."""
    e = np.ones(n)
    a = max(1, min(int(attack * sr), n // 2))
    r = max(1, min(int(release * sr), n - a))
    e[:a] = 0.5 - 0.5 * np.cos(np.pi * np.arange(a) / a)
    e[n - r:] = 0.5 + 0.5 * np.cos(np.pi * np.arange(1, r + 1) / r)
    return e


def _wander(rng, n, sr, corr, depth):
    """Smooth random deviation (std = depth) with a correlation time in s."""
    m = int(n / sr * CR) + 4
    w = gaussian_filter1d(rng.standard_normal(m), max(corr * CR, 0.5), mode='wrap')
    w -= w.mean()
    w *= depth / (w.std() + 1e-12)
    return np.interp(np.arange(n) / sr, np.arange(m) / CR, w)


def _pick(rng, weights):
    keys = list(weights)
    p = np.array([weights[k] for k in keys], float)
    return keys[int(rng.choice(len(keys), p=p / p.sum()))]


def _knots(t, knots, default, outside=None):
    """Piecewise-linear curve through (time, value) knots, sampled at t."""
    if not knots:
        return np.full(len(t), float(default))
    k = sorted(knots, key=lambda p: p[0])
    kt = np.array([p[0] for p in k], float)
    kv = np.array([p[1] for p in k], float)
    return np.interp(t, kt, kv, left=outside, right=outside)


def _reson(x, freq, bw, sr):
    """Two-pole resonance with per-sample frequency and bandwidth, unity gain
    at DC (the cascade convention). It runs as a complex one-pole recursion,
    solved exactly in blocks with cumulative products: vectorized, and the
    rotating state keeps its energy while a formant glides, so no zipper."""
    n = len(x)
    freq = np.broadcast_to(np.asarray(freq, float), (n,))
    bw = np.broadcast_to(np.asarray(bw, float), (n,))
    th = TAU * np.clip(freq, 20.0, 0.45 * sr) / sr
    r = np.exp(-np.pi * np.maximum(bw, 1.0) / sr)
    p = r * np.exp(1j * th)
    # Blocks short enough that the cumulative decay stays far above underflow.
    blk = int(np.clip(120.0 / (np.pi * max(float(bw.max()), 1.0) / sr), 32, 4096))
    nb = -(-n // blk)
    pad = nb * blk - n
    pp = np.concatenate([p, np.ones(pad)]).reshape(nb, blk)
    xx = np.concatenate([np.asarray(x, float), np.zeros(pad)]).reshape(nb, blk)
    P = np.cumprod(pp, axis=1)
    y = P * np.cumsum(xx / P, axis=1)
    carry = np.empty(nb, complex)
    s = 0j
    for b in range(nb):
        carry[b] = s
        s = y[b, -1] + P[b, -1] * s
    y = (y + P * carry[:, None]).ravel()[:n]
    # Im(1 / (1 - p z^-1)) = r sin(th) z^-1 / (1 - 2 r cos(th) z^-1 + r^2 z^-2)
    return y.imag * (1 - 2 * r * np.cos(th) + r * r) / (r * np.sin(th))


def _antireson(x, freq, bw, sr):
    """Two zeros with per-sample frequency, unity gain at DC. Paired with a
    resonance at the same frequency it cancels; pulled apart it notches."""
    th = TAU * np.clip(freq, 20.0, 0.45 * sr) / sr
    r = np.exp(-np.pi * np.maximum(bw, 1.0) / sr)
    a1, a2 = -2 * r * np.cos(th), r * r
    x1 = np.concatenate([[0.0], x[:-1]])
    x2 = np.concatenate([[0.0, 0.0], x[:-2]])
    return (x + a1 * x1 + a2 * x2) / (1 + a1 + a2)


def _glottis(rng, f0, sr, oq=0.55, close_ms=0.5, jitter=0.007, shimmer_db=0.4, rough=0.0):
    """Glottal flow, one pulse per cycle: a raised-cosine opening, a quicker
    raised-cosine closure, then a closed phase. The closing time in ms sets
    effort and brightness; smooth joints keep the pulse band-limited enough
    not to alias. Jitter and shimmer are drawn once per cycle, and `rough`
    alternates cycle amplitudes (period doubling, a strained or harsh voice).
    Returns (flow, pulse shape without shimmer)."""
    n = len(f0)
    ph = np.cumsum(f0) / sr
    jit = np.exp(jitter * rng.standard_normal(int(ph[-1]) + 4))
    ph = np.cumsum(f0 * jit[ph.astype(np.int64)]) / sr
    k = ph.astype(np.int64)
    th = ph - k
    tn = np.clip(close_ms * 1e-3 * f0, 0.05, 0.4)
    tp = np.maximum(np.clip(oq, 0.25, 0.9) - tn, 0.12)
    g = np.where(th < tp, 0.5 - 0.5 * np.cos(np.pi * np.clip(th / tp, 0, 1)),
                 0.5 + 0.5 * np.cos(np.pi * np.clip((th - tp) / tn, 0, 1)))
    amp = 10 ** (shimmer_db / 20 * rng.standard_normal(int(k[-1]) + 2))
    flow = g * amp[k]
    if np.any(rough):
        flow = flow * (1 + rough * np.where(k % 2, 1.0, -1.0))
    return flow, g


# ------------------------------------------------------------------ speakers

# Adult male formants F1..F5 (Hz) for Greek-like vowel qualities. Women and
# smaller men scale them by the speaker's tract factor 'fs'.
_V = {
    'a': (720, 1240, 2500, 3500, 4500),
    'e': (470, 1780, 2550, 3500, 4500),
    'E': (580, 1650, 2500, 3500, 4500),    # long open e (eta)
    'i': (290, 2150, 2950, 3600, 4600),
    'o': (470, 900, 2450, 3400, 4400),
    'O': (590, 930, 2450, 3400, 4400),     # long open o (omega)
    'u': (320, 780, 2300, 3300, 4300),
    'y': (290, 1700, 2150, 3300, 4400),    # upsilon, rounded front
    '@': (580, 1300, 2450, 3450, 4400),    # neutral: grunts and breaths
}
_LONG = {'E', 'O', 'u'}

# name: (manner, voiced, place, aspirated)
_C = {
    'p': ('stop', 0, 'lab', 0), 't': ('stop', 0, 'alv', 0), 'k': ('stop', 0, 'vel', 0),
    'ph': ('stop', 0, 'lab', 1), 'th': ('stop', 0, 'alv', 1), 'kh': ('stop', 0, 'vel', 1),
    'b': ('stop', 1, 'lab', 0), 'd': ('stop', 1, 'alv', 0), 'g': ('stop', 1, 'vel', 0),
    's': ('fric', 0, 'alv', 0), 'z': ('fric', 1, 'alv', 0),
    'm': ('nasal', 1, 'lab', 0), 'n': ('nasal', 1, 'alv', 0),
    'l': ('lat', 1, 'alv', 0), 'r': ('trill', 1, 'alv', 0), 'h': ('asp', 0, 'glot', 0),
}
_ONSET = {'p': 6, 't': 9, 'k': 8, 'ph': 3, 'th': 4, 'kh': 3, 'b': 2, 'd': 5, 'g': 3,
          's': 6, 'z': 1, 'm': 6, 'n': 7, 'l': 6, 'r': 4, 'h': 3, '': 9}
_NUCLEUS = {'a': 10, 'e': 8, 'E': 4, 'i': 7, 'o': 8, 'O': 4, 'u': 3, 'y': 3,
            'ai': 2, 'ei': 2, 'oi': 2, 'au': 1, 'eu': 1}
_CODA = {'s': 6, 'n': 5, 'r': 2, 'k': 1, 'l': 1}


def make_speaker(rng, sex='male'):
    """A person: tract scale, speaking pitch and voice quality, as a dict.

    fs: formant scale (1.0 is a 17 cm adult male tract; women about 1.17).
    f0: speaking pitch in Hz. breath: aspiration in the voice. jitter:
    cycle-to-cycle period variation (relative). shimmer: cycle amplitude
    variation (dB). rough: period doubling. rate: speaking-rate factor.
    seed: fixes the person's own vowel qualities.
    """
    female = sex == 'female'
    if female:
        fs, f0 = rng.uniform(1.12, 1.24), rng.uniform(180, 225)
    else:
        fs, f0 = np.clip(rng.normal(1.0, 0.045), 0.9, 1.1), np.clip(rng.normal(112, 11), 90, 136)
    return dict(sex='female' if female else 'male', fs=float(fs), f0=float(f0),
                breath=float(rng.uniform(0.025, 0.07)), jitter=float(rng.uniform(0.004, 0.011)),
                shimmer=float(rng.uniform(0.25, 0.6)), rough=float(rng.uniform(0.0, 0.035)),
                rate=float(rng.uniform(0.92, 1.1)), seed=int(rng.integers(2 ** 31)))


def _speaker(rng, speaker, sex):
    if speaker is None:
        return make_speaker(rng, sex)
    if isinstance(speaker, dict):
        spk = make_speaker(np.random.default_rng(int(speaker.get('seed', 0))),
                           speaker.get('sex', sex))
        spk.update(speaker)
        return spk
    return make_speaker(np.random.default_rng(int(speaker)), sex)


def _idiolect(spk):
    """Each person's vowels sit a little apart from the table."""
    r = np.random.default_rng(spk['seed'])
    return {v: np.exp(r.normal(0, 0.035, 5)) for v in _V}


def _vowel_targets(v, spk, idio, effort):
    parts = [v] if v in _V else [v[0], v[1]]
    out = []
    for p in parts:
        F = np.array(_V[p], float) * spk['fs'] * idio[p]
        F[0] *= 1 + 0.14 * effort       # a shouting jaw opens wider
        F[1] *= 1 + 0.03 * effort
        out.append(F)
    return out[0], out[-1], len(parts) > 1


def _locus(kind, place, Fv, fs):
    """Formant targets during a consonant, pulled from the adjacent vowel."""
    F = Fv.copy()
    if place == 'lab':
        F[1] = 0.6 * Fv[1] + 200 * fs
        F[2] = 0.92 * Fv[2]
    elif place == 'alv':
        F[1] = 0.45 * Fv[1] + 950 * fs
        F[2] = 0.5 * Fv[2] + 1400 * fs
    elif place == 'vel':
        if Fv[1] > 1500 * fs:      # before front vowels the velar pinch
            F[1] = 1.04 * Fv[1] + 100 * fs
            F[2] = F[1] + 350 * fs
        else:
            F[1] = 0.85 * Fv[1] + 350 * fs
            F[2] = 0.92 * Fv[2]
    if kind == 'stop':
        F[0] = 230 * fs
    elif kind == 'fric':
        F[0] = 330 * fs
    elif kind == 'nasal':
        F[0] = 260 * fs
        F[2] *= 0.93
    elif kind == 'lat':
        F[0] = 360 * fs
        F[1] = 0.5 * Fv[1] + 600 * fs
    elif kind == 'trill':
        F[0] = 0.85 * Fv[0]
        F[2] *= 0.9
    return F


def _syllables(rng, k, coda_p=0.22, stress_p=0.33):
    out = []
    for i in range(k):
        c = _pick(rng, _ONSET)
        onset = [c] if c else []
        if c in ('p', 'k', 'b', 'g', 'ph', 'kh') and rng.random() < 0.12:
            onset.append(_pick(rng, {'r': 2, 'l': 1}))
        elif c in ('t', 'd', 'th') and rng.random() < 0.08:
            onset.append('r')
        elif not c and i and rng.random() < 0.5:
            onset = [_pick(rng, {'n': 1, 't': 1, 'l': 1, 'd': 1})]
        coda = [_pick(rng, _CODA)] if rng.random() < coda_p else []
        out.append(dict(onset=onset, vowel=_pick(rng, _NUCLEUS), coda=coda,
                        stress=bool(rng.random() < stress_p), reduce=rng.uniform(0.15, 0.35)))
    out[-1]['final'] = True
    return out


def _layout(rng, sylls, spk, t, rate=1.0, effort=0.0):
    """Time the phones of one breath group and write their articulation:
    formant knots, voicing and aspiration spans, nasality, trill taps and
    noise events. Returns (tracks, vowel spans, end time)."""
    idio = _idiolect(spk)
    VT = [_vowel_targets(s['vowel'], spk, idio, effort) for s in sylls]
    # Unstressed vowels in running speech drift toward the neutral tract.
    schwa = np.array(_V['@'], float) * spk['fs']
    for i, s in enumerate(sylls):
        r = 0.0 if s.get('stress') or s.get('final') else s.get('reduce', 0.0)
        if r:
            VT[i] = (VT[i][0] + r * (schwa - VT[i][0]), VT[i][1] + r * (schwa - VT[i][1]), VT[i][2])
    toks = []
    for i, s in enumerate(sylls):
        toks += [('C', c, i) for c in s.get('onset', ())]
        toks.append(('V', s['vowel'], i))
        toks += [('C', c, i) for c in s.get('coda', ())]
    L = dict(Fk=[], av=[], ah=[], nas=[], fric=[], taps=[], lf=[])
    nuclei = []
    rate *= spk['rate']
    kick = 0.0      # log-f0 jolt that the last consonant leaves on the vowel

    def jit():
        return rng.uniform(0.87, 1.13) / rate

    for j, (typ, name, si) in enumerate(toks):
        s = sylls[si]
        if typ == 'V':
            Fa, Fb, diph = VT[si]
            if 'vdur' in s:
                d = s['vdur']
            else:
                d = 0.13 if diph else 0.11 if name in _LONG else 0.078
                d *= (1.3 if s.get('stress') else 1.0) * (1.5 if s.get('final') else 1.0) * jit()
            e = min(0.3 * d, 0.035)
            if diph:
                L['Fk'] += [(t + 0.2 * d, Fa), (t + 0.85 * d, Fb)]
            else:
                L['Fk'] += [(t + e, Fa), (t + d - e, Fb)]
            L['av'].append((t, t + d, s.get('level', 1.0) * (1.0 if s.get('stress') else 0.88)))
            # Micro-prosody: close vowels sit a little higher, open ones
            # lower; a voiceless consonant leaves the voice briefly raised,
            # a voiced stop briefly lowered.
            ifo = {'i': 0.03, 'u': 0.03, 'y': 0.03, 'a': -0.02, 'O': -0.015}.get(name[0], 0.0)
            if ifo:
                r = min(0.02, d / 3)
                L['lf'].append([(t, 0.0), (t + r, ifo), (t + d - r, ifo), (t + d, 0.0)])
            if kick > 0:
                L['lf'].append([(t - 0.02, kick), (t, kick), (t + 0.06, 0.0)])
            elif kick < 0:
                L['lf'].append([(t - 0.04, 0.0), (t - 0.01, kick), (t + 0.05, 0.0)])
            kick = 0.0
            nuclei.append((t, t + d))
            t += d
            continue
        kind, voiced, place, asp = _C[name]
        if kind in ('stop', 'fric', 'asp'):
            kick = rng.uniform(-0.045, -0.025) if voiced and kind == 'stop' else \
                0.0 if voiced else rng.uniform(0.04, 0.07)
        else:
            kick = 0.0
        nxt = next((k for tp, _, k in toks[j + 1:] if tp == 'V'), None)
        if nxt is not None:
            Fv = VT[nxt][0]
        else:
            Fv = VT[next(k for tp, _, k in reversed(toks[:j]) if tp == 'V')][1]
        Fc = _locus(kind, place, Fv, spk['fs'])
        if kind == 'stop':
            # Closure (silence, or a low voice bar), burst, then the voice
            # onset delay: short for p t k, long and breathy for ph th kh.
            dc = (0.046 if voiced else 0.056) * jit()
            dr = (0.012 if voiced else 0.05 if asp else 0.015) * jit()
            L['Fk'] += [(t, Fc), (t + dc, Fc)]
            if voiced:
                L['av'] += [(t, t + dc, 0.13), (t + dc, t + dc + dr, 0.55)]
            else:
                L['ah'].append((t + dc, t + dc + dr, 0.4 if asp else 0.15))
            L['fric'].append(dict(t=t + dc, kind='burst-' + place,
                                  level=0.45 if voiced else 1.0, F2=float(Fv[1])))
            t += dc + dr
            continue
        d = {'fric': 0.085, 'nasal': 0.055, 'lat': 0.045, 'trill': 0.05, 'asp': 0.06}[kind] * jit()
        if kind == 'fric' and voiced:
            d *= 0.85
        L['Fk'] += [(t, Fc), (t + d, Fc)]
        if kind == 'fric':
            L['fric'].append(dict(t=t, kind='sib', d=d, level=0.5 if voiced else 1.0))
            if voiced:
                L['av'].append((t, t + d, 0.3))
        elif kind == 'nasal':
            L['av'].append((t, t + d, 0.42))
            L['nas'].append((t, t + d))
            L.setdefault('nzf', []).append((t, t + d, (1000.0 if place == 'lab' else 1600.0) * spk['fs']))
        elif kind == 'lat':
            L['av'].append((t, t + d, 0.6))
        elif kind == 'trill':
            # Two quick tongue-tip contacts interrupt the voice.
            L['av'].append((t, t + d, 0.6))
            L['taps'] += [(t + 0.15 * d, t + 0.15 * d + 0.011), (t + 0.6 * d, t + 0.6 * d + 0.011)]
        else:
            # h: breath through the coming vowel's shape.
            L['ah'].append((t, t + d, 0.5))
        t += d
    return L, nuclei, t


def _merge(dst, src):
    for key, val in src.items():
        dst.setdefault(key, []).extend(val)


def _breath(rng, L, spk, t, level=None):
    """An inhalation through a relaxed open mouth: noise in a neutral tract."""
    d = rng.uniform(0.24, 0.4)
    F = np.array(_V['@'], float) * spk['fs']
    F[0] *= 0.9
    L.setdefault('Fk', []).extend([(t, F), (t + d, F)])
    L.setdefault('brk', []).append((t, t + d))
    lev = rng.uniform(0.18, 0.28) if level is None else level
    L.setdefault('ahk', []).append([(t, 0.0), (t + rng.uniform(0.3, 0.5) * d, lev), (t + d, 0.0)])
    return t + d


def _tract_tail(x, fs, sr):
    """The tract's modes above F5, one every 1 kHz (for a 17 cm tract) and
    more damped the higher they lie. A cascade that stops at F5 rolls the
    voice off by tens of dB above 4 kHz and sounds muffled; this is the
    product of the missing resonances, applied in one FFT (zero phase)."""
    N = 1 << int(np.ceil(np.log2(len(x) + 4096)))
    grid = np.linspace(0, sr / 2, 4097)      # the curve is smooth: sample it coarsely
    logc = np.zeros(len(grid))
    for Fk in np.arange(5500 * fs, 60000, 1000 * fs):
        logc -= np.log(np.abs(1 - (grid / Fk) ** 2 + 1j * grid * (200 + 0.12 * Fk) / Fk ** 2))
    C = np.exp(np.interp(np.fft.rfftfreq(N, 1 / sr), grid, logc))
    return np.fft.irfft(np.fft.rfft(x, N) * C, N)[:len(x)]


def _frication(rng, ev, fs, sr):
    """Noise from a narrow constriction (s, z) or a stop's release burst."""
    if ev['kind'] == 'sib':
        n = int(ev['d'] * sr)
        w = _filt(rng.standard_normal(n + 256), 'bandpass', (3600 * fs, 10500 * fs), sr)[256:]
        ramp = min(0.02, ev['d'] / 3)
        return w / _rms(w) * _env(n, sr, ramp, ramp) * 0.3 * ev['level']
    place = ev['kind'][6:]
    tau = {'lab': 0.004, 'alv': 0.005, 'vel': 0.008}[place]
    n = int(7 * tau * sr)
    tt = np.arange(n) / sr
    e = (1 - np.exp(-tt / 0.0006)) * np.exp(-tt / tau) * _env(n, sr, 0.0, 0.3 * n / sr)
    raw = rng.standard_normal(n + 256)
    if place == 'lab':
        w = _filt(raw, 'lowpass', 2500, sr)
    elif place == 'alv':
        w = _filt(raw, 'bandpass', (2600 * fs, 9000 * fs), sr)
    else:   # velar bursts sit near the next vowel's F2 and can come twice
        w = _filt(raw, 'bandpass', (0.8 * ev['F2'], 1.5 * ev['F2'] + 400), sr)
        if rng.random() < 0.5:
            lag = int(rng.uniform(0.006, 0.011) * sr)
            e[lag:] += 0.5 * e[:n - lag]
    w = w[256:]
    lev = {'lab': 0.16, 'alv': 0.3, 'vel': 0.24}[place]
    return w / _rms(w) * e * lev * ev['level']


def _paint(m, spans, mode='set'):
    a = np.zeros(m)
    for t0, t1, v in spans:
        i0 = max(0, int(round(t0 * CR)))
        i1 = min(m, max(int(round(t1 * CR)), i0 + 1))
        a[i0:i1] = v if mode == 'set' else np.maximum(a[i0:i1], v)
    return a


def _render(rng, L, f0k, spk, q, n, sr, info=None):
    """Synthesize the articulation in L with pitch knots f0k and voice
    quality q (oq, close_ms, breath, rough, open, jit, shim, drift, tremor,
    fric)."""
    m = int(n / sr * CR) + 2
    tc = np.arange(m) / CR
    kt = np.array([k[0] for k in L['Fk']])
    kv = np.array([k[1] for k in L['Fk']])
    o = np.argsort(kt, kind='stable')
    Fc = np.stack([np.interp(tc, kt[o], kv[o, i]) for i in range(5)])
    Fc = gaussian_filter1d(Fc, 7.0, axis=1, mode='nearest')
    # The tongue and jaw never hold perfectly still, even on a held vowel.
    Fc *= np.exp(np.stack([_wander(rng, m, CR, 0.12, 0.012) for _ in range(5)]))

    av = _paint(m, L['av'])
    for a, b in L.get('taps', ()):
        av[int(a * CR):int(b * CR) + 1] *= 0.12
    av = gaussian_filter1d(av, 3.0, mode='nearest') * _knots(tc, L.get('env'), 1.0)
    ah = gaussian_filter1d(_paint(m, L['ah'], 'max'), 5.0, mode='nearest')
    for bump in L.get('ahk', ()):
        ah += _knots(tc, bump, 0.0, outside=0.0)
    nas = gaussian_filter1d(_paint(m, [(a, b, 1.0) for a, b in L.get('nas', ())]), 8.0, mode='nearest')
    brk = gaussian_filter1d(_paint(m, [(a, b, 1.0) for a, b in L.get('brk', ())]), 15.0, mode='nearest')
    B = np.array([62, 80, 120, 175, 250.0])[:, None] * (1 + 1.2 * brk)
    B[0] += 35 * nas + 18 * q.get('open', 0.0)
    B[1] *= 1 + 1.6 * nas
    B[2] *= 1 + 1.0 * nas

    # Pitch: the knots, a slow wander and a faint physiological tremor.
    ft = np.array([k[0] for k in f0k])
    fv = np.log([k[1] for k in f0k])
    o = np.argsort(ft, kind='stable')
    lf = gaussian_filter1d(np.interp(tc, ft[o], fv[o]), q.get('f0_smooth', 20.0), mode='nearest')
    lf += _wander(rng, m, CR, 0.08, q.get('drift', 0.01))
    for bump in L.get('lf', ()):
        lf += _knots(tc, bump, 0.0, outside=0.0)
    lf += q.get('tremor', 0.004) * np.sin(TAU * rng.uniform(4.5, 6.5) * tc + rng.uniform(0, TAU))
    rough = _knots(tc, L.get('rough'), q.get('rough', spk['rough']))
    for bump in L.get('roughk', ()):
        rough += _knots(tc, bump, 0.0, outside=0.0)

    ts = np.arange(n) / sr

    def up(a):
        return np.interp(ts, tc, a)

    f0 = np.exp(up(lf))
    avs, ahs = up(av), up(ah)
    # Less pressure, slower closure: the voice darkens as it softens.
    close = q['close_ms'] * (1 + 0.7 * (1 - avs / max(avs.max(), 1e-9)))
    flow, g = _glottis(rng, f0, sr, q['oq'], close, spk['jitter'] * q.get('jit', 1.0),
                       spk['shimmer'] * q.get('shim', 1.0), up(rough))
    # Radiation from the lips differentiates the flow.
    src = np.diff(flow * avs, prepend=0.0)
    voiced = avs > 0.5 * max(avs.max(), 1e-9)
    src /= _rms(src[voiced])
    # Glottal turbulence: little below 250 Hz, falling gently above 5 kHz.
    # The 0.6 keeps its level below 5 kHz where flat noise had it.
    noise = _filt(_filt(rng.standard_normal(n), 'highpass', 250, sr), 'lowpass', 5000 * spk['fs'], sr, 1)
    noise *= 0.6 / _rms(noise)
    # Breathiness pulses with the open glottis; h and aspiration are steady.
    x = src + noise * (ahs + q.get('breath', spk['breath']) * avs * (0.3 + 1.4 * g))
    # Nasal pole-zero pair (Klatt): with the velum open the nose adds a low
    # resonance and an antiresonance (lower for m than for n); closed, the
    # pair cancels. It sits before the oral formants, whose roll-off then
    # also smooths the moving zero before the tract tail restores the top.
    fnp = 270.0 * spk['fs']
    mask = _paint(m, [(a, b, 1.0) for a, b, _ in L.get('nzf', ())])
    if mask.any():
        zt = gaussian_filter1d(_paint(m, L['nzf']), 8.0, mode='nearest')
        wt = gaussian_filter1d(mask, 8.0, mode='nearest')
        zf = np.where(wt > 1e-6, zt / np.maximum(wt, 1e-6), fnp)
        fnz = fnp + nas * (zf - fnp)
        x = _antireson(_reson(x, fnp, 100.0, sr), up(fnz), 100.0, sr)
    for i in range(5):
        x = _reson(x, up(Fc[i]), up(B[i]), sr)
    x = _tract_tail(x, spk['fs'], sr)
    x /= _rms(x[voiced])
    fr = np.zeros(n)
    for ev in L.get('fric', ()):
        w = _frication(rng, ev, spk['fs'], sr) * q.get('fric', 1.0)
        i0 = int(ev['t'] * sr)
        i1 = min(n, i0 + len(w))
        if i1 > i0:
            fr[i0:i1] += w[:i1 - i0]
    if info is not None:
        on = avs > 0.3 * max(avs.max(), 1e-9)
        info.update(
            f0_median=float(np.median(f0[on])), f0_p5=float(np.percentile(f0[on], 5)),
            f0_p95=float(np.percentile(f0[on], 95)),
            F1_range=(float(np.percentile(up(Fc[0])[on], 5)), float(np.percentile(up(Fc[0])[on], 95))),
            F2_range=(float(np.percentile(up(Fc[1])[on], 5)), float(np.percentile(up(Fc[1])[on], 95))),
            speaker=dict(spk))
    return x + fr


def _phrase_fade(L, nuclei, rng, depth=0.5, breath=0.06, creak=0.5):
    """A phrase-final vowel loses pressure and turns breathy; with
    probability `creak` the voice also drops into a little creak (irregular,
    alternating pulses) as the air runs out."""
    a, b = nuclei[-1]
    d = b - a
    L.setdefault('env', []).extend([(a + 0.45 * d, 1.0), (b, 1.0 - depth), (b + 0.004, 1.0)])
    L.setdefault('ahk', []).append([(a + 0.5 * d, 0.0), (b - 0.01, breath), (b + 0.06, 0.0)])
    if rng.random() < creak:
        L.setdefault('roughk', []).append([(a + 0.3 * d, 0.0), (b - 0.01, rng.uniform(0.12, 0.25)), (b + 0.02, 0.0)])


# ------------------------------------------------------------------ voices

def crew_call(rng, kind='shout', sr=SR, speaker=None, info=None):
    """A harbour work crew at dawn, dry and close.

    kind='shout': a foreman's call, 1 to 3 syllables at a raised 160 to 260
    Hz (median), the last vowel held and falling (0.7 to 1.5 s).
    kind='answer': a shorter, lower reply, 110 to 175 Hz (0.4 to 0.8 s).
    kind='grunt': a hauling 'hup', h + pressed vowel + lip closure (0.35 to
    0.45 s).
    kind='talk': loud ordinary speech, one or two phrases at about five
    syllables a second (2 to 2.9 s).
    Each call is a new man unless speaker= is given (see module notes).
    """
    spk = _speaker(rng, speaker, 'male')
    if kind == 'shout':
        return _call(rng, spk, sr, info, answer=False)
    if kind == 'answer':
        return _call(rng, spk, sr, info, answer=True)
    if kind == 'grunt':
        return _grunt(rng, spk, sr, info)
    if kind == 'talk':
        return _talk(rng, spk, sr, info)
    raise ValueError(f'unknown crew_call kind {kind!r}')


def _call(rng, spk, sr, info, answer):
    if answer:
        n_syl = int(rng.choice([1, 2], p=[0.55, 0.45]))
        peak = float(np.clip(spk['f0'] * rng.uniform(1.2, 1.45), 120, 180))
        held = rng.uniform(0.2, 0.42)
        effort = 0.6
    else:
        n_syl = int(rng.choice([1, 2, 3], p=[0.25, 0.45, 0.3]))
        peak = float(np.clip(spk['f0'] * rng.uniform(1.6, 2.1), 180, 255))
        held = rng.uniform(0.45, 1.1)
        effort = 1.0
    last_v = _pick(rng, {'a': 5, 'o': 4, 'O': 3, 'e': 3, 'E': 2, 'ai': 1, 'oi': 1, 'u': 1})
    sylls = []
    for i in range(n_syl):
        last = i == n_syl - 1
        if i == 0:
            on = _pick(rng, {'h': 4, '': 3, 'k': 2, 'p': 1, 't': 1, 'd': 1, 'g': 1, 'l': 1, 'm': 1, 'n': 1})
        else:
            on = _pick(rng, {'': 1, 'l': 2, 'r': 2, 'h': 2, 'k': 1, 't': 1, 'p': 1, 'n': 1, 'm': 1, 'g': 1})
        v = last_v if last else _pick(rng, {'a': 3, 'e': 3, 'o': 3, 'i': 2, 'u': 1, 'E': 1})
        s = dict(onset=[on] if on else [], vowel=v, coda=[], stress=last or rng.random() < 0.3,
                 level=1.0 if last else 0.85)
        if last:
            s['vdur'] = held
        sylls.append(s)
    lead = rng.uniform(0.03, 0.06)
    L, nuc, end = _layout(rng, sylls, spk, lead, rate=rng.uniform(0.95, 1.15), effort=effort)
    # Calls climb to the stressed syllable, hold, then fall away at the end.
    f0k = [(lead, peak * rng.uniform(0.74, 0.84))]
    for i, (a, b) in enumerate(nuc[:-1]):
        f0k.append((0.5 * (a + b), peak * rng.uniform(0.8, 0.93)))
    a, b = nuc[-1]
    d = b - a
    f0k += [(a, peak * rng.uniform(0.88, 0.95)), (a + min(0.08, 0.2 * d), peak),
            (a + rng.uniform(0.35, 0.55) * d, peak * rng.uniform(0.96, 1.03)),
            (a + 0.85 * d, peak * rng.uniform(0.8, 0.88)), (b, peak * rng.uniform(0.68, 0.76))]
    L['env'] = [(a + 0.55 * d, 1.0), (b, 0.06)]
    L['ahk'] = [[(a + 0.6 * d, 0.0), (b - 0.02, 0.12), (b + 0.09, 0.0)]]
    base_r = spk['rough'] + (0.03 if answer else 0.05)
    L['rough'] = [(0.0, base_r + 0.04), (a, base_r), (a + 0.7 * d, base_r), (b, base_r + 0.1)]
    n = int((end + rng.uniform(0.1, 0.16)) * sr)
    q = dict(oq=0.5 if answer else 0.45, close_ms=(0.36 if answer else 0.27) * rng.uniform(0.9, 1.1),
             breath=spk['breath'] * 0.8, open=effort, jit=1.2, shim=1.1, tremor=0.006,
             fric=0.75 if answer else 0.6)
    y = _render(rng, L, f0k, spk, q, n, sr, info)
    if info is not None:
        info.update(kind='answer' if answer else 'shout', syllables=n_syl, peak_f0=peak)
    return _finish(y, sr)


def _grunt(rng, spk, sr, info):
    # A held breath let go against the rope: h, a short pressed vowel, and
    # the lips slam shut ('p'), with a small puff when they part again.
    v = _pick(rng, {'@': 4, 'a': 1, 'O': 1, 'o': 1})
    s = dict(onset=['h'], vowel=v, coda=['p'], stress=True, vdur=rng.uniform(0.08, 0.15))
    lead = rng.uniform(0.02, 0.04)
    L, nuc, end = _layout(rng, [s], spk, lead, rate=rng.uniform(1.1, 1.4), effort=0.7)
    base = float(np.clip(spk['f0'] * rng.uniform(0.95, 1.25), 95, 160))
    a, b = nuc[0]
    f0k = [(a, base * rng.uniform(1.08, 1.18)), (a + 0.4 * (b - a), base), (b, base * rng.uniform(0.78, 0.88))]
    L['ah'] = [(t0, t1, 0.65 if t0 < a else lev) for t0, t1, lev in L['ah']]
    L['ahk'] = [[(end - 0.005, 0.0), (end + 0.01, 0.22), (end + 0.08, 0.0)]]
    L['rough'] = [(a, spk['rough'] + 0.06), (b, spk['rough'] + 0.12)]
    n = int((end + rng.uniform(0.12, 0.18)) * sr)
    q = dict(oq=0.4, close_ms=0.3 * rng.uniform(0.9, 1.1), breath=spk['breath'], open=0.7,
             jit=1.5, shim=1.3, f0_smooth=12.0)
    y = _render(rng, L, f0k, spk, q, n, sr, info)
    if info is not None:
        info.update(kind='grunt')
    return _finish(y, sr)


def _talk(rng, spk, sr, info):
    total = rng.uniform(2.3, 2.65)
    rate = rng.uniform(0.88, 1.02)      # about 5 syllables a second
    base = float(np.clip(spk['f0'] * rng.uniform(1.12, 1.3), 110, 190))
    L, f0k = {}, []
    t = end = rng.uniform(0.03, 0.06)
    while end < total - 0.25:
        # Enough syllables to reach the end, at about five a second.
        k = int(np.clip(rng.integers(4, 9), 2, max(2, round((total - t) * 5.2 * rate))))
        sylls = _syllables(rng, k, coda_p=0.25, stress_p=0.3)
        Lp, nuc, e = _layout(rng, sylls, spk, t, rate, effort=0.35)
        while e > total + 0.15 and len(sylls) > 2:
            sylls = [dict(s) for s in sylls[:-1]]
            sylls[-1]['final'] = True
            Lp, nuc, e = _layout(rng, sylls, spk, t, rate, effort=0.35)
        if L and e > total + 0.2:
            break                       # no room for another phrase
        end = e
        _merge(L, Lp)
        # Loud speech moves more: accents climb, the phrase steps down and
        # ends in a fall, or now and then a rise that asks something.
        top, bot = base * rng.uniform(1.04, 1.1), base * rng.uniform(0.86, 0.92)
        for i, ((a, b), s) in enumerate(zip(nuc, sylls)):
            line = top + (bot - top) * i / max(1, len(nuc) - 1)
            f = line * (1 + (rng.uniform(0.1, 0.22) if s.get('stress') else 0.0)) * rng.uniform(0.97, 1.03)
            f0k.append((a + 0.4 * (b - a), f))
        a, b = nuc[-1]
        f0k.append((b, bot * (rng.uniform(1.08, 1.16) if rng.random() < 0.2 else rng.uniform(0.84, 0.9))))
        _phrase_fade(L, nuc, rng, depth=0.35, breath=0.05)
        t = end + rng.uniform(0.12, 0.28)
    n = int((end + rng.uniform(0.1, 0.15)) * sr)
    q = dict(oq=0.52, close_ms=0.4 * rng.uniform(0.9, 1.1), open=0.35, tremor=0.004, fric=0.85)
    y = _render(rng, L, f0k, spk, q, n, sr, info)
    if info is not None:
        info.update(kind='talk')
    return _finish(y, sr)


def reading_aloud(rng, duration=6.0, voice='male', sr=SR, speaker=None, info=None):
    """A scholar reading a Greek text aloud, low and steady, as ancient
    readers did: phrases of 5 to 12 syllables at about 4.5 a second with
    small pitch movements (95 to 140 Hz, or 180 to 230 Hz for a woman),
    short pauses, breaths. Exactly `duration` seconds long (at least 1 s;
    shorter raises ValueError).
    """
    spk = _speaker(rng, speaker, 'female' if voice == 'female' else 'male')
    lo, hi = (180.0, 230.0) if spk['sex'] == 'female' else (95.0, 140.0)
    base = float(np.clip(spk['f0'], lo + 8, hi - 20))
    rate = rng.uniform(0.82, 0.92)      # about 4.5 syllables a second
    n = int(round(duration * sr))
    L, f0k = {}, []
    t = rng.uniform(0.04, 0.1)
    if rng.random() < 0.6 and duration > 2.5:
        t = _breath(rng, L, spk, t) + rng.uniform(0.05, 0.1)
    while t < duration - 0.6:
        sylls = _syllables(rng, int(rng.integers(5, 13)), coda_p=0.25, stress_p=0.3)
        Lp, nuc, end = _layout(rng, sylls, spk, t, rate)
        while end > duration - 0.1 and len(sylls) > 2:
            sylls = [dict(s) for s in sylls[:-1]]
            sylls[-1]['final'] = True
            Lp, nuc, end = _layout(rng, sylls, spk, t, rate)
        if end > duration - 0.1:
            break
        _merge(L, Lp)
        # An even reading tone: a gentle downstep across the phrase, the
        # accented syllable rising a little within itself, and a small fall
        # at the end (or a slight hold when the sense runs on).
        top, bot = base * rng.uniform(1.03, 1.08), base * rng.uniform(0.9, 0.95)
        for i, ((a, b), s) in enumerate(zip(nuc, sylls)):
            line = top + (bot - top) * i / max(1, len(nuc) - 1)
            f = line * rng.uniform(0.985, 1.015)
            if s.get('stress'):
                f0k += [(a + 0.25 * (b - a), f), (b, f * rng.uniform(1.04, 1.08))]
            else:
                f0k.append((0.5 * (a + b), f))
        a, b = nuc[-1]
        f0k.append((b, bot * (rng.uniform(1.0, 1.04) if rng.random() < 0.3 else rng.uniform(0.9, 0.95))))
        _phrase_fade(L, nuc, rng, depth=0.5, breath=0.07)
        t = end + rng.uniform(0.16, 0.34)
        if rng.random() < 0.5 and t < duration - 1.2:
            t = _breath(rng, L, spk, t + rng.uniform(0.0, 0.08)) + rng.uniform(0.05, 0.12)
    if not L.get('av'):
        raise ValueError('duration too short for a phrase (needs about 1 s)')
    f0k = [(tt, float(np.clip(f, lo, hi))) for tt, f in f0k]
    q = dict(oq=0.6, close_ms=0.6 * rng.uniform(0.9, 1.1), drift=0.008, tremor=0.003, fric=0.9)
    y = _render(rng, L, f0k, spk, q, n, sr, info)
    if info is not None:
        info.update(kind='reading', voice=spk['sex'])
    return _finish(y, sr)


# ------------------------------------------------------------------ birds

def _gull_note(rng, sr, d, fpk, rise=0.2, start=0.76, end=0.68, rough=(0.25, 0.08, 0.18),
               breath=0.1, glide=(2700.0, 1500.0), tn=0.2, click=0.06):
    """One gull note. The syrinx gives a harsh pulse train (strong
    harmonics, jitter, period doubling, turbulent noise); the trachea and
    beak add a resonance that slides from front to back, 'ky' to 'ow'."""
    n = int(d * sr)
    u = np.arange(n) / n
    shape = np.where(u < rise, start + (1 - start) * np.sin(0.5 * np.pi * u / rise) ** 2,
                     1 - (1 - end) * np.clip((u - rise) / (1 - rise), 0, 1) ** 1.5)
    f0 = fpk * shape * np.exp(_wander(rng, n, sr, 0.012, 0.022))
    rg = np.interp(u, [0, 0.15, 0.7, 1], [rough[0], rough[1], rough[1], rough[2]])
    flow, g = _glottis(rng, f0, sr, oq=0.5, close_ms=1000 * tn / fpk, jitter=0.02,
                       shimmer_db=1.0, rough=rg)
    src = np.diff(flow, prepend=0.0)
    src /= _rms(src)
    src += rng.standard_normal(n) * breath * (0.4 + 1.6 * g)
    tract = glide[1] + (glide[0] - glide[1]) * np.exp(-u / 0.25)
    y = _reson(src, tract, 420, sr)
    y = _reson(y, 3700, 1100, sr)
    y = _filt(y, 'highpass', 0.95 * fpk * start, sr)
    y /= _rms(y)
    env = _env(n, sr, rng.uniform(0.012, 0.025), rng.uniform(0.03, 0.06)) * (0.7 + 0.3 * shape) * (1 - 0.2 * u)
    y *= env
    if click:
        m = min(n, int(0.006 * sr))
        burst = _filt(rng.standard_normal(m + 128), 'bandpass', (1500, 4500), sr)[128:]
        y[:m] += click * burst / _rms(burst) * _env(m, sr, 0.003, 0.003)
    return y, f0[env > 0.3 * env.max()]


def gull(rng, kind='long', sr=SR, info=None):
    """A yellow-legged gull (Larus michahellis), the large Mediterranean gull.

    kind='long': the long call, two or three drawn-out 'kyow' notes running
    into a series of six to eleven shorter laughing notes (1.9 to 3.6 s).
    kind='single': one 'kee-ow' (0.45 to 0.65 s).
    kind='mew': a short soft plaintive call (0.3 to 0.55 s).
    Fundamental about 480 to 870 Hz, strongest in harmonics 2 to 4 (1 to
    3 kHz), with jitter, period doubling and breath noise.
    """
    base = rng.uniform(650, 780)       # this bird's voice
    notes = []                         # (start, (audio, pitch), level)
    if kind == 'long':
        t = 0.02
        for i in range(int(rng.integers(2, 4))):
            d = rng.uniform(0.3, 0.48)
            fpk = base * rng.uniform(1.0, 1.1) * (0.94 if i == 0 else 1.0)
            notes.append((t, _gull_note(rng, sr, d, fpk, rise=rng.uniform(0.15, 0.28),
                                        glide=(rng.uniform(2500, 2900), rng.uniform(1350, 1650))),
                          rng.uniform(0.85, 1.0)))
            t += d + rng.uniform(0.07, 0.15)
        k = int(rng.integers(6, 12))
        ioi0 = rng.uniform(0.15, 0.19)
        for i in range(k):
            x = i / max(1, k - 1)
            d = rng.uniform(0.075, 0.12)
            fpk = base * rng.uniform(0.97, 1.04) * (1 - 0.12 * x)
            notes.append((t, _gull_note(rng, sr, d, fpk, rise=rng.uniform(0.3, 0.45), start=0.85,
                                        end=0.8, rough=(0.35, 0.22, 0.3), breath=0.16,
                                        glide=(2300, 1700), click=0.04),
                          rng.uniform(0.75, 0.9) * (1 - 0.35 * x)))
            # The laughing series runs on quickly, then slows at the end.
            t += ioi0 * (1 - 0.12 * np.sin(np.pi * x) + 0.25 * x * x) * rng.uniform(0.92, 1.08)
    elif kind == 'single':
        d = rng.uniform(0.35, 0.55)
        notes.append((0.02, _gull_note(rng, sr, d, base * rng.uniform(1.02, 1.12), rise=0.3,
                                       start=0.82, end=0.7, glide=(rng.uniform(2700, 3000), 1400)), 1.0))
    elif kind == 'mew':
        d = rng.uniform(0.25, 0.45)
        notes.append((0.02, _gull_note(rng, sr, d, base * rng.uniform(0.86, 0.95), rise=0.45,
                                       start=0.86, end=0.76, rough=(0.04, 0.02, 0.05), breath=0.05,
                                       glide=(2000, 1700), tn=0.32, click=0.0), 0.6))
    else:
        raise ValueError(f'unknown gull kind {kind!r}')
    n = int((max(t0 + len(a) / sr for t0, (a, _), _ in notes) + 0.05) * sr)
    y = np.zeros(n)
    for t0, (a, _), lev in notes:
        i0 = int(t0 * sr)
        y[i0:i0 + len(a)] += lev * a
    if info is not None:
        f0 = np.concatenate([p for _, (_, p), _ in notes])
        info.update(kind=kind, f0_median=float(np.median(f0)), f0_p5=float(np.percentile(f0, 5)),
                    f0_p95=float(np.percentile(f0, 95)), notes=len(notes))
    return _finish(y, sr, hp=300.0)


def _chirp(rng, sr, part=0):
    """One house sparrow 'cheep': a fast upsweep into a 4 kHz plateau and a
    falling tail, harmonics, a buzzy roughness, and a breathy 'ch' onset."""
    d = rng.uniform(0.07, 0.12) if part == 0 else rng.uniform(0.04, 0.06)
    n = int(d * sr)
    t = np.arange(n) / sr
    if part == 0:
        fp = rng.uniform(3900, 4700)
        kt = [0, rng.uniform(0.1, 0.2) * d, rng.uniform(0.5, 0.65) * d, d]
        kf = [rng.uniform(2300, 2900), fp, fp * rng.uniform(0.86, 0.96), rng.uniform(2500, 3300)]
    else:   # the second element of a 'chirrup' drops away
        kt, kf = [0, 0.3 * d, d], [rng.uniform(3400, 3900), rng.uniform(3500, 4000), rng.uniform(2500, 2900)]
    f = np.interp(t, kt, kf)
    w = np.hanning(max(3, int(0.002 * sr)))
    f = np.convolve(np.pad(f, len(w) // 2, mode='edge'), w / w.sum(), 'valid')[:n]
    f *= np.exp(_wander(rng, n, sr, 0.004, 0.01))
    ph = np.cumsum(TAU * f / sr)
    amps = [1.0, rng.uniform(0.25, 0.45), rng.uniform(0.08, 0.2), rng.uniform(0.02, 0.06)]
    y = sum(a * np.sin(h * ph) for h, a in enumerate(amps, 1) if h * f.max() < 0.45 * sr)
    y *= 1 + rng.uniform(0.15, 0.35) * np.sin(TAU * rng.uniform(250, 600) * t + rng.uniform(0, TAU))
    y /= _rms(y)
    nz = _filt(rng.standard_normal(n + 128), 'bandpass', (2500, 9000), sr)[128:]
    y += nz / _rms(nz) * (0.06 + 0.45 * np.exp(-t / 0.008))
    return y * _env(n, sr, rng.uniform(0.003, 0.007), rng.uniform(0.012, 0.025)) * (1 - 0.3 * t / d)


def sparrow(rng, n=3, sr=SR, info=None):
    """A house sparrow's 'cheep cheep': n chirps of 70 to 120 ms around
    2.5 to 4.7 kHz, irregularly spaced (0.08 to 0.5 s gaps), now and then a
    two-part 'chirrup'. About 0.55 to 1.1 s for n=3."""
    t = rng.uniform(0.02, 0.04)
    parts = []
    for i in range(n):
        lev = rng.uniform(0.75, 1.0)
        c = _chirp(rng, sr)
        parts.append((t, c, lev))
        end = t + len(c) / sr
        if rng.random() < 0.3:
            c2 = _chirp(rng, sr, part=1)
            t2 = end + rng.uniform(0.008, 0.02)
            parts.append((t2, c2, lev * rng.uniform(0.6, 0.85)))
            end = t2 + len(c2) / sr
        t = end + float(np.clip(rng.lognormal(np.log(0.2), 0.4), 0.08, 0.5))
    N = int((end + 0.04) * sr)
    y = np.zeros(N)
    for t0, a, lev in parts:
        i0 = int(t0 * sr)
        y[i0:i0 + len(a)] += lev * a
    if info is not None:
        info.update(kind='sparrow', chirps=n)
    return _finish(y, sr, hp=600.0)


def dove(rng, kind='coo', sr=SR, info=None):
    """A rock dove nesting in the colonnade.

    kind='coo': the soft throaty 'oo-roo-oo' (1.05 to 1.4 s, fundamental
    about 270 to 510 Hz), breathy, with a pulsed tremolo on the 'roo'.
    kind='wings': the clatter of take-off, 8 to 16 dry claps and flutters
    at 8 to 10 a second, fading as the bird flies off (1.1 to 2 s).
    """
    if kind == 'coo':
        return _coo(rng, sr, info)
    if kind == 'wings':
        return _wings(rng, sr, info)
    raise ValueError(f'unknown dove kind {kind!r}')


def _coo(rng, sr, info):
    # Closed beak, the sound radiated through an inflated neck: nearly pure
    # tones with weak harmonics, breath noise, and an air-sac resonance.
    base = rng.uniform(340, 470)
    d1, d2, d3 = rng.uniform(0.16, 0.26), rng.uniform(0.26, 0.4), rng.uniform(0.4, 0.62)
    g1, g2 = rng.uniform(0.02, 0.06), rng.uniform(0.03, 0.08)
    t1 = 0.02
    t2 = t1 + d1 + g1
    t3 = t2 + d2 + g2
    n = int((t3 + d3 + 0.04) * sr)
    t = np.arange(n) / sr
    fk = [(t1, 0.82), (t1 + d1, 0.97), (t2, 1.0), (t2 + 0.4 * d2, 1.09), (t2 + d2, 1.0),
          (t3, 1.02), (t3 + 0.3 * d3, 1.0), (t3 + d3, 0.78)]
    f = base * _knots(t, fk, 1.0) * np.exp(_wander(rng, n, sr, 0.03, 0.01))
    ph = np.cumsum(TAU * f / sr)
    y = np.sin(ph) + 0.26 * np.sin(2 * ph) + 0.09 * np.sin(3 * ph) + 0.03 * np.sin(4 * ph)
    amp = np.zeros(n)
    for a, d, lev in ((t1, d1, 0.7), (t2, d2, 1.0), (t3, d3, 0.85)):
        i0 = int(a * sr)
        m = int(d * sr)
        amp[i0:i0 + m] += lev * _env(m, sr, 0.03, 0.06 if d < 0.35 else 0.18)
    fm = rng.uniform(20, 30)
    pulse = (0.5 + 0.5 * np.cos(TAU * fm * (t - t2))) ** 1.5
    roo = (t >= t2) & (t < t2 + d2)
    amp = amp * np.where(roo, 0.25 + 0.75 * pulse, 1 - 0.12 * (0.5 + 0.5 * np.cos(TAU * fm * 0.8 * t)))
    y *= amp
    nz = _filt(rng.standard_normal(n), 'bandpass', (250, 1600), sr)
    y = y / _rms(y) + 0.1 * nz / _rms(nz) * amp
    y = 0.55 * y + 0.45 * _reson(y, 2.1 * base, 260, sr) / 4.0
    y = _filt(y, 'lowpass', 1800, sr)
    if info is not None:
        info.update(kind='coo', f0_median=float(np.median(f[amp > 0.3])))
    return _finish(y, sr, hp=150.0)


def _wings(rng, sr, info):
    # Each upstroke at take-off claps the wings together over the back; each
    # downstroke whirrs as the primaries rattle. Both fade with distance.
    beats = int(rng.integers(8, 17))
    rate = rng.uniform(8.5, 10.0)
    t = 0.01
    hits = []
    for i in range(beats):
        hits.append(t)
        t += 1 / (rate * (1 - 0.15 * i / beats) * rng.uniform(0.94, 1.06))
    n = int((t + 0.15) * sr)
    y = np.zeros(n)
    decay = rng.uniform(0.12, 0.2)
    for i, t0 in enumerate(hits):
        lev = np.exp(-decay * i)
        clap = (1.0, 0.85, 0.6)[i] if i < 3 else 0.3 * rng.uniform(0.6, 1.2)
        i0 = int(t0 * sr)
        m = int(rng.uniform(0.02, 0.035) * sr)
        tt = np.arange(m) / sr
        b = _filt(rng.standard_normal(m + 128), 'bandpass', (700, 9000), sr)[128:]
        e = (1 - np.exp(-tt / 0.0005)) * np.exp(-tt / rng.uniform(0.004, 0.009)) * _env(m, sr, 0.0, 0.006)
        thump = np.sin(TAU * rng.uniform(250, 450) * tt) * np.exp(-tt / 0.012) * (1 - np.exp(-tt / 0.001))
        s = clap * lev * (b / _rms(b) * e + 0.8 * thump)
        y[i0:i0 + m] += s[:n - i0]
        # The whirr of the downstroke follows the clap.
        k0 = i0 + int(rng.uniform(0.008, 0.016) * sr)
        k = int(rng.uniform(0.045, 0.075) * sr)
        if k0 + k < n:
            w = _filt(rng.standard_normal(k + 128), 'bandpass', (350, 3800), sr)[128:]
            rattle = 1 + 0.6 * np.sin(TAU * rng.uniform(90, 170) * np.arange(k) / sr + rng.uniform(0, TAU))
            y[k0:k0 + k] += 0.35 * lev * w / _rms(w) * rattle * np.sin(np.pi * np.arange(k) / k) ** 2
    # Flying off: high frequencies go first.
    far = _filt(y, 'lowpass', 1800, sr)
    mix = np.clip(np.arange(n) / sr / (t + 0.1), 0, 1)
    y = (1 - 0.7 * mix) * y + 0.7 * mix * far
    if info is not None:
        info.update(kind='wings', beats=beats, rate=float(rate))
    return _finish(y, sr, hp=120.0)


# ------------------------------------------------------------------ demo

def _measure_f0(x, sr, lo=60.0, hi=1200.0):
    """Median pitch of the clearly periodic frames (autocorrelation)."""
    frame, hop = int(0.04 * sr), int(0.01 * sr)
    e = np.array([np.sqrt(np.mean(x[i:i + frame] ** 2)) for i in range(0, len(x) - frame, hop)])
    thr = 0.18 * e.max()
    out = []
    lmin, lmax = int(sr / hi), int(sr / lo)
    for i in range(0, len(x) - frame, hop):
        f = x[i:i + frame]
        if np.sqrt(np.mean(f ** 2)) < thr:
            continue
        f = f - f.mean()
        spec = np.fft.rfft(f * np.hanning(frame), 2 * frame)
        ac = np.fft.irfft(np.abs(spec) ** 2)[:frame]
        ac /= ac[0] + 1e-12
        lag = lmin + int(np.argmax(ac[lmin:lmax]))
        if ac[lag] > 0.45:
            out.append(sr / lag)
    # A short rough voice (a grunt) has too few clean frames to measure.
    return float(np.median(out)) if len(out) >= 5 else float('nan')


def _centroid(x, sr):
    p = np.abs(np.fft.rfft(x)) ** 2
    fq = np.fft.rfftfreq(len(x), 1 / sr)
    return float((fq * p).sum() / (p.sum() + 1e-12))


if __name__ == '__main__':
    import os
    import time
    from scipy.io import wavfile

    # .scratch/sound/dev/voices of the project, also from a .scratch/wt/<name> worktree.
    root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    up = os.path.dirname(root)
    if os.path.basename(up) == 'wt' and os.path.basename(os.path.dirname(up)) == '.scratch':
        out = os.path.join(os.path.dirname(up), 'sound', 'dev', 'voices')
    else:
        out = os.path.join(root, '.scratch', 'sound', 'dev', 'voices')
    os.makedirs(out, exist_ok=True)
    jobs = [
        ('shout', lambda r, i: crew_call(r, 'shout', info=i), (1, 2, 3, 4)),
        ('answer', lambda r, i: crew_call(r, 'answer', info=i), (1, 2, 3)),
        ('grunt', lambda r, i: crew_call(r, 'grunt', info=i), (1, 2, 3)),
        ('talk', lambda r, i: crew_call(r, 'talk', info=i), (1, 2, 3)),
        ('reading_m', lambda r, i: reading_aloud(r, 6.0, 'male', info=i), (1, 2)),
        ('reading_f', lambda r, i: reading_aloud(r, 6.0, 'female', info=i), (1, 2)),
        ('gull_long', lambda r, i: gull(r, 'long', info=i), (1, 2, 3)),
        ('gull_single', lambda r, i: gull(r, 'single', info=i), (1, 2)),
        ('gull_mew', lambda r, i: gull(r, 'mew', info=i), (1, 2)),
        ('sparrow', lambda r, i: sparrow(r, 3, info=i), (1, 2, 3)),
        ('dove_coo', lambda r, i: dove(r, 'coo', info=i), (1, 2, 3)),
        ('dove_wings', lambda r, i: dove(r, 'wings', info=i), (1, 2)),
    ]
    # f0 want: median of the intended contour (p5-p95 in brackets); f0 meas:
    # autocorrelation median of the rendered audio. F1/F2: the 5-95 % range
    # the formants travelled while voiced. maxstep: largest sample jump.
    print(f"{'file':20s} {'dur':>5s} {'peak':>4s} {'rmsdB':>6s} {'centHz':>6s} "
          f"{'f0 want (p5-p95)':>18s} {'f0 meas':>7s} {'F1 range':>9s} {'F2 range':>9s} "
          f"{'maxstep':>7s} {'cpu ms':>6s}")
    reel = []
    for name, fn, seeds in jobs:
        for s in seeds:
            info = {}
            t0 = time.process_time()
            x = fn(np.random.default_rng(s), info)
            ms = 1000 * (time.process_time() - t0)
            again = fn(np.random.default_rng(s), {})
            assert np.array_equal(x, again), f'{name} {s} not deterministic'
            assert x.dtype == np.float64 and x.ndim == 1 and np.all(np.isfinite(x))
            assert abs(np.abs(x).max() - 1) < 1e-9 and abs(x.mean()) < 1e-9
            assert x[0] == 0 and x[-1] == 0
            want = (f"{info['f0_median']:5.0f} ({info['f0_p5']:3.0f}-{info['f0_p95']:3.0f})"
                    if 'f0_p5' in info else f"{info.get('f0_median', float('nan')):5.0f}")
            hi = 1500.0 if name.startswith(('gull', 'dove')) else 400.0
            f0m = _measure_f0(x, SR, lo=150.0 if hi > 1000 else 60.0, hi=hi) \
                if not name.startswith(('sparrow', 'dove_w')) else float('nan')
            F1 = '%4.0f-%-4.0f' % info['F1_range'] if 'F1_range' in info else ''
            F2 = '%4.0f-%-4.0f' % info['F2_range'] if 'F2_range' in info else ''
            fname = f'{name}_{s}.wav'
            wavfile.write(os.path.join(out, fname), SR, np.round(x * 0.89 * 32767).astype(np.int16))
            print(f'{fname:20s} {len(x) / SR:5.2f} {np.abs(x).max():4.1f} '
                  f'{20 * np.log10(np.sqrt(np.mean(x ** 2))):6.1f} {_centroid(x, SR):6.0f} '
                  f'{want:>18s} {f0m:7.0f} {F1:>9s} {F2:>9s} '
                  f'{np.abs(np.diff(x)).max():7.3f} {ms:6.0f}')
            reel += [0.89 * x, np.zeros(int(0.5 * SR))]
    wavfile.write(os.path.join(out, 'reel.wav'), SR, np.round(np.concatenate(reel) * 32767).astype(np.int16))
    print('wrote', out)
