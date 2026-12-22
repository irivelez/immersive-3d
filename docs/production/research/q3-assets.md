# Q3 — Asset delivery, compression, LOD and streaming

Research notes for the graphics TD. Date of research: 2026-12-20. Stack assumed: three@0.187.0 (r187), Vite 8, TypeScript.

## 0. How to read these notes

**Claim tags**

- **[V]** verified today from a verbatim primary source: a local file in the read-only three@0.187.0 install, or a file fetched with `curl` from the repo / npm registry / GitHub API. Source follows the claim.
- **[V-wf]** verified today, but through the WebFetch tool, which returns a model-made extraction of the page rather than the raw bytes. Numbers are as extracted; treat as one step less certain than [V].
- **[R]** recalled from memory or engineering judgement, NOT verified today.
- **[D]** derived by arithmetic from [V] inputs (shown).

**Local source root** (read-only, nothing modified): `<repo>/node_modules/three` — written below as `three/…`.

**Commands were not executed.** No encoder binaries were run on this machine. Every flag below was checked against the tool's current source or docs (cited), but the command lines as a whole are untested. Run each once on a sample asset before committing the pipeline.

### Headline findings

1. `ktx create` is the current KTX CLI. `toktx` still ships in the latest stable KTX-Software (v4.4.2) but is removed in v5.0.0-rc2 (pre-release). glTF Transform 4.5.1 already shells out to `ktx create` and requires KTX-Software >= 4.4.0. [V]
2. three r187's bundled Basis transcoder decodes exactly three Basis payloads: ETC1S, UASTC LDR 4x4, UASTC HDR 4x4. XUASTC LDR, ASTC-LDR-intermediate and UASTC HDR 6x6i files (all producible by Basis Universal v2.x and KTX 5.0 rc) throw `Unknown Basis encoding`. Do not ship them. [V]
3. three r187 `GLTFLoader` reads both `EXT_meshopt_compression` and `KHR_meshopt_compression`. The KHR extension is still "Release Candidate" (not ratified). glTF Transform writes only EXT; gltfpack `-cz` writes KHR. [V]
4. `BatchedMesh` has no LOD in core, culls and sorts per instance on the CPU every frame, uses real multi-draw only on WebGL, and on WebGPU issues one `drawIndexed` per merged run. [V]
5. `MeshletDrawingPipeline` / `VisibilityBufferDrawingPipeline` are new in r187, WebGPU-only, flagged experimental, and only handle materials whose textures all use UV channel 0 — a lightmap on uv1 forces the mesh back to the regular pipeline. [V]
6. iPhone is the binding memory platform: WebKit engineer guidance is a ~1.5 GB soft limit per WebContent process; a fatal 2048 MB limit was logged on an iPhone 17 Pro on iOS 26. [V-wf] No published ceiling was found for Chrome/Safari on an 8 GB M2 or for Android Chrome.
7. With the stated payload ceilings (150 MB desktop / 60 MB phone), download size binds long before GPU texture memory does (section 6.4). [D]

---

## 1. KTX2 / Basis Universal

### 1.1 Versions and licences

| Tool | Current version | Licence | Source |
|---|---|---|---|
| KTX-Software (`ktx` CLI, libktx) | **v4.4.2** stable (2025-10-04). Pre-releases: v5.0.0-rc1 (2026-05-01), **v5.0.0-rc2** (2026-08-17). No v5.0.0 final. | Apache-2.0, **with one non-open file — see flag below** | [V] `https://api.github.com/repos/KhronosGroup/KTX-Software/releases` and `/releases/latest`; `LICENSE.md` |
| Basis Universal (`basisu`) | README states **v2.5**; GitHub release `v2_50` "v2.50 - XUASTC with in-loop deblocking, XUBC7, DDS support" (2026-08-03); earlier v2.10 (2026-05-09), v2_0_3 (2026-02-20) | Apache-2.0 | [V] `https://raw.githubusercontent.com/BinomialLLC/basis_universal/master/README.md`, `LICENSE`, `https://api.github.com/repos/BinomialLLC/basis_universal/releases` |
| three r187 bundled transcoder | `basis_transcoder.js` 57,529 B + `basis_transcoder.wasm` 527,333 B (244,575 B gzip -9). Format list matches Basis v1.5x era. | Apache-2.0 | [V] `three/examples/jsm/libs/basis/` (README, `strings` on the wasm, `gzip -9 -c | wc -c`) |

**Licence flag (KTX-Software).** `LICENSE.md` states that `external/etcdec/etcdec.cxx` is not open source and is under an Ericsson licence. It is used only by the `ktxTexture*_GLUpload` software ETC decode path and can be excluded with `LIBKTX_FEATURE_ETC_UNPACK=NO`. [V] `https://raw.githubusercontent.com/KhronosGroup/KTX-Software/main/LICENSE.md`. This affects the build-time tool binary, not anything shipped to the browser (the browser never loads libktx in this pipeline). Decide whether a build tool containing that file is acceptable under the "permissive only" rule; if not, build `ktx` from source with that option off.

**`toktx` vs `ktx create`.**

