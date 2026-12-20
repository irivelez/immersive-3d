# M0 greybox captures

Five views of the walkable greybox, `apps/web/monumental.html`, at the visitor's eye
height of 1.60 m. They are for one question: standing on the route, does a person
feel small? Neutral grey, flat 1.68 m figures, no textures; the joints on floors
and walls are drawn from the `kit` block of `studio/dimensions.json`.

Regenerate from the repository root after `./scripts/setup`, on a clean checkout, with the
Node version in `.node-version`:

    node scripts/greybox/capture.mjs

The script builds the page in memory, opens it in Playwright's Chromium, jumps to
each station, reads the drawing buffer back and writes the PNGs, `captures.json`
and this file. `--gpu` uses the machine's GPU instead of SwiftShader.

| File | View | Position x, y (m) | Eye z (m) | Yaw, pitch (deg) | Vertical FOV (deg) | Drawing buffer | Viewport (CSS px, DPR) | Browser | Commit | Size |
|---|---|---|---|---|---|---|---|---|---|---|
| [1-quay.png](1-quay.png) | Quay, looking down the route | 0.0, -233.1 | -1.90 | 0.0, 2.1 | 60 | 1920 x 1080 | 1920 x 1080, 1 | Chromium 160.0.8195.19 | 6d0d94b | 70 kB |
| [2-walk.png](2-walk.png) | Colonnaded walk | 1.2, -190.1 | -0.80 | -0.6, 1.8 | 60 | 1920 x 1080 | 1920 x 1080, 1 | Chromium 160.0.8195.19 | 6d0d94b | 75 kB |
| [3-forecourt.png](3-forecourt.png) | Forecourt, facing the porch | -14.0, -66.1 | -0.80 | 12.4, 12.4 | 60 | 1920 x 1080 | 1920 x 1080, 1 | Chromium 160.0.8195.19 | 6d0d94b | 121 kB |
| [4-threshold.png](4-threshold.png) | Threshold, looking into the hall | 0.6, -1.2 | 1.60 | -0.4, 4.6 | 60 | 1920 x 1080 | 1920 x 1080, 1 | Chromium 160.0.8195.19 | 6d0d94b | 143 kB |
| [5-mid-hall.png](5-mid-hall.png) | Mid-hall at eye height | 0.0, 81.0 | 1.60 | 0.0, 5.1 | 60 | 1920 x 1080 | 1920 x 1080, 1 | Chromium 160.0.8195.19 | 6d0d94b | 140 kB |

- Positions and angles are in the studio frame of `studio/README.md`: metres from the
  centre of the hall's threshold, +x to the visitor's right, +y down the nave, z up
  from the hall floor. Yaw 0 looks down the route.
- Browser: Chromium 160.0.8195.19 (Playwright headless shell, SwiftShader software GL).
- WebGL renderer: WebGL 2.0 (OpenGL ES 3.0 Chromium) / ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (LLVM 10.0.0) (0x0000C0DE)), SwiftShader driver).
- Drawing buffer: read back from the WebGL context of each capture, not assumed.
- Rendered 2026-12-20T22:40:05.572Z. Every capture is 8-bit greyscale at full depth, each under 400 kB.

These are software renders. They say nothing about frame rate on real hardware,
which has not been measured.
