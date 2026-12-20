# Building and checking the visit

The player runs locally. No account or service is required. The source uses Node 24.23.0, npm workspaces, TypeScript 7.0.2, Three.js r187, Vite 8.4.4 and Playwright 1.66.0. The toolchain and browser are separate from the source archive. The portable player needs only a browser.

## Alexandria around 240 BCE

The hall uses AgX at exposure 1.24. The film and the integrated trial use the packaged offline file. Source studies render the same material programs under fixed cameras. Timings and measurements in earlier design studies are historical records of the specific trial they describe. The accompanying delivery review records performance for this revision.

For these additional tests set HTML to the new standalone file, KIT to the original verified Build folder and RUN to a fresh scratch directory. The study scripts expect a prepared checkout and the tools noted below. Serialize renderers on a shared host. The angle set and turn control are diagnostic. The full visit uses the browser clock.

~~~bash
node scripts/review/integrity.mjs . apps/web/dist "$KIT"
node scripts/review/angles.mjs "$RUN/angles" door match profile near jaw other dock sea archive shelf scribe base garden turn
ALEX_MESA=1 node scripts/review/presence.mjs "$HTML" "$RUN/sea" desktop sea --notes
ALEX_MESA=1 node scripts/review/orders.mjs "$HTML" "$RUN/orders"
SCIENCE=1 node scripts/review/orbit.mjs "$HTML" "$RUN/orbit"
node scripts/review/verifyturn.mjs "$HTML" "$RUN/adaptive" adaptive live
node scripts/review/verifyturn.mjs "$HTML" "$RUN/control" fixed live
ALEX_MESA=1 node scripts/review/manual.mjs "$HTML" "$RUN/visit" 864 540 --extended --second-open
node scripts/review/route.mjs "$HTML" "$RUN/visit/manual.json" "$RUN/route.json" --extended
node scripts/review/contact-sources.mjs "$RUN/visit"
python3 scripts/review/encode-visit.py "$RUN/visit" "$RUN/Visit.mp4"
~~~

## One world

- [World coordinates](../apps/web/src/world.ts) use metres and seconds. The eye starts at (0, 1.60, 3). Up is +Y, looking ahead is −Z, and positive yaw turns toward +X. The doorway uses a vertical field of 54° on a wide screen. As the screen narrows, it widens to 80° with a gentle turn of 0.075 radians towards the stacks. A portrait visitor who walks straight reaches the first bay within 0.6 m of the aisle centre. The long hall, portico and table share a floor.
- [Input](../apps/web/src/controls.ts) tracks contact IDs for the circle and the view independently. The camera and guide never own movement simultaneously. A turn or walk accepts control at the displayed pose. Focus, visibility, orientation changes and pointer cancellation clear stale commands.
- [Native sliders](../apps/web/src/range.ts) can receive an input event on first contact even when the gesture becomes a scroll. A tap or a horizontal movement commits that first value. Vertical movement and cancellation leave the scientific reading, papyrus count and sound unchanged. The browser still owns thumb positions, focus and keyboard input.
- [Simulation](../apps/web/src/simulation.ts) integrates slices of at most 1/60 second inside a displayed frame, with a 400 ms limit after a stall. A new held command has a timestamp so it cannot consume all the earlier time in a slow frame. Lost or hidden time is discarded. Heavy software rendering can extend the wall-clock duration of the visit.
- [Navigation](../apps/web/src/navigation.ts) sweeps a 0.28 m visitor radius at a nominal 1.25 m/s. It slides along expanded [obstacles](../apps/web/src/layout.ts) and maintains a moving separation from the reader. A long display interval can contain many safe substeps while a line drawn directly between the two displayed positions would cross a corner. The solver also tests this whole line as each substep is accepted. It checks the visitor against the reader in relative coordinates, allowing their separation threshold to change as she turns into the shelf. The same plan drives the greybox and route search. Restoring a saved visit resolves a new obstruction locally.
- The [guide](../apps/web/src/guide.ts) plans from the current body and samples the same solver. Its fresh route arcs towards the sea and stops at (2.48, −11.09) to watch the reader touch the slips. Rejoining can skip an elapsed beat. The camera eases into a turn and the visitor may step aside to let her pass. Only guided progress has a completion bar.
- The [reader](../apps/web/src/reader.ts) steps on [her own timeline](../apps/web/src/gait.ts). An occupied path can slow her or bring her to a halt. Force never pushes the visitor aside. Her left hand retains its roll. The right index touches two tags. Breathing and small changes in gaze continue during study. At the first writing desk, one scholar indicates a line on the roll and the other looks down a moment later. Their exchange has its own timing.
- [The stage](../apps/web/src/stage.ts) tests the first visible solid along a physical interaction ray, including the precise slip instance. A farther hit can show an approach hint. Accessible shortcuts are separate. A close reading uses an explicit camera cut and saves the standing pose. The world can continue while a book or instrument is open. The controls menu, hidden tab and explicit tour pause suspend the walk.
- [Cadence](../apps/web/src/cadence.ts) converts resolved travel into visitor impacts. Reader contacts come from each crossed heel or hand key. [The sound graph](../apps/web/src/sound.ts) generates separate materials and excitation patterns, changes direct sound with distance and orientation, adds early reflections and a room tail, and places the harbour and writing at the edge of the scene. The graph starts only on opt-in. Optional [captions](../apps/web/src/captions.ts) use the same events when muted. These are procedural approximations of a room.

