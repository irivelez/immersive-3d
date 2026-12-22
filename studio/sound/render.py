#!/usr/bin/env python3
"""Render the location sound: stems, the arrival film's mix and the browser loops.

    python3 studio/sound/render.py stems            # .scratch/sound/stems/*.wav
    python3 studio/sound/render.py film [timeline]  # .scratch/film/sound/arrival-mix.{wav,m4a}
    python3 studio/sound/render.py loops            # apps/web/public/sound/*.ogg + loops.json
    python3 studio/sound/render.py all

The timeline is read from origin/studio/film:studio/film/timeline.json, a path, or, failing
both, the fallback of 8, 8, 7, 12 and 5 s. Needs numpy, scipy and ffmpeg (libopus, aac_at or aac).
"""
import json
import os
import subprocess
import sys
import tempfile

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from dsp import SR, db, fade, filt  # noqa: E402
import scenes  # noqa: E402

REPO = os.path.abspath(os.path.join(HERE, '..', '..'))


def main_checkout():
    """The shared .scratch lives in the main checkout, also when this runs from a worktree."""
    try:
        common = subprocess.run(['git', '-C', REPO, 'rev-parse', '--git-common-dir'], capture_output=True, text=True,
                                check=True).stdout.strip()
        return os.path.dirname(os.path.abspath(os.path.join(REPO, common)))
    except Exception:
        return REPO


SCRATCH = os.path.join(main_checkout(), '.scratch')
FALLBACK = [('sea', 'harbour', 8.0, 'cut'), ('walk', 'walk', 8.0, 'cut'), ('steps', 'threshold', 7.0, 'hidden'),
            ('hall', 'hall reveal', 12.0, 'cut'), ('up', 'hall', 5.0, 'end')]


def write24(path, x):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    x = np.clip(np.asarray(x, dtype=float), -1.0, 1.0 - 1 / 8388608)
    i = np.ascontiguousarray(np.round(x.T * 8388607).astype('<i4'))
    data = i.view(np.uint8).reshape(-1, 4)[:, :3].tobytes()
    ch = x.shape[0]
    hdr = b'RIFF' + (36 + len(data)).to_bytes(4, 'little') + b'WAVEfmt ' + (16).to_bytes(4, 'little')
    hdr += (1).to_bytes(2, 'little') + ch.to_bytes(2, 'little') + SR.to_bytes(4, 'little')
    hdr += (SR * ch * 3).to_bytes(4, 'little') + (ch * 3).to_bytes(2, 'little') + (24).to_bytes(2, 'little')
    hdr += b'data' + len(data).to_bytes(4, 'little')
    with open(path, 'wb') as f:
        f.write(hdr + data)


def ffmpeg(*args):
    subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', *args], check=True)


def decode(path):
    raw = subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-i', path, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype='<f4').reshape(-1, 2).T.astype(float)


def peak_db(x):
    return 20 * np.log10(np.max(np.abs(x)) + 1e-12)


def report(name, x):
    print(f'{name:28s} {x.shape[1] / SR:6.2f} s  {scenes.loudness(x):6.1f} LUFS  peak {peak_db(x):6.1f} dBFS', flush=True)


# ---------------------------------------------------------------------------------------

def stems():
    out = os.path.join(SCRATCH, 'sound', 'stems')
    irs = scenes.irs()
    jobs = [('harbour', lambda: scenes.harbour(40.0, at='quay').render(irs), -24),
            ('walk', lambda: scenes.walk(40.0).render(irs), -27),
            ('threshold', lambda: scenes.arrival_interior(16.0, door=7.0, ramp=(6.5, 8.0), steps_end=12.0).render(irs), -30),
            ('hall', lambda: scenes.hall(60.0).render(irs), -38)]
    for name, fn, target in jobs:
        x = scenes.at_loudness(fn(), target)
        x = fade(x, 0.5, 1.0)
        write24(os.path.join(out, f'{name}.wav'), x)
        report(f'stem {name}', x)


