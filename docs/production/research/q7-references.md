# Q7 — Best-in-class photoreal real-time web experiences, and how they were made

Research date: 2026-12-20. Scope: client-side rendered browser 3D (pixel streaming excluded).

**Legend**
- **[V]** = page fetched today and read through the fetch tool (URL given). The fetch tool summarises pages with a small model, so re-check any number at source before quoting it externally.
- **[S]** = seen today only in a search-result snippet; the page itself was not fetched (weaker than [V]).
- **[R]** = recalled from memory, not verified today.
- **[D]** = derived by me (arithmetic or inference), not stated by a source.

---

## 0. Bottom line

1. Every 2025–2026 write-up that reads as "photoreal" in a browser gets its credibility from **offline-computed light**: a path-traced bake (Corona, Cycles, Blender) shipped as textures, or a **Gaussian-splat capture** of a real place. None of the verified shipped sites gets it from real-time GI. [V] (sources in sections 2–3)
2. The runtime layer on top is thin: a specular term or reflection probe, one planar reflection at reduced resolution, bloom, tone mapping, vignette and grain. [V]
3. For a cathedral specifically, the only verified cathedral-scale browser experience with an engineering write-up is **PlayCanvas's Grace Cathedral** (streamed SOG splats, 3.5 M rendered splats desktop, 1.4 M mobile). It is a scan, not a reconstruction. [V] https://blog.playcanvas.com/building-the-grace-cathedral-experience
4. three.js itself moved a long way in 2026: r187 has an in-tree UV unwrapper, a lightmap baker (`LightMapper`, WebGPU only), `LightProbeGrid` with L2 SH, an HDR JPEG XL loader, TRAA and TAAU nodes, SSGI and SSR nodes. Texel-density and per-tier guidance is not published anywhere I could find. [V] https://github.com/mrdoob/three.js/releases/tag/r187 , https://ben3d.ca/blog/building-the-aaa-lighting-pipeline-in-threejs
5. Published numbers are thin. Nobody publishes texels per metre, draw-call budgets, or fps on a named M2-class laptop. Section 4 lists every number I could verify.

---

## 1. Master table

| # | Project | URL | Studio / author | Year | Engine / API | How the look was made | Payload / perf published | Write-up | Status |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Corona kitchen walkable tour | no public demo URL in the article | Maverick Frame Studio (Dim Kuzmenko) | Nov 2026 | three.js r170, WebGL | Corona render-to-texture including base colour, shown on **unlit** materials; EXR half-float → "HDR-companded WebP"; Meshopt + gzip geometry; separate baked maps per light state | 1.14 GB → 41.4 MB kitchen set; 88 maps; 115–125 MB total transfer, 169 requests | https://maverickframe.com/blog/baked-lighting-three-js/ | [V] |
| 2 | Grace Cathedral experience | https://vincentwoo.com/3d/grace_cathedral/ | PlayCanvas (Donovan Hutchence); capture Vincent Woo | Jul 2026 | PlayCanvas Engine, WebGPU with WebGL 2 fallback | Gaussian splats, streamed SOG with chunked LODs; depth pre-pass from collision mesh; bloom only | 3.5 M splats rendered desktop, 1.4 M mobile; LOD streaming within 400 m | https://blog.playcanvas.com/building-the-grace-cathedral-experience | [V] |
| 3 | Forged.build | https://forged.build | Forged (Michael Modena, ex-Active Theory co-founder) | Oct 2025 | custom WebGPU engine | Blender-baked diffuse (indirect, colour spill) in KTX2 lightmap atlases + real-time GGX specular layer blended per material; Draco GLB; mirror pass; SSDO | three tiers; no sizes or fps published | https://tympanus.net/codrops/2025/10/20/from-garage-to-browser-forged-build-and-the-webgpu-revolution/ | [V] |
| 4 | Brice Deguigne '26 portfolio | https://bricelab.dev | Brice Deguigne | Nov 2026 | three.js WebGPU + TSL, WebGL 2 fallback, React Three Fiber | Blender Cycles lightmap per surface on a second UV set; GLB + WebP textures and lightmaps; only camera-visible faces exported; live floor reflection at 1/3 resolution | 8.8 MB → ~3 MB before first view; 50–60 fps on Galaxy A54; four quality levels | https://tympanus.net/codrops/2026/11/25/brice-deguigne-3d-portfolio/ | [V] |
| 5 | Bruno Simon portfolio 2025 | https://bruno-simon.com | Bruno Simon | launched late 2025, case study Mar 2026 | three.js WebGPU + TSL | Stylised, not photoreal. Blender world, shadow maps, instancing, palette texture, ETC1S/UASTC textures, Draco | none numeric; mobile gets a lower preset | https://www.awwwards.com/brunos-portfolio-case-study.html | [V] |
| 6 | Igloo Inc | https://igloo.inc | abeto (with Bureaux) | 2024 (Awwwards Site of the Year 2024) | three.js, WebGL | Real-time intro; custom VDB-volume exporter, custom geometry exporters, procedural ice, particle sim; chromatic aberration transitions | none numeric | https://awwwards.com/igloo-inc-case-study.html | [V] |
| 7 | Martin Laxenaire portfolio | https://martin-laxenaire.fr | Martin Laxenaire | Oct 2025 | gpu-curtains (own WebGPU engine) | Not photoreal; instructive for its adaptive quality controller | targetFPS 55, quality 0–10 scale | https://tympanus.net/codrops/2025/10/06/self-doubt-and-the-quest-for-fun-how-i-ended-up-turning-my-portfolio-into-a-game/ | [V] |
| 8 | Spark 2.0 demos (Starspeed, Poland, Cave, Coit Tower…) | https://worldlabs.ai/blog/spark-2.0 | World Labs (Spark, three.js-based splat renderer) | Apr 2026 | three.js + Spark, WebGL 2 | Streamed continuous-LoD splats in `.rad` files | 500 K–2.5 M splat budget by device; scenes to 100 M+ splats; 16 M-splat GPU pool | same URL | [V] |
| 9 | three.js lighting pipeline (examples: `webgpu_lightprobes_sponza`, `webgpu_lightmap_baking`, `webgpu_postprocessing_ssgi`, `webgpu_upscaling_taau`, `webgpu_materials_envmaps_bpcem`) | https://threejs.org/examples/ | Ben Houston, Michael Herzog, mrdoob et al. | Sep–Nov 2026 | three.js r186–r187 WebGPURenderer | Lightmaps for static, probe grid for dynamic, box-projected reflection probes per room, then SSR/SSGI/AO/TRAA | G-buffer 16 B/px; ~157 MB screen buffers at 1080p, ~81 MB at 0.5 scale | https://ben3d.ca/blog/building-the-aaa-lighting-pipeline-in-threejs | [V] |
| 10 | Babylon.js 8.0 / 9.0 | https://blogs.windows.com/windowsdeveloper/2026/03/26/announcing-babylon-js-9-0/ | Microsoft; IBL shadows from Adobe | Mar 2025 / Mar 2026 | Babylon.js, WebGPU and WebGL 2 | IBL shadows (voxel traced), area lights with emission textures, clustered lighting, volumetric lighting, Frame Graph v1, splat shadows | Frame Graph: GPU memory down ≥40% in some cases | release posts + docs (section 2) | [V] |
| 11 | Shapespark scenes | https://www.shapespark.com | Shapespark | 2014– | three.js-based viewer, WebGL | Own path-traced lightmap baker, automatic lightmap UVs, light probes, reflection probes | <2 M triangles mobile (2018 staff advice); 4096² lightmaps | forum threads (section 2) | [V] forum / help centre 403 |
| 12 | St Peter's Basilica "AI-Enhanced Experience" | https://virtual.basilicasanpietro.va (URL from the Reply page; site not inspected) | Vatican, Microsoft AI for Good Lab, Iconem, Valorem Reply, Sagepath Reply | Nov 2024 | tags: React JS, Babylon JS, Azure App Service | Photogrammetry digital twin from 400,000+ images; "Azure-based point cloud" | no client-side numbers | https://www.reply.com/valorem-reply/en/resources/work/2024/november/ai-brings-st-peter-s-basilica-to-life-for-global-audiences | [V] stack tags only |
| 13 | Shade Sponza demo | https://shade.company-named.com/examples/sponza/ | Usnul (Alex Goldring's handle) | Apr 2026 | custom WebGPU engine | Meshlets, path tracer, DDGI (off by default), volumetric light map | Sponza 29.5 MB (16.0 MB zipped); light volume 2.17 MB | https://discourse.threejs.org/t/shade-webgpu-graphics/66969?page=9 | [V] |
| 14 | ThreeRT | https://threert.dev , https://threert.app | Meshy AI | Nov 2026 | Rust + wgpu native path tracer; browsers get plain three.js | Real-time path tracing natively; no path tracing in the browser | Bistro 720p: three.js WebGPU with SSGI+SSR+TRAA 34.7 ms | https://tympanus.net/codrops/discover/threert/ | [V] vendor benchmark |
| 15 | UE 5.8 in the browser (Game Animation Sample) | https://www.unrealtwin.com/ue-demo | third party ("Ansjj"), not Epic | Oct 2026 | Unreal 5.8 → WebAssembly + WebGPU | Not stated (Lumen/Nanite/baked not mentioned) | 180–370 draw calls, 400–650 k triangles, 1.19 GiB WASM memory, ~400 MiB GPU on Iris Xe | https://forums.unrealengine.com/t/running-ue-5-8-natively-in-the-browser-via-webassembly-webgpu-game-animation-sample/2838620 | [V] self-reported |
| 16 | PlayCanvas runtime-lightmapped Sponza | (2016 demo) | PlayCanvas | Apr 2016 | PlayCanvas, WebGL | Direct light baked on device at load, no GI | 5 lights, 65 lightmaps, 240 k triangles, >60 MB of HDR lightmaps not downloaded, 60 fps on MacBook Pro / Nexus 5 / iPhone 6 | https://blog.playcanvas.com/runtime-lightmap-generation-for-webgl | [V] historical |
| 17 | WebVR Showroom | http://showroom.littleworkshop.fr | Little Workshop | ~2017 [R] | three.js, WebGL, WebVR | "Physically-based materials"; lighting method not documented | none | https://littleworkshop.fr/projects/showroom/ | [V] existence, technique unverified |
| 18 | Oryzo | http://oryzo.ai | Lusion | 2026 | WebGL site (renderer details unpublished) | Houdini + Redshift for design and motion; web build parts not yet published | none | https://blog.lusion.co/ (parts 1–3 of 7 only) | [V] partial |

