# A 36 m hall in WebGL

**M1 remains open.** The 512-sample bake resolves shafts across the nave,
the surfaces of the first two marble drums, and the oak furniture and
papyrus at the near reading tables. Shelf depth, thin shadow edges and
reflections in the far grille still need a close review.

[Open the six real references](references.md) · [Reproduce the captures](reproduction.md) · [How the light reaches the browser](transport.md)

## Matched cameras

Each strip shows Cycles, the production WebGL canvas and absolute difference
at 3× gain. Select a view to see the browser frame by itself. These previews
are JPEGs. Measurements compare the decoded studio review JPEG with the
lossless browser screenshot at 1920 × 1080. All 6,220,800 RGB channel values
count equally, without rescaling, cropping, alignment or exposure correction.
Positive bias means the browser is brighter.

### [S5 entrance](s5-browser.jpg)

![S5 entrance, Cycles then browser then difference](s5-comparison.jpg)

### [Bay 15](mid-browser.jpg)

![Bay 15, Cycles then browser then difference](mid-comparison.jpg)

### [Clerestory](up-browser.jpg)

![Clerestory, Cycles then browser then difference](up-comparison.jpg)

## The 36 m hall

Main through #29 is present at d0a432c. The 384-sample Cycles reference
`astra-122742-25911` used one dressed S5 scene for all three views. Both
level cameras stand at 1.60 m. S5 uses 24 mm, bay 15 uses 23 mm. The overhead
view borrows the 18 mm S6 lens. All views share −0.291002 EV, 8200 K white
balance and the AgX Medium High Contrast look.

| Mean absolute error in RGB levels out of 255 | S5 | Bay 15 | Overhead |
| --- | ---: | ---: | ---: |
| First 128-sample export at full detail | 6.83 | 6.65 | 5.63 |
| Filtered sun and wider reflection, full | 6.43 | 6.08 | 5.24 |
| 512 samples with the reading sets, full | 5.56 | 5.06 | 4.68 |

The full-detail frames above are from `astra-134530-7224` at 3b5930e.
The S5 far-floor bias fell from +17.69 to −2.20. The right aisle now
reads −4.38 at S5 and −0.66 in the bay. The clear far paving in the
bay reads −0.43. Use [the fixed rectangles](../../../studio/bake/compare-metrics.mjs)
to repeat these checks. The original mid-hall floor rectangles include
furniture. Use the paving rectangles for stone alone.

Four material checks from `astra-134859-31945` use the previous 512-sample
geometry and the latest sky integration over the entrance. These use
192-sample Cycles references at eye height. Inspect [ashlar](courses-comparison.jpg),
[the door](ashlar-comparison.jpg), [paving](paving-comparison.jpg)
and [the bronze lattice](grille-comparison.jpg). Chromium 158 on Linux
used SwiftShader. Hardware timings remain open.

## Earlier studies

[Raw diffuse](diffuse.jpg) measured 16.89 at the original 20 mm entrance.
The previous 30 m [entrance](comparison.jpg) and
[clerestory](clerestory.jpg) used scalar material proxies and a different
building. Those numbers are not a baseline for the 36 m hall.