def timeline(arg=None):
    text = None
    if arg and os.path.exists(arg):
        text = open(arg).read()
    else:
        try:
            subprocess.run(['git', '-C', REPO, 'fetch', '-q', 'origin', 'studio/film'], capture_output=True, timeout=30)
            text = subprocess.run(['git', '-C', REPO, 'show', 'origin/studio/film:studio/film/timeline.json'],
                                  capture_output=True, text=True, check=True).stdout
        except Exception:
            local = os.path.join(SCRATCH, 'film', 'timeline.json')
            text = open(local).read() if os.path.exists(local) else None
    if text is None:
        t, segs = 0.0, []
        for name, sound, d, cut in FALLBACK:
            segs.append(dict(name=name, sound=sound, start=t, end=t + d, out=dict(type=cut)))
            t += d
        return dict(version='fallback', duration=t, segments=segs, fade_in=dict(end=1.0), fade_out=dict(start=t - 1, end=t))
    return json.loads(text)


def film(arg=None):
    tl = timeline(arg)
    dur = float(tl['duration'])
    segs = tl['segments']
    irs = scenes.irs()
    n = int(round(dur * SR))
    mix = np.zeros((2, n))
    print(f'timeline version {tl.get("version")}: ' + ', '.join(f'{s["name"]} {s["start"]}-{s["end"]} ({s.get("sound")})' for s in segs))

    def place(x, start, end, xf_in, xf_out, pre=0.0):
        """Lay x (which begins at start - pre) into the mix from start to end with short fades."""
        i0, i1 = int(round(start * SR)), int(round(end * SR))
        a = int(round(pre * SR))
        seg = x[:, a:a + (i1 - i0)].copy()
        seg = fade(seg, xf_in, 0)
        if xf_out:
            # Let the cut fall at `end`, with a short overlap into the next shot.
            tail = x[:, a + (i1 - i0):a + (i1 - i0) + int(xf_out * SR)]
            tail = fade(tail, 0, xf_out)
            seg = np.concatenate([seg, tail], axis=1)
        j1 = min(n, i0 + seg.shape[1])
        mix[:, i0:j1] += seg[:, :j1 - i0]

    i = 0
    while i < len(segs):
        s = segs[i]
        sound = (s.get('sound') or '').lower()
        start, end = float(s['start']), float(s['end'])
        if 'harbour' in sound:
            x = scenes.at_loudness(scenes.harbour(end - start + 1.0, seed=11, at='ship', composed=True).render(irs), -23)
            place(x, start, end, 0.0, 0.03)
            report(f'film {s["name"]} harbour', x)
            i += 1
        elif 'walk' in sound:
            pre = 2.0
            x = scenes.at_loudness(scenes.walk(end - start + pre + 1.0, seed=12).render(irs), -27)
            place(x, start, end, 0.03, 0.03, pre)
            report(f'film {s["name"]} walk', x)
            i += 1
        elif 'threshold' in sound:
            # The threshold and every hall segment after it are one continuous move.
            door = float(s['out']['at']) if s.get('out', {}).get('type') == 'hidden' else end
            stop = dur
            for k in range(i + 1, len(segs)):
                if 'hall' not in (segs[k].get('sound') or '').lower():
                    stop = float(segs[k]['start'])
                    break
            span = stop - start
            x = scenes.arrival_interior(span + 0.5, seed=13, door=door - start, ramp=(door - start - 0.5, door - start + 1.0),
                                        steps_end=min(span, door - start + 6.0)).render(irs)
            life = scenes.Mix(span + 0.5)
            # As the hall opens: a roll opened at the near tables, someone crossing far off, and
            # once our steps have stopped, a stool pushed back.
            h = door - start
            scenes.hall_life(life, np.random.default_rng(14), h + 0.8, span + 0.5,
                             composed=[('unroll', h + 3.2, 0.45, 19), ('crossing', h + 4.4, -0.65, 48),
                                       ('scrape', h + 8.0, -0.4, 30)],
                             dove_at=(float(segs[-1]['start']) - start + 1.0) if 'hall' in (segs[-1].get('sound') or '') and
                             float(segs[-1]['start']) > door + 2 else None)
            x = x + life.render(irs)
            gain = -27 - scenes.loudness(x[:, :int((door - start) * SR)])
            x = x * db(gain)
            place(x, start, stop, 0.03, 0.0)
            report(f'film {s["name"]}+hall interior', x)
            while i < len(segs) and float(segs[i]['start']) < stop:
                i += 1
        else:
            x = scenes.at_loudness(scenes.hall(end - start + 1.0, seed=15).render(irs), -36)
            place(x, start, end, 0.03, 0.0)
            i += 1
    fi = float(tl.get('fade_in', {}).get('end', 1.0))
    fo0, fo1 = float(tl.get('fade_out', {}).get('start', dur - 1)), float(tl.get('fade_out', {}).get('end', dur))
    t = np.arange(n) / SR
    g = np.clip(t / max(fi * 1.2, 1e-3), 0, 1) ** 2
    g *= np.where(t > fo0 - 0.3, np.cos(np.clip((t - fo0 + 0.3) / (fo1 - fo0 + 0.3), 0, 1) * np.pi / 2) ** 2, 1)
    mix *= g
    pk = peak_db(mix)
    if pk > -3.0:
        mix *= db(-3.0 - pk)
    out = os.path.join(SCRATCH, 'film', 'sound')
    wav = os.path.join(out, 'arrival-mix.wav')
    write24(wav, mix)
    m4a = os.path.join(out, 'arrival-mix.m4a')
    try:
        ffmpeg('-i', wav, '-c:a', 'aac_at', '-b:a', '256k', m4a)
    except subprocess.CalledProcessError:
        ffmpeg('-i', wav, '-c:a', 'aac', '-b:a', '256k', m4a)
    report('film mix', mix)
    with open(os.path.join(out, 'arrival-mix.json'), 'w') as f:
        json.dump(dict(timeline_version=tl.get('version'), duration=dur, samples=n, sample_rate=SR,
                       loudness_lufs=round(scenes.loudness(mix), 1), peak_dbfs=round(pk, 1),
                       segments=[(s['name'], s['start'], s['end'], s.get('sound')) for s in segs]), f, indent=1)
    print(wav)
    print(m4a)


