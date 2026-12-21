# Location sound

The arrival as a location recording at dawn, with no music: the harbour, the colonnaded walk,
the threshold and the great hall. Every sound is synthesized here from physical models in the
style of the old WebAudio score (`apps/web/src/sound.ts`). There are no recordings or downloads, so
there is nothing to add to `studio/assets/manifest.json`.

```bash
python3 studio/sound/render.py film     # mix to origin/studio/film:studio/film/timeline.json (or a path)
python3 studio/sound/render.py stems    # the four stems, 48 kHz 24-bit
python3 studio/sound/render.py loops    # browser beds: apps/web/public/sound/*.ogg and loops.json
python3 studio/sound/render.py all
```

Needs Python 3.11 with numpy 2.4 and scipy 1.16, plus `ffmpeg` with libopus and AAC. A full run
takes under a minute on a laptop. Rendered audio stays out of git:

| Output | Where |
|---|---|
| Film mix (WAV 48 kHz 24-bit, AAC 256 kb/s, a JSON note of timeline version and loudness) | `.scratch/film/sound/arrival-mix.{wav,m4a,json}` |
| Stems: harbour (on the quay), walk, threshold (one move from the podium steps into the hall), hall | `.scratch/sound/stems/*.wav` |
| Loops (Ogg Opus, 48 kHz stereo, 632 kB in all) | `apps/web/public/sound/` with `loops.json` |

`.scratch` is the one in the main checkout, also when run from a worktree.

## Files

- `dsp.py`: noise, filters, the resonators of sound.ts (`grain`, `mode`, `drag`), footsteps in leather
  soles on limestone (ported from sound.ts), papyrus, a stool scraped on stone, placement (pan,
  interaural delay, 1/r, air absorption), synthetic room impulse responses and a mix bus.
- `water.py`: hull slaps, laps, a wash up the quay, rope, timber and oar creaks, oar strokes, mallet
  and block knocks.
- `voices.py`: unintelligible voices (a glottal source through gliding formants) for the crew's
  calls and for reading aloud, a yellow-legged gull, a house sparrow, a rock dove's coo and wings.
- `scenes.py`: the four places, with the levels and spaces below.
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

Spectrograms of the v2 mix and of the hall stem are in `studio/previews/sound/`.
