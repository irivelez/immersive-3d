# A 36 m hall in WebGL

**M1 remains open.** A fresh reviewer thought the sunlit haze at S5 could pass
for footage at a glance. The stepped highlights on the column bases gave the
render away. All six surfaces failed at closer range. Claude's review and
frame times on a phone and laptop are still pending.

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
| 512 samples after automatic refinement, desktop | **5.65** | **5.06** | **4.69** |

The strips above show the automatic tier on Linux Chromium 158 with
SwiftShader, job `astra-140226-17572` at 0706cd3. The full-detail diagnostic
ran at 3b5930e in `astra-134530-7224`. The two runs share the detailed
surface pages. The automatic run also includes lighter previews and local
light measurements at the far grille. See [camera poses, hashes, transfer
plans and full regional results](measurements.json).

The distant floor at S5 went from +17.69 to −2.35 levels of bias. The
right aisle now reads −4.78 at S5 and −0.66 in the bay. Clear distant paving
in the bay reads −0.41. The original floor rectangle also sees furniture.
The [fixed beam rectangle](../../../studio/bake/compare-metrics.mjs)
in the bay went from 4.03 to 2.91 MAE after filtering the direct shaft
energy and refining the bake. The desk rectangle went from 8.35 to 5.31.

The automatic plan needs 24.94 MB of assets before the first draw. A walk
that loads every eligible upgrade transfers 51.19 MB on a coarse pointer
and 82.77 MB on desktop. Those are file sizes in decimal MB, excluding
the viewer. The production viewer adds 0.87 MB uncompressed. The phone
figure is a calculated limit for this export. Device timing and the final
touch capture are outstanding.

## Surface review

The reviewer saw the standalone browser frames next to the
[photographs](references.md) before seeing the error measurements.
These are visual judgements. Close agreement with Cycles can still
leave a surface looking synthetic.

| Surface | Could it pass? | What the reviewer noticed first |
| --- | --- | --- |
| [Marble columns](mid-browser.jpg) | No | Each flute ends in the same sharply bounded dark hollow. |
| [Limestone](courses-browser.jpg) | No | Thin regular joints divide a flat surface with little variation between blocks. |
| [Marble paving](paving-browser.jpg) | No | The bright patch obscures the veins and reflected light. |
| [Basalt bands](paving-browser.jpg) | No | The bands look black with little mineral grain. |
| [Cedar](up-browser.jpg) | No | The coffers repeat a soft pattern with no visible grain direction. |
| [Bronze](grille-browser.jpg) | No | The edges of the diamonds step against uniform white openings. |

The four extra material views compare a separate 512-sample export at
12a29ff (`astra-140121-25957`) against 192-sample Cycles references
(`astra-134306-29363`). They use full detail, the earlier reflection
fallback at the edge of the floor and the earlier column and desk geometry.
Their MAEs are [4.21 for ashlar](courses-comparison.jpg),
[6.93 with the door](ashlar-comparison.jpg), [5.43 for paving](paving-comparison.jpg)
and [11.71 for the grille](grille-comparison.jpg).

## After the browser captures

The assigned worker disappeared. A local test used the same production
bundle and decoder workers with an offscreen OpenGL ES context via ANGLE
and SwiftShader. It ran on the older material pack, whose 26 files still
match the manifest from `astra-140121-25957`. Both passes used full maps,
the same seven 1920 × 1080 poses and the original Cycles JPEGs. A Node
test harness supplied the canvas and resources and read the RGBA8 buffer
directly. These diagnostics are separate from the Chromium evidence above.

| Local offscreen MAE | S5 | Bay 15 | Up | Courses | Door | Paving | Grille |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Before, 1c74893 | 5.567 | 5.114 | 4.684 | 4.212 | 6.933 | 5.505 | 11.709 |
| After, 58fe86d | 5.459 | 5.046 | 4.612 | 4.208 | 6.901 | 5.485 | 9.039 |

The diagonal bars had inward winding. Viewing both sides and integrating
the bright sky across the rough reflection restored a light edge inside
the diamonds. In the lattice rectangle the error fell from 16.87 to
11.06. A wider pixel filter reduced the stair steps on the bases without
a new pass. Some diagonal edges still show visible steps and the reveal still lacks variation.
The source masonry also labels its variation `ax_rand` while the material
library reads `ax_random`. Coordinate that change with the shell team and
regenerate both sides of the comparison.

## What to repeat

The automatic export has zero collapsed faces or UVs. Repairing the focal
column geometry cleared 145 winding warnings. Thirteen papyrus triangles
still oppose their smooth normals. Commit 55f3a4b keeps each reading set on
one page and adjusts the folds. The worker became unavailable before a new
export could verify those changes. Rebuild from the [recipe](reproduction.md)
on an assigned worker and save the complete pack before the next comparison.
Treat job names here as provenance. They do not guarantee retained files.

## Earlier studies

[Raw diffuse](diffuse.jpg) measured 16.89 at the original 20 mm entrance.
The previous 30 m [entrance](comparison.jpg) and
[clerestory](clerestory.jpg) used scalar material proxies and a different
building. Those numbers are not a baseline for the 36 m hall.