# Ogg Opus with wrap-around context. The encoder sees PAD samples of the loop's end before its
# start and PAD of its start after its end, so neither edge is coded against silence. The
# OpusHead pre-skip and the last page's granule position are then raised and lowered so a
# compliant decoder (Chrome, Firefox, ffmpeg) discards the context and returns exactly the loop.
PAD = 960
_CRC = []
for _i in range(256):
    _r = _i << 24
    for _ in range(8):
        _r = ((_r << 1) ^ 0x04C11DB7) if _r & 0x80000000 else (_r << 1)
    _CRC.append(_r & 0xFFFFFFFF)


def ogg_crc(page):
    c = 0
    for b in page:
        c = ((c << 8) & 0xFFFFFFFF) ^ _CRC[((c >> 24) ^ b) & 0xFF]
    return c


def ogg_pages(data):
    i, pages = 0, []
    while i < len(data):
        assert data[i:i + 4] == b'OggS', 'not an Ogg page'
        nseg = data[i + 26]
        size = 27 + nseg + sum(data[i + 27:i + 27 + nseg])
        pages.append([i, size])
        i += size
    return pages


def encode_loop(x, ogg, rate):
    n = x.shape[1]
    ctx = np.concatenate([x[:, -PAD:], x, x[:, :PAD]], axis=1)
    tmp = ogg + '.ctx.wav'
    write24(tmp, ctx)
    ffmpeg('-i', tmp, '-c:a', 'libopus', '-b:a', rate, '-vbr', 'on', '-application', 'audio', '-map_metadata', '-1', ogg)
    os.remove(tmp)
    data = bytearray(open(ogg, 'rb').read())
    pages = ogg_pages(data)
    first, last = pages[0], pages[-1]
    head = first[0] + 27 + data[first[0] + 26]
    assert data[head:head + 8] == b'OpusHead'
    pre = int.from_bytes(data[head + 10:head + 12], 'little')
    data[head + 10:head + 12] = (pre + PAD).to_bytes(2, 'little')
    g_prev = int.from_bytes(data[pages[-2][0] + 6:pages[-2][0] + 14], 'little', signed=True)
    g_new = pre + PAD + n
    assert g_new > g_prev, 'end trim would reach into the previous page'
    data[last[0] + 6:last[0] + 14] = g_new.to_bytes(8, 'little', signed=True)
    for off, size in (first, last):
        data[off + 22:off + 26] = b'\0\0\0\0'
        data[off + 22:off + 26] = ogg_crc(bytes(data[off:off + size])).to_bytes(4, 'little')
    open(ogg, 'wb').write(bytes(data))


def smooth(u):
    u = np.clip(u, 0, 1)
    return u * u * (3 - 2 * u)