## Render budget

The first view uses an aspect-matched WebP and a single local module. The Web version leaves one more animation frame for the picture to reach the screen before scene construction. The [offline packer](../apps/web/offline.mjs) builds the inline mode in memory. That page embeds its picture and can begin at the first animation frame. Both versions prepare the maps and accept early input before the 3D view is ready. The bronze acquires its larger plates in stages at 13, 9 and 6 metres. A direct visit prepares them together. The long stacks keep an ordered copy of the complete stock for picking. The renderer groups nearby rolls in twelves and omits a group when its enclosing box is outside the view. The still camera caps resolution at DPR 2 and about 2.1 million pixels. A slow first submission over 240 ms can request 72% linear resolution in motion. Sustained slow movement uses a 64–82% range. Pausing, stopping, entering an inspection or arriving at the table restores the still budget. In the measuring view through aspect 3∶1 the dial covers every corner. Only the instrument needs to be drawn. The hall remains in memory and the reader’s clock keeps running. Wider windows still draw the room. See [daylight and surfaces](daylight-study.md) for geometry, lighting and poster regeneration.

## Build and recover

Work in a fresh copy with the prepared dependencies. From a release, extract `Source.zip` into a new directory. In the prepared Cloud workspace, a symlink to the existing matching `node_modules` at the new root suffices. Keep published artefacts, test results and experiments outside that source copy. Source the verified kit’s `env.sh` in the prepared workspace to select the pinned runtime and Chromium path.

The following uses a **new** output path in `ROOT` and a scratch directory in `RUN`. Execute from the source root. Keep the shared render lock for browser, bake and recording jobs when the production workspace is busy.

```sh
source "$KIT/env.sh"
export npm_config_update_notifier=false
mkdir -p "$RUN"
flock "$RUN/render.lock" npm run check
npm run offline --workspace @immersive-3d/web
mkdir "$ROOT"
cp -R apps/web/dist "$ROOT/Web"
mv "$ROOT/Web/Alejandria.html" "$ROOT/Alejandria.html"
cp apps/web/src/fonts/OFL.txt "$ROOT/Web/OFL.txt"
cp node_modules/three/LICENSE "$ROOT/Web/Three-LICENSE.txt"
```

`ROOT/Web/index.html` is the relative-base static entry. Serve this folder with an HTTP server that supplies correct MIME types. Use `ROOT/Alejandria.html` for direct file access. Both contain the same scene. Keep all studies and evidence outside Web. The single-file path also carries the notices in a text element.