---

## 2. Per-entry notes

### 2.1 Maverick Frame — "Baked Lighting in three.js: Moving a Corona Kitchen Into the Browser" (19 Nov 2026) [V]
https://maverickframe.com/blog/baked-lighting-three-js/

The most useful archviz breakdown found. All points below are [V] from that URL.

- **Approach: full bake, unlit display.** Corona "Render to Texture" with base colour included. The browser shows the texture on an unlit material. No lightmap × albedo multiply at runtime. The browser computes no shadows and no GI.
- **Bake brief to the artist:** no LUT, bloom or vignette in the bake; a non-overlapping UV2 on every baked object; EXR half-float deliverables; originals kept.
- **Map sizes by surface class:** 4096 px for large surfaces, 2048 px for furniture, 1024 px for small items.
- **Delivery format:** 88 "HDR-companded" WebP files. The companding curve, WebP quality and shader decode are **not stated**. Conversion is lossy; mean on-screen colour error 0.00294, worst map 0.00891 (metric undefined).
- **Geometry:** Meshopt + gzip. Shipped as plain `.bin.gz` and inflated with `DecompressionStream`, because a `Content-Encoding` header caused double decompression at the CDN edge.
- **Export route:** direct GLB from 3ds Max lost UV2 and produced 148 MB and 522 MB files; FBX → Blender → glTF kept UV2.
- **Size:** kitchen asset set 1,140,998,711 → 41,435,960 bytes (≈96.4% smaller [D]). Courtyard geometry 21.5 MB → 11.6 MB by dropping attributes unlit materials never read (vertices 2,974,426 → 1,909,827; triangles 2,471,315 unchanged).
- **State changes:** each switchable light state is a separate bake with identical geometry, UVs, camera and exposure. Both states are preloaded to the GPU; loading on click caused a visible pause.
- **The only lit meshes:** two window profiles on `MeshStandardMaterial` (roughness 0.55, envMapIntensity 0.22) with a 2048 px shadow map rendered once.
- **Loading:** 169 requests; transfer 125.0 MB → 115.2 MB; 6 low-priority early requests instead of 8. Page load 18.74 s → 13.37 s on Chromium with SwiftShader (software GPU, one run each), so treat as direction only.
- **Not measured by them:** fps, memory, phones. **Not stated:** tone mapping, exposure, output colour space, texel density, mipmaps, draw calls.
- **Limits of the approach for us:** baked reflections and baked specular are view-independent. They rejected a flat backdrop image and an 8192 px panorama because of wrong parallax when walking.