def film_quiet(arg=None, levels=(-22.5, -27.8, -28.5), v=4):
    """v3 (creative director, after Neon's review): no voices, no footsteps; surf, then wind with
    the harbour far behind, then the hall's room tone. Times follow the timeline."""
    import quiet
    tl = timeline(arg)
    dur = float(tl['duration'])
    segs = tl['segments']
    sea_end = next((float(s['end']) for s in segs if 'harbour' in (s.get('sound') or '')), 6.0)
    door = next((float(s['out']['at']) for s in segs if s.get('out', {}).get('type') == 'hidden'), dur - 11.0)
    print(f'v3 on timeline version {tl.get("version")}: harbour to {sea_end}, door at {door}, {dur} s')
    pre = 4.0
    n_all = int(round((dur + pre) * SR))
    n = int(round(dur * SR))
    t = np.arange(n_all) / SR - pre
    rng = np.random.default_rng(31)
    # Irregular swells (intervals within +/-35 % of 5.2 s), composed so the last full one breaks
    # before the cut and recedes with the fade.
    k = sea_end / 6.0
    peaks = [(-3.5 * k, 0.8), (1.2 * k, 0.75), (4.7 * k, 1.0), (4.7 * k + 6.6, 0.85), (4.7 * k + 11.3, 0.7),
             (4.7 * k + 17.2, 0.9), (4.7 * k + 22.3, 0.8), (4.7 * k + 27.5, 0.85)]
    surf, env = quiet.surf(dur + pre, rng, peaks=peaks, offset=pre)
    if v >= 4:
        # v4 (Neon on v3: "shower spray, no weight of water"): weight in place of spray.
        surf = quiet.water_weight(quiet.tone(surf), t, rng)
    else:
        surf = quiet.tone(quiet.eq(surf, 'highshelf', 4000, 4.0))
    wind = quiet.tone(quiet.wind(dur + pre, rng))
    if v >= 4:
        wind = filt(wind, 'low', 1200, 1)  # colonnade air, 6 dB/oct above 1.2 kHz
    # The harbour: full until a second before the cut, then down 15 dB over 3.5 s while a
    # low-pass sweeps to 1.8 kHz; it stays as the harbour far behind.
    f0, f1 = sea_end - 1.0, sea_end + 2.5
    u = smooth((t - f0) / (f1 - f0))
    harbour = quiet.sweep_lowpass(surf, np.exp(np.log(20000) + (np.log(1800) - np.log(20000)) * u)) * db(-15 * u)
    win = lambda a, b: slice(int((a + pre) * SR), int((b + pre) * SR))
    harbour *= db(levels[0] - scenes.loudness(harbour[:, win(1.2, f0)]))
    # Small laps against the hull and the stones, 15-40 ms at 1.5-6 kHz, peaking near -22 dBFS.
    lp = quiet.laps(n_all, rng, env, rate=2.4)
    lp = quiet.water_eq(quiet.tone(lp)) if v >= 4 else quiet.tone(quiet.eq(lp, 'highshelf', 4000, 4.0))
    lp *= db(-21.0 if v < 4 else -24.0) / (np.max(np.abs(lp)) + 1e-12)
    harbour += quiet.sweep_lowpass(lp, np.exp(np.log(20000) + (np.log(1800) - np.log(20000)) * u)) * db(-15 * u)
    wind_in = smooth((t - (sea_end - 2.0)) / 3.0)
    gw = 0.0
    rms = lambda x: 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-12)
    for _ in range(4):
        outside = harbour + wind * wind_in * db(gw)
        if v >= 4:
            gw += -40.0 - rms(outside[:, win(sea_end + 3.0, door - 3.0)])  # Neon: -38 to -42 dBFS RMS
        else:
            gw += levels[1] - scenes.loudness(outside[:, win(sea_end + 4.0, door - 2.5)])
    outside = harbour + wind * wind_in * db(gw)
    # Under the porch roof, nearing the door: a little quieter and duller.
    p = smooth((t - (door - 3.0)) / 2.5)
    porch = quiet.sweep_lowpass(outside, np.exp(np.log(20000) + (np.log(7000) - np.log(20000)) * p)) * db(-3 * p)
    wet, bleed = quiet.hall_room(outside, rng)
    room = 0.84 * wet + 0.55 * bleed
    if v >= 4:
        # Quieter than outside, and dark: air absorption over a 5 s decay (12 dB/oct at 600 Hz).
        room = filt(room, 'low', 600, 2)
        # A still room: ride out the far swells that reach it through the door (slow leveller,
        # 2 s smoothing, 80 % of the deviation removed).
        envl = np.sqrt(filt(np.mean(room ** 2, axis=0), 'low', 0.25, 1) + 1e-20)
        ref = np.sqrt(np.mean(room[:, win(door + 2.0, dur - 1.0)] ** 2))
        room *= (ref / envl) ** 0.8
        room *= db(-44.5 - rms(room[:, win(door + 2.0, dur - 1.0)]))
    else:
        room *= db(levels[2] - scenes.loudness(room[:, win(door + 2.0, dur - 1.0)]))
    xf = np.clip((t - (door - 0.5)) / 1.5, 0, 1)
    mix = porch * np.cos(xf * np.pi / 2) + room * np.sin(xf * np.pi / 2)
    mix = mix[:, int(pre * SR):int(pre * SR) + n]
    tt = np.arange(n) / SR
    fi = float(tl.get('fade_in', {}).get('end', 1.0))
    fo0, fo1 = float(tl.get('fade_out', {}).get('start', dur - 1)), float(tl.get('fade_out', {}).get('end', dur))
    g = np.clip(tt / (fi * 1.2), 0, 1) ** 2
    g *= np.where(tt > fo0 - 0.3, np.cos(np.clip((tt - fo0 + 0.3) / (fo1 - fo0 + 0.3), 0, 1) * np.pi / 2) ** 2, 1)
    mix *= g
    pk = peak_db(mix)
    if pk > -4.0:
        mix *= db(-4.0 - pk)
    out = os.path.join(SCRATCH, 'film', 'sound')
    wav = os.path.join(out, 'arrival-mix.wav')
    write24(wav, mix)
    m4a = os.path.join(out, 'arrival-mix.m4a')
    try:
        ffmpeg('-i', wav, '-c:a', 'aac_at', '-b:a', '256k', m4a)
    except subprocess.CalledProcessError:
        ffmpeg('-i', wav, '-c:a', 'aac', '-b:a', '256k', m4a)
    # Measurements: loudness per section, correlation in the hall, energy by band.
    seg_rms = {name: round(rms(mix[:, int(a * SR):int(b * SR)]), 1) for name, a, b in
               (('harbour 1.2-5', 1.2, sea_end - 1.0), ('colonnade', sea_end + 3.0, door - 0.5), ('hall', door + 2.0, dur - 1.0))}
    seg_l = {name: round(scenes.loudness(mix[:, int(a * SR):int(b * SR)]), 1) for name, a, b in
             (('harbour 1.2-5', 1.2, sea_end - 1.0), ('walk+steps', sea_end + 4.0, door - 0.5), ('hall', door + 2.0, dur - 1.0))}
    h = mix[:, int((door + 2.0) * SR):int((dur - 1.0) * SR)]
    corr = float(np.corrcoef(h[0], h[1])[0, 1])
    spec = np.abs(np.fft.rfft(mix.mean(0))) ** 2
    f = np.fft.rfftfreq(n, 1 / SR)
    low, high = float(spec[f < 300].sum() / spec.sum()), float(spec[f > 4000].sum() / spec.sum())
    meta = dict(version=f'v{v} quiet', timeline_version=tl.get('version'), duration=dur, samples=n, sample_rate=SR,
                loudness_lufs=round(scenes.loudness(mix), 1), peak_dbfs=round(peak_db(mix), 1), sections_lufs=seg_l,
                sections_rms_dbfs=seg_rms,
                hall_lr_correlation=round(corr, 3), energy_below_300hz=round(low, 3), energy_above_4khz=round(high, 4))
    with open(os.path.join(out, 'arrival-mix.json'), 'w') as fh:
        json.dump(meta, fh, indent=1)
    print(json.dumps(meta, indent=1))
    print(wav)
    print(m4a)