A previously verified release can be restored by extracting it into an empty directory, changing into the extracted package and running `sha256sum -c SHA256SUMS`. There is no migration or saved database. Never replace a known-good copy before verifying the new one.

## Challenge a package

The [challenge cases](../scripts/challenge/README.md) read the supplied files and compare their embedded assets. [The benchmark](../scripts/benchmark/README.md) also requires the original kit, since it pairs the candidate with the archived site. Use fresh output directories for each run.

```sh
flock "$RUN/render.lock" node scripts/challenge/run.mjs --web "$ROOT/Web" --offline "$ROOT/Alejandria.html" > "$RUN/challenge.json"
flock "$RUN/render.lock" node scripts/review/rejoin.mjs hall 4000 7885846 60 > "$RUN/joins.json"
flock "$RUN/render.lock" node scripts/review/chords.mjs 50000 7011041 > "$RUN/chords.json"
flock "$RUN/render.lock" node scripts/review/ten.mjs "$ROOT/Alejandria.html" "$RUN/ten"
flock "$RUN/render.lock" node scripts/review/arrows.mjs "$ROOT/Alejandria.html" "$RUN/arrows"
for device in desktop touch
do
  for visit in sea shelf tour
  do
    flock "$RUN/render.lock" node scripts/review/presence.mjs "$ROOT/Alejandria.html" "$RUN/$device-$visit" "$device" "$visit"
  done
done
flock "$RUN/render.lock" node scripts/review/entry-layout.mjs "$ROOT/Alejandria.html" "$RUN/entry.json"
flock "$RUN/render.lock" node scripts/review/entry-layout.mjs "$ROOT/Alejandria.html" "$RUN/walking.json" --walking
flock "$RUN/render.lock" node scripts/review/entry-layout.mjs "$ROOT/Alejandria.html" "$RUN/touch.json" --walking --touch
flock "$RUN/render.lock" node scripts/review/delayed.mjs "$ROOT/Alejandria.html" "$RUN/delayed.json"
flock "$RUN/render.lock" node scripts/review/responsiveness.mjs "$ROOT/Alejandria.html" "$RUN/taps.json"
flock "$RUN/render.lock" node scripts/review/slow-walk.mjs "$ROOT/Alejandria.html" "$RUN/slow-walk.json"
flock "$RUN/render.lock" node scripts/review/presence.mjs "$ROOT/Alejandria.html" "$RUN/pan" desktop drag
flock "$RUN/render.lock" node scripts/review/presence.mjs "$ROOT/Alejandria.html" "$RUN/pan-touch" touch drag
flock "$RUN/render.lock" node scripts/review/first-steps.mjs "$ROOT/Alejandria.html" "$RUN/steps"
flock "$RUN/render.lock" node scripts/review/gestures.mjs "$ROOT/Alejandria.html" "$RUN/gestures"
flock "$RUN/render.lock" env ALEX_MESA=1 node scripts/review/panels.mjs "$ROOT/Alejandria.html" "$RUN/panels"
flock "$RUN/render.lock" node scripts/review/ruler.cjs "$ROOT/Alejandria.html" "$RUN/ruler"
flock "$RUN/render.lock" node scripts/review/focus.mjs "$ROOT/Alejandria.html" "$RUN/focus"
flock "$RUN/render.lock" node scripts/review/tab-stability.mjs "$ROOT/Alejandria.html" "$RUN/tabs"
flock "$RUN/render.lock" node scripts/review/transfers.mjs "$ROOT/Alejandria.html" "$RUN/transfers"
flock "$RUN/render.lock" node scripts/review/plates.mjs "$ROOT/Alejandria.html" "$RUN/plates"
flock "$RUN/render.lock" node scripts/review/opening.mjs "$ROOT/Alejandria.html" "$RUN/opening"
flock "$RUN/render.lock" node scripts/benchmark/run.mjs "$KIT" "$ROOT/Web" "$RUN/performance" --entry=pointer
```

