# Challenge the production files

Run from the prepared checkout with the pinned Node and Playwright paths set. Set ROOT to the packaged directory containing Web/ and Alejandria.html. Set RUN to a scratch directory outside that package.

```sh
flock "$RUN/render.lock" node scripts/challenge/run.mjs \
  --web "$ROOT/Web" --offline "$ROOT/Alejandria.html" > "$RUN/challenge.json"
```

A nonzero exit indicates a failed case or a mismatched package. Progress goes to stderr. The JSON on stdout includes file hashes, requests, measurements and any failed assertions. When testing a fresh Vite build, both paths may refer to the same dist directory. A separate Web directory must include OFL.txt and Three-LICENSE.txt.

Use `--list` for case names. To share a busy render queue, append one of these selections per invocation and give each report a separate filename.

```sh
--only no-script,offline-no-script,retry,slow-reading,short-roll,witnesses,cancel,nested,touch,offline-keyboard,sound,modal,offline-modal
--only queue-go,queue-tour,queue-direct,pinch,pinch-dial
--only loss-compare,offline-loss-roll
--only loss-tour,lifecycle,tour-focus
```

Run `node --test scripts/challenge/pair.test.mjs` to test the script comparison. The Web build schedules two animation frames before 3D startup so the separate image can paint. The single file embeds that image and schedules one. With the pinned build tools the checker can reconstruct the full inline module from the Web module by changing only the startup wrapper. It compares every byte of that result and checks the plain entrance script separately. If the compiler changes its output, inspect both entries before updating the comparison.

The harness reads existing production files without building or importing the app. It compares the script, CSS, font, entrance images and notices across the two editions and rechecks hashes after the run. Chromium opens a file URL or a nested loopback URL intercepted by Playwright. Networking is disabled. The runner checks citation markup without following the links.

- Loading cases block, hold or release the module, exercise intent replacement and cancellation, and test the readable fallback. The direct case also blocks the cover and rejects the two embedded surface decodes.
- Station visits exercise both orders, precision controls, typed questions, gesture release, keyboard focus, nested inspections, reentry, reload and Start over. Rotation uses viewport resizing. The two pinch cases use trusted simultaneous touches on the scene and the illustrated instrument. The additional 2× scale test uses Chromium page-scale emulation. The keyboard case uses a 640 × 400 CSS viewport at DPR 2.
- Unavailable graphics are simulated by returning null from WebGL 2 context requests. Loss tests use WEBGL_lose_context on a working canvas. Comparison and roll cases also sample a row of the restored drawing buffer.
- The lifecycle case uses a separate Chromium debugging target with networking disabled. It holds W through a trusted blur and then a trusted hidden, frozen and resumed interval. It observes the view matrix and WebGL clears outside the app. The tour-focus case checks the same type of visible blur during a guided approach, the stationary interval and an explicit Continue.
- Sound checks inject one rejected resume, then sample the live output using an AnalyserNode. RMS values describe short windows at the browser's sample rate. This does not measure loudspeaker output or assess identity by ear.

These tests cover a controlled Chromium environment. Separate testing is needed for physical devices, screen readers, subjective listening and independent first-time navigation.