def loops():
    """Seamless beds for the browser. Each is rendered periodic (events and reverb tails wrap
    round), so the last sample runs into the first; Ogg Opus at 48 kHz."""
    irs = scenes.irs()
    dest = os.path.join(REPO, 'apps', 'web', 'public', 'sound')
    os.makedirs(dest, exist_ok=True)
    jobs = [('harbour', lambda: scenes.harbour(40.0, seed=21, periodic=True, at='quay').render(irs), -26, '48k'),
            ('walk', lambda: scenes.walk(40.0, seed=22, periodic=True, steps=False).render(irs), -32, '40k'),
            ('hall', lambda: scenes.hall(60.0, seed=24, periodic=True).render(irs), -38, '40k')]
    meta = {}
    total = 0
    for name, fn, target, rate in jobs:
        x = scenes.at_loudness(fn(), target)
        pk = peak_db(x)
        if pk > -1.5:
            x *= db(-1.5 - pk)
        tmp = os.path.join(SCRATCH, 'sound', 'loops', f'{name}.wav')
        write24(tmp, x)
        ogg = os.path.join(dest, f'{name}.ogg')
        encode_loop(x, ogg, rate)
        y = decode(ogg)
        assert y.shape[1] == x.shape[1], f'{name}: decoded {y.shape[1]} samples, expected {x.shape[1]}'
        size = os.path.getsize(ogg)
        total += size
        seam = np.max(np.abs(y[:, 0] - y[:, -1]))
        step_q = np.percentile(np.abs(np.diff(y, axis=1)), 99)
        meta[name] = dict(file=f'{name}.ogg', samples=x.shape[1], sample_rate=SR, seconds=x.shape[1] / SR,
                          loopStart=0.0, loopEnd=x.shape[1] / SR, loudness_lufs=round(scenes.loudness(x), 1), bytes=size)
        print(f'loop {name:10s} {x.shape[1] / SR:5.1f} s  decoded {y.shape[1]} of {x.shape[1]} samples  '
              f'seam jump {seam:.4f} vs 99th pct step {step_q:.4f}  {size / 1024:.0f} kB  {scenes.loudness(x):.1f} LUFS', flush=True)
    with open(os.path.join(dest, 'loops.json'), 'w') as f:
        json.dump(dict(_doc='Seamless location beds, Ogg Opus, 48 kHz stereo. Our own synthesis (studio/sound), CC0. '
                            'Play with AudioBufferSourceNode.loop = true; set loopStart and loopEnd (seconds) to guard '
                            'against decoders that keep encoder padding.', loops=meta), f, indent=1)
    print(f'loops total {total / 1024:.0f} kB')