The rejoin study uses the real solver without a renderer. Supply a region (`hall`, `reader`, `jamb`, `arc`, `touch`, `near` or `bronze`), sample count, seed and simulation rate from 60 to 240 Hz. It checks travel, velocity changes, angular rates, clock, progress, swept clearance and arrival. These rates describe simulation time. The `drag` route in `presence.mjs` stresses a slow turn with 420 ms between movement and the last still draw in each group. While a look drag is held the camera waits up to 800 ms before sharpening. Upon release the usual 380 ms from the last motion applies. Recorded buffer sizes include a genuine drop in resolution and the return to full size.

The [opening walk](../scripts/review/ten.mjs) records Enter, a one-second hold at rest, six seconds of forward travel and a left turn after a second pause. Its 301 screenshots include both endpoints. The 30 Hz animation clock is deliberate. Use the live run for timing.

The [line test](../scripts/review/chords.mjs) independently searches displayed segments for crossings, including those at a grazing angle. The [arrow-key visit](../scripts/review/arrows.mjs) goes to the sea, reads the book, takes a measurement and turns back towards the door. It uses only the keyboard. The [paired routes](../scripts/review/presence.mjs) operate the installed player with trusted keyboard, pointer and touch events, on a controlled animation clock. Both browser studies save camera transforms observed at draw time. The layout study checks the entrance or the initial walking hint against projected reader vertices. The first steps study uses trusted input and advances animation frames explicitly to examine the doorway and left turn on desktop and touch. The gesture check repeats earlier visitors’ taps and drags at their original viewport sizes. The ruler check delays a display frame during the inspection cut, replays the original click, and exercises touch, focus and graphics recovery. The keyboard check follows 54 focus stops across twenty sizes in the illustrated and 3D versions. At each stop it checks which element actually receives a click at the centre of the focused control. The portrait check verifies the illustrated view on eleven layouts, including the previous location of a moving tab. The transfer check steps animation time externally to isolate the precise instant of a handoff. The browser benchmark runs unstepped with independent cold processes. A drawing-buffer readback can demonstrate a changed image on this host. It cannot measure physical display latency, energy use or sustained performance on a phone or laptop.

### A second software renderer

The `presence.mjs`, `responsiveness.mjs`, `manual.mjs` and `render-detour.mjs` studies default to headless Chromium with SwiftShader. On Linux with llvmpipe and surfaceless EGL, prefix one of those commands with `ALEX_MESA=1` for a second rendering path. The [test launcher](../scripts/review/software.mjs) requests a software context in that local process only. It enables the headless OpenGL path even if Chromium’s GPU blocklist would otherwise prevent it. Use it only for these trusted offline studies. Check the recorded renderer string in the JSON. Neither driver measures physical hardware. Repeat a recording with the same driver.

## Hear, see and audit

The sound studies compare the current architecture and the supplied recording fixture. They create a local comparison player, 48 kHz WAVs, event traces and measurements. The character studies include a 24 fps normal-speed pass and a quarter-speed review using a diagnostic lens. The film uses a constant simulation interval, the actual guide and a matching offline audio render. Specify width, height and frame rate explicitly.

```sh
flock "$RUN/render.lock" node scripts/sound/study.mjs "$KIT" "$RUN/Sound"
flock "$RUN/render.lock" node scripts/sound/check.mjs "$RUN/Sound" "$RUN/players"
flock "$RUN/render.lock" node scripts/character/studies.mjs "$RUN/reader" slip-motion 464
F="$RUN/film"
flock "$RUN/render.lock" node scripts/review/render-detour.mjs "$F" --guide
```

