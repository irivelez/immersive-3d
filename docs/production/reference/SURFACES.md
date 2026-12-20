# Paving and limestone

The existing seeded functions produce a 576 × 576 floor and a 512 × 512 stone sample. The study moved their rasterization to build time. Each original sRGB map is encoded as WebP at quality 0.80 and bundled as data in the application script. The two maps require no additional HTTP requests. A decoded floor keeps the original DataTexture row order. The lime keeps CanvasTexture orientation. Repeat, offset and mip settings are checked independently. A decode error falls back to the corresponding original generator.

Run `node apps/web/scripts/rebuild-surfaces.cjs` from the checkout root to verify the shipped pair. To regenerate after a source change, add `--write`. Use the prepared Node and Playwright paths. The generator measures the two maps alone. It excludes room geometry, the floor light map, texture upload, GPU work, loading and presentation.

| Five fresh pages per path, one offline Chromium 160 browser | Median elapsed | Range |
| --- | ---: | ---: |
| Original seeded generators | 108.6 ms | 102.2–135.1 ms |
| Bundled maps including asynchronous decode | 11.2 ms | 8.4–13.6 ms |

The generated TypeScript module alone took 49,375 bytes compressed with gzip level 9. At 4 Mbps that would cost about 99 ms in pure transfer, almost all of the measured elapsed difference. A mobile loading claim requires full-app network and movement tests. A decoder-failure check returned to the seeded generator. Comparison with original RGB values yielded 38.16 dB PSNR on the floor and 40.22 dB on the stone. Mean bias was below 0.23 levels per channel in 8-bit sRGB. These measurements quantify loss on the source maps. Inspect the floor and columns in the actual scene for softening and shimmer.