def loops_quiet():
    """v3 beds for the browser, built like the v3 film: no voices or steps. harbour: surf and
    laps; walk: light wind with the harbour far behind; hall: the outside bleeding in through
    the door, as room tone. Rendered periodic, Ogg Opus with wrap-around context."""
    import quiet
    dest = os.path.join(REPO, 'apps', 'web', 'public', 'sound')
    os.makedirs(dest, exist_ok=True)
    rng = np.random.default_rng(41)
    sec = 40.0
    n = int(sec * SR)
    surf, env = quiet.surf(sec, rng, periodic=True)
    water = quiet.eq(surf, 'highshelf', 4000, 4.0, circular=True)
    lp = quiet.eq(quiet.laps(n, rng, env, rate=2.4, periodic=True), 'highshelf', 4000, 4.0, circular=True)
    harbour = quiet.tone(water, circular=True)
    harbour *= db(-26.0 - scenes.loudness(harbour))
    harbour += quiet.tone(lp, circular=True) * db(-25.0) / (np.max(np.abs(lp)) + 1e-12)
    far = filt(water, 'low', 1800, 2, circular=True)
    wind = quiet.wind(sec, rng, periodic=True)
    far *= db(scenes.loudness(wind) - 15.0 - scenes.loudness(far) + 6.0)
    outside = quiet.tone(wind + far, circular=True)
    walk = outside * db(-31.0 - scenes.loudness(outside))
    # The hall loop is 60 s: the outside bed tiled 1.5 times would repeat, so build its own.
    n2 = int(60.0 * SR)
    rng2 = np.random.default_rng(42)
    s2, _ = quiet.surf(60.0, rng2, periodic=True)
    o2 = quiet.tone(quiet.wind(60.0, rng2, periodic=True) +
                    filt(s2, 'low', 1800, 2, circular=True) * db(-9.0), circular=True)
    wet, bleed = quiet.hall_room(o2, rng2, periodic=True)
    hall = 0.84 * wet + 0.55 * bleed
    hall *= db(-32.0 - scenes.loudness(hall))
    meta, total = {}, 0
    for name, x, rate in (('harbour', harbour, '48k'), ('walk', walk, '40k'), ('hall', hall, '40k')):
        pk = peak_db(x)
        if pk > -3.0:
            x = x * db(-3.0 - pk)
        tmp = os.path.join(SCRATCH, 'sound', 'loops', f'{name}.wav')
        write24(tmp, x)
        ogg = os.path.join(dest, f'{name}.ogg')
        encode_loop(x, ogg, rate)
        y = decode(ogg)
        assert y.shape[1] == x.shape[1], f'{name}: decoded {y.shape[1]} samples, expected {x.shape[1]}'
        e = y - x
        w = int(0.01 * SR)
        seam = np.sqrt(np.mean(np.concatenate([e[:, -w:], e[:, :w]], axis=1) ** 2))
        med = np.median([np.sqrt(np.mean(e[:, i:i + 2 * w] ** 2)) for i in range(0, e.shape[1] - 2 * w, 2 * w)])
        corr = float(np.corrcoef(x[0], x[1])[0, 1])
        size = os.path.getsize(ogg)
        total += size
        meta[name] = dict(file=f'{name}.ogg', samples=x.shape[1], sample_rate=SR, seconds=x.shape[1] / SR,
                          loopStart=0.0, loopEnd=x.shape[1] / SR, loudness_lufs=round(scenes.loudness(x), 1), bytes=size)
        print(f'loop {name:8s} {x.shape[1] / SR:5.1f} s  decoded {y.shape[1]} of {x.shape[1]}  seam codec error '
              f'{20 * np.log10(seam):.1f} dB vs median {20 * np.log10(med):.1f}  L/R corr {corr:.2f}  '
              f'{size / 1024:.0f} kB  {scenes.loudness(x):.1f} LUFS  peak {peak_db(x):.1f}', flush=True)
    with open(os.path.join(dest, 'loops.json'), 'w') as f:
        json.dump(dict(_doc='Seamless location beds (v3: no voices or steps), Ogg Opus, 48 kHz stereo. Our own '
                            'synthesis (studio/sound), CC0. Play with AudioBufferSourceNode.loop = true; set loopStart '
                            'and loopEnd (seconds) to guard against decoders that keep encoder padding.', loops=meta), f, indent=1)
    print(f'loops total {total / 1024:.0f} kB')


