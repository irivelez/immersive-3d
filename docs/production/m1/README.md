# A 36 m hall in WebGL

**M1 remains open.** At the entrance the sun now reaches the pavement.
At eye height beside the shelves the nearest marble joint reads as a broad
dark band. Bright and dark blotches follow the column bases. These defects
matter for the footage test even when the whole-frame difference is small.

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

## First 36 m measurements

Main through #29 is present at d0a432c. The 384-sample Cycles reference
`astra-122742-25911` used one dressed S5 scene for all three views. Both
level cameras stand at 1.60 m. S5 uses 24 mm, bay 15 uses 23 mm. The overhead
view borrows the 18 mm S6 lens. All views share −0.291002 EV, 8200 K white
balance and the AgX Medium High Contrast look.

| Mean absolute error in RGB levels out of 255 | S5 | Bay 15 | Overhead |
| --- | ---: | ---: | ---: |
| First 128-sample export at full detail | 6.83 | 6.65 | 5.63 |
| Filtered sun and wider reflection, full | 6.43 | 6.08 | 5.24 |
| Same lighting, automatic with touch input, shown above | 6.48 | 6.12 | 5.24 |

The initial bake is `astra-123338-21108` at fe51c62. AXT2 repacking in
`astra-124751-22046` preserved every channel byte. Chromium 158 on Linux
with SwiftShader rendered full detail in `astra-124926-18338` and the touch
variant in `astra-125616-19279`. The initial +17.69 bias on the far floor at
S5 became −3.20 with automatic refinement. The right aisle is now slightly
dark at −5.55. In the bay the clear far paving reads −0.47, and the aisle
−0.60. Use [the fixed rectangles](../../../studio/bake/compare-metrics.mjs)
to repeat these checks. The original mid-hall floor rectangles include
furniture. Use the paving rectangles for stone alone.

The touch version fetched 38.52 MB of assets before refinement and allowed
55.38 MB for a full walk, including detail at the entrance and bay 15. The
desktop plan allowed 89.18 MB. The viewer shell is separate. These runs
prove the software rendering path. Test loading and frame rate on a physical
phone and laptop before accepting either timing target.

## Earlier studies

[Raw diffuse](diffuse.jpg) measured 16.89 at the original 20 mm entrance.
The previous 30 m [entrance](comparison.jpg) and
[clerestory](clerestory.jpg) used scalar material proxies and a different
building. Those numbers are not a baseline for the 36 m hall.
