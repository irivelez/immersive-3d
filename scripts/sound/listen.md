# Alejandría · Sound in the Meridian Hall

Open [the listening room](index.html) with the audio and blind folders beside it. The controls play local WAV files. To take the six-clip test without examples first, start with [clip 1](blind/1.wav) and continue in numerical order through [clip 6](blind/6.wav). Write down which person you think you hear before reading the [answer key](blind/answers.txt).

## What to listen for

- **Before and after.** Both follow the same 448 poses at 20 frames per second. The visitor stops at 11 seconds and resumes walking at 15.5. The archived mix has its last sandal at 13.15 and the next visitor impact at 16.00. The new rendering places the last sandal at 13.14, the two paper contacts at 13.93 and 15.25 and the next visitor step at %%RETURN%%. The original camera waits 0.45 seconds before the reader moves.
- **Together.** A lower heel and a second, flatter sole sound belong to the visitor. The reader’s sandal flexes, then brushes the stone. Both land at 1.35 seconds, sample 64,800. We varied the simulated visitor’s walking speed to make that happen. The two envelopes play in full. The separate solos and their sum have no ambient sound. In the hall plays the original scene levels with the room audible.
- **The shelf pause.** This is a separate 24-second guided study from the new simulation. Her final plant is at 12.69 seconds. The soft paper sounds at 13.48 and 14.80 come from her fingers touching two labels. The visitor resumes at %%START%%. The visitor, reader and room tracks preserve their relative gain.
- **Movement.** In the doorway, turn through 180 degrees and back without walking. At the wall, the visitor backs up, steps sideways, pushes into the wall and looks around after the reader has finished. In Make way the visitor takes the table shortcut and physically blocks the reader. She waits from %%WAIT%% to %%RELEASE%% seconds. The same final left heel lands at %%PLANT%% seconds. Interruptions covers a global pause, manual takeover, inspection and return, a cut to bronze, a rejoin and a mute while the reader advances.

The sounds are original procedural interpretations. One listener follows the visible camera. The sea is spread along the open side of the hall. The columns shade the high frequencies. Writing sounds come from the occupied desks. Two short paths model reflections from the stack wall and overhead surfaces. A generated stereo response approximates a diffuse stone return. These are design choices for an imagined hall. No ancient acoustic data or field recordings were used.

## How we checked

The comparison starts with the archived synthetic AAC recording, decoded once, trimmed to 22.4 seconds and converted to 48 kHz PCM. The new recording uses the same path with the current contact logic. The old compression remains audible in principle. The before and after pair and the two solo tracks use a constant gain per file. FFmpeg measured integrated loudness at −29 LUFS for stereo and −32 LUFS for mono. Mono averages left and right before the gain adjustment. The blind clips are 1.7 seconds each and matched to −32 LUFS. All listening files are 16-bit WAV.

The fixed-clock tests drive the browser’s sound renderer in Chromium OfflineAudioContext at 48 kHz. The visitor accumulates resolved ground travel. The reader crosses animation keys, including the actual world positions of the striking heels. Each walker and the room have independent seeded excitation. To isolate a walker we replayed its contacts and subtracted the same ambient field before PCM conversion. The evidence reports the residual when the parts are recombined. Minor floating-point differences can occur in the browser’s convolution and summing.

| Instrumented check | Result |
| --- | --- |
| Loudest of seven unadjusted stereo scene renders, before PCM conversion | %%PEAK%% dBFS sample peak. No limiter or clipping stage |
| Largest delay from contact to the end of its 60 Hz simulation frame | %%MAXFRAME%% ms |
| Median mono energy centroid over the first 240 ms of each overlapping-scene step | Visitor %%SPECTRUM_A%% Hz, reader %%SPECTRUM_B%% Hz |
| Median energy from 80–240 ms relative to the first 80 ms, in mono | Visitor %%DECAY_A%% dB, reader %%DECAY_B%% dB |
| Median energy from 110–240 ms relative to the first 80 ms, after the visitor’s sole has settled | Visitor %%TAIL_A%% dB, reader %%TAIL_B%% dB |
| Doorway reader, median mono level in the first and last four footfall windows | %%NEAR%% and %%FAR%% dBFS RMS |
| Global pause and muted interval, measured after the fades | All output samples zero from 2.13 to 2.999 s and 12.23 to 13.599 s |
| A separate live AudioContext probe in headless Chromium | The first contact source was submitted %%LIVE%% ms after frame handoff. The analyser reached zero during pause, mute and simulated tab hiding |

The 80 ms comparison includes the latter part of the visitor’s sole compression. Its onset varies from 58 to 74 ms after the heel. The second window starts at 110 ms to isolate the longer trailing sound. The gait log marks the final left heel by its animated footprint. In [the obstruction log](evidence/blocked.events.json), that marker stays on the same point in space even though the visitor delays the reader.

The live check observes the audio call and analyser output, with a programmatic suspension and recovery. Browser output latency is a device estimate and may be unavailable. The check cannot measure an acoustic arrival at real speakers, a hardware change or physical display synchrony. The frequency and envelope measurements describe differences in the signal. They do not establish how reliably a person can identify a walker. The clips are available for independent listening.

## Evidence

- [Summary and timing](evidence/summary.json) includes the test seed, browser version, foreground AudioContext probe, orientation, levels, wall hold and silence.
- [Contact log](evidence/guide.events.json) records the owner, reason, time in seconds, foot or hand, XZ in metres, listener, audio sample and enclosing simulation frame. The companion [poses](evidence/guide.frames.json) include the visitor’s resolved travel and the reader clock. Every scenario has both files.
- [Signal measurements](evidence/separation.json) include individual impact windows and the stem recombination error. [Loudness](evidence/levels.json) lists constant gains and true peaks. [Original study](evidence/baseline.json) identifies the legacy inputs and scheduler. [Trial details](evidence/trials.json) contain answers.

The source tools are in scripts/sound. From the prepared project root, with the Build environment active, run the following commands one at a time. Choose a new output folder. Rendering uses the installed browser and FFmpeg.

~~~sh
node scripts/sound/study.mjs /path/to/Build /path/to/new/Sound
node scripts/sound/render.mjs frames.json score.wav 24
~~~

The second command renders a specific simulation recording. The last argument is the duration in seconds. In the JSON array, frame times and contact times share the recording origin. The optional cue is rub, dial or chime. A paused flag gates playback until it is cleared. The renderer writes the event report beside the WAV.