def v4_beds(seed=41, sec=(40.0, 40.0, 60.0), wind_db=-44.5):
    """The three v4 places as seamless beds (Neon passed v4 on 2026-12-21): harbour water with
    weight, colonnade air with the harbour far behind, the hall's dark still room tone. Levels
    follow the film: -25, -39.5 and -44.5 dBFS RMS."""
    import quiet
    rms = lambda x: 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-12)
    rng = np.random.default_rng(seed)
    # Harbour
    n = int(sec[0] * SR)
    surf, env = quiet.surf(sec[0], rng, periodic=True)
    water = quiet.water_weight_loop(quiet.tone(surf, circular=True), rng)
    lp = quiet.laps(n, rng, env, rate=2.4, periodic=True)
    lp = quiet.eq(quiet.filt(quiet.tone(lp, circular=True), 'low', 2500, 1, True), 'peak', 2000, -5.0, 0.7, True)
    harbour = water * db(-25.0 - rms(water)) + lp * db(-24.0) / (np.max(np.abs(lp)) + 1e-12)
    # Colonnade, as in the film: mostly the harbour far behind (its weight kept, low-passed to
    # 1.8 kHz), with light air under 1.2 kHz.
    def outside(dur):
        s, _ = quiet.surf(dur, rng, periodic=True)
        far = filt(quiet.water_weight_loop(quiet.tone(s, circular=True), rng), 'low', 1800, 2, circular=True)
        air = filt(quiet.tone(quiet.wind(dur, rng, periodic=True), circular=True), 'low', 1200, 1, circular=True)
        x = far * db(-40.5 - rms(far)) + air * db(wind_db - rms(air))
        return x * db(-39.5 - rms(x))
    walk = outside(sec[1])
    # Hall: the outside bleeding in through the door, dark and still
    wet, bleed = quiet.hall_room(outside(sec[2]), rng, periodic=True)
    hall = filt(0.84 * wet + 0.55 * bleed, 'low', 600, 2, circular=True)
    hall = quiet.level_still(hall, 0.9, periodic=True)
    hall *= db(-44.5 - rms(hall))
    return dict(harbour=harbour, walk=walk, hall=hall)