- v4.4.2 release text: the legacy tools "will be removed in Release 4.5". [V] releases JSON.
- v5.0.0-rc2 release notes: "The legacy tools have been removed", with the mapping `toktx` → `ktx create`, `ktxsc` → `ktx deflate` or `ktx encode`, `ktx2ktx2` → `ktx convert -t ktx`, `ktx2check` → `ktx validate`, `ktxinfo` → `ktx info`. It is a pre-release because KTX spec Revision 5 is unpublished. It also updates bundled basisu to v2.1.0 (#1170) and adds `--premultiply-alpha` and resize/scale. [V] `https://raw.githubusercontent.com/KhronosGroup/KTX-Software/main/RELEASE_NOTES.md`
- `ktx create --encode` values: v4.4.2 = `basis-lz | uastc`; main (5.0 rc) = `basis-lz | uastc | uastc-ldr-4x4 | uastc-hdr-4x4 | uastc-hdr-6x6i`. [V] `tools/ktx/command_create.cpp` at tag `v4.4.2` line 880 and at `main` lines 183, 922. There is no XUASTC value in either list.
- The Khronos KTX Artist/Developer guides still show legacy `toktx --t2 --encode uastc --uastc_quality 4 --uastc_rdo_l .5 --uastc_rdo_d 65536 --zcmp 22` examples — stale relative to the tools. [V] `https://raw.githubusercontent.com/KhronosGroup/3D-Formats-Guidelines/main/KTXDeveloperGuide.md`

**Basis Universal codecs (v2.x README).** [V] same README.

| Codec | Bitrate | Notes |
|---|---|---|
| ETC1S | ~0.3–3 bpp | low/medium quality, high compression |
| UASTC LDR 4x4 | 8 bpp before RDO + Zstd | 19-mode ASTC 4x4 subset with transcoding hints |
| UASTC HDR 4x4 | 8 bpp | 24-mode ASTC HDR 4x4 subset; fast to BC6H |
| ASTC HDR 6x6 | 3.56 bpp | |
| UASTC HDR 6x6 intermediate ("6x6i") | ~1.75–3 bpp | |
| ASTC LDR 4x4–12x12 | 0.89–8 bpp | new in v2.x |
| XUASTC LDR 4x4–12x12 | ~0.3–5.7 bpp | supercompressed ASTC; arithmetic / Zstd / hybrid profiles |
| XUBC7 | — | new in v2.50 |

README says that "as of March 2026" embedding XUASTC in KTX2 is still being coordinated with Khronos. [V]. The `cmd_help.txt` banner in the repo still prints v1.65.0 (stale banner). [V]

### 1.2 What three r187 `KTX2Loader` actually supports

All [V] from `three/examples/jsm/loaders/KTX2Loader.js` (1321 lines).

- **Basis payloads**: `KTX2Loader.BasisFormat = { ETC1S: 0, UASTC: 1, UASTC_HDR: 2 }` (l.541–545). The worker classifies with `isUASTC() / isETC1S() / isHDR()` and otherwise throws `THREE.KTX2Loader: Unknown Basis encoding`. `strings` on the bundled wasm shows only `cETC1S`, `cUASTC4x4`, `cUASTC_HDR_4x4`.
- **Capability detection** `detectSupport(renderer)` (l.239–286):
  - WebGPU: `renderer.hasFeature('texture-compression-astc' | '-etc1' | '-etc2' | '-s3tc' | '-bc' | '-pvrtc')`, and hard-codes `astcHDRSupported: false` with a pointer to gpuweb issue 3856 (l.245).
  - WebGL: `WEBGL_compressed_texture_astc` (HDR if `getSupportedProfiles().includes('hdr')`), `_etc1`, `_etc`, `_s3tc`, `EXT_texture_compression_bptc`, `_pvrtc`.
  - Linux (non-Android) reporting ASTC + ETC2 + BPTC + DXT together is treated as Mesa software emulation: ASTC/ETC1/ETC2 are disabled.
  - `detectSupportAsync` is deprecated since r181; call `await renderer.init()` then `detectSupport(renderer)`.
- **Transcode target priority** `FORMAT_OPTIONS` (l.808–897):
  - UASTC LDR: ASTC 4x4 → BC7 (mode 5) → ETC2 → ETC1 → DXT (BC1/BC3) → PVRTC → RGBA32.
  - ETC1S: ETC2 (`RGB_ETC2` opaque / `RGBA_ETC2_EAC` with alpha) → ETC1 → BC7 → DXT → PVRTC → RGBA32. ETC1S never goes to ASTC (`priorityETC1S: Infinity`).
  - UASTC HDR: BC6H (`RGB_BPTC_UNSIGNED_Format`, half float) if BPTC is supported, else uncompressed `RGBA_HALF`.
- **Native (non-Basis) KTX2** `FORMAT_MAP` (l.989–1050), decoded on the main thread by `createRawTexture` with `zstddec`: R/RG/RGBA 8-bit, 16F, 32F, `R16G16B16A16_UNORM`, `E5B9G9R9`, `B10G11R11`, ETC2 RGB8/RGBA8 (sRGB only), EAC R11/RG11, ASTC 4x4 and 6x6 (sRGB/UNORM/SFLOAT), BC1, BC3, BC4, BC5, BC7, PVRTC1. No native BC6H entry, no ETC2 UNORM. Supercompression: none or Zstd only.
- **HDR routing** `_createTexture` (l.486–521): a Basis UASTC HDR file is recognised by `vkFormat === VK_FORMAT_ASTC_4x4_SFLOAT_BLOCK_EXT` with DFD colour model `0xA7`. The transcoder is used only if `vkFormat === VK_FORMAT_UNDEFINED`, or it is Basis HDR and ASTC HDR is unsupported; otherwise the raw path uploads the ASTC HDR blocks directly.
- **Loading model**: the whole file is fetched as one ArrayBuffer by `FileLoader` — no range requests, no mip-progressive loading. `init()` (l.292) fetches the transcoder JS and wasm, then posts a copy of the wasm binary to each worker (l.343–350), which instantiates via `BasisModule = { wasmBinary, … }` (l.639–643) — i.e. non-streaming instantiation. Worker pool default is 4 (`three/examples/jsm/utils/WorkerPool.js` l.13); `setWorkerLimit(n)` (l.205). The loader warns when more than one `KTX2Loader` instance exists and warns `ETC1S and UASTC textures should use multiple-of-four dimensions.`
- r187 release notes: GLTFLoader "Parse embedded KTX2 images without a Blob" (#35193); WebGPURenderer "Support uncompressed data in compressed textures" (#35082) and "Support CompressedCubeTexture" (#35083). [V-wf] `https://github.com/mrdoob/three.js/releases/tag/r187`

### 1.3 ETC1S vs UASTC

| | ETC1S (BasisLZ) | UASTC LDR 4x4 | Source |
|---|---|---|---|
| File bitrate | ~0.3–3 bpp | 8 bpp raw; smaller with RDO + Zstd | [V] Basis README |
| Encoder quality scale | `--qlevel` 1–255 (default 128), `--clevel` 0–6 (default 1) | `--uastc-quality` 0–4; KTX docs list average PSNR 43.45 / 46.49 / 47.47 / 48.01 / 48.24 dB for levels 0–4 | [V] KTX `tools/ktx/encode_utils_basis.h` |
| Transcode fidelity | lossy source, targets ETC-family first | "Transcoding to ASTC is always lossless …, transcoding to BC7 is almost lossless" | [V] Khronos `KTXDeveloperGuide.md` |
| GPU memory after transcode in three r187 | Apple Silicon / iOS / Android: ETC2 RGB = **4 bpp** opaque, ETC2 RGBA = 8 bpp with alpha. Windows / Linux desktop: BC7 = **8 bpp** (BC7 outranks BC1 in the priority list) | ASTC 4x4 or BC7 = 8 bpp everywhere | [V] `FORMAT_OPTIONS` + [D] |
| Measured, one 2048² texture with 12 mips, both transcoded to BC7 (5,592,432 B payload) | GLB 892,452 B; parse 22.2 ms; fetch→GPU 54.9 ms (WebGPU); RGB PSNR ~42.86 dB | GLB 2,007,384 B; parse 57.6 ms; fetch→GPU 116.1 ms; ~48.45 dB | [V-wf] `https://digitalgarden.si/blog/draco-vs-meshopt-ktx2-benchmark/` |

Caveats on that benchmark: published 2026-10-26, three 0.186.1, Ryzen 9 9950X + RTX 5070 Ti, three runs per cell, loopback server, warm workers, an alpha-cutout leaf texture. It is a single small test, not a ranking; it shows UASTC parse about 2.6x slower than ETC1S on a desktop CPU. Phone numbers were not found.

Khronos guide figures [V] `KTXArtistGuide.md`: StainedGlassLamp JPG/PNG 13 MB on disk → 96 MB GPU; KTX2 10 MB on disk → 21 MB GPU. Duck with ETC1S: ~2% file saving, ~82% GPU memory saving. Guide defaults: "ASTC 4x4 should be the default choice when ASTC LDR support is available"; "BC7 should be the default choice when BC7 is supported but ASTC is not".

### 1.4 Guidance per texture type

| Texture | Encoding | Basis | Tag |
|---|---|---|---|
| Base colour / emissive, large or soft surfaces | ETC1S, `--qlevel 255` | Khronos guide: ETC1S for colour; three puts it in 4 bpp ETC2 on Apple/mobile | [V] guide + source |
| Base colour, hero stone seen at arm's length | UASTC level 4 + RDO lambda ~1–2 + Zstd | ETC1S block artefacts show on fine scanned detail | [R] |
| Normal map | UASTC, 3-channel XYZ, RDO off or lambda 0.25–0.75 | Khronos guide: UASTC for normals. KTX docs: good RDO lambda range .25–10, "normal maps .25–.75". glTF Transform drops RDO entirely on `*normal*` slots (`toktx.ts` l.351–358) | [V] |
| Occlusion / roughness / metalness (ORM) | UASTC + RDO lambda ~2–4 + Zstd, linear | glTF Transform's own `optimize --texture-compress ktx2` uses UASTC level 4, RDO, lambda 4 for these slots (`cli.ts` l.422–443) | [V] |
| LDR lightmaps | UASTC + light RDO | lightmap banding is very visible; ETC1S is risky | [R] |
| HDR lightmaps / HDR environment | UASTC HDR 4x4 | → BC6H on desktop and Apple Silicon. On phones: native ASTC HDR only on WebGL with the `hdr` profile; on WebGPU without BC it falls back to RGBA16F = 64 bpp (8x BC6H) | [V] source logic |

**The two-channel (RG) normal trick in three r187 — what is and is not wired up.** [V]

- WebGLRenderer reconstructs Z only when the normal map's `format` is one of `RGFormat`, `RG11_EAC_Format`, `RED_GREEN_RGTC2_Format` (BC5): `three/src/renderers/webgl/WebGLPrograms.js` l.10–12 and l.236 → `#define USE_PACKED_NORMALMAP` → `mapN = vec3( mapN.xy, sqrt( saturate( 1.0 - dot( mapN.xy, mapN.xy ) ) ) )` (`three/src/renderers/shaders/ShaderChunk/normal_fragment_maps.glsl.js` l.25–27).
- WebGPU/node materials do the same for the same three formats: `three/src/nodes/accessors/MaterialNode.js` l.258–262 sets `unpackNormalMode = NormalRGPacking`.
- A GA unpack exists (`NormalGAPacking = 'ga'`, `three/src/constants.js` l.1349; `three/src/nodes/display/NormalMapNode.js` l.84–86) but nothing sets it automatically; you must build the `normalMap()` node yourself and set `unpackNormalMode`. WebGLRenderer has no GA path at all.
- `ktx create --normal-mode` converts to "a two component X+Y normal map stored as (RGB=X, A=Y)" (`tools/ktx/encode_utils_common.h` l.25–31). That is the GA layout.
- The Basis transcode path never outputs BC5 or EAC RG11 for UASTC (targets are ASTC / BC7 / ETC2 RGBA …), so a `--normal-mode` UASTC texture arrives as RGBA ASTC or BC7 and three treats it as an ordinary XYZ map — wrong shading unless you add the GA unpack.
- Raw BC5 and EAC RG11 KTX2 files do load and do trigger the automatic RG path (`FORMAT_MAP` l.1018–1019, 1039–1040), but they are platform-specific (BC5 desktop, EAC mobile/Apple) so you would ship two variants.
- **Recommendation:** keep normals as standard 3-channel UASTC. It is glTF-conformant, works on both renderers with no custom shader, and UASTC at 8 bpp already spends its bits well. Revisit GA packing only if normal quality is visibly short. [R for the trade-off]

### 1.5 Command lines

Flags verified against the cited source; commands not executed.

**`ktx create` (KTX-Software v4.4.2).** Usage: `ktx create [option...] input-file... output-file`; `--format` is required and, with `--encode`, must be one of `R8_UNORM, R8_SRGB, R8G8_UNORM, R8G8_SRGB, R8G8B8_UNORM, R8G8B8_SRGB, R8G8B8A8_UNORM, R8G8B8A8_SRGB`. [V] `command_create.cpp@v4.4.2` l.826, 849–879. Inputs: PNG, EXR, raw. [V]

```sh
# Base colour, ETC1S / BasisLZ
ktx create --format R8G8B8_SRGB --assign-tf srgb --assign-primaries bt709 \
  --encode basis-lz --clevel 4 --qlevel 255 --generate-mipmap \
  basecolor.png basecolor.ktx2

# Base colour, hero quality: UASTC + RDO + Zstd
ktx create --format R8G8B8_SRGB --assign-tf srgb --assign-primaries bt709 \
  --encode uastc --uastc-quality 4 --uastc-rdo --uastc-rdo-l 1.0 --zstd 18 --generate-mipmap \
  basecolor.png basecolor.ktx2

# Normal map, 3-channel, linear, light RDO
ktx create --format R8G8B8_UNORM --assign-tf linear --assign-primaries none \
  --encode uastc --uastc-quality 4 --uastc-rdo --uastc-rdo-l 0.5 --zstd 18 \
  --generate-mipmap --normalize \
  normal.png normal.ktx2

# ORM, linear
ktx create --format R8G8B8_UNORM --assign-tf linear --assign-primaries none \
  --encode uastc --uastc-quality 4 --uastc-rdo --uastc-rdo-l 3.0 --zstd 18 --generate-mipmap \
  orm.png orm.ktx2
```

Option reference [V] (`command_create.cpp@v4.4.2`, `encode_utils_basis.h`, `encode_utils_common.h`, `deflate_utils.h`; the branch the three header files were fetched from was not recorded, but glTF Transform passes the same flags to KTX >= 4.4.0):

- Mips: `--generate-mipmap`, `--mipmap-filter` (default `lanczos4`), `--mipmap-filter-scale`, `--mipmap-wrap wrap|reflect|clamp` (default clamp), `--levels`, `--runtime-mipmap`.
- Colour: `--assign-tf` (`--assign-oetf` is deprecated), `--assign-primaries`, `--convert-tf`, `--convert-primaries`.
- BasisLZ: `--clevel` 0–6 (default 1), `--qlevel` 1–255 (default 128), `--max-endpoints`, `--max-selectors`, `--endpoint-rdo-threshold` (default 1.25), `--selector-rdo-threshold`, `--no-endpoint-rdo`, `--no-selector-rdo`.
- UASTC: `--uastc-quality` 0–4 (default 2), `--uastc-rdo`, `--uastc-rdo-l` (default 1.0), `--uastc-rdo-d` (default 4096, range 64–65536), `--uastc-rdo-b`, `--uastc-rdo-s`, `--uastc-rdo-f`, `--uastc-rdo-m`.
- Supercompression: `--zstd` 1–22 (not valid with BasisLZ; above 20 needs more memory), `--zlib` 1–9.
- Normals: `--normalize` ("Only valid for linear normal textures with 2 or more components", l.962–968), `--normal-mode` (GA layout; disables RDO for basis-lz).
- Other: `--scale`, `--swizzle`, `--input-swizzle`, `--threads`, `--no-sse`, `--cubemap`, `--layers`, `--astc-quality fastest|fast|medium|thorough|exhaustive`, `--astc-perceptual`.

HDR with `ktx`: needs v5.0.0-rc2 for `--encode uastc-hdr-4x4`. The required `--format` for HDR encode was not checked — [R] likely `R16G16B16A16_SFLOAT` from an EXR. Use `basisu` below if you want to stay on a stable tool.

**`basisu` (Basis Universal v2.5).** [V] README and `cmd_help/cmd_help.txt`. Default output is `.ktx2` with Zstd on UASTC (`-ktx2_no_zstandard` to disable; `-ktx2_zstandard_level X`, default 6); `-basis` for the legacy container.

```sh
basisu -mipmap -q 255 -comp_level 4 basecolor.png                    # ETC1S, classic knobs
basisu -mipmap -quality 75 basecolor.png                             # ETC1S, unified quality (README example)
basisu -uastc -uastc_level 4 -uastc_rdo_l 1.0 -mipmap basecolor.png  # UASTC LDR 4x4 + RDO (README example shape)
basisu -uastc -uastc_level 4 -uastc_rdo_l 0.5 -mipmap -normal_map normal.png
basisu -uastc -uastc_level 4 -uastc_rdo_l 3.0 -mipmap -linear -mip_linear orm.png
basisu -hdr_4x4 -mipmap env.exr                                      # UASTC HDR 4x4 — the only HDR mode three r187 decodes
```

Flags [V]: `-uastc` / `-uastc_ldr_4x4`; `-uastc_level` 0–4 (default 2); `-uastc_rdo_l` (.25–10); `-uastc_rdo_d` (default 4096); `-q` 1–255 (default 128); `-comp_level` 0–6 (default 1); unified `-quality` 1–100 and `-effort` 0–10; `-mipmap`, `-mip_srgb`, `-mip_linear`, `-mip_filter` (default kaiser), `-mip_scale`; `-linear`; `-normal_map` ("linear colorspace metrics, linear mipmap filtering, no selector RDO, no sRGB"); `-separate_rg_to_color_alpha` (XY normals, equals swizzle rrrg — again the GA layout); `-renorm`; `-y_flip`; `-hdr` / `-hdr_4x4`, `-hdr_6x6`, `-hdr_6x6i`; `-xuastc_ldr_NxM` / `-ldr_NxMi`, `-astc_ldr_NxM`; `-output_file`, `-output_path`. **Do not use** `-hdr_6x6`, `-hdr_6x6i`, `-xuastc_*` or `-astc_ldr_*` for this project: three r187 cannot load the results through the Basis path.

**glTF Transform 4.5.1** (in-GLB texture compression; shells out to `ktx create`). [V] `https://raw.githubusercontent.com/donmccurdy/glTF-Transform/main/packages/cli/src/cli.ts` and `…/transforms/toktx.ts`.

```sh
gltf-transform etc1s in.glb out.glb \
  --slots "{baseColorTexture,emissiveTexture}" --quality 255 --compression 4

gltf-transform uastc in.glb out.glb \
  --slots "{normalTexture,occlusionTexture,metallicRoughnessTexture}" \
  --level 4 --rdo --rdo-lambda 4 --zstd 18
```

- `etc1s` options: `--pattern`, `--slots`, `--resize`, `--mipmaps <bool>`, `--filter`, `--filter-scale`, `--compression <clevel>` (validator 0–5, default 1), `--quality <qlevel>` (default 128), `--max-endpoints`, `--max-selectors`, `--rdo-threshold` (default 1.25), `--rdo`, `--jobs`.
- `uastc` options: `--pattern`, `--slots`, `--resize`, `--mipmaps <bool>`, `--filter`, `--filter-scale`, `--level` (0–4, default 2), `--rdo` (boolean flag, default off), `--rdo-lambda` (default 1.0), `--rdo-dictionary-size` (default 32768), `--rdo-block-scale` (10), `--rdo-std-dev` (18), `--rdo-multithreading`, `--zstd` (default 18), `--jobs`.
- Defaults shared by both: mipmaps on, filter `lanczos4`, jobs `2 * NUM_CPUS`.
- What it passes to `ktx create` (`toktx.ts` l.330–428): `--generate-mipmap`, `--mipmap-filter`, `--encode uastc --uastc-quality N [--uastc-rdo --uastc-rdo-l … -d … -b … -s … -m] --zstd N` or `--encode basis-lz --qlevel N --clevel N […]`; `--assign-tf srgb|linear`, `--assign-primaries bt709|none`; `--format` chosen from the channels the slot uses (`R8_UNORM`, `R8G8_UNORM`, `R8G8B8_*`, `R8G8B8A8_*`); `--threads`.
- RDO is skipped for any slot matching `*normal*`, for both codecs (l.351, 358, 390–402).
- Textures that are not a multiple of four are resized up to the next multiple of four with sharp (l.241–256).
- Version gate: `KTX_SOFTWARE_VERSION_MIN = '4.4.0'` (l.40); it runs `ktx --version` first and fails with an install hint if `ktx` is missing (l.437–451).

---

## 2. glTF Transform and gltfpack

### 2.1 Versions and licences

| Tool | Version | Licence | Notes | Source |
|---|---|---|---|---|
| `@gltf-transform/cli` | **4.5.1** | MIT (c) 2024 Don McCurdy | Node >= 20. Deps: sharp ~0.35.3, meshoptimizer ~1.2.0, draco3dgltf ~1.5.7, ktx-parse ^1.1.0, watlas ^1.0.1 | [V] `https://registry.npmjs.org/@gltf-transform/cli/latest`, repo `LICENSE.md` |
| meshoptimizer (lib, npm) | **1.3.0** (2026-09-25) | MIT | | [V] npm registry, `https://api.github.com/repos/zeux/meshoptimizer/releases`, `LICENSE.md` |
| gltfpack (npm and native) | **1.3.0** | MIT | macOS release binaries are AArch64-only since 1.3 | [V] npm registry, releases JSON |

glTF Transform changelog [V] `CHANGELOG.md`: v4.5 "feat(cli): Update KTX Software dependency to v4.4 (#1840)"; v4.3 added `--mipmaps` and moved to meshoptimizer 1.0.1; v5.0 is unreleased.

### 2.2 glTF Transform commands

[V] `cli.ts` and `packages/functions/src/*.ts`.

| Command | Options | Defaults / behaviour |
|---|---|---|
| `dedup` | `--accessors --materials --meshes --skins --textures` (all `<bool>`) | lossless |
| `instance` | `--min <count>` | default 5; writes `EXT_mesh_gpu_instancing` |
| `palette` | `--block-size <px> --min <count>` | merges flat-colour materials into a palette texture; not useful for scanned PBR |
| `flatten` | — | flattens the scene graph |
| `join` | `--keepMeshes <bool> --keepNamed <bool>` (camelCase as written in source) | joins compatible primitives; needs `flatten` |
| `weld` | — | merges equivalent vertices; required before `simplify` |
| `simplify` | `--ratio <ratio> --error <error> --lock-border <bool>` | defaults ratio 0.0, error 0.0001, lockBorder false; error is a fraction of mesh extent |
| `prune` | `--keep-attributes --keep-indices --keep-leaves --keep-solid-textures` | |
| `resize` | `--pattern --filter --width <px> --height <px> --power-of-two <pot>` | |
| `meshopt` | `--level medium|high --quantize-position|-normal|-texcoord|-color|-weight|-generic <bits> --quantization-volume mesh|scene` | level default `high`; quantisation defaults position 14, normal 10, texcoord 12, colour 8, weight 8, generic 12, volume `mesh`. Writes `EXT_meshopt_compression` |
| `draco` | `--method --encode-speed --decode-speed --quantize-* --quantization-volume` | |
| `quantize` | `--pattern --quantize-* --quantization-volume` | `KHR_mesh_quantization` only |
| also | `webp`, `avif`, `ktxdecompress`, `ktxfix`, `partition`, `reorder`, `unwrap`, `tangents`, `sparse`, `resample`; global `--vertex-layout interleaved|separate` | |

`meshopt --level`: the function is "a thin wrapper around reorder, quantize" plus the extension; `high` adds the meshopt filters (octahedral for normals/tangents) on top of `medium`. [V] `packages/functions/src/meshopt.ts` l.25, 68–73.

**`optimize` has defaults that are wrong for a hand-authored modular kit.** [V] `cli.ts` optimize block: `--instance true`, `--instance-min 5`, `--palette true`, `--simplify true`, `--prune true`, `--prune-attributes true`, `--flatten true`, `--join true`, `--weld true`, `--resample true`, `--compress meshopt`, `--texture-compress auto`, `--texture-size 2048`, `--meshopt-level high`. Order: dedup → instance → palette → flatten → join → weld → simplify → resample → prune → sparse → textures → mesh compression. `--texture-compress ktx2` means UASTC (level 4, RDO, lambda 4) for `{normalTexture,occlusionTexture,metallicRoughnessTexture}` and ETC1S quality 255 for everything else (l.422–443). Run the individual commands instead, or pass `--flatten false --join false --simplify false --palette false` explicitly.

**glTF Transform does not write `KHR_meshopt_compression`.** Its extension constants define only `EXT_meshopt_compression`. [V] `packages/extensions/src/constants.ts`.

### 2.3 gltfpack

[V] `https://raw.githubusercontent.com/zeux/meshoptimizer/master/gltf/README.md` and `gltf/gltfpack.cpp`.

- **KTX2 support depends on the build.** README: "Native binaries are recommended over npm since they can work with larger files, run faster, and support texture compression". A full source build with texture compression needs the `zeux/basis_universal` fork (branch `gltfpack`) via `MESHOPT_GLTFPACK_BASISU_PATH`, and libwebp via `MESHOPT_GLTFPACK_LIBWEBP_PATH`. So yes: `-tc` / `-tu` exist only in builds linked against that Basis fork; the npm (wasm) build does not compress textures.
- Compression: `-c` and `-cc` write `EXT_meshopt_compression`; `-cz` (equivalent to `-ce khr -cc`) writes `KHR_meshopt_compression`; `-ce ext|khr`; `-cf` fallback buffer.
- Textures: `-tc` (ETC1S), `-tu` (UASTC), `-tw` (WebP), `-tq N` (1–10, default 8), `-ts R`, `-tl N`, `-tp`, `-tfy`, `-tj N`, `-tr`; per-class forms `-tc C`, `-tu C`, `-tq C N`, `-ts C R`, `-tl C N` where C is a comma list of `color,normal,attrib`.
- Simplification: `-si R`, `-se E` (default 0.01), `-sv`, `-sp`, `-sa`, `-slb`.
- Vertices: `-vp N` (default 14), `-vt N` (12), `-vn N` (8), `-vc N` (8), `-vpi -vpn -vpf -vtf -vnf -vi -kv`; `-noq`.
- Scene: `-kn` keep named nodes, `-km` keep named materials, `-ke` keep extras, `-mm` merge instances, `-mi` use `EXT_mesh_gpu_instancing`; `-gt`, `-gn A`; animation `-at -ar -as -af -ac`.
- Release highlights [V] releases JSON: v1.3 (2026-09-25) voxel remesher `meshopt_remesh` for low-poly textured proxies, permissive simplification stable, gltfpack `-sv` / `-gn`; v1.2 (2026-06-30) tangent generator, x86 vertex decode 20–45% faster, JS decoder 5–10% faster; v1.1 (2026-04-02) meshlet codec, opacity micromaps, and 1.1.1 fixed a wasm-SIMD corner case for the v1 format; v1.0 (2025-12-08) v1 vertex codec default, gltfpack `-cz` / `-ce khr` for "draft KHR_meshopt_compression", `clusterlod.h` Nanite-style continuous LOD.

```sh
# gltfpack alternative, only if you want KHR_meshopt_compression (v1 codec):
gltfpack -i zone.glb -o zone.khr.glb -cz -kn -km -ke -mi
```

gltfpack restructures the scene more aggressively than glTF Transform; its exact merge behaviour with `-kn -km` was not tested here. [R]

---

## 3. Mesh compression: meshopt vs Draco

### 3.1 Support in three r187

[V] `three/examples/jsm/loaders/GLTFLoader.js`.

- Extension list (l.83–105) includes `KHR_draco_mesh_compression`, `KHR_mesh_quantization`, `KHR_meshopt_compression` (l.99), `EXT_meshopt_compression` (l.103), `EXT_mesh_gpu_instancing`, `KHR_texture_basisu`, `EXT_texture_avif`, `EXT_texture_webp`.
- `GLTFMeshoptCompression` is registered twice, once per extension name (l.245 EXT, l.251 KHR). `loadBufferView` uses `decoder.decodeGltfBufferAsync(count, stride, source, mode, filter)` when present (l.1644–1720) and throws `setMeshoptDecoder must be called before loading compressed files` otherwise (l.1675).
- Bundled decoder `three/examples/jsm/libs/meshopt_decoder.module.js`: header "Built from meshoptimizer 1.1". **Check run today:** SHA-1 of its `wasm_simd` and `wasm_base` strings equals those in npm meshoptimizer **1.1.1** `meshopt_decoder.mjs` (also present in that `node_modules`), so it includes the 1.1.1 SIMD fix. It has scalar + SIMD wasm, filters OCTAHEDRAL / QUATERNION / EXPONENTIAL / COLOR, and `useWorkers(count)`.
- Threading: without `MeshoptDecoder.useWorkers(n)`, `decodeGltfBufferAsync` decodes on the main thread after `ready`; with workers it posts to the least-loaded worker (module l.127–145, 181–190). Draco always decodes in workers; `DRACOLoader.workerLimit = 4`.
- Decoder payload [V, measured locally]: meshopt module 29,256 B (7,733 B gzip) with the wasm embedded; Draco glTF decoder wasm 192,420 B (63,183 B gzip) plus its JS wrapper, default-variant wasm 285,747 B.

### 3.2 `KHR_meshopt_compression` status

- Status line in the Khronos repo: **"Release Candidate"** — not ratified. [V] `https://raw.githubusercontent.com/KhronosGroup/glTF/main/extensions/2.0/Khronos/KHR_meshopt_compression/README.md`
- Same README: "using WebAssembly SIMD, the decoders run at ~1 GB/sec on modern desktop hardware"; v1 vertex format plus a new COLOR filter (Appendix C); v0 bitstream is binary-compatible with EXT; EXT and KHR must not be mixed on the same bufferView/buffer; "using this extension with v1 format should be preferred since it provides better compression ratio at no additional runtime cost". [V]
- Writers: gltfpack >= 1.0 (`-cz`, `-ce khr`). meshoptimizer 1.0 notes add that "loader support for this extension is not yet widely available". [V] releases JSON. glTF Transform: no. [V]
- JS encoder: `encodeGltfBuffer` defaults to v0 (EXT-compatible); `encodeVertexBuffer` is v1 (KHR only). [V] `js/README.md`

### 3.3 Evidence on speed and size

| Evidence | Numbers | Limits | Source |
|---|---|---|---|
| meshoptimizer README | native decode "3-6 GB/s on modern desktop CPUs"; vertex compression "typically around 2-4x"; output "remains compressible with general purpose compressors" | native, vendor's own figures | [V] `README.md` l.395–397 and codec section |
| gltfpack README | with `-cc`, "make sure that your content delivery method is configured to use deflate (gzip) - meshoptimizer codecs are designed to produce output that can be compressed further" | — | [V] `gltf/README.md` l.21–23 |
| KHR spec README | ~1 GB/s with wasm SIMD | vendor/spec figure | [V] |
| zeux gist, meshopt codec vs Draco (default settings), six OBJ meshes, Core i7-8650U | decode ms, codec+zstd vs Draco: nyra 0.45 / 19; sponza 3.71 / 169; buddha 14.11 / 401; village 4.86 / 151; bistro_interior 12.79 / 782; mustang 12.99 / 556 — roughly 30–60x faster. Size: Draco smaller on 3 meshes, codec+zstd smaller on 3 (sponza 645,393 vs 698,602 B) | last active 2019; native not wasm; pre-v1 codec | [V-wf] `https://gist.github.com/zeux/b48678a44944187c16f55ad6cca45e78` |
| Digital Garden, three 0.186.1, glTF Transform 4.5.1, meshoptimizer 1.3.0, draco3dgltf 1.5.9 | GLB bytes raw / Draco / Meshopt: Botanical 319,408 / 70,932 / 59,908; Morph (with morph animation) 874,896 / 303,896 / 93,368; textured Leaf 3,198,060 / 2,902,220 / 2,922,204 | tiny fixtures; decode time not isolated | [V-wf] `https://digitalgarden.si/blog/draco-vs-meshopt-ktx2-benchmark/` |

No current, independent wasm-SIMD Draco-vs-meshopt benchmark on large architectural meshes was found. The direction of every source agrees — meshopt decodes one to two orders of magnitude faster at broadly similar transfer size once gzip/brotli is applied — but the magnitude for this project's assets is unmeasured.

Other differences: meshopt also compresses animation and morph data, Draco only mesh geometry [R] (consistent with the Morph row above); both rely on quantised attributes (`KHR_mesh_quantization`).

**Quantisation and modular seams.** [D] + [R]. 14-bit positions over a 20 m kit piece give a 1.2 mm grid (20 m / 16384); over a 150 m single mesh, 9 mm. glTF Transform quantises per mesh by default (`--quantization-volume mesh`); adjacent kit pieces therefore snap to different grids. Keep kit pieces small and instanced, check butt joints for light leaks on a test wall, and raise `--quantize-position` to 16 if needed (4x finer). The claim that `scene` volume avoids inter-mesh seams is from memory of the docs [R].

**Recommendation.** Ship `EXT_meshopt_compression` now (single-tool pipeline, read by three r187 and by every other meshopt-aware loader), serve GLBs with brotli or gzip, and treat the KHR variant as a later, measurable switch once ratified.

---

## 4. Draw calls and instancing in three r187

### 4.1 `BatchedMesh`

[V] `three/src/objects/BatchedMesh.js` (1827 lines) unless noted.

- Constructor `(maxInstanceCount, maxVertexCount, maxIndexCount = maxVertexCount * 2, material)`. One material per batch.
- API: `addGeometry(geometry, reservedVertexCount = -1, reservedIndexCount = -1)`, `addInstance(geometryId)`, `setGeometryAt`, `deleteGeometry`, `deleteInstance`, `optimize()`, `setMatrixAt / getMatrixAt`, `setColorAt / getColorAt` (Color, or Vector4 for alpha; allocates a colours texture lazily), `setVisibleAt / getVisibleAt`, `setGeometryIdAt / getGeometryIdAt`, `getGeometryRangeAt`, `setInstanceCount`, `setGeometrySize`, `getBoundingBoxAt / getBoundingSphereAt`, `setCustomSort`.
- Flags: `perObjectFrustumCulled = true`, `sortObjects = true`.
- Layout rule: "The first geometry added defines the layout of the batch. All subsequent geometries must match its index usage and provide its attributes with the same itemSize and normalized values."
- **No LOD in core** — there is no `addGeometryLOD`. The r187 example `webgl_batch_lod_bvh` gets LOD and BVH culling from the third-party `@three.ez/batched-mesh-extensions` (example pins 0.0.11 and imports its `build/webgl.js`; npm latest 0.0.12, MIT, peer three >= 0.159.0) with `extendBatchedMeshPrototype()` and `batchedMesh.addGeometryLOD(geometryId, geom, 0.08)`. [V] `https://raw.githubusercontent.com/mrdoob/three.js/r187/examples/webgl_batch_lod_bvh.html`, npm registry. A pre-1.0 dependency, WebGL build in the example.
- **Per-frame CPU cost**: `_updateDrawParameters` walks every instance, does sphere–frustum tests and sorts, each frame.
- **WebGL backend**: one `multiDrawElementsWEBGL` call via `WEBGL_multi_draw`; without the extension it loops one draw per visible instance, setting `_gl_DrawID` (`three/src/renderers/WebGLRenderer.js` l.1319–1336).
- **WebGPU backend**: no true multi-draw. `three/src/nodes/accessors/Batch.js` l.176–180 picks `drawFormat = backend.isWebGPUBackend ? 'merged' : 'multiDraw'`; `three/src/renderers/webgpu/WebGPUBackend.js` l.2147–2176 loops `drawIndexed(count, instanceCount, …)` once per merged run. Consecutive visible instances that share a geometry range merge into one instanced draw, so the draw count is roughly "runs of identical geometry in sorted order", not 1.
- r187 release-note items [V-wf] `https://github.com/mrdoob/three.js/releases/tag/r187`: #35259 "Merge consecutive BatchedMesh draws that share a geometry range" (WebGPURenderer); #34828 "Fix sort corruption"; #34829 shadows node compatibility; #34983 "Fix draw ranges after setGeometrySize()"; #35272 "Fix memory leak of previous matrix data"; #34675 "Clarify geometry compatibility requirements"; also #34863, #34652.
- `three/examples/jsm/utils/SceneOptimizer.js`: experimental automatic batching of a scene into `BatchedMesh`. [V]

### 4.2 `InstancedMesh` and `LOD`

- `InstancedMesh(geometry, material, count)`; `setMatrixAt`, `setColorAt` (l.318), `setMorphAt`, `computeBoundingSphere` (l.151). Culling is for the whole object against one combined bounding volume; there is no per-instance culling code in the class. [V] `three/src/objects/InstancedMesh.js`
- glTF `EXT_mesh_gpu_instancing` (what `gltf-transform instance` writes) is in GLTFLoader's supported list. [V]
- `LOD`: `addLevel(object, distance = 0, hysteresis = 0)` (l.116), `autoUpdate = true` (l.83), `getObjectForDistance`. [V] `three/src/objects/LOD.js`. `LOD` switches whole objects; it does not select per-instance LOD inside an `InstancedMesh`. [R]

### 4.3 `MeshletDrawingPipeline` and `VisibilityBufferDrawingPipeline` (new in r187)

- Introduced by PR #35191 "Introduce `StandardDrawingPipeline`, `MeshletDrawingPipeline` and `VisibilityBufferDrawingPipeline`" (@sunag); examples renamed from `webgpu_gpudriven_*` to `webgpu_meshlets_*` in #35282. [V-wf] r187 release notes.
- Examples in r187: `webgpu_meshlets`, `webgpu_meshlets_city`, `webgpu_meshlets_ibl`, `webgpu_meshlets_instanced`, `webgpu_meshlets_materials`, `webgpu_meshlets_meshes`. [V] `https://raw.githubusercontent.com/mrdoob/three.js/r187/examples/files.json`
- What it is [V] `three/examples/jsm/pipelines/MeshletDrawingPipeline.js` (5571 lines): "A GPU-driven drawing pipeline that renders compatible meshes as meshlets. Geometries are processed once into clusters (meshlets) of 64 triangles with a chain of simplified levels of detail. Every frame, compute shaders select the level of detail per object and cull the objects and clusters against the frustum, and the visible clusters of all objects sharing geometry and material are drawn in one indirect draw through the hardware rasterizer."
- Usage: `renderer.drawingPipeline = new MeshletDrawingPipeline()` plus a static `BundleGroup` (`three/src/renderers/common/BundleGroup.js`, `static = true`). Hook lives in `three/src/renderers/common/Renderer.js` l.342–889. Options: `{ lodThreshold = 1, shadowLodThreshold = 1, minScreenRadius = 0, coarseScreenRadius = 0, debug = false, occlusionCulling = true, depthPrepass = false }`. Two-phase HZB occlusion culling. `prepareAsync(scene, camera)` is used by `compileAsync`.
- **Requirements and limits** [V] same file:
  - WebGPU backend only (`if ( this.renderer.backend.isWebGPUBackend !== true ) return;`).
  - "This class is experimental and its interface might change."
  - Opaque and alpha-tested materials, `FrontSide` only. No transparency, transmission, alphaHash, alphaToCoverage, vertexColors, flatShading, wireframe, displacementMap, clipping planes.
  - **All textures must use UV channel 0.** A lightmap or AO map on uv1 makes the mesh ineligible.
  - Not `SkinnedMesh`, not `BatchedMesh`, no morph targets; needs position + normal; positive-determinant matrices. `InstancedMesh` is supported. MRT / velocity supported.
  - Ineligible objects silently fall back to the regular pipeline.
  - `DEFAULT_MAX_BINDING_SIZE = 134217728`, `MAX_INSTANCES = 1 << 24`.
- Meshlet build happens in the browser at load time [V] `three/examples/jsm/utils/MeshletGeometryUtils.js` (417 lines): `MESHLET_SIZE = 64`, six LOD ratios 1.0 / 0.55 / 0.25 / 0.1 / 0.04 / 0.015, using the bundled `MeshoptClusterizer` and `MeshoptSimplifier`. That is CPU time on the first-frame path; cost on this project's meshes is unmeasured.
- `VisibilityBufferDrawingPipeline` (954 lines) extends it: compute-shader software rasteriser for small triangles (`maxRasterSize = 8` px) with hardware raster for large ones; visibility buffer stores the triangle in 16 bits; the resolve writes colour only, so MRT passes use the hardware pipeline; max 131,072 objects per render list; experimental. [V]

**Reading for this project.** These pipelines are a possible desktop-WebGPU "ultra" tier for unlit-by-lightmap geometry (columns, scrolls) but cannot be the baseline: no WebGL fallback, no phone guarantee, and incompatible with a uv1 lightmap workflow.

### 4.4 Suggested draw strategy

[R] design, built on the [V] facts above.

- **Columns (hundreds, 20 m):** one `InstancedMesh` per LOD level per zone cell, instances re-bucketed by camera distance when the camera crosses cell boundaries (not per frame). Three LODs.
- **Scrolls (many thousands):** a handful of scroll variants; near shelves as `InstancedMesh` with `setColorAt` tinting; mid-distance shelves as one merged "shelf block" mesh per bay; far shelves as a baked texture on the niche.
- **Mixed kit pieces sharing one material:** `BatchedMesh`. Good on WebGL (one multi-draw); on WebGPU keep the number of distinct geometries per batch small so sorted runs merge. Set `sortObjects = false` for opaque stone to skip the per-frame sort if overdraw is acceptable.
- **Static shell:** per zone, `gltf-transform join` the non-instanced pieces by material so each zone is a few dozen draws.

---

## 5. Streaming and LOD systems

| Option | Version / licence | Finding | Verdict | Source |
|---|---|---|---|---|
| NASA-AMMOS `3d-tiles-renderer` | **0.5.5** (2026-12-15), Apache-2.0, peer `three >=0.167.0`, developed against three ^0.185.0 | Supports three, Babylon, PlayCanvas. LRU cache with hard `maxSize` / `maxBytesSize`; plugins include TilesFadePlugin, BatchedTilesPlugin, GLTFExtensionsPlugin, UpdateOnChangePlugin. A grep of README, USAGE, plugins README and CHANGELOG found **no mention of WebGPU**, and there is no WebGPU-specific export. three's own example needs a Cesium ion token for its data. | Overkill for 3 zones; WebGPURenderer compatibility unverified | [V] repo README / CHANGELOG / package.json / LICENSE, npm registry; `ex webgl_loader_3dtiles.html` |
| CesiumGS `3d-tiles-tools` | **0.5.4**, Apache-2.0 | `createTilesetJson` — "Create a tileset JSON file from a given set of tile content files"; one root tile for a single file, or every content file in a directory. Also `merge`, `combine`, `upgrade`, `glbToB3dm`, `convert`, `serve`. It packages and converts; it does not generate an HLOD hierarchy or simplify. | Free route to a tileset without Cesium ion, but you author the LODs yourself | [V] `https://raw.githubusercontent.com/CesiumGS/3d-tiles-tools/main/README.md` l.324–342, npm registry |
| `three-loader-3dtiles` | 1.2.7, Apache-2.0, peer `three >=0.160.0` | alternative runtime | not needed | [V] npm registry |
| Needle `@needle-tools/gltf-progressive` | npm `latest` = 4.0.0-alpha.8, stable 3.6.2; runtime MIT (c) 2026 Needle Tools | GLTFLoader names its `NEEDLE_progressive` plugin. README, "How can I generate assets for progressive loading": use Needle Cloud, or a Needle integration for Unity or Blender. three's example loads assets from `cloud.needle.tools`. | **Flag:** generation depends on Needle's hosted/commercial toolchain — conflicts with "no paid services" | [V] repo README + LICENSE, npm dist-tags, `ex webgl_loader_gltf_progressive_lod.html` |
| Plain zone-chunked GLB + `LoadingManager` | core three, MIT | `LoadingManager.abort()` (l.286–296), `setURLModifier`, `addHandler`; `Loader.setPriority('high'|'low'|'auto')` and `setCache` (new in r187, #34936), passed to `fetch` by `FileLoader` (l.133–135) and by `ImageBitmapLoader`; `ImageLoader` sets `image.fetchPriority`; GLTFLoader forwards `setPriority` | **Recommended** | [V] `three/src/loaders/LoadingManager.js`, `Loader.js` l.65–79 and 204–224, `FileLoader.js` |
| `ImageBitmapLoader` | core | GLTFLoader uses it unless Safari < 17 or Firefox < 98 (l.2686–2716) | automatic for PNG/JPEG/WebP; irrelevant for KTX2 | [V] |
| KTX2 mip-level progressive loading | — | KTX2Loader fetches whole files. No three.js library doing range-request, low-mips-first KTX2 was found (three issue #28101 and glTF issue #2270 are discussions; Needle does texture LOD as separate files). | Ship a separate low-res KTX2 per texture and swap | [V] source for the loader; absence is search-based |
| Worker-based parsing | core | KTX2 transcode in a worker pool (default 4); Draco in workers (limit 4); meshopt in workers only if `useWorkers(n)` is called; glTF JSON parse and scene construction are on the main thread (`JSON.parse` at GLTFLoader l.448–471) | Keep each GLB chunk small enough that main-thread parse stays under a frame or two | [V] |

**Recommendation for a ~200 m site with three zones:** plain zone GLBs in quality tiers, driven by a small JSON manifest, with portal triggers between harbour, colonnade and hall. 3D Tiles earns its complexity on unbounded, automatically tiled data (terrain, photogrammetry); a hand-authored building with a known camera path gets the same benefit from three zones times three tiers, with full control over what loads before the first frame. Scheme in section 9.

---

## 6. Memory budgets

### 6.1 iOS Safari (verified evidence)

- WebKit bug 277848 (2024-08), Simon Fraser (WebKit): "WebContent processes on iPhone are subject to a 'soft' limit of around 1.5GB … you should design your web content to not exceed the 1.5GB limit. It will be somewhat lower on iPhone models with less RAM." The reporter saw reloads at about 1.5 GB on an iPhone 12 Pro and about 3 GB on 15 Pro / Pro Max. [V-wf] `https://bugs.webkit.org/show_bug.cgi?id=277848`
- Apple Developer Forums thread 823061 (April 2026): iPhone 17 Pro (12 GB RAM), iOS 26.3–26.4.1, kernel log `com.apple.WebKit.WebContent … exceeded mem limit: ActiveHard 2048 MB (fatal)`. Apple Frameworks Engineer: "iPhones do indeed have stricter jetsam limits than iPads." [V-wf] `https://developer.apple.com/forums/thread/823061`
- WebKit bug 300782 (opened 2025-10-15, status NEW, last modified 2026-03-11): "iOS Safari reload loop under memory pressure with WebGL/texture‑heavy pages" — pages are "terminated by iOS memory pressure and immediately reloaded", "No explicit OOM error is surfaced to JS". The reporter's request for "recommended limits or APIs to query memory budget for WebGL on iOS" is unanswered. No MB figures in the bug. [V-wf] `https://bugs.webkit.org/show_bug.cgi?id=300782`
- Not verified: how GPU-process texture memory is accounted against these limits; any WebGPU-specific memory limit in iOS 26; that WebGPU ships in Safari 26 on iOS 26 (search snippet only).

### 6.2 Chrome and Safari on an 8 GB Apple M2 — no verified ceiling

No published per-tab or GPU memory ceiling was found. Forum claims that Metal's `recommendedMaxWorkingSetSize` is ~2/3 to 75% of RAM on Apple Silicon are unverified. [R] What is verified is only the WebGPU limits distribution from web3dsurvey (all platforms, not M2-specific): `maxBufferSize >= 2147483646` on 79% of devices, `maxStorageBufferBindingSize >= 134217728` on 100% and `>= 2147483647` on 14%, `maxTextureDimension2D >= 16384` on 100%. [V-wf] `https://web3dsurvey.com/webgpu`

On unified memory the GPU budget competes with the OS, the browser and every other tab, so the practical ceiling is set by memory pressure and swap, not by a VRAM number. [R]

### 6.3 Android Chrome — no verified ceiling

Only dated anecdotes were found: a Unity forum thread (Chrome 87 era, Galaxy S20+) on wasm heap growth failing above 256 MB in Android Chromium, tracked by Unity as fixed in 2021.2; a Babylon forum thread on Chrome 91 malloc failures resolved in Chrome 92. Search-result level only, not fetched. Treat Android limits as unknown and test on the target phone.

### 6.4 Texture arithmetic and budgets

[D] Block-compressed size = pixels x bpp / 8; a full mip chain adds one third. Cross-check: the benchmark above measured 5,592,432 B for a 2048² BC7 texture with 12 mips, against 5.33 MiB = 5,592,405 B predicted.

| Format | bpp | 1K with mips | 2K with mips | 4K with mips |
|---|---|---|---|---|
| ASTC 4x4, BC7, ETC2 RGBA, BC6H | 8 | 1.33 MiB | 5.33 MiB | 21.33 MiB |
| ETC2 RGB, BC1 | 4 | 0.67 MiB | 2.67 MiB | 10.67 MiB |
| ASTC 6x6 (native KTX2 only, not via Basis) | 3.56 | 0.59 MiB | 2.37 MiB | 9.48 MiB |
| RGBA8 uncompressed | 32 | 5.33 MiB | 21.33 MiB | 85.33 MiB |
| RGBA16F uncompressed (UASTC HDR fallback) | 64 | 10.67 MiB | 42.67 MiB | 170.67 MiB |

One PBR material set (base colour + normal + ORM) in GPU memory:

| Tier | Apple Silicon / iOS / Android (base ETC2 RGB, others ASTC) | Windows (all BC7) |
|---|---|---|
| 1K | 3.33 MiB | 4.00 MiB |
| 2K | 13.33 MiB | 16.00 MiB |
| 4K | 53.33 MiB | 64.00 MiB |

**Proposed budgets** — [R] engineering proposals anchored on the verified iPhone evidence, to be validated on devices:

| Device | Whole-tab target | Texture budget | That buys (8 bpp) |
|---|---|---|---|
| iPhone (recent) | <= 1.0 GB, i.e. two-thirds of the 1.5 GB soft limit | <= 256 MiB | 48 x 2K, or 192 x 1K, or 12 x 4K |
| Android mid/high | assume the iPhone budget until measured | <= 256 MiB | same |
| M2 8 GB laptop | <= ~2 GB across renderer + GPU process | <= 768 MiB | 144 x 2K, or 36 x 4K |

**Download size is the tighter constraint.** [D] with [R] bitrates. Taking on-disk estimates of ~1 MB for a 2K ETC1S base colour (about 1.5 bpp) and ~3–3.5 MB each for 2K UASTC normal and ORM after RDO + Zstd, a 2K material set is roughly 7–8 MB on the wire, a 1K set roughly 2 MB. Then:

- Phone, 60 MB ceiling: about 8 MB geometry + ~25 material sets at 1K = ~58 MB download, only ~83 MiB of GPU textures.
- Desktop, 150 MB ceiling: about 20 MB geometry + ~16 sets at 2K = ~140 MB download, only ~213–256 MiB of GPU textures.

So the payload ceilings cap texture memory at a third or less of the proposed budgets. Render targets are the other large consumer [D]: one 2560x1664 RGBA16F colour target is 32.5 MiB, a 4096² 32-bit shadow map is 64 MiB, and 4x MSAA multiplies the colour and depth targets by four.

The on-disk bitrates above are estimates. Measure real scanned-stone textures before fixing the material count.

---

## 7. Texture formats per platform

### 7.1 What devices expose

web3dsurvey, fetched today; the pages give no sample size or date range. [V-wf] `https://web3dsurvey.com/webgl2/extensions/…` and `https://web3dsurvey.com/webgpu/features/…`

| Capability | Overall | macOS | Windows | iOS | Android | Linux | ChromeOS |
|---|---|---|---|---|---|---|---|
| WebGL2 `WEBGL_compressed_texture_astc` | 47.22% | 93.78 | 3.34 | 99.81 | 99.78 | 78.13 | 98.74 |
| WebGL2 `EXT_texture_compression_bptc` (BC6H/BC7) | 85.83% | 87.64 | 99.73 | 56.08 | 24.64 | 93.81 | 81.03 |
| WebGL2 `WEBGL_compressed_texture_etc` (ETC2/EAC) | 47.06% | 89.75 | 4.23 | 99.88 | 99.78 | 89.95 | 99.89 |
| WebGPU `texture-compression-astc` | 44.15% | 95.75 | 0.06 | 99.93 | 99.82 | 54.45 | 98.70 |
| WebGPU `texture-compression-bc` | 87.97% | 90.09 | 99.99 | 57.86 | 36.11 | 86.48 | 80.91 |
| WebGPU available at all | 82.77% | 90.86 | 86.62 | 86.14 | 75.12 | 18.47 | 93.81 |

WebGPU `texture-compression-etc2` is 44.32% overall. The macOS figures mix Apple Silicon (ASTC + ETC2 + BC) with Intel Macs (BC only) [R for the split]. The 56–58% BC figure under "iOS" presumably reflects iPads and newer chips; WebKit bug 295566 (search snippet, not fetched) says BC is reported only when Metal confirms support.

### 7.2 What `KTX2Loader` picks

[V] priority lists in section 1.2 applied to the capabilities above.

| Platform | UASTC LDR → | ETC1S → | UASTC HDR → |
|---|---|---|---|
| macOS Apple Silicon (ASTC + ETC2 + BC) | **ASTC 4x4** | **ETC2** RGB (4 bpp) or RGBA (8 bpp) | **BC6H** |
| Windows, Intel/AMD/NVIDIA (BC only) | **BC7** | **BC7** (8 bpp; outranks BC1) | **BC6H** |
| Linux desktop | BC7 (ASTC/ETC disabled when Mesa reports everything) | BC7 | BC6H |
| iOS | **ASTC 4x4** | **ETC2** | WebGL with ASTC `hdr` profile: native ASTC HDR 4x4. WebGPU: BC6H if the device reports BC, else **RGBA16F uncompressed** |
| Android | **ASTC 4x4** | **ETC2** | same logic as iOS |

Quality: UASTC → ASTC 4x4 is lossless and UASTC → BC7 is "almost lossless" per Khronos [V]; both are 8 bpp. So Apple and mobile get bit-exact UASTC, Windows gets a near-identical BC7. One measured point: UASTC → BC7 at ~48.45 dB vs ETC1S → BC7 at ~42.86 dB RGB PSNR on a 2K texture [V-wf].

Consequence for HDR on phones: with WebGPU on a phone without BC, each UASTC HDR texture decompresses to RGBA16F — a 1K HDR cubemap with mips is 6 x 10.67 = 64 MiB. Keep HDR assets small on phones or use LDR-encoded lightmaps there.

---

## 8. First-frame strategy

**No published case study of a heavy three.js scene with a verified sub-3-second first frame was found.** What exists is general web-performance evidence plus what the r187 source allows.

| Technique | Evidence | Tag |
|---|---|---|
| Fetch priority | Google Flights LCP "from 2.6 s to 1.9 s" by raising one image's priority; `fetch()` defaults to High, images to Low; `fetch(url, { priority })`; support Chrome 102, Edge 102, Firefox 132, Safari 17.2 | [V-wf] `https://web.dev/articles/fetch-priority` |
| three r187 loader priority | `loader.setPriority('high'|'low'|'auto')`, `loader.setCache(…)`, forwarded to `fetch` | [V] `three/src/loaders/Loader.js`, r187 #34936 |
| Wasm code caching (Chrome) | "WebAssembly caching is only implemented for the streaming API calls" (`compileStreaming` / `instantiateStreaming`); cutoff 128 kB; cached only after TurboFan finishes; a changed URL or a 200 response invalidates it | [V-wf] `https://v8.dev/blog/wasm-code-caching` (2019) |
| …and what three does | KTX2Loader instantiates the 527 kB Basis wasm from an ArrayBuffer in each worker (non-streaming), so by that article it does not get V8's wasm code cache; each worker compiles it again | [V] source + inference |
| Decoder weight on the critical path | Basis transcoder 245 kB gzip (wasm) + 15 kB (JS); meshopt decoder 7.7 kB gzip; Draco wasm 63 kB gzip | [V] measured locally |
| Pipeline precompile | `renderer.compileAsync(scene, camera)` (`three/src/renderers/common/Renderer.js` l.1019); r187 #34816 "Compile pipelines in parallel in compileAsync()" | [V] source, [V-wf] notes |
| KTX2 vs PNG/WebP upload | A three.js issue thread links large image uploads to main-thread stalls; KTX2 uploads less data | search snippet only |
| Cached repeat loads | Digital Garden's cache study found download size a weak predictor of first-frame time on a local server | search snippet only |
| HTTP/3, Compression Streams, Cache Storage / OPFS, service worker | no three.js-specific measurements found | [R] |

three's unminified build files are large — `three.core.js` 1,474,799 B, `three.webgpu.js` 1,350,894 B, `three.module.js` 658,900 B [V] `three/build/` — so the JS bundle itself is a first-frame item. Measure the minified, compressed entry chunk in the real Vite build.

**Proposed first-frame design** [R], consistent with the facts above:

1. HTML shell with inline critical CSS and a static poster image of the arrival view as the LCP element, so something composed is on screen before any 3D code runs.
2. `<link rel="modulepreload">` for the entry chunk; `<link rel="preload" as="fetch" crossorigin>` for the tier-0 GLB and for `basis_transcoder.wasm`.
3. Call `ktx2Loader.init()` (KTX2Loader l.292) and `renderer.init()` in parallel with the tier-0 fetch so transcoder workers are warm when the GLB lands. On phones use `setWorkerLimit(2)` to halve wasm compile work.
4. Tier-0 GLB: at most ~2 MB, meshopt, 512 px ETC1S textures, lighting baked, covering only what the arrival camera sees. Load it at `setPriority('high')`; everything else at `'low'`.
5. `await renderer.compileAsync(scene, camera)`, render, cross-fade from the poster. That is the "first composed interactive frame".
6. Stream tier 1 then tier 2; run `compileAsync` on each chunk off-screen before adding it, to avoid pipeline-compile hitches.
7. Service worker with Cache Storage for immutable, content-hashed assets on repeat visits; brotli (or gzip) for GLB and JS; no extra compression for `.ktx2` (already BasisLZ or Zstd).

Budget check [D]: at 10 Mbit/s, 2.5 s moves about 3.1 MB in total, so shell JS + transcoder + tier-0 GLB must fit in roughly 3 MB on the laptop target; at 3.5 s, about 4.4 MB on the phone. This is the real constraint behind step 4.

---

## 9. Recommended pipeline (one)

**Tools and versions**

- Blender glTF exporter → one source GLB per zone / kit.
- `@gltf-transform/cli@4.5.1` — MIT.
- KTX-Software **v4.4.2** `ktx` on PATH — Apache-2.0 (Ericsson `etcdec.cxx` flag, section 1.1). Stay on stable; v5.0.0-rc2 is a pre-release.
- Runtime, all bundled with three@0.187.0: `GLTFLoader`, `KTX2Loader` + Basis transcoder (Apache-2.0), `MeshoptDecoder` (MIT, meshoptimizer 1.1.x).
- Output GLB features: `KHR_texture_basisu`, `EXT_meshopt_compression`, `KHR_mesh_quantization`, `EXT_mesh_gpu_instancing`.

**Build commands** (per zone; flags verified, commands not executed)

```sh
npm i -D --save-exact @gltf-transform/cli@4.5.1
ktx --version        # must report >= 4.4.0

# 1. lossless structure
gltf-transform dedup    hall.src.glb hall.a.glb
gltf-transform instance hall.a.glb   hall.b.glb --min 5
gltf-transform prune    hall.b.glb   hall.c.glb
gltf-transform weld     hall.c.glb   hall.d.glb

# 2. geometry LODs (one file per level)
gltf-transform simplify hall.d.glb hall.lod1.glb --ratio 0.25 --error 0.001 --lock-border true
gltf-transform simplify hall.d.glb hall.lod2.glb --ratio 0.05 --error 0.005 --lock-border true

# 3. textures per tier: resize, then KTX2
gltf-transform resize hall.d.glb hall.2k.glb --width 2048 --height 2048     # 1024 for tier 1, 512 for tier 0
gltf-transform etc1s  hall.2k.glb hall.2k.e.glb \
  --slots "{baseColorTexture,emissiveTexture}" --quality 255 --compression 4
gltf-transform uastc  hall.2k.e.glb hall.2k.eu.glb \
  --slots "{normalTexture,occlusionTexture,metallicRoughnessTexture}" \
  --level 4 --rdo --rdo-lambda 4 --zstd 18

# 4. geometry compression, last
gltf-transform meshopt hall.2k.eu.glb hall.t2.glb --level high
```

Standalone textures (lightmaps, environment): the `ktx create` lines in section 1.5; HDR via `basisu -hdr_4x4 -mipmap env.exr`.

**Runtime wiring** (API names verified in source)

```ts
const ktx2 = new KTX2Loader(manager);
ktx2.setTranscoderPath('/basis/');
ktx2.setWorkerLimit(isPhone ? 2 : 4);
await renderer.init();
ktx2.detectSupport(renderer);

MeshoptDecoder.useWorkers(2);            // optional; otherwise decode is on the main thread

const gltf = new GLTFLoader(manager);
gltf.setKTX2Loader(ktx2);
gltf.setMeshoptDecoder(MeshoptDecoder);
gltf.setPriority('high');                // tier 0 only
```

Use exactly one `KTX2Loader` instance (the loader warns otherwise).

**LOD and streaming scheme by tier**

| Tier | When | Geometry | Textures | Target size |
|---|---|---|---|---|
| 0 — first frame | before reveal | arrival-view proxy only, lowest LOD | 512 px ETC1S, baked lighting | <= ~2 MB GLB |
| 1 — playable | immediately after, current zone then the next | LOD1; instanced columns and scrolls | 1K (ETC1S base, UASTC normal/ORM) | ~15 MB per zone; **phone stops here** |
| 2 — desktop quality | low priority, by distance | LOD0 for near kit pieces | 2K; a few 4K hero surfaces | fills the rest of 150 MB |
| Ultra (optional) | desktop WebGPU only | `MeshletDrawingPipeline` for uv0-only materials | — | experimental |

Zones: harbour, colonnade, hall. A manifest lists each zone's chunks per tier; a portal trigger at each zone boundary starts the next zone's tier 1 and, on phones, disposes the previous zone's textures.

---

## 10. Not verified / open items

1. GPU or per-tab memory ceilings for Chrome and Safari on an 8 GB M2 — nothing published found; `recommendedMaxWorkingSetSize` figures are forum hearsay.
2. Android Chrome memory ceilings — only 2020–21 anecdotes at search-snippet level.
3. iOS 26 WebGPU-specific memory limits, and how GPU-process texture memory counts against the WebContent jetsam limit.
4. A current wasm-SIMD Draco-vs-meshopt benchmark on large meshes. Evidence is a 2019 native gist, vendor figures, and one small 2026 test.
5. ETC1S vs UASTC transcode time on phones — only one desktop data point.
6. Any published sub-3-second first-frame case study for a heavy three.js scene.
7. `3d-tiles-renderer` running under `WebGPURenderer` — verified only that its docs and changelog never mention WebGPU.
8. `ktx create` HDR syntax on v5.0.0-rc2 (the `--format` required with `--encode uastc-hdr-4x4`), and whether glTF Transform 4.5.1 works unchanged against `ktx` 5.0 rc.
9. On-disk sizes of this project's scanned textures under ETC1S / UASTC+RDO — section 6.4 uses estimated bitrates.
10. gltfpack's node/mesh merge behaviour with `-kn -km -mi` on a modular kit; whether `--quantization-volume scene` removes seams; cost of in-browser meshlet building.
11. None of the encoder command lines were executed.
12. web3dsurvey percentages come without sample size or date range.

## 11. Licence flags

| Item | Licence | Flag |
|---|---|---|
| KTX-Software | Apache-2.0 | contains `external/etcdec/etcdec.cxx` under a non-open Ericsson licence; build-tool only; excludable with `LIBKTX_FEATURE_ETC_UNPACK=NO` |
| Needle gltf-progressive | runtime MIT | asset generation requires Needle Cloud or Needle's Unity/Blender integrations (hosted/commercial) — do not adopt under the "no paid services" rule |
| three.js `webgl_loader_3dtiles` example data | — | needs a Cesium ion token; the renderer library itself (Apache-2.0) does not |
| `@three.ez/batched-mesh-extensions` | MIT | fine on licence; pre-1.0 (0.0.12) |
| Everything else named here (three, glTF Transform, meshoptimizer/gltfpack, Basis Universal, 3d-tiles-renderer, 3d-tiles-tools, three-loader-3dtiles) | MIT or Apache-2.0 | none |

## 12. Checks run today

- SHA-1 comparison of three's bundled meshopt decoder wasm strings against npm meshoptimizer 1.1.1: identical (pass).
- `strings` on the bundled `basis_transcoder.wasm` for supported Basis formats: only ETC1S, UASTC 4x4, UASTC HDR 4x4 present.
- grep for "webgpu" across 3DTilesRendererJS README, USAGE, plugins README, CHANGELOG: no matches.
- gzip -9 sizes of the bundled decoders, measured to stdout (no files written in the project).
- Nothing under `the local checkout` was modified. Downloads went to a scratch directory under `$TMPDIR` and were only read with grep/sed.
