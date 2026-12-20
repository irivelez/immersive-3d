# What became faster, and what still stalls?

**Decision.** Keep the new entrance and staged dial for the next test. Both simulated profiles show a faster median first moving frame. Startup still has long tasks, and the download has grown. Treat this as an encouraging local result.

## Timing from navigation

| Median of three launches per cell | Desktop 3aeabcb | Desktop 96a4ed1 | Phone 3aeabcb | Phone 96a4ed1 |
| --- | ---: | ---: | ---: | ---: |
| Response body bytes by readback | 212,902 | 412,823 | 212,902 | 393,891 |
| Matched WebP, Element Timing | — | 216 ms | — | 540 ms |
| First draw submitted, app signal | 1,679 ms | 1,083 ms | 2,424 ms | 1,919 ms |
| First changed progress, before readback | 4,581 ms | 3,407 ms | 4,820 ms | 3,999 ms |
| Moving frame sampled | 5,070 ms | 4,172 ms | 5,446 ms | 4,497 ms |
| From synthetic action to that sample | 3,042 ms | 3,023 ms | 2,974 ms | 2,618 ms |

Desktop moving-frame time fell by 17.7% and phone by 17.4%. At the desktop the median delay after the synthetic action was almost unchanged. A quick first picture can conceal several seconds of setup. Each row uses its own median. Do not subtract medians to derive individual trial delays.

Chromium 160 ran on SwiftShader. Every visit used a fresh process, a nested path on loopback, disabled cache, no service worker and level 9 gzip for code, HTML and CSS. Desktop used 1,152 × 720 CSS pixels at DPR 1 with 20 Mbps and 30 ms latency. Touch emulation used 390 × 844 at DPR 2 with 4 Mbps and 100 ms. At the sample, the drawing buffers were 1,152 × 720 and 780 × 1,688 for both versions. Network simulation excludes radio, CDN, connection setup over the public internet and physical mobile CPU effects. Twelve launches provide limited evidence. Repeat with randomized order and report distributions on hardware.

The observer catches the old loading panel hiding or the new interactive mark. It immediately calls the forward button, waits for nonzero progress and reads one full row of the WebGL drawing buffer. This forces completion and checks colour variation. It excludes real input queueing and compositor presentation. The measured bytes exclude headers. The offline HTML embeds both images and is a different distribution. Read [raw baseline](../baseline/before.json), [candidate](../baseline/after.json) and [per-trial summary](../baseline/summary.txt).

## Where the bytes went

The desktop run received 4,625 B HTML, 299,311 B JS, 4,899 B CSS, a 78,232 B WebP and a 25,756 B font. The portrait still was 59,300 B. Both remain below the proposed 650 kB startup ceiling. The app still has one 875,183 B raw JavaScript chunk, above Vite’s 500 kB warning level. The earlier bundle was 673,121 B. The reference audit uses Python gzip to compare scripts consistently. In that same encoder the current JS is 300,460 B, versus 179,841 B previously. Node’s gzip in the test server yields slightly different byte counts.

- The [surface study](SURFACES.md) measured 108.6 → 11.2 ms for preparation alone. The 49,375 B compressed module can consume that advantage on a narrow link.
- Indirect lighting adds a 20,221 B gzip module and 61,440 B of texture pixels. The sun data decodes to 696,320 single-channel pixels. These are separate from the total GPU texture, geometry and driver footprint.
- [Opening counters](../baseline/renders-wide.json) show 101 draws, 29 programs and 223,024 triangles in the isolated stage. Stage counters exclude browser composition. Close views build more assets, and the first direct jump can cause a burst of CPU and upload work.
- In the [uncut trace](../baseline/walk.json), progress moved from the first observed zero at 6.73 s to 100% at 31.44 s. The interval includes a screenshot and time before the first step. Nominal uninterrupted travel is 16.8 s. The 768 px buffer fell to 445 px along the route. The 25 fps recording container does not establish the application frame rate.
- The matched lit and unlit column images show a mean shift from (62.93, 67.17, 70.92) to (97.81, 84.39, 79.95) while the sampled sea held (152.05, 189.88, 217.32). At 4.6 m, two poses separated by ten micrometres produced a mean absolute 8-bit channel change of 0.088 looking ahead and 0.00059 looking back. 864 of 256,000 pixels moved by over eight levels on at least one channel forward, one in reverse. That checks one boundary. A complete survey of light leaks and popping remains open.

## Release tests

Use an integrated-graphics laptop, an iPhone running Safari and an Android phone running Chrome. Measure 10 cold and 10 warm visits per route first, including direct table during module fetch. Capture first paint, first controlled motion, actual displayed response, frame-time distribution, drawing-buffer scale, peak memory, thermal throttling and ten minutes of repeated returns. Review contrast with the HUD visible and captions or sound off. Proposed goals are a moving frame by 2.5 s laptop and 3.5 s phone at the 75th percentile, 60 and 30 fps respectively through the walk, and no visible hitch at the dial. The software runs do not clear these targets. A server GPU cannot certify them.

First try deferring optional scene work and testing asynchronous shader compilation where supported. Separate upload, CPU build and shader stalls in a trace. Compare on identical hardware with fixed pixel dimensions as well as adaptive mode. Preserve the matched still, immediate controls, early skip, failure reading and offline edition. Avoid making a client fetch the report, video or archive to start a visit.
