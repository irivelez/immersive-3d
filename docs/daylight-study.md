# Daylight in the Meridian Hall

This local study builds on `3aeabcb`. Enter behind the reader or go directly to the table. Sound starts off. Press G on the walk or use **Controls → Reflected daylight** to isolate reflected light. The side of the first limestone column warms, while the sea keeps its colour. The [Afterlight engineering account](https://developers.openai.com/blog/building-afterlight-with-astra) inspired the experiment. This implementation and its artwork are original.

## The visit

- Follow the reader to the courtyard. A 3.4 m doorway opens into a hall 10 m wide with an 8 m ceiling. Eye height is 1.60 m. The walk covers 21 m at 1.25 m/s. All dimensions are design decisions. [Strabo 17.1.8](https://www.perseus.tufts.edu/hopper/text?doc=Strab.+17.1.8) describes the Mouseion, with a walk, exedra and common dining. The library plan and scale are unknown.
- At the shelf or table choose **Explore the lost catalogue**. You can also enter from Controls. Lift the tag and unroll to 375. [Athenaeus 6.43](https://www.attalus.org/old/athenaeus6b.html#244) cites a list by Callimachus. The opening and reported length survive in this later witness. Each line is represented by a mark. Our English is a modern rendering. The room, tags and selection gesture are imagined.
- Return and measure the model shadow. A 250 mm needle with a 7.2° angle from vertical yields 31.582… mm. The room has a different light direction. Compare 5,000 × 50 = 250,000 stadia in the account of Cleomedes with 252,000 in Strabo. A trial length of 5,040 makes the two agree mathematically. That is a sensitivity test. It cannot recover the lost measurement. The signed angular difference on the base circle is 2.88°. Keep the illustrated route usable with WebGL disabled.
- The catalogue and trial survive leaving the station during the visit. Reload begins a fresh visit. Local authored answers use no remote inference. Do not send visitor text or add personal source media.

## Working on light

Use the pinned Node and the existing Playwright Chromium. Run from the root. The Vite site and offline path use the same app.

1. See [indirect lighting](../scripts/light/bounce/README.md) for the offline C++ sampler, proxy limitations and reconstruction. Run `node scripts/light/bounce/verify.mjs` to verify the packed volume. Match the proxy to any edits to openings, pigment or solar direction.
2. After a change to static occlusion run `node scripts/light/sun.mjs` to rebuild the compressed visibility atlas. Run `node apps/web/scripts/rebuild-surfaces.cjs` to check the two bundled maps. Add `--write` only after intentionally changing their generators.
3. Run `node scripts/light/studies.mjs /absolute/scratch/plates` for fixed views. The two WebP images are the matched entry images in `apps/web/public`. Refresh them after visual changes. Pass `walk` as the final argument to render an authored 448-frame sequence with a stereo PCM mix at 48 kHz. This scripted path pauses and turns to the shelf. It bypasses interaction and cannot measure frame rate.
4. Run `npm run check` and `npm run offline --workspace @immersive-3d/web`. Test both outputs. The browser needs no GPU service or credentials.

## Results and limits

The six development tests passed here. The external review package records the complete offline walk, independent route, adverse network and recovery tests and fixed views. On three cold Chromium/SwiftShader runs per profile, median navigation to readback of a moving frame fell from 5.07 to 4.17 seconds on the desktop profile and 5.45 to 4.50 seconds on the phone profile. Encoded body bytes increased from 213 kB to 413 and 394 kB. These figures describe local simulation. The renderer still adjusts resolution during travel. A single large JS chunk, fine geometry on the reader, simplified distant figures and non-directional indirect light remain risks.

Use real phone and integrated laptop tests for input delay, sustained pace, energy use and display resolution. The current result is an art and engineering study. Historical, accessibility and release reviews remain open. No deployment is configured for the study.