def loops_v4():
    dest = os.path.join(REPO, 'apps', 'web', 'public', 'sound')
    os.makedirs(dest, exist_ok=True)
    beds = v4_beds()
    meta, total = {}, 0
    for name, rate in (('harbour', '48k'), ('walk', '32k'), ('hall', '32k')):
        x = beds[name]
        tmp = os.path.join(SCRATCH, 'sound', 'loops', f'{name}.wav')
        write24(tmp, x)
        ogg = os.path.join(dest, f'{name}.ogg')
        encode_loop(x, ogg, rate)
        y = decode(ogg)
        assert y.shape[1] == x.shape[1], f'{name}: decoded {y.shape[1]} samples, expected {x.shape[1]}'
        e = y - x
        w = int(0.01 * SR)
        seam = np.sqrt(np.mean(np.concatenate([e[:, -w:], e[:, :w]], axis=1) ** 2))
        med = np.median([np.sqrt(np.mean(e[:, i:i + 2 * w] ** 2)) for i in range(0, e.shape[1] - 2 * w, 2 * w)])
        jump = np.max(np.abs(x[:, 0] - x[:, -1]))
        step = np.percentile(np.abs(np.diff(x, axis=1)), 99)
        r = 20 * np.log10(np.sqrt(np.mean(x ** 2)))
        size = os.path.getsize(ogg)
        total += size
        meta[name] = dict(file=f'{name}.ogg', samples=x.shape[1], sample_rate=SR, seconds=x.shape[1] / SR,
                          loopStart=0.0, loopEnd=x.shape[1] / SR, rms_dbfs=round(r, 1),
                          loudness_lufs=round(scenes.loudness(x), 1), bytes=size)
        print(f'loop {name:8s} {x.shape[1] / SR:4.0f} s  decoded {y.shape[1]}/{x.shape[1]}  source seam {jump:.5f} '
              f'(99th step {step:.5f})  codec error at seam {20 * np.log10(seam):.1f} dB vs median {20 * np.log10(med):.1f}  '
              f'L/R {np.corrcoef(x[0], x[1])[0, 1]:.2f}  {r:.1f} dBFS RMS  {scenes.loudness(x):.1f} LUFS  '
              f'peak {peak_db(x):.1f}  {size / 1024:.0f} kB', flush=True)
    with open(os.path.join(dest, 'loops.json'), 'w') as f:
        json.dump(dict(_doc='Seamless location beds, v4 (the arrival film\'s sound, passed by Neon 2026-12-21): no '
                            'voices or steps. Ogg Opus, 48 kHz stereo, our own synthesis (studio/sound), CC0. Levels '
                            'follow the film: harbour loudest, colonnade 14.5 dB under it, the hall 19.5 dB under it. '
                            'Play with AudioBufferSourceNode.loop = true; set loopStart and loopEnd (seconds) to guard '
                            'against decoders that keep encoder padding.', loops=meta), f, indent=1)
    print(f'loops total {total / 1024:.0f} kB')


def stems_v4():
    """48 kHz 24-bit stems of v4: the three seamless beds (the lossless masters of the browser
    loops) and the threshold, cut from the passed film mix (12-26 s; the door is 6 s in)."""
    out = os.path.join(SCRATCH, 'sound', 'stems')
    os.makedirs(out, exist_ok=True)
    beds = v4_beds()  # the same beds as the loops: these are their lossless masters
    for name in ('harbour', 'walk', 'hall'):
        write24(os.path.join(out, f'{name}.wav'), beds[name])
        report(f'stem {name}', beds[name])
    film = decode(os.path.join(SCRATCH, 'film', 'sound', 'arrival-mix.wav'))
    th = fade(film[:, int(12.0 * SR):int(26.0 * SR)], 0.3, 1.0)
    write24(os.path.join(out, 'threshold.wav'), th)
    report('stem threshold', th)


if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else 'all'
    if cmd in ('stems', 'all'):
        stems_v4()
    if cmd == 'stems-v2':
        stems()
    if cmd == 'film':
        film_quiet(sys.argv[2] if len(sys.argv) > 2 else None)
    if cmd == 'film-v2':
        film(sys.argv[2] if len(sys.argv) > 2 else None)
    if cmd in ('loops', 'all'):
        loops_v4()
    if cmd == 'loops-v3':
        loops_quiet()
    if cmd == 'loops-v2':
        loops()
