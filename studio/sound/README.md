# Location sound

The arrival as a location recording at dawn, with no music: the harbour, the colonnaded walk,
the threshold and the great hall. Every sound is synthesized here from physical models in the
style of the old WebAudio score (`apps/web/src/sound.ts`). There are no recordings or downloads, so
there is nothing to add to `studio/assets/manifest.json`.

```bash
python3 studio/sound/render.py loops    # v4 browser beds: apps/web/public/sound/*.ogg and loops.json
python3 studio/sound/render.py stems    # v4 stems, 48 kHz 24-bit: harbour, walk, hall (seamless) and threshold
python3 studio/sound/render.py film     # re-render the v4 film mix (only on request: the passed mix is final)
python3 studio/sound/render.py all      # loops and stems, not the film
```

## Current: v4, passed by Neon on 2026-12-21

Neon's verdict on the v4 film mix was "Yes … ready to accompany the film tonight … Ship it."
(`.scratch/neon/r8/neon-v4.txt`). v4 is v3 below with two fixes after Neon's review of v3:

- **Inside quieter than outside.** Colonnade -39.5 dBFS RMS with a 6 dB/oct low-pass at 1.2 kHz.
  Hall -44.5 dBFS RMS with a 12 dB/oct low-pass at 600 Hz on the room and its reverb, and a slow
  leveller so the far swells don't lift it.
- **Water with weight.** Harbour (-25 dBFS RMS, the loudest place): a 6 dB/oct low-pass at 2.5 kHz,
  -5 dB across 1–4 kHz and +5 dB at 60–110 Hz riding 2–3 s swells. In the film only, the 3.8–5.4 s
  peaks are trimmed 3.5 dB.
- **Film measurements** (timeline v2, 29.000 s):

  | Section | RMS (dBFS) | LUFS |
  |---|---|---|
  | Harbour | -24.9 | -22.5 |
  | Colonnade | -39.4 | -36.7 |
  | Hall | -44.5 | -43.2 |

  The whole mix is -26.4 LUFS integrated with a true peak of -9.1 dBTP. Hall L/R correlation 0.03.
- **Loops** (`render.loops_v4`), 643 kB in all. The walk, and the outside that reaches the hall, are
  layered as in the film: mostly the harbour far behind (with its weight, low-passed to 1.8 kHz) and
  light air under 1.2 kHz. Each band (40–110 Hz, above 3 kHz, above 4 kHz) is within 1 dB of the
  film's. Each loop decodes to its exact length, and the codec error at the seam equals the stream's
  median. No click: the energy above 2 kHz in the 5 ms across each seam is at the stream's median.

  | Bed | Length | RMS (dBFS) |
  |---|---|---|
  | Harbour | 40 s | -25.0 |
  | Walk | 40 s | -39.5 |
  | Hall | 60 s | -44.5 |

- **Stems** (`render.stems_v4`): the three beds (the lossless masters of the loops), plus the
  threshold cut from the passed film mix (12–26 s; the door is 6 s into the stem).

The older renderers stay for reference only: `film-v2`, `stems-v2` and `loops-v3`.

## v3, a quiet ambience that sounds real

Neon listened to the v2 mix. It found fake formant voices, drum-pad footsteps on a metronome, a
boxy and narrow hall, a hiss burst, and 80–94 % of the energy under 300 Hz. The creative
director chose a quiet, simple ambience instead (`quiet.py`, `render.film_quiet`,
`render.loops_quiet`). There are no voices and no footsteps, because the camera floats.

- **Harbour.** Gentle surf on irregular swells, at intervals within ±35 % of 5.2 s. It is built as a
  cloud of water grains, each ear with its own: spray fizz 1.3–6 kHz, bubble plops after van den
  Doel, and a wave body. Small 15–40 ms laps at 1.5–6 kHz peak near -22 dBFS. No creaks.
- **Cut to the walk.** The harbour fades 15 dB over 3.5 s while a low-pass sweeps to 1.8 kHz. It then
  stays as the harbour far behind, under a soft wind bed that dims a little under the porch.
- **Hall.** The outside bleeds in through the door into a decorrelated diffuse field. RT60 is about
  5 s, damped above 3.5 kHz, with 70 ms pre-delay, notches at 104, 170, 240 and 451 Hz (-5 dB, Q 6),
  and about 70 % wet. It crossfades in over the hidden cut.
- **Tone.** High-pass at 50 Hz (12 dB/oct), -7 dB around 160 Hz, and +4 dB above 4 kHz on the water.
- **Measured (film, timeline v2, 29.000 s).**
  - -26.3 LUFS integrated, true peak -9.3 dBTP.
  - Harbour -22.5, walk -28.6, hall -28.5 LUFS.
  - Hall L/R correlation 0.02.
  - 18 % of the energy under 300 Hz.
