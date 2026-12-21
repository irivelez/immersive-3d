# Look bible v1: two fresh reviews

21 December 2026. The eight frames in [m0/frames](../m0/frames/README.md) were judged independently by a fresh Neon (gemini-4-neon-high through the Gemini CLI on the owner's Mac) and a fresh Astra (gpt-6.3-astra, read-only, through [scripts/ask-astra](../../../scripts/ask-astra)) at main 9fa0e07. Neither saw the other's answer.

| Shot | Neon | Astra |
| --- | --- | --- |
| S1 Arrival by sea | FAIL | FAIL |
| S2 Forecourt | FAIL | CLOSE |
| S3 Walk | FAIL | CLOSE |
| S4 Threshold | CLOSE | CLOSE |
| S5 Reveal | CLOSE | CLOSE |
| S6 Looking up | CLOSE | PASS |
| S7 Stacks | FAIL | FAIL |
| S8 Reading floor | FAIL | FAIL |

Both put the same problems first: milky interior haze and clipped sun pools, black blotching in S7 and S8 (render or material contamination, not yet diagnosed), surfaces without wear (razor edges, tiled stone, firewood-like rolls), the harbour's water and skyline, and S5 and S8 compositions that hide the height or the floor. Every fix went to the team that owns it on 21 December (see [HANDOFF.md](../HANDOFF.md)).

## The question

```
You are a fresh, independent reviewer for a small studio building a photographic, cinematic reconstruction of the Library of Alexandria, about 240 BCE, in Blender Cycles (later carried into a web browser). Our great hall is an interpretation at cathedral scale: 162 m long, 36 m to a coffered cedar ceiling, Ionic marble columns 19.7 m tall, aisles with roll cupboards and two levels of galleries, morning sun at 62 degrees through a clerestory, light haze. The goal: a visitor feels physically small, as on entering Milan Cathedral, and every frame could pass as footage of a real place in daylight.

The attached frames are the current look bible at review quality (1920 x 1080, denoised; S1 is from a branch still in progress). There are no people in the hall frames yet: a figures team is finishing them; judge everything else.

S1 arrival by sea at sunrise, the Pharos to starboard. S2 the forecourt and the porch of the Mouseion. S3 the colonnaded walk. S4 the threshold, the great door from inside the porch. S5 the reveal, just inside the door. S6 looking up at the clerestory and ceiling. S7 the stacks in an aisle. S8 the reading floor from a gallery.

Judge each frame in this order: (1) Scale: does it make a viewer feel small? (2) Photographic credibility: could it be footage? Name every CG tell you can see and where it is in the frame. (3) Cinema: composition, lens, light.

For each frame: a verdict for "could this be footage" (PASS, CLOSE or FAIL), the three most damaging problems in order, and a concrete fix for each, with numbers where you can (albedo, roughness, exposure in stops, haze per metre, camera position or focal length in mm, colour temperature). Then the five changes across the whole set that would most raise its credibility, in order. Be blunt and specific. Under 1,000 words.
```

## Neon

### [S1_sea_arrival.jpg](../m0/frames/S1_sea_arrival.jpg) — **FAIL**
**Scale:** Pharos reads miniature—oversized chunky waves and blocky foreground rigging collapse distance. **CG tells:** Procedural bumpy plastic sea with zero capillary ripples or surf (lower half); smooth faceted deadeyes, clay-like coiled rope, razor-edged rail (right); clean CAD Pharos, grey placeholder cubes along the shoreline/far right, featureless gradient sky. **Cinema:** 50/50 horizon split and infinite focus flatten depth despite nice warm sunrise colour (~3200K).
1. **Plastic sea:** Replace noise bump with JONSWAP wave spectrum + 0.05–0.3 m capillary normal map (IOR 1.333, roughness 0.02–0.06) and breakwater foam.
2. **Toy rigging/rail:** Bevel gunwale 3–8 mm, add braided rope geo (albedo 0.28, roughness 0.85), focus on Pharos at 50 mm f/4 for foreground bokeh.
3. **CAD coast & 50/50 framing:** Weather Pharos limestone (albedo 0.45–0.65), replace far-right box buildings, drop horizon to 35% height, add coastal haze (0.0006 /m).

### [S2_forecourt.jpg](../m0/frames/S2_forecourt.jpg) — **FAIL**
**Scale:** Reads like a 1:10 pavilion model—excess sky, large flagstones, and oversized right-side palm shrink the porch. **CG tells:** Sterile gradient sky; tiled ashlar back wall; speckled laminate-like red flanking plinths; blank smooth pediment with knife-edge mouldings; unfinished grey wall behind right stoa; stiff dark palms; clean untextured altar/cauldron (bottom right). **Cinema:** Static arch-viz elevation; crisp midday light kills atmosphere.
1. **Miniature scale:** Drop camera to 1.2 m, move closer on 24–28 mm tilted slightly up (≤10% sky headroom), shrink pavers 30% and palm scale.
2. **Sterile stone & blank walls:** Bevel edges 2–5 mm, vary marble albedo 0.55–0.70 / roughness 0.35–0.65 with world-space grime, finish the grey right wall.
3. **Clinical sky/light:** Add thin coastal cirrus + 0.0005 /m haze (sun 5500K), pull exposure −0.4 stops for highlight rolloff.

### [S3_walk.jpg](../m0/frames/S3_walk.jpg) — **FAIL**
**Scale:** Columns feel tall, but gigantic pavers with deep black trenches make the walkway feel 2.5 m wide. **CG tells:** Extruded floating floor slabs with razor 90° edges (lower center); cloned column drum seams with clinical speculars and weak warm floor bounce; pasted-in bright checkerboard window at the vanishing point with zero depth haze. **Cinema:** Strong Kubrickian axis, but knee-high camera (~0.8 m) exaggerates fake floor joints.
1. **Floating pavers:** Raise camera to 1.6 m, close joints to 6–12 mm filled with sandy mortar (albedo 0.40, roughness 0.90), chamfer arrises 3–5 mm.
2. **Cloned columns & cold shadow:** Randomize drum UVs/albedo (±6%) and enable 4+ diffuse bounces off warm stone (albedo 0.42) to lift left shafts.
3. **Sticker end-window:** Add 0.0008 /m exterior / 0.0015 /m interior haze and darken the distant porch −1 stop so depth recedes naturally.

### [S4_threshold.jpg](../m0/frames/S4_threshold.jpg) — **CLOSE**
**Scale:** Works—massive foreground column bases and the tiny distant window sell cathedral scale, weakened slightly by small brick-like wall tiles. **CG tells:** Flat, repeating procedural ashlar wall (left/right); spotless resin-like doorway trim and sharp plinth corners; missing recessed door leaves; flat dynamic range where the far window never clips/blooms. **Cinema:** Strong monumental framing; slightly wider 28 mm lens would heighten the lintel.
1. **Flat tiled wall:** Replace bump with displaced Hellenistic courses (~1.2×0.6 m, 4 mm joints) and world-space weathering (roughness 0.55–0.85).
2. **Resin trim & empty jambs:** Add 2–4 mm bevels, darken foot-traffic wear along bottom 1.5 m (albedo −15%), and model open cedar/bronze door leaves.
3. **Flat contrast:** Expose for the porch so the far window clips +3 stops with subtle halation; add cool 7000K sky fill on foreground plinths.

### [S5_reveal.jpg](../m0/frames/S5_reveal.jpg) — **CLOSE**
**Scale:** Strongest awe shot—19.7 m columns and tiny distant tables deliver true Milan Cathedral scale. **CG tells:** Milky uniform fog turns the dark cedar ceiling pale beige (upper half); floor sun patches clip pure white with zero warm bounce onto right shafts; flat dead-white end window; identical pristine columns; denoiser-smeared dark aisles (far left/right). **Cinema:** Iconic 24–28 mm hero framing and dramatic diagonal light; contrast is choked by haze.
1. **Milky fog & pale cedar:** Cut haze 60% to 0.0012–0.0015 /m (anisotropy g=0.72) and drop cedar ceiling albedo to 0.08–0.14 (roughness 0.50–0.65).
2. **Clipped sun pools:** Drop exposure −0.5 stops with AgX/filmic rolloff; vary floor roughness (0.20 worn path, 0.50 edges) to bounce warm 4800K uplight onto right shafts.
3. **Uniform shafts & flat window:** Add ±6% column weathering and lower-shaft grime, optical bloom on the end window, and subtle aisle bounce.

### [S6_looking_up.jpg](../m0/frames/S6_looking_up.jpg) — **CLOSE**
**Scale:** Soaring 36 m height reads well against shadowed two-tier stacks below. **CG tells:** Clerestory beams merge into an opaque white fog sheet (center); coffered ceiling looks like uniform tan cardboard with razor edges and zero plank grain; identical crisp capitals; denoiser mush in lower-left stacks. **Cinema:** Bold dynamic angle, though top-left clips hard and roll is ~10–15° too aggressive.
1. **Opaque fog sheet:** Lower haze to 0.0012 /m (g=0.75) with 10 m 3D density noise so individual window shafts separate cleanly.
2. **Cardboard coffers:** Drop cedar albedo to 0.08–0.15, add plank seams/grain variation, 3–5 mm bevels, and 25% recess AO darkening.
3. **Clipped corner & shadow mush:** Pull exposure −0.5 stops, ease Dutch roll 10–15°, and raise indirect samples to preserve lower-left gallery detail.

### [S7_stacks.jpg](../m0/frames/S7_stacks.jpg) — **FAIL**
**Scale:** Tall stacks and columns convey scale, but chunky uniform scrolls and weak table shadows feel tabletop-miniature. **CG tells:** Firewood-like identical scrolls creating visual static (right); dark denoiser blotch under front-right table and smeared muddy gallery soffit; camo-blotchy marble corbels and kitchen-counter pink granite dado; flat unmotivated lighting + pea-soup fog swallowing back stairs. **Cinema:** Good storytelling composition (~35 mm), ruined by flat shadowless ambient soup.
1. **Flat light & pea-soup fog:** Cut haze to 0.0012 /m, drop ambient fill 1.0–1.5 stops, motivate contrast from directional clerestory pools + 2300K oil lamps for crisp contact shadows.
2. **Firewood scrolls & camo stone:** Vary scroll diameters (3–7 cm), mute aged papyrus (albedo 0.30–0.48, roughness 0.85), add hanging red/ochre tags (*sillyboi*); refine fine-grain porphyry dado and veined corbels (roughness 0.30–0.45).
3. **Denoiser artifacts:** Remove floor smudge under table, build real timber gallery soffit joists, and raise indirect bounce samples.

### [S8_reading_floor.jpg](../m0/frames/S8_reading_floor.jpg) — **FAIL**
**Scale:** Excellent dizzying 15 m vertigo over tiny tables. **CG tells:** Opposite sunlit columns and floor patches blow out to nuclear chalky white; black charcoal-like balustrade with chunky procedural bump pits (left); coarse streaky concrete-looking texture on foreground shafts; milky haze washes out floor inlay contrast. **Cinema:** Vertigo works, but two central foreground columns create ugly vertical prison bars.
1. **Nuclear highlights & haze:** Pull exposure −1.0 to −1.3 stops, cut haze 60% (0.0012 /m), cap marble albedo ≤0.65 so sunlit flutes retain modeling.
2. **Burnt rail & streaky shafts:** Raise balustrade cedar albedo to 0.08–0.12 (remove pit bump, add worn top sheen roughness 0.35); replace coarse foreground column noise with fine marble veining + 2 mm flute bevels.
3. **Prison-bar framing:** Shift camera 1.5–2 m laterally to the rail (24–28 mm) so columns frame the edges instead of bisecting the floor.

---

### Five Highest-Impact Changes Across the Set
1. **Cut interior haze 55–65% (to 0.001–0.0015 /m, g=0.72–0.75):** Kills the milky veil washing out S5–S8 while keeping dramatic directional sunbeams.
2. **Calibrate PBR albedos & exposure (−0.5 to −1.3 stops indoors):** Cap marble albedo at 0.52–0.65, darken cedar ceilings/rails to 0.08–0.15, and use filmic/AgX rolloff + subtle window bloom to end chalky clipping (S5, S6, S8).
3. **Kill procedural tiling, razor edges, and denoiser smears:** Add 2–5 mm bevels on stone/wood, world-space weathering masks on walls/columns (S2–S7), and higher indirect samples to eliminate blotches in S6/S7.
4. **Add real-world surface micro-detail:** Mortar-filled 8 mm paver joints and worn specular paths (roughness 0.20–0.45) in S3–S5/S8; varied tagged papyrus rolls in S7; multi-band ocean spectrum + foam in S1.
5. **Fix exterior atmosphere & camera discipline:** Replace sterile gradient skies (S1–S3) with humid Mediterranean sky/cirrus, lower S1/S2 horizons for monumentality, raise S3 to eye level (1.6 m), and clear S8's center-blocking columns.

## Astra

**One PASS, four CLOSE, three FAIL.** S6 sells the cathedral. S5 sells the length but undersells the height. S7 and S8 expose the rendering.

I verified the clean tracked checkout at [9fa0e07c75bc829d3c5f3ab62bf162e7ddf00b5e](https://github.com/irivelez/immersive-3d/tree/9fa0e07c75bc829d3c5f3ab62bf162e7ddf00b5e) and inspected all eight supplied JPEGs. S1 is 1600×900, the others 1920×1080. The JPEGs are untracked. S1’s committed harbour is a blockout (`studio/alexandria/spaces/harbour.py:3`). S3 shows a hall grille although its default configuration omits the hall (`studio/shots/shots.json:22`). Exact render provenance is therefore uncertain.

## S1 · Sea arrival — FAIL

Scale feels distant. The sunrise composition is lovely, but the harbour looks miniature.

1. **Water dominates the illusion failure.** Foreground waves resemble thick, stationary-looking ridges of molten metal. Reduce short-wave displacement 50%, introduce crossing wave frequencies and finer capillary normals. Test water roughness 0.06–0.12.
2. **The skyline is a blockout.** Flat buildings, rectangular sails, barren shoreline and evenly punctured lighthouse. Model quay edges, rigging, sail curvature and overlapping architecture.
3. **The Pharos occupies only 28% of frame height.** Approach until it occupies 40–45%. Preserve the sun reflection and right-hand rigging, but give the ropes visible twist and weathering.

## S2 · Forecourt — CLOSE

Imposing, although the building reads smaller than its dimensions. Convincing daylight. Weak entrance composition.

1. **A column bisects the doorway.** Move the camera from x = −14 m toward −5 m. Preserve the oblique view while clearing the entrance.
2. **The pediment and capitals look factory-produced.** Blank triangular face, identical ornaments, immaculate mouldings and conspicuously protruding rear roof. Resolve the roof silhouette and introduce subtle joint discoloration and chipped edges.
3. **The courtyard feels freshly installed.** Red plinths, steps and paving have little localized wear. Add traffic polishing, dirt along risers and roughness variation of ±0.08.

## S3 · Walk — CLOSE

Excellent depth and shadow rhythm. The colonnade feels long, less convincingly tall.

1. **Foreground paving looks mechanically chamfered.** Reduce the specified 30 mm bevel to 6–12 mm (`spaces/approach.py:626–627`). Vary edge damage independently.
2. **The left columns merge into a continuous beige wall.** Move 0.6–0.9 m left and test 28 mm to expose lateral gaps and the world beyond.
3. **The central drain and distant luminous checkerboard dominate the composition.** Reduce drain contrast, add accumulated sediment and soften the grille through atmospheric distance.

## S4 · Threshold — CLOSE

The monumental jambs work. The darkness promises something extraordinary, then conceals too much.

1. **The interior collapses into black.** In the lower-left doorway crop, 97% of pixels fall below 16/255 luminance. Raise exposure 0.5 stop and recover indirect illumination.
2. **The far grille resembles a luminous display.** Reduce its apparent brightness by one stop. Reveal the surrounding recess and wall.
3. **The door itself disappears.** Expose one bronze leaf, hinge and worn sill by offsetting the camera another 0.8 m. The flawless frame currently reads as a cutout.

## S5 · Reveal — CLOSE

The strongest sense of distance. The essential cathedral moment still falls short.

1. **Height is cropped away.** Too little ceiling and too few readable capitals. Test 20–21 mm, eye height 1.6 m, tilted upward 7°. Retain foreground floor.
2. **The distant white rectangle steals the shot.** Darken its grille, articulate its deep reveal and make the surrounding architecture readable.
3. **The right-hand light pools look stamped onto the floor.** Recover highlight texture, preserve lattice shadows and reduce scattering from 0.0045 to 0.0025–0.0032 m⁻¹.

## S6 · Looking up — PASS

This makes me feel small. The 18 mm diagonal and warm ceiling against cool marble are the best cinematography here.

1. Clerestory bloom erases construction detail. Reduce glow from 0.035 to 0.020.
2. Coffers repeat with identical tone and edge condition. Vary cedar grain direction and board reflectance by 5–10%.
3. The lower-right haze becomes opaque cream. Reduce scattering approximately 30%. Preserve the luminous diagonal.

## S7 · Stacks — FAIL

The ladder and tables finally establish scale. The surfaces betray the image immediately.

1. **Black blotching** across brackets, ceiling, columns and beneath chairs looks like render contamination. Compare raw and denoised crops at 4× samples before changing materials.
2. **Scroll ends resemble cut firewood.** Emphasize spiral relief, irregular compression, projecting tags, sleeves and darker recessed piles.
3. **Furniture looks staged and weightless.** Strengthen contact shadows, interrupt the table procession and vary wood sheen. Keep the 40 mm lens.

## S8 · Reading floor — FAIL

The drop conveys height, but the reading floor is barely visible.

1. **Columns obstruct the subject.** From the configured gallery position, aim toward `(5.55, 62.1, 0.74)` m through a near-column gap. Retain 28 mm.
2. **Sun patches blow out.** In the lower-right sunlit crop, 32% of pixels reach 250/255 luminance. Test −0.8 stop and reduced haze.
3. **The foreground rail is black and speckled.** Recover wood detail and eliminate the mottling shared with S7.

## Five changes, in order

1. Eliminate blotching and denoising artifacts.
2. Recompose S5 and S8 around readable vertical scale.
3. Balance interior highlights, shadows and atmospheric scattering.
4. Make stone, timber and papyrus show material-specific wear.
5. Finish the harbour’s water, skyline and vessels.

**Retest:** Render matched, full-resolution A/B frames with fixed exposure and seed, changing one variable at a time. Require visible door hardware in S4, readable capitals in S5, clean bracket undersides in S7 and an unobstructed table with recoverable sunlit texture in S8.

All numerical fixes are test settings. JPEGs cannot establish the cause of blotching, motion quality, human approval or device performance.
hook: Stop
hook: Stop Completed
tokens used
65,729
**One PASS, four CLOSE, three FAIL.** S6 sells the cathedral. S5 sells the length but undersells the height. S7 and S8 expose the rendering.

I verified the clean tracked checkout at [9fa0e07c75bc829d3c5f3ab62bf162e7ddf00b5e](https://github.com/irivelez/immersive-3d/tree/9fa0e07c75bc829d3c5f3ab62bf162e7ddf00b5e) and inspected all eight supplied JPEGs. S1 is 1600×900, the others 1920×1080. The JPEGs are untracked. S1’s committed harbour is a blockout (`studio/alexandria/spaces/harbour.py:3`). S3 shows a hall grille although its default configuration omits the hall (`studio/shots/shots.json:22`). Exact render provenance is therefore uncertain.

## S1 · Sea arrival — FAIL

Scale feels distant. The sunrise composition is lovely, but the harbour looks miniature.

1. **Water dominates the illusion failure.** Foreground waves resemble thick, stationary-looking ridges of molten metal. Reduce short-wave displacement 50%, introduce crossing wave frequencies and finer capillary normals. Test water roughness 0.06–0.12.
2. **The skyline is a blockout.** Flat buildings, rectangular sails, barren shoreline and evenly punctured lighthouse. Model quay edges, rigging, sail curvature and overlapping architecture.
3. **The Pharos occupies only 28% of frame height.** Approach until it occupies 40–45%. Preserve the sun reflection and right-hand rigging, but give the ropes visible twist and weathering.

## S2 · Forecourt — CLOSE

Imposing, although the building reads smaller than its dimensions. Convincing daylight. Weak entrance composition.

1. **A column bisects the doorway.** Move the camera from x = −14 m toward −5 m. Preserve the oblique view while clearing the entrance.
2. **The pediment and capitals look factory-produced.** Blank triangular face, identical ornaments, immaculate mouldings and conspicuously protruding rear roof. Resolve the roof silhouette and introduce subtle joint discoloration and chipped edges.
3. **The courtyard feels freshly installed.** Red plinths, steps and paving have little localized wear. Add traffic polishing, dirt along risers and roughness variation of ±0.08.

## S3 · Walk — CLOSE

Excellent depth and shadow rhythm. The colonnade feels long, less convincingly tall.

1. **Foreground paving looks mechanically chamfered.** Reduce the specified 30 mm bevel to 6–12 mm (`spaces/approach.py:626–627`). Vary edge damage independently.
2. **The left columns merge into a continuous beige wall.** Move 0.6–0.9 m left and test 28 mm to expose lateral gaps and the world beyond.
3. **The central drain and distant luminous checkerboard dominate the composition.** Reduce drain contrast, add accumulated sediment and soften the grille through atmospheric distance.

## S4 · Threshold — CLOSE

The monumental jambs work. The darkness promises something extraordinary, then conceals too much.

1. **The interior collapses into black.** In the lower-left doorway crop, 97% of pixels fall below 16/255 luminance. Raise exposure 0.5 stop and recover indirect illumination.
2. **The far grille resembles a luminous display.** Reduce its apparent brightness by one stop. Reveal the surrounding recess and wall.
3. **The door itself disappears.** Expose one bronze leaf, hinge and worn sill by offsetting the camera another 0.8 m. The flawless frame currently reads as a cutout.

## S5 · Reveal — CLOSE

The strongest sense of distance. The essential cathedral moment still falls short.

1. **Height is cropped away.** Too little ceiling and too few readable capitals. Test 20–21 mm, eye height 1.6 m, tilted upward 7°. Retain foreground floor.
2. **The distant white rectangle steals the shot.** Darken its grille, articulate its deep reveal and make the surrounding architecture readable.
3. **The right-hand light pools look stamped onto the floor.** Recover highlight texture, preserve lattice shadows and reduce scattering from 0.0045 to 0.0025–0.0032 m⁻¹.

## S6 · Looking up — PASS

This makes me feel small. The 18 mm diagonal and warm ceiling against cool marble are the best cinematography here.

1. Clerestory bloom erases construction detail. Reduce glow from 0.035 to 0.020.
2. Coffers repeat with identical tone and edge condition. Vary cedar grain direction and board reflectance by 5–10%.
3. The lower-right haze becomes opaque cream. Reduce scattering approximately 30%. Preserve the luminous diagonal.

## S7 · Stacks — FAIL

The ladder and tables finally establish scale. The surfaces betray the image immediately.

1. **Black blotching** across brackets, ceiling, columns and beneath chairs looks like render contamination. Compare raw and denoised crops at 4× samples before changing materials.
2. **Scroll ends resemble cut firewood.** Emphasize spiral relief, irregular compression, projecting tags, sleeves and darker recessed piles.
3. **Furniture looks staged and weightless.** Strengthen contact shadows, interrupt the table procession and vary wood sheen. Keep the 40 mm lens.

## S8 · Reading floor — FAIL

The drop conveys height, but the reading floor is barely visible.

1. **Columns obstruct the subject.** From the configured gallery position, aim toward `(5.55, 62.1, 0.74)` m through a near-column gap. Retain 28 mm.
2. **Sun patches blow out.** In the lower-right sunlit crop, 32% of pixels reach 250/255 luminance. Test −0.8 stop and reduced haze.
3. **The foreground rail is black and speckled.** Recover wood detail and eliminate the mottling shared with S7.

## Five changes, in order

1. Eliminate blotching and denoising artifacts.
2. Recompose S5 and S8 around readable vertical scale.
3. Balance interior highlights, shadows and atmospheric scattering.
4. Make stone, timber and papyrus show material-specific wear.
5. Finish the harbour’s water, skyline and vessels.

**Retest:** Render matched, full-resolution A/B frames with fixed exposure and seed, changing one variable at a time. Require visible door hardware in S4, readable capitals in S5, clean bracket undersides in S7 and an unobstructed table with recoverable sunlit texture in S8.

All numerical fixes are test settings. JPEGs cannot establish the cause of blotching, motion quality, human approval or device performance.