### 2.2 PlayCanvas — "Building the Grace Cathedral Experience" (20 Jul 2026) [V]
https://blog.playcanvas.com/building-the-grace-cathedral-experience — live: https://vincentwoo.com/3d/grace_cathedral/

All points [V] from the blog URL.

- **Content:** separate splat sets for exterior and interior. Only one set is in memory at a time; switching uses a freeze-fade.
- **Budgets:** 3.5 M rendered splats on desktop, 1.4 M on mobile. Exterior LOD streaming covers everything within 400 m; a fixed low-detail set covers the far landscape.
- **Loading UX:** each streamed set opens at a single coarse LOD and refines as budget allows. The overlay clears after a small fraction of data. Stated goal is time-to-first-pixel (no seconds given).
- **Renderer:** WebGPU "hybrid" path with compute passes for culling, projection and sorting; WebGL 2 fallback sorts on a CPU worker and can fall behind during camera motion.
- **Fill-rate controls:** pixel-ratio cap on high-DPI screens, lower render scale on mobile, on-demand rendering (no frames when idle), and a **depth-only pre-pass of the interior collision mesh** so early-Z rejects splats behind walls.
- **Post:** bloom only.
- **Navigation:** orbit on a rounded-box envelope outdoors; authored waypoint graphs + shortest path + cubic spline for camera flights; interior walk mode.
- **Not stated:** capture method, image count, total splat counts, file sizes, fps targets, any relighting.

Related PlayCanvas documentation:
- SOG format, 17 Sep 2025: a 4 M-Gaussian scene went from 1 GB PLY to 42 MB SOG (~95% smaller); data stored as WebP images plus `meta.json`; engine support from 2.11.0. [V] https://blog.playcanvas.com/playcanvas-open-sources-sog-format-for-gaussian-splatting/
- Splat budget: default 1 M; suggested starting points 1 M mobile, 3 M+ desktop. Turn off anti-aliasing and device-pixel-ratio scaling for splat scenes; fragment overdraw is the main bottleneck. [V] https://developer.playcanvas.com/user-manual/gaussian-splatting/building/performance/
- LOD streaming: `lodBaseDistance` default 5, `lodMultiplier` default 3 (LOD 1 at 5 units, LOD 2 at 15, LOD 3 at 45); budget modes TARGET and LIMIT; fast first frame by pinning the LOD range to the coarsest level, then opening it. Sample project: "Church of Saints Peter and Paul". [V] https://developer.playcanvas.com/user-manual/gaussian-splatting/building/lod-streaming/
- Lightmapping settings exist for Size Multiplier, Max Resolution, "Color and Direction" mode (dominant light direction for bump/specular), bilateral filter, and ambient bake. No defaults listed. [V] https://developer.playcanvas.com/user-manual/editor/interface/settings/lightmapping/
- Bakery-style directional lightmaps in PlayCanvas: not confirmed today. [R]

### 2.3 Forged.build — Codrops, 20 Oct 2025 [V]
https://tympanus.net/codrops/2025/10/20/from-garage-to-browser-forged-build-and-the-webgpu-revolution/

- Author Michael Modena, founder of Forged and former co-founder of Active Theory. Custom WebGPU engine (not three.js). [V]
- Pipeline: Blender (model, bake) → Draco geometry, KTX2 lightmaps → engine → per-material shader tuning. Many objects per lightmap atlas. Atlas sizes not given. [V]
- "Fake tracing": baked diffuse carries indirect bounce, colour spill and ambient tone. A real-time GGX/Smith/Schlick specular layer is added on top with a per-material 0–1 blend. Only the car uses full PBR. The author states it is not physically accurate. [V]
- Post order as described: custom tone mapping, vignette, RGB shift, film grain. Plus a subtle mirror pass for the floor and screen-space directional occlusion. [V]
- Tiers: High = everything; Mid = half-resolution lightmaps and less frequent reflection updates; Low = baked lighting only, no reflections or post. Tier chosen by lightweight detection. [V]
- Built in a six-week sprint. No payload, draw-call or fps numbers. [V]

### 2.4 Brice Deguigne '26 — Codrops, 25 Nov 2026 [V]
https://tympanus.net/codrops/2026/11/25/brice-deguigne-3d-portfolio/ — live https://bricelab.dev (also on the three.js front page [V] https://threejs.org/)

- three.js WebGPU + TSL, same code compiled to WebGL 2 as fallback; React Three Fiber. [V]
- Cycles bakes one lightmap per surface onto a second UV unwrap. GLB geometry, WebP textures and lightmaps. One-command export script written with an AI assistant. Only camera-visible faces are exported. [V]
- Normal maps were dropped to save bytes. Payload before first view went from 8.8 MB to about 3 MB; some visitors had waited minutes before the rework. Room assets load first, scenery after. [V]
- Floor reflection could not be baked (looked right from one angle only, tried twice). Runs live at one third resolution, capped around 40 fps; on phones it is computed once and frozen. [V]
- Four quality levels chosen from the GPU name at load; automatic one-level step-down when fps stays low; choice persisted. 50–60 fps on a Galaxy A54 after optimisation (single test device). [V]
- Post used across the author's work: grain, light chromatic aberration, vignette, bloom. [V]

### 2.5 Bruno Simon 2025 portfolio — Awwwards case study, 11 Mar 2026 [V]
https://www.awwwards.com/brunos-portfolio-case-study.html — live https://bruno-simon.com

- Stylised, not photoreal. Runs on WebGPU when available; shaders in TSL. [V]
- Textures in ETC1S and UASTC; Draco mainly for quantisation; one palette texture for all scene colours; hidden faces stripped, geometry merged; heavy instancing; frustum culling; ~78,400 single-triangle grass blades in one geometry. [V]
- Mobile: automatic lower-quality preset, lower shadow-map resolution, depth of field and water blur off. [V]
- Front-end code is MIT on GitHub (repo root inferred as github.com/brunosimon/folio-2025). [V for the link in the article, D for the root]
- Lighting method, draw calls, payload, fps targets: not stated. [V]

### 2.6 Igloo Inc — Awwwards case study [V]
https://awwwards.com/igloo-inc-case-study.html

