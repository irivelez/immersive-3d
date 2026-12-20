# Alejandría · Creative brief for the cinematic build

Owner's brief, recorded 2026-12-20. This is the explicit creative brief that [AGENTS.md](../../AGENTS.md) waits for. Where [DIRECTION.md](DIRECTION.md), [autonomous-production.md](autonomous-production.md), [CONTRACT.md](CONTRACT.md) or [cinematography.md](cinematography.md) conflict with it, this brief wins. Their engineering detail (navigation, input, accessibility, sound clocks, evidence policy) still applies unless a section below replaces it.

## The outcome

A visitor opens a link in a desktop or phone browser and is **inside the Library of Alexandria**. It looks like footage of a real place, not a game. It moves like a film. And it is **enormous**: the feeling of walking into the Duomo di Milano and becoming small. The reconstruction is the most credible one we can build from the surviving sources, and it says honestly where the sources stop and our design begins.

Judge every build against three questions, in this order:

1. **Scale.** Does a first-time visitor feel physically small within ten seconds of entering?
2. **Photographic credibility.** Could a still or a five-second clip pass as footage of a physical place in daylight?
3. **Cinema.** Are the arrival, the reveals and the light composed like a film, while the visitor keeps control?

A prettier render, a passing test suite or a numeric score earns nothing on its own.

## Why the current build looks the way it does

The build at `8d87c8d` is a careful, well-tested study. Its ceiling was set by its rules, not by the models that wrote it:

- **Everything is procedural code.** Architecture, people and props are generated in `apps/web/src`, with about 216 KB of images in total. There are no modelled assets, scanned materials or baked high-resolution lighting.
- **Hard budget.** A 650,000-byte compressed startup cap, no added packages, no new assets downloaded and no new tools installed. Photographic surfaces alone need tens of megabytes.
- **Intimate scale.** An 8 m ceiling, 3.4 m lintel and a 21 m walk. The brief asked for a reading room, and the build delivered one.
- **Close-up people.** The hardest thing to make photoreal in a browser sits at the centre of the frame.

This brief lifts those constraints and replaces them with the ones below.

## Historical basis and the scale decision

No source gives the plan, area or height of the library itself, and no remains have been identified. The [evidence records](reference/Evidence.json) already say so. What the sources do attest is monumental:

| Element | What is attested | Use |
| --- | --- | --- |
| Mouseion in the royal quarter | A walk (*peripatos*), an exedra with seats and a large hall where the scholars dined together ([Strabo 17.1.8](https://www.perseus.tufts.edu/hopper/text?doc=Strab.+17.1.8)) | The core spaces of the visit |
| Size of the collection | 400,000 "mixed" and 90,000 "unmixed" rolls, plus 42,800 in the Serapeum, in a figure Tzetzes attributes to Callimachus. Scholars treat Tzetzes cautiously ([Thayer, Bevan](https://penelope.uchicago.edu/Thayer/E/Gazetteer/Places/Africa/Egypt/_Texts/BEVHOP/4F*.html)). Ammianus reports 700,000 volumes ([22.16.13](https://cts.perseids.org/read/latinLit/stoa0023/stoa001/perseus-eng2/22.16.13-22.16.21)). | Justifies storage on a vast scale: walls of rolls receding out of sight |
| Serapeum, the "daughter" library | Books held in the colonnaded stoas around the temple precinct ([Encyclopaedia Romana](https://penelope.uchicago.edu/~grout/encyclopaedia_Romana/greece/paganism/daughter.html)). A very high platform reached by a hundred or more steps, per Rufinus, c. AD 402 ([Encyclopaedia Romana](https://penelope.uchicago.edu/~grout/encyclopaedia_romana/greece/paganism/serapeum.html)). Ammianus calls it second only to the Capitol in magnificence. | Monumental approach, raised precinct and colonnades. Most descriptions are Roman-era, later than our date. |
| Pharos | At least 100 m tall; modern estimates run 100 to 140 m ([Wikipedia](https://en.wikipedia.org/wiki/Lighthouse_of_Alexandria)). Standing by c. 240 BCE. | The scale anchor on the horizon, seen from the harbour and portico |
| Reference for the feeling | Milan Cathedral: nave about 45 m high (sources give 40 to 47 m), about 158 m long, nave piers about 24.5 m ([Structurae](https://structurae.net/en/structures/milan-cathedral)) | A target for *perceived* scale. It is not evidence. |

**Decision.** The date stays c. 240 BCE, when Eratosthenes was librarian. The great hall is built at cathedral scale: columns of about 20 m, a clear height of 35 to 45 m and a principal axis of at least 150 m. It is presented as **our interpretation**. Its `invented` entry in the evidence records says so, and the catalogue keeps evidence and design visibly apart. Scale comes from attested elements first (the Pharos, the harbour, the colonnaded walk, a collection in the hundreds of thousands) and from cinematic craft second. Keep the existing evidence policy: no invented ancient quotations, the 375-line absence and the open disagreement in the Earth measurement.

**Integrate these sources.** Add records for the collection figures (Tzetzes, Ammianus 22.16.13, Seneca *De tranquillitate* 9.5 and Aulus Gellius 7.17, after checking each against a critical text), the Serapeum (Rufinus *HE* 11.23, Aphthonius *Progymnasmata* 12 and [McKenzie, Gibson and Reyes, *JRS* 2004](https://www.cambridge.org/core/journals/journal-of-roman-studies/article/abs/reconstructing-the-serapeum-in-alexandria-from-the-archaeological-evidence/2B41066E2FD232545126880FC6D0E5F3)) and the Pharos. Pompey's Pillar (26.85 m today, AD 298–303) is a later monument. Use it only as a physical scale reference, never in the 240 BCE scene. For architecture, use real Hellenistic and Roman analogues (Didyma, Pergamon's library niches, the Library of Celsus, Egyptian granite colonnades), recording each as an analogy and where it ends.

## What the visitor experiences

1. **Arrival by sea, at the low sun of early morning.** The Pharos fills the sky, the harbour is at work and the royal quarter rises behind. One composed real-time shot hands control to the visitor at eye height.
2. **The colonnaded walk.** Columns far taller than the visitor, long shadows and the city glimpsed between them.
3. **The reveal.** A threshold opens onto the great hall. Shafts of light through high openings, haze, rolls stacked in niches far above reach, ladders and galleries, and scholars reduced to small figures on the floor. This is the Duomo moment. Protect it from loading pauses, UI and tutorial text.
4. **Free exploration.** Galleries, reading rooms, the exedra and the dining hall. The existing encounters (the reader in lapis, the 375-line catalogue, Eratosthenes' bronze) stay where they fit. They are secondary to scale and light.

Keep free first-person movement, touch and keyboard parity, an optional guided walk that hands over at the exact visible pose, opt-in sound, reduced motion and the illustrated fallback.

## How to make it photographic in a browser

Put photorealism where browsers can deliver it: architecture, stone, light, air and distance. Keep people at a distance.

- **Assets.** A modular architectural kit authored in Blender: column orders, entablatures, coffers, niches, shelving, rolls, stairs and galleries. Use real-world scale and high-resolution PBR materials from CC0 scan libraries (for example Poly Haven, ambientCG) or original captures, with wear, dirt and colour variation. Export glTF with KTX2 textures and meshopt compression. Keep a license manifest for every asset.
- **Light.** Bake global illumination in Cycles into lightmaps or probes for static architecture. Render the real-time sun with stable filtered shadows, reflection probes for stone and bronze, a physical sky, volumetric shafts and dust, filmic tone mapping (AgX or ACES), temporal anti-aliasing and restrained bloom, grain and lens character. Fix exposure per shot to tune light, then return to adaptive rendering to judge.
- **Distance.** The harbour, city and Pharos use baked geometry LODs, painted or generated matte panoramas, or Gaussian splats. Choose by measured look and cost in the actual browser.
- **People.** Crowds at distance for scale, and a few nearer figures shot from distances and angles where they hold up. Do not stake a reveal on a close-up face.
- **Renderer.** Three.js stays. Evaluate the WebGPU renderer with a WebGL 2 fallback, and keep the current capability probe and illustrated mode.
- **Budget.** Replace the 650 KB cap with a small shell that reaches a composed, interactive first frame in about 2.5 s on a laptop and 3.5 s on a phone, then streams quality in tiers. Agree payload ceilings per tier from measurements: start with ≤150 MB on desktop and ≤60 MB on phones, and revise with data. Target 60 fps on a physical laptop and 30 fps on a physical phone. Label software-rendered results as such.
- **Packages and tools.** Allowed when MIT, Apache, BSD, CC0 or similarly permissive, with the reason given in the PR. Blender and command-line tools may be installed in the cloud environment or on the owner's Mac.

## Who does what

- **Claude (Fable 5.2 or Opus as lead, plus subagents):** orchestration, architecture, integration, tests and final judgement.
- **Astra (`gpt-6.3-astra` through Codex CLI and [scripts/ask-astra](../../scripts/ask-astra)):** fresh read-only critiques of each milestone and screenshot set, and isolated implementation tasks.
- **Neon (Google, through Gemini CLI on the owner's Mac):** look development, generated reference frames, matte paintings and texture studies, plus critique of captures. Confirm its exact capabilities and terms of use before relying on its output in the product.
- **Cloud sessions** for heavy parallel jobs (bakes, test runs, benchmarks), and computer use on the owner's Mac for playtests on a real GPU.

Use only the owner's existing subscriptions. No new paid services or API keys without the owner's approval.

## Milestones

| | Goal | Done when |
| --- | --- | --- |
| M0 | Look bible and scale blockout | 6 to 8 reference frames for the key shots. A greybox of the harbour, walk and great hall at final dimensions that can be walked in the browser. The scale test (question 1) passes with a fresh reviewer. |
| M1 | Vertical slice: one bay of the great hall | Final materials, baked light, atmosphere and streaming. Two fresh reviewers (one Astra, one Claude) answer "could this be footage?" with evidence, plus a matched real reference photo for each surface. |
| M2 | Arrival sequence | Harbour, Pharos, walk and reveal play continuously without a loading pause. Recorded as one uncut real-time clip with sound. |
| M3 | The whole library | Every accessible area meets the M1 standard. The encounters are integrated. Crowds and sound are in. |
| M4 | Delivery | Performance tiers, phone and offline package, measured on physical devices, plus an owner playtest. Hosting is decided with the owner before anything is published. |

Advance automatically when a milestone's test passes. Record each decision, reference, verdict and open problem in the PR that delivers it. One branch per change, draft PRs and `./scripts/check` green before merging.