The guided film uses the same renderer and visit as the live tour, with the interface hidden and time advanced at 60 Hz. It holds the door for 42 frames, walks to the table and rests for 96 frames there. The complete film has 1,482 frames, 30 visitor footfalls, 24 reader footfalls and two hand contacts. The single command writes `Guide.mp4`, `Guide-UHD.mp4`, a listener track, the mix and the synchrony checks. Count frames from zero. `plate-0840.png` is the still at 14 seconds.

Both films take a fresh folder each. They require FFmpeg with libx264 and AAC, plus ffprobe. The renderer checks each segment pair before recording its hashes. A restart checks the completed pairs and pose records, replays the simulation from the beginning and compares the last saved image against a fresh rendering. Include `--guide` on every invocation for the guided film. Keep the same source, browser, encoder, size and output directory.

To retain every original image of the guided film, choose a separate empty path for a larger study. Allow at least 22 GB free. That version writes individual PNG files.

```sh
A="$RUN/archive"
flock "$RUN/render.lock" node scripts/light/studies.mjs "$A" walk 3840 2160 60 --png
flock "$RUN/render.lock" node scripts/review/encode-guide.mjs "$A" "$A/Guide.mp4" 1080
flock "$RUN/render.lock" node scripts/sound/sync.mjs "$A/guide.events.json" "$A/guide.wav" "$A/Guide.mp4" "$A/verified.json"
```

This archive capture can resume with `--resume` added to the first command. The encoder checks the frame digests, listener track, contact data and PCM before export. Omit the height for native resolution.

### A choreographed walk by the water

The companion film takes a longer path in free mode. It uses a [timed sequence](../scripts/review/detour.mjs) of ordinary movement and look commands. The encounter shortcuts, tour and interface stay out of this study. The [independent route check](../scripts/review/detour-check.mjs) compares requested and actual movement, verifies full intervals against obstacles, checks both aspect limits and counts contacts and stops.

```sh
node scripts/review/detour-check.mjs
H="$RUN/harbour"
flock "$RUN/render.lock" node scripts/review/render-detour.mjs "$H"
```

The film takes 74 seconds to play. A software render can take hours. The renderer sends each 3840 × 2160 PNG directly to two H.264 encoders. It saves a verified pair of segments every 120 frames, plus poses, contact times, hashes and selected lossless plates. Both sizes of this film come from these segments, with the same 48 kHz stereo mix. The script checks every video presentation timestamp and tests the decoded sound against the source. A completed run leaves `Detour.mp4`, `Detour-UHD.mp4`, their checks and all the inputs for playback.

To resume, use the same source, browser, encoder, folder and dimensions with `--resume`. Only complete segments are reused. The last frame of the verified run must render identically. Try `--width=384 --limit=150 --chunks=1` in a fresh folder for a two-second test, then `--width=384 --limit=150 --resume` to replay, extend and verify the result. Short tests skip the full-length route assertion.

### An uncut interactive visit

For an uncut free visit the input driver reads the last submitted view matrix, holds keys, drags with a mouse and clicks actual targets. It never sets the body, camera or simulation clock. The recorder uses the browser compositor and a tap on the live audio graph. The Python encoder requires the prepared NumPy, FFmpeg and ffprobe. It retains source frame timing and maps the live samples onto that clock. This recording shows the playback rate the software renderer could provide.

```sh
python3 scripts/review/check-recording.py
V="$RUN/visit"
flock "$RUN/render.lock" node scripts/review/manual.mjs "$ROOT/Alejandria.html" "$V" 800 500
flock "$RUN/render.lock" node scripts/review/contact-sources.mjs "$V"
node scripts/review/route.mjs "$ROOT/Alejandria.html" "$V/manual.json" "$V/route.json"
node scripts/review/plan.mjs "$V/manual.json" "$V/plan.svg"
flock "$RUN/render.lock" python3 scripts/review/encode-visit.py "$V" "$V/Visit.mp4"
flock "$RUN/render.lock" node scripts/sound/sync.mjs "$V/live.events.json" "$V/live.wav" "$V/Visit.mp4" "$V/verified.json"
```