- **Loops.** Harbour -26, walk -31 and hall -32 LUFS, 710 kB in all, L/R correlation 0.00–0.01.

The sections below describe v2, whose code is kept in `scenes.py`.

Needs Python 3.11 with numpy 2.4 and scipy 1.16, plus `ffmpeg` with libopus and AAC. A full run
takes under a minute on a laptop. Rendered audio stays out of git:

| Output | Where |
|---|---|
| Film mix (WAV 48 kHz 24-bit, AAC 256 kb/s, a JSON note of timeline version and loudness) | `.scratch/film/sound/arrival-mix.{wav,m4a,json}` |
| Stems (v4): harbour, walk and hall (seamless), and the threshold from the film mix | `.scratch/sound/stems/*.wav` |
| Loops (Ogg Opus, 48 kHz stereo, 643 kB in all) | `apps/web/public/sound/` with `loops.json` |

`.scratch` is the one in the main checkout, also when run from a worktree.

## Files

- `dsp.py`: noise, filters, the resonators of sound.ts (`grain`, `mode`, `drag`), footsteps in leather
  soles on limestone (ported from sound.ts), papyrus, a stool scraped on stone, placement (pan,
  interaural delay, 1/r, air absorption), synthetic room impulse responses and a mix bus.
- `water.py`: hull slaps, laps, a wash up the quay, rope, timber and oar creaks, oar strokes, mallet
  and block knocks.
- `voices.py`: unintelligible voices (a glottal source through gliding formants) for the crew's
  calls and for reading aloud, a yellow-legged gull, a house sparrow, a rock dove's coo and wings.
- `scenes.py`: the four places of v2, with the levels and spaces below.
- `quiet.py`: the quiet ambience of v3 and v4: surf, laps, wind, the hall's room and the tone EQ.
- `render.py`: stems, the film mix and the loops.

## How the places are built (our design, from studio/dimensions.json)

- **Levels.** Each source gets a rough peak level at 1 m (`scenes.L`), then falls off with distance
  and air. Each place is then set to a loudness: harbour -23 LUFS, walk -27, threshold and hall -27
  falling to about -35 once the steps stop.
- **Harbour.** Aboard, drifting in on a 6.8 s swell (film) or standing on the quay (stem and loop):
  slaps on our hull at the swell crests, laps, the wash on the quay, rowers at 24 strokes a minute
  with thole-pin creaks, rigging, shipwrights' mallets across the water, gulls, and the crew's calls
  and answers 70 to 200 m off.
- **Walk.** Our steps at 1.3 m/s (0.72 m steps) with slap-back from the colonnade: 28 ms from each
  column row, strongest with a column abreast every 3.6 m, and 70 ms from the west stoa's back wall
  12 m off. Light wind in gusts, the city waking 300 to 700 m away, the harbour behind, sparrows and
  a dove.
- **Threshold.** One move: the last podium steps, the porch's roof (a 2 s space) and the door's
  jambs (9 ms reflections), while the outside crossfades to the hall's tone. In the film the
  crossfade spans the hidden cut (0.5 s before it to 1 s after).
- **Hall.** 162 x 44 x 36 m. The synthetic response measures T30 7.3 s at 500 Hz, 6.9 s at 1 kHz,
  7.9 s at 125 Hz and 4.5 s at 4 kHz (Schroeder integration), with early
  reflections from the entrance wall, the aisle walls, the ceiling and a 0.93 s bloom from the far
  wall. Its critical distance is about 11 m, so every source in it feeds the reverb at -21 dB. Readers
  in the far aisles 60 to 120 m off, someone crossing 40 to 80 m off, a roll opened, a stool pushed
  back, and the morning outside heard only as the room's dark hush.

Invented: everything specific (the ship being rowed, the crew, the birds, the readers) is our
design. Attested: reading aloud was normal practice, and the Mouseion had a walk and a hall (Strabo
17.1.8).

## Browser loops

Each loop is rendered periodic: noise beds are periodic by construction, and events and reverb
tails wrap round the end, so the last sample runs into the first. The encoder is given 20 ms of the
loop's end before its start and 20 ms of its start after its end. The Ogg pre-skip and the last
granule position are then patched so a compliant decoder returns exactly the loop. Checked with
ffmpeg's decoder: the decoded length matches to the sample, and the codec error at the seam is the
same as the stream's median codec error. Play each loop with `AudioBufferSourceNode.loop = true`
and set `loopStart`/`loopEnd` from `loops.json` as a guard against decoders that keep padding.

Spectrograms of the v4 film mix and of the v4 hall bed are in `studio/previews/sound/`.