- three.js, three-mesh-bvh, Svelte, GSAP, Vite; Houdini and Blender for 3D. Awwwards Site of the Year 2024. [V] (award: [S] https://www.awwwards.com/annual-awards-2024/site-of-the-year)
- Custom exporter turns VDB volumes into a compressed browser format smaller than a typical web image; custom geometry exporters cut initial load; several strategies for texture loading and shader compilation at load and in the background. [V]
- No numbers at all. [V]

### 2.7 Martin Laxenaire portfolio — Codrops, 6 Oct 2025 [V]
https://tympanus.net/codrops/2025/10/06/self-doubt-and-the-quest-for-fun-how-i-ended-up-turning-my-portfolio-into-a-game/

Useful only for the **adaptive quality controller**: target 55 fps, fps averaged every 2000 ms, quality on a 0–10 scale starting at 7, smoothed to avoid oscillation; the levers are pixel ratio, framebuffer resolution, shadow PCF samples and raymarch steps; monitoring pauses when a scene is hidden. Scenes compile materials in `requestIdleCallback`. [V]

### 2.8 World Labs Spark 2.0 — 14 Apr 2026 [V]
https://worldlabs.ai/blog/spark-2.0

- Continuous LoD tree over all splats; runtime traversal expands the largest on-screen splat until a budget of 500 K–2.5 M splats (by device type) is reached. Per-frame cost depends on the budget, not scene size. [V]
- `.rad` streaming format: 64 K-splat chunks, chunk 0 gives a coarse whole-scene approximation; 3 parallel fetch/decode workers; fixed GPU pool of 16 M splats with LRU paging. [V]
- WebGL 2 by choice (device coverage); sort is a two-pass radix sort on a CPU worker; one instanced draw call. [V]
- Demos up to 100 M+ splats (Starspeed), 106 M (Poland), 73 M (Cave), 40 M (Coit Tower). Foveation parameters reduce detail off-axis and behind the camera. [V]
- A 10 M-splat scene with SH 0–3 is up to 2.3 GB as PLY and 200–250 MB as SPZ. [V]

### 2.9 three.js r186–r187 and "Building the AAA Lighting Pipeline in Three.js" (Ben Houston, 9 Nov 2026) [V]
https://ben3d.ca/blog/building-the-aaa-lighting-pipeline-in-threejs — release notes https://github.com/mrdoob/three.js/releases/tag/r187 — Spanish digest https://ecosistemastartup.com/?p=132468

Architecture proposed: **three caches** filled at setup — lightmaps for static meshes, a light-probe grid for moving objects, a reflection probe per room — then per-frame screen-space passes (SSR, SSGI, AO) and temporal AA. [V]

Status in three.js per the article (no release numbers given in it) and the r187 notes:
- **Baked GI, in tree:** `lightMap` input, runtime UV unwrapper (`unwrapUVs`, PR #34944), diffuse baker `LightMapper` (#34991), ray-traced radiosity (#35302), denoiser (#35318), seam stitching (#35425), HDR JPEG XL loader (#35015). Examples `webgpu_unwrap`, `webgpu_lightmap_baking`, `webgpu_loader_jpegxl`. [V]
- **Still open:** `KHR_lightmap` glTF extension (draft, KhronosGroup/glTF #2679); JPEG XL and UltraHDR glTF extensions; runtime BC6H. [V]
- **`LightMapper` docs:** WebGPURenderer only; bakes linear diffuse irradiance (lux, no albedo, no exposure) into a texture using `uv1`; progressive accumulation, at most 256 samples because it accumulates in half float; atlas charts need at least three texels of padding; skinned and instanced meshes unsupported. Irradiance source is any TSL function, for example a `LightProbeGrid` or a `VXGIVolume`. [V] https://threejs.org/docs/pages/LightMapper.html
- **Light probes:** `LightProbeGrid` stores L2 spherical harmonics; batched capture through an ArrayCamera (#34909) made baking ~4× faster per release notes; a resolution-12 grid bakes in 1.2 s (was 5.6 s); multi-bounce on by default in examples. DDGI-style visibility to stop light leaking through walls is a draft (#35174). Demo `webgpu_lightprobes_sponza` shipped in r186 (9 Sep 2026). [V] ben3d + release notes; r186 demo [V] https://cgworld.jp/flashnews/01-202610-Threejs-r186.html
- **Reflection probes:** today one box-projected environment map per material via `CubeCamera` + `PMREMGenerator` + `getParallaxCorrectNormal()` (example `webgpu_materials_envmaps_bpcem`). A scene-level probe system (#35046) and cube-array textures (#35053) are draft/in review. PMREM minimum is 256²; 128² probes are proposed. [V]
- **Screen space:** `SSGINode` gives bounce light and AO from one 24-sample horizon search; SSR with GGX-lobe sampling; GTAO. TRAA (Halton jitter, velocity reprojection, variance clip) and TAAU (example renders at 0.5 scale = quarter pixel count) nodes are merged. [V]
- **Frame order (partly planned):** SSR/SSGI/AO before the beauty pass; TAAU last in linear HDR; then bloom and tone mapping. SSR must read linear HDR after TRAA and before tone mapping. [V]
- **Memory:** G-buffer 16 bytes/pixel; all screen buffers about 157 MB at 1080p full scale, about 81 MB at 0.5 scale; proposed full stack ~76 bytes/pixel (626 MB at 4K). These are design estimates. [V]
- **Cost measured on Apple M3:** SSGI per-sample reprojection costs 14–22% of frame rate by camera motion and 32–44% by per-pixel velocity; reprojecting once into a half-res buffer measured free. [V]
- r187 release date shows "30 Oct" without a year on the page; 2026 inferred from r186 on 9 Sep 2026. [D]
- r186 also added a native `GaussianSplat` (PLY, SPZ, SH colour) and volumetric fog post. [V] cgworld URL above
- Other parts of the "Quest for AAA Quality in Three.js" series (Part 2 memory, Part 4 lightmaps) are referenced but I could not list them; https://ben3d.ca/blog returned 404. Not verified.

### 2.10 Babylon.js 8.0 (27 Mar 2025) and 9.0 (26 Mar 2026) [V]
- 8.0: IBL Shadows (contributed by Adobe), area lights, Node Render Graph alpha, native WGSL core shaders (WebGPU bundle about half the size). [V] https://blogs.windows.com/windowsdeveloper/2025/03/27/announcing-babylon-js-8-0/
- 9.0: clustered lighting (WebGPU and WebGL 2), textured area lights, volumetric lighting (WebGPU compute, WebGL 2 fallback), Frame Graph v1 (GPU memory down at least 40% in some cases), Gaussian splat shadows and SOG/SPZ support. [V] https://blogs.windows.com/windowsdeveloper/2026/03/26/announcing-babylon-js-9-0/
- Physically based atmosphere add-on in 9.0: [S] only (third-party coverage), not on the fetched post.
- **IBL shadows doc:** scene voxelised to a grid of 2^n per side, capped at 256³; CDF importance sampling of the HDR environment; voxel tracing + optional screen-space shadows; blur and temporal accumulation. **Static casters only** (re-voxelising is too slow in real time), greyscale shadows, large scenes lose sharpness. WebGL 2 or WebGPU. [V] https://doc.babylonjs.com/features/featuresDeepDive/postProcesses/IBLShadowsRenderingPipeline/
- **RSM GI doc (`ReflectiveShadowMap`, `GIRSMManager`, `GIRSM`):** available since v7; no occlusion so light leaks; directional and spot lights only; best for small scenes, aimed at e-commerce; GI texture can be 4× smaller per axis than output; RSM 8× smaller per axis showed no visible difference in their Cornell test. [V] https://doc.babylonjs.com/features/featuresDeepDive/lights/rsmgi
- **Reflection probes:** `new ReflectionProbe(name, 512, scene)`; default re-renders six faces every frame, so set `refreshRate` to render once for static scenes. [V] https://doc.babylonjs.com/features/featuresDeepDive/environment/reflectionProbes
- **Local cubemaps (box projection):** set `.boundingBoxSize` and `.boundingBoxPosition` (Vector3) on the cube texture; must use the default CUBIC_MODE. Playground https://playground.babylonjs.com/#RNASML#37 . [V] https://doc.babylonjs.com/features/featuresDeepDive/materials/using/reflectionTexture
- No Babylon production case study with payload/fps numbers was found today.

### 2.11 Shapespark [V forum only]
The help centre returned HTTP 403 to the fetch tool, so the official bake docs are unverified. https://help.shapespark.com/hc/en-us/articles/360009198617-Bake-Lightmap-baking

- Staff (jan, Apr 2018): lightmaps are the most expensive resource, so try to have only one; raising lightmap resolution increases the number of lightmaps; stay below 2 M triangles for mobile, high-end devices 5 M+. [V] https://forum.shapespark.com/t/safe-polygon-count/155
- 2025: scenes use 4096² lightmaps. Devices on iOS 18.2+ began failing; staff attribute it to stricter GPU limits and say lowering lightmap resolution does not fix it. The workaround disabled the BRDF LUT and reflection probes, and a later viewer release kept reflections. [V] https://forum.shapespark.com/t/can-we-generate-2048px-resolutions-lightmaps/5634
- Lightmap resolution setting around 75 is enough for most scenes (unit not verified); mobile gets smaller GPU-compressed texture variants (PVRTC, ETC1); other textures are at most 2048² on mobile. [S] forum.shapespark.com threads /t/mobile-optimization/707 , /t/mobile-detection/116 , /t/your-graphics-card-does-not-have-texture-sizes-4096-need-to-be-supported/121
- Help-centre text on samples and pixels-per-metre resolution: [S] only.
- Bundled own path tracer, automatic lightmap UVs: [S] (2020 FAQ entries). Shapespark is listed on the three.js front page. [V] https://threejs.org/

### 2.12 Smaller items
- **Usnul, "Directional Light mapping in WebGPU" (May 2025):** indirect-only HDR lightmaps storing L1 SH in a Metro Exodus-style packing (6 float16 per texel), xatlas-wasm UVs, texel-density-aware packing, conservative rasterisation, SH-space denoiser; Sponza 103 meshes, UV generation 140 s → ~40 s; environment samples clamped at luminance 10 to kill fireflies. No live demo. [V] https://discourse.threejs.org/t/directional-light-mapping-in-webgpu/82383
- **three.js forum, "Achieving realistic ambience in architectural Three.js scenes" (Feb 2026):** advice is to pre-compute everything and show it with emissive/unlit materials and no real-time shadows; few transparent or mirror surfaces for mobile and VR; texture limit quoted as 4096 px dropping to 2048 px on some devices; reference example https://planpoint-house.vercel.app/ (Anderson Mancini) reportedly uses custom DOF, AA and bloom once the camera settles. No numbers beyond that. [V] https://discourse.threejs.org/t/achieving-realistic-ambience-in-architectural-three-js-scenes/89753
- **Utsubo guide (1 Jul 2026):** four routes — real-time PBR, pre-rendered sequences, baked-lighting hybrids, Gaussian splatting. Qualitative only; a company marketing post. [V] https://www.utsubo.com/blog/photorealistic-3d-web-product-visualization-guide

---

## 3. Heritage / archviz / cathedral-scale set

| Item | What was verified | Credibility source | Payload / perf | Status |
|---|---|---|---|---|
| **Grace Cathedral** (PlayCanvas) | Full write-up, section 2.2 | Splat capture of the real building | 3.5 M / 1.4 M rendered splats | [V] |
| **PlayCanvas "Church of Saints Peter and Paul"** | Named as the streamed-LOD sample project with a radial reveal shader | Splat capture | none on the page | [V] https://developer.playcanvas.com/user-manual/gaussian-splatting/building/lod-streaming/ |
| **Church scene in SOGS announcement** | ~1 GB → 55 MB with SOGS, engine 2.7.5 | Splat capture | as stated | [S] https://blog.playcanvas.com/playcanvas-adopts-sogs-for-20x-3dgs-compression |
| **St Peter's Basilica** (Vatican / Microsoft / Iconem / Reply) | 400,000+ images over about three weeks (drones, cameras, lasers); "Azure-based point cloud"; stack tags React JS, Babylon JS, Azure App Service | Photogrammetry | No client-side numbers anywhere. 22 petabytes of data per PetaPixel [S] | [V] Reply pages; [S] press |
| **Maverick Frame Corona kitchen** | Section 2.1 | Offline path-traced full bake | 41.4 MB kitchen set | [V] |
| **Shapespark** | Section 2.11 | Path-traced lightmaps + probes | <2 M triangles mobile | [V] forum |
| **Little Workshop WebVR Showroom** | Exists; interior visualisation demo with physically based materials | Lighting method not documented; baked lightmaps is my recollection | none | [V] page, [R] technique |
| **three.js Sponza demos** | `webgpu_lightprobes_sponza` (progressive L2 probe grid, r186), `webgpu_postprocessing_ssgi` | Real-time probes / SSGI | DDGI-style visibility on Sponza: added render time 30% → 10% with tetrahedral blend (draft) | [V] ben3d, cgworld |
| **Bistro in three.js** | Only as a vendor benchmark: three.js WebGPU with SSGI, SSR, TRAA, shadow maps and IBL took 34.7 ms (29 fps) at 1280×720; "tuned" WebGL 15.9 ms; colour error vs a 4,096-spp reference 10.1 and 12.1 against 3.4 for the native path tracer. Machine unnamed ("the same Mac") | n/a | as stated | [V] https://tympanus.net/codrops/discover/threert/ |
| **Notre-Dame de Paris** | No client-side real-time browser experience found. Ars Electronica's "Notre-Dame Immersive" is a Deep Space 8K projection piece built on Andrew Tallon's 2010 laser scan plus splats of the district | — | — | [S] https://ars.electronica.art/futurelab/?p=29763 ; Ubisoft/Histovery/Emissive VR pieces are not web [R] |
| **Smithsonian Voyager** | Open-source (Apache 2.0) web viewer suite; Explorer accepts glTF/GLB with Draco; scenes in SVX JSON | Scanned objects, not interiors | derivative quality tiers not verified | [S] https://smithsonian.github.io/dpo-voyager/explorer/overview |
| **Google Arts & Culture, CyArk / Open Heritage, Matterport, Rome Reborn / Flyover Zone, Scan the World, Hagia Sophia / Pantheon walkthroughs, Sistine Chapel** | Not checked today | — | — | not verified |
| **Unreal in the browser** | Third-party UE 5.8 WASM + WebGPU demo, section 1 row 15 | not stated | 1.19 GiB WASM memory | [V] self-reported |

What gives each credibility, in one line: scans (splats or photogrammetry) are credible because the light is real; reconstructions are credible only when an offline path tracer computed the light and the web layer stays out of its way.

---

## 4. Shared technique patterns, with the numbers that are published

### 4.1 Lighting
- **Bake diffuse transport offline; keep runtime to view-dependent terms.** Forged (baked diffuse + live GGX specular), Brice Deguigne (Cycles lightmaps + one live reflection), Maverick (everything baked, unlit), three.js roadmap (lightmaps + probes + SSR). [V] sections 2.1, 2.3, 2.4, 2.9
- **Two flavours of bake.** (a) *Full beauty bake on unlit materials* (Maverick): cheapest runtime, no view-dependent response, every state is a new bake. (b) *Irradiance-only lightmap × albedo with live specular* (Forged, three.js `LightMapper`): keeps materials alive, allows tiling albedo. [V]
- **Reflections cannot be baked for a moving camera.** Brice tried twice; Maverick rejected flat and panoramic backdrops for parallax. Box-projected probes are the standard answer (three.js `getParallaxCorrectNormal`, Babylon `boundingBoxSize`). [V]
- **Probe grid for anything that moves.** L2 SH grid in three.js; leak prevention (DDGI-style visibility) is still a draft there. [V]

### 4.2 Lightmap resolution and texel density
- Maverick: 4096 px large surfaces, 2048 px furniture, 1024 px small items. [V]
- Shapespark: 4096² atlases; "one lightmap if possible"; setting ~75 for most scenes. [V]/[S]
- three.js `LightMapper`: ≥3 texels chart padding; ≤256 samples. [V]
- Usnul: 128 spp test bakes. [V]
- **No source publishes texels per metre.** This is the main gap.

### 4.3 Textures and geometry
- Lightmap containers in use: KTX2 (Forged), WebP (Brice), HDR-companded WebP (Maverick), HDR JPEG XL (three.js loader), float16 SH (Usnul). [V]
- Colour textures: ETC1S/UASTC (Bruno Simon), WebP (Brice). [V]
- Geometry: Draco (Forged, Bruno Simon), Meshopt + gzip (Maverick). Drop unused vertex attributes for unlit meshes (−45.8% on one asset). [V]
- Texture size ceiling in practice: 4096², with 2048² as the safe mobile size. iOS 18.2+ broke some 4096² + probe workloads. [V] three.js forum, Shapespark forum

### 4.4 Triangles and draw calls
- Shapespark staff: <2 M triangles for mobile, 5 M+ high-end (2018). [V]
- Maverick courtyard: 2.47 M triangles on unlit materials (no fps measured). [V]
- UE 5.8 web demo: 180–370 draw calls, 400–650 k triangles on Iris Xe. [V]
- PlayCanvas 2016 Sponza: 240 k triangles, 65 lightmaps, 60 fps on an iPhone 6. [V]
- No photoreal site publishes a draw-call budget.

### 4.5 Post chain
- Forged: tone map → vignette → RGB shift → grain. [V]
- Brice: grain, light chromatic aberration, vignette, bloom. [V]
- Grace Cathedral: bloom only. [V]
- three.js roadmap: (SSR/SSGI/AO) → beauty → TRAA/TAAU in linear HDR → bloom → tone map. [V]
- Bruno Simon: depth of field and blur are the first things cut on mobile. [V]

### 4.6 TAA
- TRAA and TAAU exist as three.js nodes; TAAU at 0.5 render scale is called the largest performance lever. [V] ben3d
- No verified shipped site states that it uses TAA. One archviz example reportedly accumulates AA/DOF/bloom when the camera stops. [V] forum, second-hand

### 4.7 Exposure
- Bake without LUT, bloom or vignette; keep exposure identical across baked states (Maverick). [V]
- Store lightmaps as linear irradiance without display exposure (three.js `LightMapper`). [V]
- No one publishes runtime exposure values or auto-exposure behaviour.

### 4.8 Loading UX
- Coarse-first: Grace Cathedral clears its overlay after a small fraction of data; Spark's chunk 0 is a 64 K-splat whole-scene proxy. [V]
- Small first payload: Brice ~3 MB before the first view (was 8.8 MB). [V]
- Current room first, scenery later (Brice, Maverick). [V]
- Preload alternate states before they can be triggered (Maverick). [V]
- Compile shaders in idle time or in the background (Igloo, Laxenaire). [V]
- Custom scene format with no decode step: Shade reports about 1–2 s to first frame after download (a commenter's machine). [V]

### 4.9 Device tiers and mobile fallbacks
- Three or four tiers, chosen by GPU name or light detection, with automatic step-down on sustained low fps (Forged, Brice, Laxenaire). [V]
- Typical cuts: half-res lightmaps, frozen or removed reflections, no post, lower shadow resolution, capped pixel ratio, lower render scale. [V]
- Splats: 1–1.4 M mobile, 3–3.5 M desktop, 0.5–2.5 M in Spark. [V]

### 4.10 Anti-patterns (each observed in a source)
- Shipping DCC exports unprocessed: 148 MB and 522 MB GLBs. [V] Maverick
- Loading everything before the first frame; visitors waited minutes. [V] Brice
- Fetching a state's textures on click. [V] Maverick
- `Content-Encoding: gzip` on pre-gzipped binaries (double decompression at the edge). [V] Maverick
- Full-resolution planar reflection every frame. [V] Brice
- Refreshing reflection probes every frame (six faces each). [V] Babylon docs
- Relying on the full screen-space stack for GI: 34.7 ms at 720p on Bistro. [V] ThreeRT benchmark (vendor)
- Per-sample SSGI reprojection: up to 44% of frame rate on an M3. [V] ben3d
- Anti-aliasing and full device pixel ratio on splat scenes. [V] PlayCanvas docs
- CPU splat sorting on WebGL 2 falling behind the camera. [V] PlayCanvas
- Assuming 4096² textures are safe on iOS. [V] Shapespark forum
- RSM-style one-bounce GI in large enclosed scenes (leaks, no occlusion). [V] Babylon docs

---

## 5. Engineering breakdowns to mine (status of each)

| Source | URL | Status |
|---|---|---|
| Maverick Frame, baked Corona kitchen | https://maverickframe.com/blog/baked-lighting-three-js/ | [V] fetched twice |
| Ben Houston, AAA lighting pipeline | https://ben3d.ca/blog/building-the-aaa-lighting-pipeline-in-threejs | [V] |
| three.js r187 release notes | https://github.com/mrdoob/three.js/releases/tag/r187 | [V] |
| three.js `LightMapper` docs | https://threejs.org/docs/pages/LightMapper.html | [V] |
| three.js r186 summary (CGWORLD, Japanese) | https://cgworld.jp/flashnews/01-202610-Threejs-r186.html | [V] |
| PlayCanvas Grace Cathedral | https://blog.playcanvas.com/building-the-grace-cathedral-experience | [V] |
| PlayCanvas SOG | https://blog.playcanvas.com/playcanvas-open-sources-sog-format-for-gaussian-splatting/ | [V] |
| PlayCanvas splat performance / LOD streaming | https://developer.playcanvas.com/user-manual/gaussian-splatting/building/performance/ , …/lod-streaming/ | [V] |
| PlayCanvas lightmapping settings | https://developer.playcanvas.com/user-manual/editor/interface/settings/lightmapping/ | [V] no defaults |
| PlayCanvas runtime lightmaps (2016) | https://blog.playcanvas.com/runtime-lightmap-generation-for-webgl | [V] |
| Forged.build | https://tympanus.net/codrops/2025/10/20/from-garage-to-browser-forged-build-and-the-webgpu-revolution/ | [V] |
| Brice Deguigne | https://tympanus.net/codrops/2026/11/25/brice-deguigne-3d-portfolio/ | [V] |
| Bruno Simon | https://www.awwwards.com/brunos-portfolio-case-study.html | [V] |
| Igloo Inc | https://awwwards.com/igloo-inc-case-study.html | [V] |
| Spark 2.0 | https://worldlabs.ai/blog/spark-2.0 | [V] |
| Babylon 8.0 / 9.0 | blogs.windows.com URLs in 2.10 | [V] |
| Babylon IBL shadows / RSM GI / probes / local cubemaps | doc.babylonjs.com URLs in 2.10 | [V] |
| Shapespark forum | forum.shapespark.com URLs in 2.11 | [V] two threads |
| Shapespark help centre | https://help.shapespark.com/hc/en-us/articles/360009198617-Bake-Lightmap-baking | **403, not read** |
| Usnul directional lightmaps | https://discourse.threejs.org/t/directional-light-mapping-in-webgpu/82383 | [V] |
| Shade thread | https://discourse.threejs.org/t/shade-webgpu-graphics/66969?page=9 | [V] |
| Lusion Oryzo BTS | https://blog.lusion.co/ | [V] parts 1–3 only; web-build parts not published or not listed |
| Bruno Simon / Three.js Journey baking lessons | — | [R] not checked |
| Wawa Sensei | newsletter "Sensei Notes #09" mentions r184 on 16 Apr and an SSGI demo | [S] https://buttondown.com/wawasensei/archive/sensei-notes-09-a-racing-game-an-infinite-world |
| Needle Engine, Active Theory, Resn, Merci-Michel, Dogstudio, Unseen, 14islands, Shopify, Google showcases | — | no 2025–2026 engineering breakdown found today |

---

## 6. three.js front page on 2026-12-20 [V] https://threejs.org/

- Header shows **r187**. 284 featured projects.
- Recent entries near the top include: `afterlight-piscine-des-ormes.openai.chatgpt.site` (#3), `norio.github.io/tokyo-platform` (#2), `bfcm.shopify.com`, `chimera.audio`, `bricelab.dev` (#20), `mrdoob.github.io/slop-newyork`, `hublot.darkroom.engineering`, `whiteout.plgb.chatgpt.site`, two `claude.ai/artifact/…` links, `oryzo.ai`, `bruno-simon.com`, `messenger.abeto.co`, `igloo.inc`, `utsubo.com`, `andersonmancini.dev`, `lusion.co`, `unseen.co`, `needle.tools`.
- Older archviz-relevant entries still listed: `showroom.littleworkshop.fr`, `demos.littleworkshop.fr/track`, `demos.littleworkshop.fr/infinitown`, `shapespark.com`.
- **Which are WebGPU:** confirmed from write-ups only for `bricelab.dev` (WebGPU + TSL, WebGL 2 fallback) and `bruno-simon.com` (WebGPU when available). I did not inspect the others, so their renderer is unknown.

---

## 7. Afterlight: discussion found, and similar 2026 write-ups

Not analysed here, per instruction. What exists around it:

- **Hacker News:** one story, "Afterlight (in-browser playable demo made with GPT-6.3 Astra)", 12 Dec 2026, 4 points, 1 comment. The comment is positive and reports low frame rate at 4K on a Quadro P2200. No story links the engineering article itself. [V] https://hn.algolia.com/api/v1/items/50868310
- **No criticism or technical rebuttal found** on HN, the three.js forum or Reddit via search. The article is about a week old. X/Twitter was not searchable.
- The demo is featured on the three.js front page. [V] https://threejs.org/
- Related OpenAI material: "How to build games with Astra". [S] https://developers.openai.com/blog/how-to-build-games-with-astra ; community thread "Astra in Action". [S] https://community.openai.com/t/astra-in-action-share-your-builds-breakthroughs-aha-moments/1394945 ; press on other Astra-built browser games ("Hollow Wake", 28 MB, two prompts). [S] https://wccftech.com/pt-6-3-astra-two-prompts-28mb-dead-space-game-hollow-wake/

Other 2026 "AI-assisted photoreal browser scene" write-ups:
- **Brice Deguigne '26** — AI assistant wrote the one-command Blender export script and several optimisations; first version in four days. [V] section 2.4
- **ThreeRT (Meshy AI)** — engine built around coding agents (ships AGENTS.md / CLAUDE.md, headless `threert check` and `threert shot`). Path tracing is native only; browsers get plain three.js. [V] https://tympanus.net/codrops/discover/threert/
- **Genesis 3D** — browser 3D suite with real-time path tracing and an agent layer with fourteen tools. [S] https://discourse.threejs.org/t/genesis-3d-browser-3d-suite-live-scenes-and-real-time-path-tracing/94507
- **Maverick Frame** — not described as AI-built, but the same "baked diffuse, minimal runtime" recipe. [V]

---

## 8. Lessons for a cathedral-scale daylight interior

1. **Compute the daylight offline and ship it as HDR lightmaps; spend the frame on specular.** Sun-plus-sky multi-bounce in a 150 m stone hall is exactly what no browser GI does well: RSM leaks, IBL shadows cap at a 256³ grid and static casters, the full SSGI + SSR + TRAA stack cost 34.7 ms at 720p in the one comparative benchmark found. Use irradiance-only lightmaps × albedo (not a full beauty bake) so stone can use tiling detail textures and keep a live specular response. Add one box-projected reflection probe per bay or zone and an L2 probe grid for anything that moves. [V] sources above; the recommendation is [D]
2. **Budget lightmap texels before modelling, and tier them.** [D] Rough sizing for a 150 × 40 × 40 m hall with 40 large columns: about 40,000 m² of surface. At 10 texels/m that is 4 M texels (one 4096² atlas, mostly empty); at 20 texels/m 16 M texels (two 4096² atlases at ~70% packing); at 32 texels/m 41 M (four atlases). A 4096² atlas with mips costs roughly 22 MB of GPU memory in BC6H or ASTC-HDR 4×4, against roughly 179 MB as RGBA16F. So: block-compressed HDR is mandatory; two to four 4096² atlases on the laptop tier; half-resolution atlases on phones (Forged's Mid tier does exactly this [V]); and keep the hard sun-shadow edge out of the lightmap (real-time shadow or a separate higher-density mask), because 5 cm texels cannot hold it. Verify 4096² on iOS early (Shapespark's 2025 failures [V]).
3. **Design the first ten seconds and the tiers as carefully as the lighting.** Ship a coarse whole-scene proxy first (low-res lightmaps and LOD geometry), then refine by zone: harbour, colonnade, hall as three streaming zones with only what is visible in memory, as Grace Cathedral does with exterior and interior sets. Target a first view of a few MB. Pick a tier from the GPU string, step down automatically on sustained low fps, and cut in this order: reflections → post → render scale → lightmap resolution. Render at reduced scale with temporal upscaling on the M2 tier if you use the WebGPU path. [V] patterns; ordering is [D]

---

## 9. What could not be verified

- **Shapespark help centre** (403). Only forum numbers are verified.
- **Lusion Oryzo web build**: only parts 1–3 of 7 are listed on the blog, none about the real-time implementation.
- **Little Workshop Showroom lighting technique**: not documented on their page.
- **St Peter's Basilica renderer details**: only the stack tags (React JS, Babylon JS, Azure App Service). No payload, format or fps data. The live site was not inspected.
- **Notre-Dame** real-time browser experience: none found.
- **Active Theory, Resn, Merci-Michel, Dogstudio, Unseen, 14islands, Needle, Shopify, Google** 2025–2026 engineering breakdowns: none found today.
- **Google Arts & Culture, CyArk, Matterport, Rome Reborn, Scan the World, Sistine Chapel, Hagia Sophia, Pantheon**: not checked.
- **Smithsonian Voyager** derivative tiers and texture sizes: not verified.
- **Texels-per-metre numbers, draw-call budgets, runtime exposure values, fps on a named M2 laptop**: not published by any source found.
- **Maverick's HDR companding curve** and tone mapping: not stated in the article.
- **r187 release year** is inferred, and three.js KTX2 UASTC-HDR → BC6H/ASTC-HDR transcoding is from memory [R]; the ben3d article lists "runtime BC6H" as still to build, which may refer to something else.
- **ThreeRT and UE-web numbers** are self-reported by the authors.
- **ben3d.ca/blog index** returned 404, so the other parts of that series were not located.

---

## 10. Leads for other workstreams (seen in search results, not fetched) [S]

- Sundial, paged virtual sun shadows for three.js WebGPURenderer (MIT, npm): https://discourse.threejs.org/t/sundial-paged-virtual-sun-shadows-for-three-js-webgpurenderer-mit-on-npm/94912
- "Global Illumination" thread (global SDF cone tracing vs SSGI for large worlds): https://discourse.threejs.org/t/global-illumination/91243
- "Large number of shadows - WebGPU": https://discourse.threejs.org/t/large-number-of-shadows-webgpu/91223
- Makio64, advanced three.js TSL WebGPU rendering: https://github.com/Makio64/advanced-threejs-tsl-webgpu-rendering
- Codrops "discover" item: a command-line GPU profiler for three.js WebGPU scenes on Apple silicon: https://tympanus.net/codrops/discover/topic/performance-optimization/
- WebSplatter (WebGPU splatting across devices), arXiv 2602.03207: https://arxiv.org/abs/2602.03207
- KHR_lightmap glTF draft: KhronosGroup/glTF PR #2679 (number from the ben3d article [V])
- three-aaa-calculator (memory/bandwidth calculator from the ben3d article [V]): https://three-aaa-calculator.ben3d.ca