The encoder keeps all received images and checks their presentation order against the monotonic timestamps where available. Different PCM blocks can share a time stamp. It accepts a repeated run only if the next fresh time agrees with every sample delivered in sequence. The report lists any corrections.

The optional source audit matches the SHA-256 of each dry 300 ms contact with the same seeded excitation at the recording sample rate. It checks both sequences and reports the person, foot or hand and ordinal. Only the original samples from the recorded master enter the movie. The separate listening study checks whether the walkers sound distinct.

For a repeat visit, append `--second-open` to the `manual.mjs` command. The same browser opens and closes the library once before the recording starts in a fresh tab. The recording includes that second page from navigation through the final look back. Read `previousOpen.marks` and `loadMarks` in `manual.json` to compare both sets of load times. This option only affects the recording. The cold network trials still start fresh.

The [panel check](../scripts/review/panels.mjs) replays a vertical swipe to the catalogue question from the aligned distance trial, followed by a typed question. It uses screen coordinates, real browser input, a small window and touch emulation. It repeats the sequence with WebGL disabled. At 390 × 844 an earlier build scrolled the panel correctly but also changed the value from 5,040 to 4,960 stadia. The updated test checks the displayed result both before and after the question.

The [tap test](../scripts/review/responsiveness.mjs) checks Controls before entry, during the reader’s walk and after she arrives. It taps at the button’s coordinates and logs three times in milliseconds. Pointer and click lag compare each event’s timestamp with its arrival at a capture listener. The time until Playwright reports the new state also includes automation overhead. The separate challenge records each locator action including the time to find a stable target. These are software browser measurements.

The [slow walk](../scripts/review/slow-walk.mjs) replays 250, 350 and 400 ms display intervals. It checks the reader’s actual displacement on every draw, expiry of the hint and forward travel after the wait. It also tests a right-arrow tap 16 ms after a stall from the doorway, the table and a free walk.

The world still advances during short breaks between idle redraws. On a very slow display, after an interval over 83 ms, the next automatic draw leaves up to 40 ms in the hall or 100 ms at the door or an object for the compositor to accept input. Walking, deliberate looking, the guided camera and direct state changes bypass this wait. After entry the extra wait also yields to a contact or 200 ms of unseen activity.

The [stall test](../scripts/review/delayed.mjs) replays a delayed browser frame after a skipped idle draw. The 400 ms allowance includes active time the reader has accumulated since the last visible pose. In the straight section she can advance at most half a metre in that interval. A hidden tab or pause has no catch-up step.

The route audit reads submitted cameras up to the final timestamp. It checks the static floor and intervening chords, excludes inspection cuts, verifies pose restoration and checks for a detour, both physical encounters, four sides of the table and the reverse view. The solver and garment fixtures separately test the moving reader. Browser input here is automated. Human perception, historical interpretation and real hardware require separate judgement.

### The measured reader and the films

During recording, the observer also reads the first pavement shadow projection sent to WebGL. It inverts the sun direction and the caster height to recover the reader’s ground position. The route audit projects those points back onto the authored walk, checks for reversal or excessive progress and separately measures movement while the visitor stands still. The printed plan uses a dashed reference path. The moving plan follows the positions recovered from this visit. Both share the static collision footprints.

The film companion and its caption tracks are separate from the library. Starting from a **copy** of the complete extracted edition, the following replaces the review page and tests the saved timings. It uses the packaged films, caption tracks, chapter files, the recorded manual and render traces, and the corresponding lists of contact samples. Use the released source with those files.

```sh
node scripts/review/playback.mjs "$ROOT"
flock "$RUN/render.lock" node scripts/review/check-playback.mjs "$ROOT" "$RUN/playback"
```

The free visit shows the last submitted standing pose until the next one arrives. An inspection holds the standing position. A browser may composite that image later. Each fixed-step film has a position for every frame. The plan displays the actual poses without interpolating. Its counters follow the sound.
