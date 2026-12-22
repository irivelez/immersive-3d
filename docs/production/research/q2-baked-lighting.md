# Q2 — Baked lighting at runtime in three.js r187

Research notes, written 2026-12-20. Scope: lightmaps, HDR lightmap encodings, directional lightmaps, probe grids, reflection probes, mixing with a real-time sun, Blender-side tooling.

## Legend

- **[V]** verified today, source given (URL fetched today, or local file + line).
- **[R]** recalled from memory or reasoned, NOT verified today. Sub-tags: **[R-derived]** = my own derivation from verified facts, untested; **[R-snippet]** = seen only in a search-result snippet, page not fetched.
- `L:` = local read-only copy of `three@0.187.0` (`node_modules/three/` of the project). Paths below are relative to that package root.
- Web sources are listed in full at the end; inline I give the short URL.

Environment facts:
- Local package is `three` version `0.187.0` [V L: `package.json`].
- r187 was published 2026-10-30; r186 2026-09-24; r185 2026-07-01; r184 2026-04-16 [V https://api.github.com/repos/mrdoob/three.js/releases].

---

## 1. lightMap workflow at r187

### 1.1 API and UV-set selection

- `material.lightMap` (default `null`) and `material.lightMapIntensity` (default `1`) exist on `MeshStandardMaterial`; doc text: "The light map. Requires a second set of UVs. `lightMap` represents pre-baked illuminance data, and the texture must be assigned a colorSpace. Most lightMap textures set `texture.colorSpace = LinearSRGBColorSpace` and use float-type formats such as .exr or .hdr." [V L: `src/materials/MeshStandardMaterial.js:113-131`]. Same properties on Basic/Lambert/Phong/Toon [V L: grep of `src/materials/*.js`].
- UV set is chosen **per texture**, not per material: `texture.channel` — "`0` for `uv`, `1` for `uv1`, `2` for `uv2` and `3` for `uv3`", default `0` [V L: `src/textures/Texture.js:112-118`].
  - WebGLRenderer: `lightMapUv: HAS_LIGHTMAP && getChannel( material.lightMap.channel )` [V L: `src/renderers/webgl/WebGLPrograms.js:44-52, 284`]; vertex shader `vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy` [V L: `src/renderers/shaders/ShaderChunk/uv_vertex.glsl.js:19`], so the texture's own offset/repeat/rotation matrix is applied (`lightMapTransform`) [V L: `src/renderers/shaders/UniformsLib.js:49-53`, `src/renderers/webgl/WebGLMaterials.js:260-265`].
  - TSL / node materials: a texture node's default UV is `uv( this.value.channel )` [V L: `src/nodes/accessors/TextureNode.js:319`].
  - **Gotcha:** the default channel is 0. A lightmap texture must be given `texture.channel = 1` or it is sampled with `uv` (three's own `LightMapper` does exactly this: `this._renderTarget.texture.channel = 1`) [V L: `examples/jsm/lighting/LightMapper.js:83`].

### 1.2 How the lightmap enters shading

Classic WebGLRenderer (GLSL chunks):
- `vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity; irradiance += lightMapIrradiance;` — only inside `#if defined( RE_IndirectDiffuse )` [V L: `src/renderers/shaders/ShaderChunk/lights_fragment_maps.glsl.js:2-11`].
- That `irradiance` is then turned into indirect diffuse: `vec3 diffuse = irradiance * BRDF_Lambert( material.diffuseContribution ) * ( 1.0 - singleScattering - multiScattering );` [V L: `src/renderers/shaders/ShaderChunk/lights_physical_pars_fragment.glsl.js:625-650`], with `BRDF_Lambert = RECIPROCAL_PI * diffuseColor` [V L: `src/renderers/shaders/ShaderChunk/common.glsl.js:103-105`].
- So: **lightmap = indirect diffuse only**, multiplied by albedo/π and by the specular energy-compensation term. It contributes nothing to specular.
- AO: `reflectedLight.indirectDiffuse *= ambientOcclusion;` and, for STANDARD with an env map, `reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );` [V L: `src/renderers/shaders/ShaderChunk/aomap_fragment.glsl.js:5-21`; function at `lights_physical_pars_fragment.glsl.js:752-754`, cites the Frostbite PBR course notes]. So `aoMap` multiplies the lightmap contribution (all indirect diffuse) and indirect specular, never direct lights.
- `MeshBasicMaterial`: `reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;` [V L: `src/renderers/shaders/ShaderLib/meshbasic.glsl.js:90-91`].

WebGPURenderer / node materials:
- `NodeMaterial.setupLightMap()` returns `new IrradianceNode( materialLightMap )` when `material.lightMap` is set [V L: `src/materials/nodes/NodeMaterial.js:988-1000`]; `materialLightMap` = `lightMap.rgb * lightMapIntensity` [V L: `src/nodes/accessors/MaterialNode.js:408-418, 812`]; `IrradianceNode.setup` does `builder.context.irradiance.addAssign( this.node )` [V L: `src/nodes/lighting/IrradianceNode.js:38`].
- `PhysicalLightingModel.indirectDiffuse`: `irradiance.mul( diffuseBRDF ).mul( singleScattering.add( multiScattering ).oneMinus() )` [V L: `src/nodes/functions/PhysicalLightingModel.js:786-812`]. AO: `reflectedLight.indirectDiffuse.mulAssign( ambientOcclusion )`, `reflectedLight.indirectSpecular.mulAssign( aoNode )` (same Frostbite-style specular occlusion) [V L: same file `:904-928`].
- There is **no public `lightMapNode` property** on node materials; the hook is the overridable method `setupLightMap( builder )` (a returned `LightingNode` is pushed into the material's lighting list) [V L: `NodeMaterial.js:988-1046`]. `IrradianceNode`, `LightingNode`, `EnvironmentNode`, `AONode`, `LightsNode`, `PMREMNode` are all exported [V L: `src/nodes/Nodes.js:108-142`].
- `MeshBasicNodeMaterial` uses `BasicLightMapNode`, which multiplies by `1/π` [V L: `src/nodes/lighting/BasicLightMapNode.js`].

Unit convention (load-bearing):
- three expects the lightmap to hold **irradiance E, not divided by π**: LightMapper doc — "It stores linear diffuse irradiance in lux, without baked albedo, material ambient occlusion, or display exposure, and uses `uv1`. Values are not divided by pi, matching the runtime light map input." [V L: `examples/jsm/lighting/LightMapper.js:86-92`].
- Classic lightmaps store E/π ("irradiance with the 1/π factor baked in") [V https://therealmjp.github.io/posts/sg-series-part-1-a-brief-and-incomplete-history-of-baked-lighting-representations].
- Cycles' diffuse direct/indirect passes are "the intensity and color of light that hit a surface ... The color of the surface itself is not included" [V Blender manual source `manual/render/layers/passes.rst`]. For a Lambert surface that pass equals L_out/albedo = E/π [R-derived]. **Consequence: a Cycles "Diffuse, Color off" bake needs `lightMapIntensity = Math.PI` (or a ×π pre-multiply at conversion) to match Blender** [R-derived — confirm with a grey-card test scene before the full bake].

Double-counting hazards (all add into the same diffuse term):
- `AmbientLight`, `HemisphereLight`, `LightProbe` and probe grids all add to the same `irradiance` variable the lightmap adds to [V L: `src/renderers/shaders/ShaderChunk/lights_fragment_begin.glsl.js:226-270`; node side `src/nodes/lighting/{AmbientLightNode.js:29, HemisphereLightNode.js:81, LightProbeNode.js:68, LightsNode.js:345-347}`].
- An environment map ALSO adds diffuse: WebGL `iblIrradiance += getIBLIrradiance( geometryNormal )` [V L: `lights_fragment_maps.glsl.js:13-21`] which `RE_IndirectSpecular_Physical` turns into indirect diffuse [V L: `lights_physical_pars_fragment.glsl.js:671-720`]; TSL `EnvironmentNode` adds both `radiance` and `iblIrradiance` [V L: `src/nodes/lighting/EnvironmentNode.js:92-109`] and `indirectDiffuse = diffuse.mul( cosineWeightedIrradiance )` [V L: `PhysicalLightingModel.js:877-894`]. **A lightmapped material with `scene.environment`/`envMap` gets sky diffuse twice.** `envMapIntensity` scales diffuse and specular together, so it cannot fix this [V same lines]. Fix options in §5.3.

### 1.3 glTF

- `TEXCOORD_1 → 'uv1'` (also `_2 → uv2`, `_3 → uv3`) [V L: `examples/jsm/loaders/GLTFLoader.js:2334-2337`].
- A textureInfo `texCoord > 0` clones the texture and sets `texture.channel = mapDef.texCoord` [V L: `GLTFLoader.js:3521-3532`].
- `occlusionTexture → aoMap` (+ `strength → aoMapIntensity`) [V L: `GLTFLoader.js:3788-3794`]; with `texCoord: 1` the AO map can therefore live on the lightmap UV set.
- **GLTFLoader maps no lightmap extension.** The complete extension list is: KHR_binary_glTF, KHR_draco_mesh_compression, KHR_lights_punctual, KHR_materials_{clearcoat, diffuse_roughness, dispersion, ior, sheen, specular, transmission, iridescence, anisotropy, unlit, volume, emissive_strength}, KHR_texture_basisu, KHR_texture_transform, KHR_mesh_quantization, EXT_materials_bump, EXT_texture_webp, EXT_texture_avif, EXT_meshopt_compression, KHR_meshopt_compression, EXT_mesh_gpu_instancing [V L: `GLTFLoader.js:641-666`]. The string `lightMap` does not occur anywhere in the file [V L: grep].
- **Khronos registry (main, fetched today): no lightmap extension in any status** — not ratified, not EXT, not vendor, not in-progress. Only light-related entries: `KHR_lights_punctual`, `EXT_lights_ies`, `EXT_lights_image_based`. In-progress list: KHR_audio_graph, KHR_materials_subsurface, KHR_texture_procedurals, KHR_texture_video, KHR_accessor_float64, KHR_collision_shapes, KHR_physics_rigid_bodies, EXT_texture_procedurals_mx_1_39, KHR_materials_diffuse_transmission. No KTX/BC6H/ASTC texture extension other than `KHR_texture_basisu` [V https://raw.githubusercontent.com/KhronosGroup/glTF/main/extensions/README.md].
- Unregistered vendor conventions exist: `MOZ_lightmap` (Mozilla Hubs + hubs-blender-exporter), `WEBGI_materials_lightmap` (threepipe plugin) [R-snippet]. Stock GLTFLoader reads neither [V L: extension list above].
- `KHR_texture_basisu` permits only ETC1S / UASTC LDR payloads, so an HDR KTX2 lightmap cannot be referenced from core glTF [R].
- Practical carrier: glTF `extras` are copied to `object.userData` [V L: `GLTFLoader.js:2413-2419`]. Put `{ lightmap: "hall_A", ... }` there (or use a naming convention), load the KTX2 lightmaps separately and assign `material.lightMap` after load [R-derived].
- Blender's glTF exporter writing the second UV map as TEXCOORD_1 [R]. One 2026 write-up reports direct GLB export from 3ds Max "lost or scrambled the second UV channel" while FBX → Blender → glTF "kept UV2 intact", and needed a V flip on the baked maps [V https://maverickframe.com/blog/baked-lighting-three-js/ — third-party anecdote].

### 1.4 InstancedMesh / BatchedMesh

- No built-in per-instance lightmap UV scale/offset: no lightmap code in `src/objects/InstancedMesh.js`, `src/objects/BatchedMesh.js`, `src/nodes/accessors/InstanceNode.js`, `BatchNode.js`; no `lightMapScaleOffset`-like symbol anywhere in `src` or `examples/jsm` [V L: grep].
- The addons exclude them: `unwrapUVs` — "InstancedMesh and BatchedMesh are skipped with a warning" [V L: `examples/jsm/utils/unwrapUVs.js:5-9`]; `LightMapper.addObjects` — "Skinned and instanced meshes are not supported" [V L: `LightMapper.js:145`].
- TSL building block that exists: `instancedBufferAttribute( array, type )` and `instanceIndex` [V L: `src/nodes/accessors/BufferAttributeNode.js:448`, `src/nodes/core/IndexNode.js:161`]. A per-instance `vec4` scale/offset applied to `uv( 1 )` inside an overridden `setupLightMap` is the obvious route (Unity's `unity_LightmapST` pattern) [R-derived, untested].
- PlayCanvas documents the same structural constraint: "each lightmapped object requires its own unique lightmap texture" region, which is why batching and lightmaps conflict [V https://developer.playcanvas.com/user-manual/graphics/lighting/runtime-lightmaps/].
- Project consequence: instancing the ~20 m columns saves geometry but every instance still needs its own atlas rectangle; either write the per-instance ST node or merge columns into unique geometry [R-derived].

---

## 2. HDR lightmap encodings

### 2.1 What `KTX2Loader` at r187 actually does (read from source)

- Bundled transcoder is **Basis Universal v1.50**: last functional change to `examples/jsm/libs/basis` is "deps(basis): Upgrade to Basis Universal v1.50 (#29418)", 2024-09-16; the only later commit (2026-05-19, #33603) changed URL handling [V https://api.github.com/repos/mrdoob/three.js/commits?path=examples/jsm/libs/basis&sha=r187]. Upstream is at **v2.5** with eight codecs [V https://github.com/BinomialLLC/basis_universal/blob/master/README.md].
- The bundled wasm exports `cUASTC_HDR_4x4`, `cUASTC4x4`, `cETC1S` and targets `cTFBC6H`, `cTFASTC_HDR_4x4_RGBA`, `cTFRGBA_HALF`, `cTFRGB_HALF`, `cTFRGB_9E5`; it contains **no 6x6 HDR and no XUASTC symbols** [V L: `strings examples/jsm/libs/basis/basis_transcoder.wasm`].
- Loader-side codec enum: `BasisFormat = { ETC1S: 0, UASTC: 1, UASTC_HDR: 2 }` [V L: `examples/jsm/loaders/KTX2Loader.js:541-545`]. So the only Basis HDR codec three r187 can transcode is **UASTC HDR 4x4**. UASTC HDR 6x6i ("GPU Photo HDR") and XUASTC cannot be transcoded [V L, inferred from the two facts above].
- HDR transcode targets used by the loader, in priority order [V L: `KTX2Loader.js:868-899`]:
  1. `bptcSupported` → `TranscoderFormat.BC6H` → `RGB_BPTC_UNSIGNED_Format` + `HalfFloatType` (priority 1).
  2. otherwise → `TranscoderFormat.RGBA_HALF` → `RGBAFormat` + `HalfFloatType` (priority 100, uncompressed 64 bpp).
  - **RGB9E5 and ASTC HDR are not transcode targets** in the loader's table, although the wasm exports them [V L: `KTX2Loader.js:554-569, 868-899`].
- ASTC HDR is used only as a **no-transcode passthrough**: `isBasisHDR = vkFormat === VK_FORMAT_ASTC_4x4_SFLOAT_BLOCK_EXT && dfd.colorModel === 0xA7`; `needsTranscoder = vkFormat === VK_FORMAT_UNDEFINED || isBasisHDR && ! astcHDRSupported`; otherwise `createRawTexture()` uploads the ASTC blocks directly [V L: `KTX2Loader.js:488-507`].
- Capability detection [V L: `KTX2Loader.js:239-283`]:
  - **WebGPURenderer: `astcHDRSupported: false` hard-coded** with a link to gpuweb #3856; `bptcSupported: renderer.hasFeature( 'texture-compression-bc' )`. This applies to WebGPURenderer on either backend (the WebGL-2 fallback backend's `hasFeature` just maps feature names to GL extensions [V L: `src/renderers/webgl-fallback/WebGLBackend.js:2219-2233`]).
  - WebGLRenderer: `astcHDRSupported` = `WEBGL_compressed_texture_astc` present AND `getSupportedProfiles().includes( 'hdr' )`; `bptcSupported` = `EXT_texture_compression_bptc`.
- Non-Basis ("raw") KTX2 formats the loader accepts without transcoding [V L: `KTX2Loader.js:992-1110`]: `R16G16B16A16_SFLOAT`/`R32G32B32A32_SFLOAT` (and RG/R variants), **`E5B9G9R9_UFLOAT_PACK32` → `RGBFormat` + `UnsignedInt5999Type`**, `B10G11R11_UFLOAT_PACK32` → `UnsignedInt101111Type`, `ASTC_4x4_SFLOAT_BLOCK` and **`ASTC_6x6_SFLOAT_BLOCK`** (HalfFloatType), BC1/3/4/5/7, ETC2/EAC, PVRTC. Zstd supercompression is supported for these [V L: `:1133-1175`]. BC6H is **not** in the raw table (BC6H only arrives via transcoding) [V L: same table].
  - A raw ASTC HDR 6x6 file has **no fallback**: it is uploaded as ASTC or fails; there is no transcode path for it [V L: logic at `:495-507`].
  - Raw uncompressed textures come back with `minFilter`/`magFilter = NearestFilter` (or NearestMipmapNearest) — set `LinearFilter` yourself for a lightmap [V L: `KTX2Loader.js:1232-1243`].
- Cube maps: `container.faceCount === 6` → `CompressedCubeTexture` on both paths [V L: `KTX2Loader.js:454, 1248`], so HDR reflection probes can also ship as UASTC HDR 4x4 KTX2.
- Renderer back ends accept the results: WebGPU `RGB_BPTC_UNSIGNED_Format → BC6HRGBUFloat`, `UnsignedInt5999Type → RGB9E5UFloat` [V L: `src/renderers/webgpu/utils/WebGPUTextureUtils.js:1546-1547, 1701-1702`]; WebGL `COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT`, `RGB9_E5` [V L: `src/renderers/webgl/WebGLUtils.js:15, 163-171`, `WebGLTextures.js:226`].
- Colour space comes from the KTX2 DFD (BT.709 + linear → `LinearSRGBColorSpace`) [V L: `KTX2Loader.js:1296-1320`].

### 2.2 Basis Universal upstream (for the encoder side)

- v2.5 codecs, "in the order they were implemented": ETC1S; UASTC LDR 4x4; UASTC HDR 4x4; ASTC HDR 6x6; UASTC HDR 6x6 Intermediate ("6x6i", "GPU Photo HDR"); ASTC LDR 4x4–12x12; XUASTC LDR 4x4–12x12; XUBC7 [V Basis README].
- HDR bitrates: UASTC HDR 4x4 = 8 bpp; ASTC HDR 6x6 = 3.56 bpp ("or less with RDO+Zstd"); 6x6i ≈ 1.75–3.0 bpp on disk [V Basis README].
- HDR targets: ASTC HDR 4x4 (from UASTC HDR 4x4 only), ASTC HDR 6x6 (from 6x6 sources only), BC6H unsigned 8 bpp (from either), RGB/RGBA half 48/64 bpp, RGB9E5 32 bpp [V Basis README].
- "UASTC HDR 4x4 is standard ASTC": "no transcoding at all is required on devices or APIs that support ASTC HDR" [V Basis README]. Licence Apache-2.0 [V Basis README; three's `examples/jsm/libs/basis/README.md`].
- KTX-Software 5.0 `ktx create`: inputs EXR/PNG/raw; `--encode` ∈ {`basis-lz`, `uastc`/`uastc-ldr-4x4`, `uastc-hdr-4x4`, `uastc-hdr-6x6i`}; float `--format` values named on the page are `R16G16B16_SFLOAT`, `R16G16B16A16_SFLOAT`; `--zstd 1..22`; `--generate-mipmap` [V https://github.khronos.org/KTX-Software/ktxtools/ktx_create.html]. The page does not list `E5B9G9R9_UFLOAT_PACK32` or BC6H as creatable formats [V same page — absence]. KTX-Software licence Apache-2.0 [R].
- Open risk: whether a UASTC HDR 4x4 `.ktx2` written by basisu 2.x / KTX-Software 5.0 has exactly the header three expects (vkFormat `ASTC_4x4_SFLOAT_BLOCK`, DFD colour model `0xA7`) and decodes in the v1.50 transcoder [R — test with one file before committing the pipeline].

### 2.3 What browsers expose (2026)

Web3D Survey, fetched today (percent of tested browsers; pages give no date range):

| Capability | Overall | Windows | macOS | Linux | Android | iOS | ChromeOS |
|---|---|---|---|---|---|---|---|
| WebGL2 `EXT_texture_compression_bptc` (BC6H/BC7) | 85.85 | 99.72 | 86.69 | 94.62 | 24.46 | 56.1 | 80.42 |
| WebGL2 `WEBGL_compressed_texture_astc` | 47.22 | 3.34 | 93.78 | 78.13 | 99.78 | 99.81 | 98.74 |
| WebGPU `texture-compression-bc` | 87.88 | 99.99 | 89.79 | 85.86 | 36.03 | 58.05 | 80.23 |
| WebGPU `texture-compression-astc` | 44.46 | 0.04 | 95.7 | 55.51 | 99.84 | 99.93 | 98.69 |

[V https://web3dsurvey.com/webgl2/extensions/EXT_texture_compression_bptc, .../WEBGL_compressed_texture_astc, https://web3dsurvey.com/webgpu/features/texture-compression-bc, .../texture-compression-astc]

Reading it:
- macOS: BC on ~87–90 % and ASTC on ~94–96 % of Macs → Apple-Silicon Macs expose **both** families (the ASTC share on macOS is essentially the Apple-Silicon share) [V numbers; interpretation R].
- iOS: BC on only ~56–58 % of devices. ANGLE's Metal back end gates BC on `[device supportsBCTextureCompression]`, available from iOS 16.4 [V https://raw.githubusercontent.com/google/angle/main/src/libANGLE/renderer/metal/DisplayMtl.mm]. Which SoCs return true [R: A15 and later].
- **ASTC HDR in WebGL:** `WEBGL_compressed_texture_astc.getSupportedProfiles()` returns `"ldr"` and/or `"hdr"`, mapping 1:1 to `GL_KHR_texture_compression_astc_{ldr,hdr}` [V https://raw.githubusercontent.com/KhronosGroup/WebGL/main/extensions/WEBGL_compressed_texture_astc/extension.xml]. ANGLE-Metal: "Enable ASTC HDR, requires MTLGPUFamilyApple6" — `if (supportsAppleGPUFamily(6) && textureCompressionAstcLdrKHR) textureCompressionAstcHdrKHR = true` [V ANGLE `DisplayMtl.mm`]. Apple GPU family 6 = A13; M-series Macs are family 7+ [R]. A gpuweb comment reports on iPhone XS (A12) "ASTC HDR texture uploads fine, but renders as magenta" [V https://github.com/gpuweb/gpuweb/issues/3856, comment 2026-03-24]. Android: Mali exposes the HDR profile, Adreno support is patchy by generation [R — gpuinfo.org page returned an empty table today, unverified].
- **ASTC HDR in WebGPU: does not exist.** `texture-compression-astc-hdr` is still an open proposal (gpuweb #3856, opened 2023-02-22, Milestone 3). Latest maintainer comment 2026-10-22: "I guess we do need to add these formats"; 2026-03-24: "it will take a bunch of time to roll out to users" [V https://github.com/gpuweb/gpuweb/issues/3856]. Hence three's hard-coded `astcHDRSupported: false`.
- Net effect for an HDR (UASTC HDR 4x4) lightmap through three r187's KTX2Loader:

| Device / renderer | GPU format obtained | bpp |
|---|---|---|
| Windows, any renderer | BC6H | 8 |
| Apple-Silicon Mac, WebGPURenderer | BC6H (transcoded) | 8 |
| Apple-Silicon Mac, WebGLRenderer | ASTC HDR 4x4 passthrough if the browser reports the `hdr` profile, else BC6H | 8 |
| iPhone, WebGLRenderer, A13+ | ASTC HDR 4x4 passthrough | 8 |
| iPhone, WebGPURenderer | BC6H if `texture-compression-bc` (~58 %), else **RGBA16F** | 8 / 64 |
| Android, WebGLRenderer | ASTC HDR if `hdr` profile, else BC6H if bptc (~24 %), else **RGBA16F** | 8 / 64 |
| Android, WebGPURenderer | BC6H if bc (~36 %), else **RGBA16F** | 8 / 64 |

[R-derived from the verified loader logic in §2.1 and the survey numbers; per-device rows not tested on hardware]

### 2.4 Memory per format

| Format | bpp | 2048² (no mips / +mips) | 4096² (no mips / +mips) |
|---|---|---|---|
| BC6H, ASTC HDR 4x4, BC7, ASTC LDR 4x4 | 8 | 4.0 / 5.3 MiB | 16.0 / 21.3 MiB |
| ASTC 6x6 (LDR or HDR) | 3.56 | 1.8 / 2.4 MiB | 7.1 / 9.5 MiB |
| RGB9E5 | 32 | 16.0 / 21.3 MiB | 64.0 / 85.3 MiB |
| RGBA16F | 64 | 32.0 / 42.7 MiB | 128.0 / 170.7 MiB |

[V arithmetic; bpp values V from Basis README and Unity's lightmap table]. Note 2048² RGB9E5 costs the same as 4096² BC6H.

### 2.5 LDR-packed encodings vs real HDR formats

- Unity's definitions [V https://docs.unity.com/en-us/engine/current/manual/lighting-overview/direct-and-indirect-lighting/lightmap-data/lightmaps-technical-information, Unity 6000.7]:
  - RGBM: colour in RGB, multiplier in A; range 0–34.49 linear (0–5 gamma).
  - dLDR: maps [0,2] to [0,1], clamps above; used on mobile "because hardware compression produces poor-looking artifacts when using RGBM".
  - HDR: no encoding; BC6H on desktop, RGB9E5 on iOS/tvOS, ASTC HDR on Android. "BC6H has no color banding, uses the same memory as DXT5, and needs no decode step".
  - Per-platform table: desktop RGBM/DXT5 8 bpp or HDR/BC6H 8 bpp; iOS RGBM/ASTC 3.56 bpp or HDR/RGB9E5 32 bpp; Android RGBM ASTC 3.56 or ETC2 8 bpp, HDR ASTC HDR 3.56 bpp.
- RGBD (1/d in alpha), LogLuv (luminance log-encoded over two channels), RGBE (shared exponent in alpha, Radiance .hdr): RGBE and LogLuv do not survive hardware bilinear filtering or block compression of the exponent channel; RGBM/RGBD filter approximately and are the usual block-compressed choices [R].
- three r187 has no RGBM/RGBD/LogLuv decoding in core (no such constants in `src/constants.js`) and ships no `RGBMLoader`/`LogLuvLoader`; HDR-capable loaders present: `HDRLoader`/`RGBELoader`, `EXRLoader`, `UltraHDRLoader`, `KTX2Loader` [V L: grep of `src/constants.js`, `ls examples/jsm/loaders`]. An RGBM lightmap therefore needs a custom decode: in TSL via an overridden `setupLightMap`, in WebGLRenderer via `onBeforeCompile` on the `lights_fragment_maps` chunk [R-derived].
- `UltraHDRLoader`/`EXRLoader`/`HDRLoader` decode to half/float RGBA on the CPU, i.e. 64 bpp in GPU memory: small download, heavy VRAM, not suitable for multi-4k lightmap sets [R].

### 2.6 Recommended encoding (2026) with fallback

1. **Primary: KTX2, UASTC HDR 4x4, linear BT.709, with zstd.** GPU side BC6H (8 bpp) or ASTC HDR 4x4 (8 bpp); filterable; no shader decode; the only Basis HDR codec r187 can read [V §2.1].
2. **Fallback when neither `bptcSupported` nor `astcHDRSupported`** (the loader would otherwise allocate RGBA16F at 64 bpp): ship a second variant and pick it at runtime by reading `ktx2Loader.workerConfig` after `detectSupport()`:
   - **RGBM8 in UASTC LDR** (→ ASTC 4x4 / BC7 / ETC2, 8 bpp, transcodes everywhere), decoded in the lightmap node; or
   - **half-resolution RGB9E5** raw KTX2 + zstd (same VRAM as full-res BC6H, no shader change, but 4x fewer texels and the encoder tooling for `E5B9G9R9` is not confirmed in `ktx create` [V absence on the page]).
3. Do NOT use ASTC HDR 6x6 or UASTC HDR 6x6i with r187: no transcoder support / no fallback [V §2.1].
4. Re-evaluate when three updates the bundled transcoder (still v1.50 at r187 [V]) or when WebGPU gains `texture-compression-astc-hdr` [V open].

---

## 3. Directional lightmaps for normal-mapped stone

### 3.1 Options (definitions)

- **Plain irradiance lightmap:** one value per texel; "pure ambient lighting would look very flat compared to areas using dynamic lighting" because the normal map has nothing to respond to [V MJP SG-series part 1, 2016-10-10].
- **Radiosity Normal Mapping / HL2 basis (Valve):** baker "compute[s] 3 values instead of 1", one per vector of a fixed tangent-space basis; runtime blends the three by the cosine to the normal-mapped direction. Specular from it is poor ("lose out on a ton of your specular response") [V MJP]. Cost: 3 HDR lightmaps.
- **Dominant-direction ("Directional" mode, Unity):** two textures; the second "stores the dominant light direction, along with a factor describing how much of the total light received comes from that dominant direction"; "requires about twice as much video memory"; "this mode doesn't preserve specular response" [V Unity directional-mode page + lightmaps reference]. Decode is a half-Lambert on the stored direction [R].
- **Ambient + Highlight Direction (AHD):** ambient colour + one directional colour + direction; known interpolation artefacts [R; not covered by the MJP page fetched].
- **L1 spherical-harmonic lightmaps:** 4 coefficients per colour channel; Geomerics' non-linear irradiance reconstruction (Graham Hazel) gives "less ringing and better contrast" [V MJP, 2019-08-06 update]. Frostbite and Bakery "SH" mode use L1 [R]. Bakery: RNM needs three maps, per-pixel SH four [R-snippet]. "MonoSH" = colour L0 + one monochrome L1 vector, i.e. two textures [R].
- **Luminance-only L1 packing** used by a three.js-adjacent WebGPU engine: "L00 = YCoCg, L1_1 = Y, L10 = Y, L11 = Y" (Metro-Exodus style), i.e. directional intensity without directional chroma [V https://discourse.threejs.org/t/directional-light-mapping-in-webgpu/82383, May 2025].
- PlayCanvas' runtime lightmapper offers "Color and Direction": "Only a single direction can be baked, which leads to complexity when multiple lights overlap" [V PlayCanvas runtime-lightmaps page].

### 3.2 Baking them from Blender Cycles

- Cycles has no directional/SH lightmap bake type; bake types are Combined, AO, Shadow, Diffuse/Glossy/Transmission (+ Normal, UV, Roughness, Emit, etc.) [V Blender manual source `manual/render/cycles/baking.rst`].
- The Lightmapper's README lists no directional/SH output [V https://raw.githubusercontent.com/Naxela/The_Lightmapper/master/README.md]. No free add-on producing RNM/SH lightmaps was found today; a paid one ("Baker: GPU Lightmapper") advertises a light-direction texture [R-snippet] — excluded (paid).
- Workable route [R-derived, needs a prototype]: bake the same "Diffuse, Color off" pass several times with the material's Normal input overridden by a constant tangent-space normal (Normal Map node fed a constant colour): once with the flat normal (0,0,1) and once per HL2 basis vector b1=(√(2/3),0,1/√3), b2=(−1/√6,1/√2,1/√3), b3=(−1/√6,−1/√2,1/√3). Because Cycles shades with the shader normal, each bake is the irradiance for that tilted normal. Fit per texel E(n) ≈ a + b·n: a = (ΣE_i − √3·E_flat)/(3 − √3), b = Σ(E_i − a)·b_i. Requires the same tangent basis (MikkTSpace on UV0) at bake and runtime [R].
  - Store compactly as: LM0 = E_flat (the ordinary HDR lightmap) plus one LDR RGB vector v = b_lum / E_flat,lum (luminance-weighted, tangent space, range about ±2). Runtime: `E = LM0 * max( 0, 1 + dot( v, n_tangent − vec3(0,0,1) ) )`. With a flat normal map this is exactly the plain lightmap, so the feature degrades gracefully and can be dropped per quality tier [R-derived].
  - Cost: 4 bakes instead of 1; one extra 8 bpp LDR texture (BC7/ASTC), which may be half resolution.
- EEVEE "Light Probe Volume" bakes are stored on the probe data-block; no documented Python accessor for the coefficients was found [R-snippet: docs.blender.org API pages + devtalk thread].

### 3.3 Consuming them in three

- TSL: subclass `MeshStandardNodeMaterial`, override `setupLightMap( builder )` and return `new IrradianceNode( customNode )` where `customNode` combines `texture( lm0, uv( 1 ) )`, the direction texture and the tangent-space normal sample [V hook: `NodeMaterial.js:988-1046`; pattern R-derived, untested].
- Classic WebGLRenderer: `material.onBeforeCompile`, replace the `#include <lights_fragment_maps>` lightmap lines (`lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity`) with the directional evaluation; the tangent-space normal must be made available before the TBN transform [V chunk text: `lights_fragment_maps.glsl.js:4-11`; patch R-derived, untested].
- Open-source three.js implementation: **none found**. The forum thread above is a showcase of a closed engine ("Shade") and shows no shader code [V thread]. three's own `LightMapper` bakes plain irradiance only [V L: `LightMapper.js:6-25`].

---

## 4. Irradiance volumes / light-probe grids (r184–r187 addons)

### 4.1 History

| Date | PR | What | Release |
|---|---|---|---|
| 2026-04-16 | #33125 (mrdoob) | "LightProbeGrid: Add position-dependent diffuse Global Illumination" (WebGLRenderer first) | r184 |
| 2026-05-27 | #33657 | indirect bounces option on `bake()` | r185 |
| 2026-06-30 / 07-01 | #33911, #33913 | rename to `LightProbeGridWebGL`; add WebGPURenderer version | r186 |
| 2026-08-31 | #34402 (Mugen87) | `VXGINode`: voxel cone tracing for diffuse GI | r186 |
| 2026-09-07 | #34486 | incremental (ranged) baking | r186 |
| 2026-10-20..29 | #34909, #35150, #35145, #35265, #34798, #35268 | batched capture (~4x), SH projection in row blocks, faster multi-bounce, probes at cell centres, "only sample the last grid that contains the fragment", bounds margin | r187 |
| 2026-10-23 | #34991 (bhouston), #34944 | `LightMapper` diffuse baker; `unwrapUVs` atlas generator | r187 |

[V https://api.github.com/repos/mrdoob/three.js/commits?path=examples/jsm/lighting&sha=r187, https://api.github.com/repos/mrdoob/three.js/pulls/33125 (milestone r184), .../pulls/34991 (milestone r187), releases API changelogs]

Examples at r187: `webgl_lightprobes`, `webgl_lightprobes_complex`, `webgl_lightprobes_sponza`, `webgpu_lightprobes`, `webgpu_lightprobes_complex`, `webgpu_lightprobes_sponza`, `webgpu_lightmap_baking`, `webgpu_materials_lightmap`, `webgpu_unwrap`, `webgpu_vxgi`, `webgpu_vxgi_sponza` [V https://raw.githubusercontent.com/mrdoob/three.js/r187/examples/files.json].

### 4.2 `LightProbeGrid` (WebGPURenderer) and `LightProbeGridWebGL`

- What it is: "A 3D grid of L2 Spherical Harmonic irradiance probes that provides position-dependent diffuse global illumination." The grid `extends Light`; "adding it to the scene applies its baked irradiance to every lit node material automatically" [V L: `examples/jsm/lighting/LightProbeGrid.js:352-368`]. WebGL twin: `LightProbeGridWebGL extends Light`, "can only be used with WebGLRenderer" [V L: `examples/jsm/lighting/LightProbeGridWebGL.js:60-88`]. The WebGL sampling code is in core shader chunks (`NUM_LIGHT_PROBE_GRIDS`, `probesSH[]`), not an `onBeforeCompile` patch [V L: `src/renderers/shaders/ShaderChunk/lightprobes_pars_fragment.glsl.js`, `lights_fragment_begin.glsl.js:246-268`, `src/renderers/WebGLRenderer.js:2791-2815`].
- Storage: one RGBA half-float 3D texture (`RenderTarget3D`, `HalfFloatType`, linear filtering, no mips) of size `nx × ny × 7·(nz + 2)`: nine RGB L2 coefficients packed into seven RGBA sub-volumes stacked along Z, each with one padding slice at both ends [V L: `LightProbeGrid.js:871-890`, `examples/jsm/tsl/lighting/LightProbeGridNode.js:5-50`, `lightprobes_pars_fragment.glsl.js:4-72`].
  - Size limit consequence: `7·(nz+2)` must fit the device's max 3D texture size, so keep the long axis of the hall on X or Y, not Z [R-derived]. Memory is trivial: a 30×8×10 grid is 20 160 texels ≈ 0.16 MB [V arithmetic].
- Constructor: `new LightProbeGrid( width, height, depth, widthProbes, heightProbes, depthProbes )`, centred on `position`; probes sit at cell centres; default counts = rounded size in world units; `priority` decides which grid lights a fragment where grids overlap ("on ties, the most recently created grid wins") [V L: `LightProbeGrid.js:370-447`].
- Baking is **in-browser only**: `bake( renderer, scene, { cubemapSize = 8, near = 0.1, far = 100, bounces = 0, start, count, pass } )` renders cube faces at each probe (8 probes × 6 faces per render via `ArrayCamera`), projects to L2 SH on the GPU with exact solid-angle weights, and repacks — "zero CPU readback" [V L: `LightProbeGrid.js:38-150, 511-678`]. It requires `WebGPURenderer` and `await renderer.init()` [V L: `:540-551`]. Extra `bounces` re-capture the scene lit by the previous pass. Shadow maps are rendered once per bake; shadow-casting `SunLight`s are temporarily swapped for fitted directional lights because their cascades are view-fitted [V L: `:522-524, 632-647`, `examples/jsm/lighting/LightProbeGridUtils.js:11-88`].
  - `far` defaults to 100 — too short for a 150 m hall; set it [V default; consequence R-derived].
  - Incremental use, from the official example: `probes.bake( renderer, scene, { cubemapSize: 32, near: 0.05, far: probeFar, start: bakeIndex, count, pass: bakePass } )` with `count = Math.min( 16, totalProbes - bakeIndex )` per frame [V https://raw.githubusercontent.com/mrdoob/three.js/r187/examples/webgpu_lightprobes_sponza.html].
- Sampling: world position offset along the normal by half a probe spacing, clamped to the outermost probe centres, hardware trilinear, L2 irradiance evaluation, `max( 0 )`; **7 3D-texture samples per lit fragment** [V L: `LightProbeGridNode.js:22-79`, `lightprobes_pars_fragment.glsl.js:28-89`].
- **No visibility / leak handling à la DDGI.** There is no depth/visibility data in the atlas and no occlusion test; the only mitigation is the half-cell normal offset and the per-grid bounds + priority [V L: whole of `LightProbeGridNode.js` and `lightprobes_pars_fragment.glsl.js`]. The VXGI doc itself says VXGI gives "better overall lighting quality with less light bleeding" than `LightProbeGrid` [V L: `examples/jsm/lighting/vxgi/VXGINode.js` class doc].
- **No per-object opt-out.** WebGL: `numLightProbeGrids` is a program parameter for every lit material [V L: `src/renderers/webgl/WebGLPrograms.js:365`, `WebGLRenderer.js:2791`]. WebGPU: the grid is a scene light; opt a material out by giving it its own light list, `material.lightsNode = lights( [ sun ] )` [V L: `NodeMaterial.js:97-103, 1110-1121`, `src/nodes/lighting/LightsNode.js:495`].
  - **Lightmapped meshes inside a grid get lightmap + grid irradiance (double).** [V both add to `irradiance`, §1.2]
- Free-standing evaluation: `lightProbeGridIrradiance( grid, position, normal )` returns the irradiance node outside the lighting context (used by `LightMapper`) [V L: `LightProbeGridNode.js:82-97`].
- Debug: `LightProbeGridHelper` (WebGPU) / `LightProbeGridHelperWebGL` [V L: `examples/jsm/helpers/`].
- **Offline bake → load: not supported out of the box.** No `toJSON`/`fromJSON`/import in `LightProbeGrid.js` [V L: grep]; searches found no PR for it [R-snippet]. It is feasible by hand because `grid.texture` is a plain public property read each frame (WebGL) / at node build (WebGPU): build a half-float RGBA `Data3DTexture` in the documented layout (channels: `(c0.rgb,c1.r) (c1.gb,c2.rg) (c2.b,c3.rgb) (c4.rgb,c5.r) (c5.gb,c6.rg) (c6.b,c7.rgb) (c8.rgb,0)`; raw radiance SH coefficients in three's SH order; padding slices duplicated) and assign it [V layout L: `LightProbeGrid.js:186-200`, `LightProbeGridWebGL.js:713-720`; the assignment trick R-derived, untested]. A Blender exporter would have to be written (render small panoramas per probe in Cycles, project to SH); Blender's own probe-volume data has no known Python accessor [R-snippet].
- WebGL-2 fallback backend: the class doc says "WebGPURenderer version" without the "WebGPU backend only" restriction that VXGI carries [V L]; whether `bake()` runs on the WebGL-2 backend was not tested [R].

### 4.3 `LightMapper` (r187)

- "Bakes indirect diffuse irradiance into a light map. The irradiance is defined by a function that returns a TSL node for a world-space position and normal ... e.g. a LightProbeGrid via `lightProbeGridIrradiance()` or a prepared VXGIVolume via `vxgiIrradiance()`"; rasterises meshes in UV space with sub-texel jitter, accumulates ("Bake at most 256 samples"), fills two texels of chart padding; "This class can only be used with WebGPURenderer"; optional `lights` option adds direct lights [V L: `examples/jsm/lighting/LightMapper.js:6-49`].
- It is a real-time-GI-to-lightmap baker, not a path tracer and not an importer. Its quality ceiling is the probe grid or voxel volume feeding it. It does not replace Cycles for photoreal GI [V what it does; judgement R].
- `unwrapUVs( root, { attribute: 'uv1', mode: 'lightmap', resolution: 1024, padding: 4, texelsPerUnit } )` generates a world-space-density atlas in JS (potpack) [V L: `examples/jsm/utils/unwrapUVs.js:5-37`].

### 4.4 `lighting/vxgi/`

- `VXGINode`/`VXGIVolume`: voxelises the scene (compute shader, dense anisotropic mip chain), injects direct lights from their shadow maps, cone-traces diffuse GI + AO per pixel; resolution ≤ 256; objects "should stay static"; "more expensive and therefore less suitable for performance restricted use cases"; "can only be used with WebGPURenderer and a WebGPU backend" [V L: `examples/jsm/lighting/vxgi/VXGINode.js`, `VXGIVolume.js:77`].
- Not relevant as a shipping path here (no WebGL-2 fallback, cost); potentially useful as a look-dev preview [R].

---

## 5. Reflection probes

### 5.1 Box projection

- **Built into TSL core:** `getParallaxCorrectNormal( normal, cubeSize, cubePos )` — "computes a parallax corrected normal which is used for box-projected cube mapping (BPCEM)"; usage `material.envNode = pmremTexture( renderTarget.texture, getParallaxCorrectNormal( reflectVector, vec3( 200, 100, 100 ), vec3( 0, - 50, 0 ) ) )` [V L: `src/nodes/functions/material/getParallaxCorrectNormal.js`, exported at `src/nodes/TSL.js:183`]. Fixed in r186 (#34007) and r187 (#35049) [V releases API].
- Official example: `webgpu_materials_envmaps_bpcem` — a `CubeCamera` renders a `CubeRenderTarget( 512 )` (HalfFloat, mipmapped) once, then `pmremTexture( rt.texture, getParallaxCorrectNormal( reflectVector, vec3( 200, 200, 100 ), vec3( 0, - 50, 0 ) ) )` [V https://raw.githubusercontent.com/mrdoob/three.js/r187/examples/webgpu_materials_envmaps_bpcem.html].
- The box is an axis-aligned world-space box given by size + centre; no rotation parameter [V L: function body].
- **Classic WebGLRenderer: not built in** — no box-projection code in `envmap_physical_pars_fragment.glsl.js` or anywhere in `src/renderers/shaders` [V L: grep], and r187's example list has no WebGL parallax-corrected env-map example [V files.json]. It needs an `onBeforeCompile` patch of the reflection vector [R].
- `GroundedSkybox` is a skybox-geometry trick, not a probe [R].

### 5.2 Multiple local probes

- No reflection-probe object, no per-region probe selection and no probe blending in r187: no `ReflectionProbe`-like class in `src` or `examples/jsm` [V L: grep]. Mechanism available: a different `envNode` (TSL) or `envMap` (classic) per material; `scene.environment` is one global map [V L: `NodeMaterial.js:964-980`, `src/renderers/webgl/WebGLPrograms.js:58-61`].
- Blending two probes per pixel is expressible in TSL (`mix()` of two `pmremTexture` nodes by a world-space weight) at the cost of doubling the PMREM fetches [R-derived, untested].
- Cost: PMREM is generated per cube map at load; r187 changed storage — "PMREMGenerator: Replace the CubeUV atlas with cube render targets (#34585)" [V releases API]. Per-probe memory scales with face size² × 6 × 8 bytes × ~1.33 [R]. Box projection adds a handful of ALU instructions and no texture fetch [V L: function body].
- Probes can be captured at load from the lightmapped scene (`CubeCamera`, as in the example) or shipped pre-rendered; KTX2Loader handles 6-face cubes including UASTC HDR [V §2.1].

### 5.3 Avoiding diffuse double-counting with probes

- `MeshStandardNodeMaterial.setupEnvironment()` wraps any env node in `EnvironmentNode`, which adds radiance AND `iblIrradiance` [V L: `src/materials/nodes/MeshStandardNodeMaterial.js:106-118`, `EnvironmentNode.js:92-109`].
- TSL fix: subclass and override `setupEnvironment( builder )` to return a custom `LightingNode` that only does `builder.context.radiance.addAssign( ... )` — `setupMaterialLightings` pushes any returned node with `isLightingNode` unchanged [V hook L: `NodeMaterial.js:1006-1022`; the custom node R-derived, untested].
- WebGL fix: `onBeforeCompile`, after `#include <lights_fragment_maps>` add `#ifdef USE_LIGHTMAP \n iblIrradiance = vec3( 0.0 ); \n #endif` (and before it `irradiance = vec3( 0.0 );` to drop ambient/probe/grid irradiance on lightmapped materials) [R-derived from the chunk order, untested].

### 5.4 `ImportanceSampledEnvironment`

- `examples/jsm/tsl/display/ImportanceSampledEnvironment.js`: "HDR environment importance sampling (CDF tables + MIS) for screen-space effects", adapted from three-gpu-pathtracer [V L: file header]. It serves SSR/SSGI-style passes, not local reflection probes. **Not relevant** to this lighting model [V purpose; judgement R].

---

## 6. Mixing baked lightmaps with a real-time sun

### 6.1 Standard schemes (Unity terminology, verified)

[V https://docs.unity.com/en-us/engine/current/manual/lighting-overview/lighting-light-sources/components/configuring/lighting-mode/lighting-mode]

| Mode | Baked | Real-time |
|---|---|---|
| Baked Indirect | indirect lighting | direct lighting, specular, all shadows (static + dynamic) up to shadow distance |
| Shadowmask | indirect + static-object shadows in shadow-mask textures | direct lighting, specular, dynamic-object shadows |
| Distance Shadowmask | indirect + static shadows beyond shadow distance | direct, specular, static + dynamic shadows within shadow distance ("most performance impact") |
| Subtractive | indirect + direct on static objects + static shadows, all in the lightmap | direct + specular on dynamic objects only; "low-fidelity shadows", baked and real-time shadows "might not blend correctly" |

### 6.2 Why "indirect + sky in the lightmap, sun direct in real time" does not double up in three

- Direct lights go through `RE_Direct`/`lightingModel.direct`; the lightmap goes through `irradiance` → indirect diffuse. They are separate accumulators [V L: `lights_fragment_begin.glsl.js`, `PhysicalLightingModel.js`]. If the lightmap excludes the sun's direct term, nothing is counted twice [R-derived].
- Remaining doubling sources are the env-map diffuse and any ambient/hemisphere/probe light (§1.2, §5.3).

### 6.3 Baking "indirect + sky only" in Cycles

- Bake type **Diffuse** with contribution toggles **Direct**, **Indirect**, **Color**: "If only Color is selected you get the pass color ... If Color is not selected, you get the direct and/or indirect contributions in gray-scale. If Color and either Direct or Indirect are selected, you get the direct and/or indirect contributions colored." [V Blender manual source `manual/render/cycles/baking.rst`]. (The manual's "gray-scale" wording aside, the pass is the lighting without the surface colour [V `passes.rst`: "The color of the surface itself is not included"].)
- "Cycles uses the render settings (samples, bounces, ...) for baking." [V `baking.rst`]
- Recipe [R-derived from the above; two bakes summed in float EXR]:
  1. Sun + sky enabled, Diffuse, **Indirect only**, Color off → all bounced light (sun bounce + sky bounce).
  2. Sun lamp disabled (and the sky texture's sun disc off), Diffuse, **Direct only**, Color off → direct sky light.
  3. Lightmap = (1) + (2). The sun's direct term is in neither.
- Light Groups exist in Cycles ("a limited Combined render pass where the scene is only illuminated by certain lights"; lights and the World can be assigned) but are described as render passes; the bake panel exposes no light-group selector [V `passes.rst`, `baking.rst` — absence]. Hence the two-bake approach rather than light groups [R].
- Optional baked sun visibility (shadow mask) for the Shadowmask scheme: one more bake with only the sun enabled, Diffuse Direct, normalised by the unshadowed value, stored as a single channel [R-derived]. Cycles also has a "Shadow" bake type ("Bakes shadows and lighting") [V `baking.rst`].

### 6.4 Real-time sun in three r187

- `DirectionalLight` with a shadow map, or addon `SunLight` — "casts Cascaded Shadow Maps (CSM) via SunLightShadow, suited for lighting large scenes"; "not a good fit for small, bounded scenes"; for WebGPURenderer register `SunLight.registerNode( SunLightNode )` [V L: `examples/jsm/lights/SunLight.js:4-33`]. Added in r186 for both renderers (#34221, #34259), cascade count reduced to 2 [V releases API].
- `light.shadow.autoUpdate` / `needsUpdate` exist [V L: `src/lights/LightShadow.js:148-158`]: with a fixed sun and static architecture a single `DirectionalLight` shadow map can be rendered once and reused. `SunLight` cascades are view-fitted each render and cannot be frozen [V L: `LightProbeGridUtils.js:11-16`].
- Shadow-mask hook (TSL): `material.receivedShadowNode = Fn( ( [ shadow ] ) => ... )` post-processes the received shadow value per material; applied inside `ShadowNode` only when the light casts shadows and the object receives them [V L: `NodeMaterial.js:296-315`, `src/nodes/lighting/ShadowNode.js:620-627`, `src/nodes/lighting/AnalyticLightNode.js:199-262`]. Multiplying by a baked mask sampled on `uv( 1 )` gives the Shadowmask mode [R-derived, untested]. No equivalent switch in the classic renderer without shader patching [R].

### 6.5 Baked AO, specular occlusion, bent normals

- A Cycles lightmap already contains occlusion at lightmap scale. `aoMap` multiplies all indirect diffuse including the lightmap [V §1.2], so a scene-wide baked AO map on top would darken twice. LightMapper states the rule: "Do not include material ambient occlusion, base color, or exposure in the source irradiance. Material occlusion is applied once at runtime." [V L: `LightMapper.js:22-24`]. Use `aoMap` only for the tiling material's micro-occlusion (UV0) [R-derived].
- Specular occlusion: both renderers derive it from AO and roughness (`computeSpecularOcclusion`, Lagarde/Frostbite) and apply it to indirect specular [V L §1.2]. Nothing ties reflection-probe intensity to the lightmap; scaling probe radiance by a lightmap-luminance ratio is a custom node [R].
- Bent normals: `bentNormalView` in TSL is the anisotropy bent normal, not an AO bent normal [V L: `EnvironmentNode.js:8, 88-90`]. No baked-bent-normal input in any three material [V L: grep]. Cycles has no bent-normal bake type [V `baking.rst` list]. Not recommended here; the directional term of §3 covers the same need [R].

---

## 7. Blender-side tooling (December 2026)

- **Current Blender: 5.3**, "released on November 10, 2026" [V https://projects.blender.org/blender/blender-developer-docs/raw/branch/main/docs/release_notes/5.3/index.md]. Which release is the current LTS was not confirmed (docs.blender.org and blender.org returned HTTP 403 to the fetch tool) [R: 4.5 LTS; a 5.x LTS unverified]. Blender is GPL — fine as an offline tool, nothing of it ships.
- **Cycles bake:**
  - Denoising and adaptive sampling in bakes since 3.0: "Baking support for denoising and adaptive sampling"; OptiX: "Baking now supports hardware ray-tracing" [V https://projects.blender.org/blender/blender-developer-docs/raw/branch/main/docs/release_notes/3.0/cycles.md]. The denoiser is Blender's bundled OpenImageDenoise (Apache-2.0) or OptiX [R].
  - Margin: "by default a margin is generated around UV islands ... to avoid discontinuities at UV seams, due to texture filtering and mip-mapping"; Type **Extend** ("Extend border pixels outwards") or **Adjacent Faces** ("Fill margin using pixels from adjacent faces across UV seams"); Size in pixels [V `baking.rst`].
  - Targets: Image Textures (active, selected Image Texture node per material) or Active Color Attribute [V `baking.rst`].
  - Seam caveat: image-space denoisers smear across chart borders; bake with a generous margin and/or denoise before final dilation [R].
- **Lightmap UV packing:**
  - Built-in: Lightmap Pack, Smart UV Project and the pack-islands operator [R].
  - `xatlas` (MIT) [R]; Blender wrapper `mattedicksoncom/blender-xatlas`: last push 2025-07-13, 94 stars, **no licence declared** on GitHub (`license: null`) [V https://api.github.com/repos/mattedicksoncom/blender-xatlas] — offline use only, check before relying on it. A forum report notes xatlas-web's 16-bit index limit and build problems [V discourse thread 82383].
  - UVPackmaster is paid → excluded per brief.
  - three's own `unwrapUVs` can generate `uv1` at runtime/build time [V §4.3] but the UVs must match what Cycles baked, so unwrap in Blender [R].
- **The Lightmapper (Naxela):** GPL-3.0; not archived; last push 2026-09-24; 827 stars; 119 open issues; "Fast and easy baked GI Lightmaps for Blender and Cycles" [V https://api.github.com/repos/Naxela/The_Lightmapper]. README ("Features - Version 0.3"): automated bake incl. UV layering/unwrapping, per-object resolution/margin/unwrap mode, "Integrated denoising as well as support for faster CPU OIDN denoising and GPU Optix denoising", OpenCV post-filtering, "support for 32-bit HDR Lightmaps", encoding/format options, background baking, xatlas via the third-party add-on; no directional/SH output and no glTF export mentioned; no tagged releases [V README + repo page]. GPL is acceptable because it only runs offline; its outputs (images) are not GPL-encumbered [R].
- **Texel density:**
  - Reference points: Unity "Lightmap Resolution" is in texels per unit, "Doubling the lightmap resolution quadruples the number of texels", Max Lightmap Size default 1024, padding default 2 texels [V Unity lightmaps reference 6000.3]; Unity's default of 40 texels/unit [R]. PlayCanvas example: 32×32 px on 1 m² "about 3cm a pixel" [V PlayCanvas page]. Unity guidance: near-uniformly lit surfaces "can get by with a few texels" [R-snippet].
  - Scale check for this project [V arithmetic, R-derived inputs]: a 150×40×40 m hall with ~60 columns of 2 m diameter × 20 m is ≈ 36 500 m². At 65 % atlas fill: 8 tx/m → 0.21 of a 4096² page; 12 tx/m → 0.48; 16 tx/m → 0.86; 20 tx/m → 1.34; 32 tx/m → 3.4. For ~60 000 m² (hall + colonnade + harbour): 12 tx/m → 0.79 page; 16 tx/m → 1.41 pages.
  - Guidance [R-derived]: the lightmap carries only sky + bounce light (low frequency) when the sun is real-time, so 8–16 tx/m is enough; spend 16 tx/m on surfaces within ~6 m of the walk path, 8 tx/m mid-height, 4 tx/m on vaults/upper walls above ~20 m and distant exterior. That fits **two 4096² pages on desktop and the same charts at 2048² on phones**.
  - Chart padding: ≥ 4 texels at full resolution and charts snapped to the 4-texel block grid, because BC6H/ASTC 4x4 blocks and mips mix neighbours [R-derived]; three's LightMapper asks for "at least three texels of padding" for its own resolve [V L: `LightMapper.js:19-20`].
- **Atlas budgets in shipped web work:** only one concrete, dated data point was found: a November 2026 three.js interior used per-object baked maps of "4096 px for large surfaces, 2048 px for furniture, 1024 px for small items", delivered as 88 HDR-companded WebP files, 41.4 MB delivered from 1.14 GB of EXR [V https://maverickframe.com/blog/baked-lighting-three-js/ — a full-colour bake on unlit materials, r170]. No verified figures for other studios [R: one or two 2k–4k atlases per scene is typical].

---

## 8. Recommended lighting data model (one concrete proposal)

Status: every API hook used is verified in source; the combination is a design proposal and untested [R-derived].

**Baked, per static mesh (UV1 = glTF TEXCOORD_1, unique charts):**
- **LM0 — irradiance**, linear HDR RGB = Cycles Diffuse (Color off) "Indirect, sun+sky" + "Direct, sky only". No sun direct, no albedo, no AO. Runtime `lightMap`, `lightMap.channel = 1`, `lightMapIntensity = Math.PI` (calibrate).
- **LM1 — aux (second milestone)**, LDR RGBA: RGB = mono directional vector (§3.2), A = baked sun visibility. Same UV1, may be half resolution for RGB-only use.

**Formats:**
- LM0: KTX2 UASTC HDR 4x4 + zstd → BC6H (WebGPU/Windows/Apple-Silicon) or ASTC HDR 4x4 (WebGLRenderer on A13+/M-series) at 8 bpp.
- Fallback when `!bptcSupported && !astcHDRSupported`: RGBM8 in UASTC LDR KTX2 (→ ASTC 4x4, 8 bpp) with a 3-line decode in the lightmap node; never let the loader fall to RGBA16F.
- LM1: UASTC LDR KTX2 (→ BC7 / ASTC 4x4 / ETC2).
- Desktop: 2 × 4096² (LM0 32 MiB VRAM, 43 MiB with mips; ≈ 32 MiB download before zstd). Phone: 2 × 2048² (8 MiB VRAM; ≤ 8 MiB download).

**Texel density:** 16 / 8 / 4 tx/m by distance band (§7), ≥ 4 texel padding, block-aligned charts.

**Real-time sun:** one directional sun (direct diffuse + specular, normal-mapped) with shadow maps; static materials get `lightsNode = lights( [ sun ] )` so they ignore probe/ambient lights. Later optimisation: baked sun visibility through `receivedShadowNode`.

**Dynamic figures:** sun (direct + shadow) + a `LightProbeGrid` (L2 SH, 3D texture) baked in the browser after load from the already-lightmapped scene, a few probes per frame, `far` ≥ scene size, separate grids with `priority` for hall vs exterior. No offline probe import exists in r187.

**Reflections:** 3–6 local cube probes captured at load (or shipped as UASTC HDR cube KTX2), `pmremTexture( cube, getParallaxCorrectNormal( reflectVector, boxSize, boxCentre ) )` per material region, through a specular-only environment node so env diffuse is not added on top of the lightmap. `aoMap` only for material micro-AO.

**Renderer implication:** every hook above (`lightsNode`, `setupLightMap`/`setupEnvironment` overrides, `getParallaxCorrectNormal`, `receivedShadowNode`, `lightProbeGridIrradiance`, LightProbeGrid's node version, LightMapper) is on the WebGPURenderer/TSL side. Classic WebGLRenderer has LightProbeGridWebGL and SunLight built in, but box projection, specular-only env, RGBM decode, directional lightmaps and per-material light exclusion all need `onBeforeCompile` patches [V §1–§6]. Counter-point: only WebGLRenderer gets ASTC HDR passthrough from KTX2Loader; WebGPURenderer on phones gets BC6H or the RGBA16F fallback [V §2.1].

---

## 9. Not verified / open items

1. Cycles "Diffuse, Color off" = E/π, hence `lightMapIntensity = π` — derived, needs a grey-card calibration bake.
2. Tilted-normal (RNM / linear) directional bake in Cycles — derived, no tool or published workflow found; needs a prototype. No open-source three.js directional-lightmap shader found.
3. UASTC HDR 4x4 files from basisu 2.x / KTX-Software 5.0 loading in three r187's v1.50 transcoder; zstd savings on UASTC HDR 4x4.
4. Whether Chrome/Safari on Apple-Silicon report the ASTC `hdr` profile in practice; which Android GPU families do (gpuinfo.org returned no rows); which iPhone SoCs expose BC.
5. `LightProbeGrid.bake()` on the WebGL-2 fallback backend; assigning a hand-built `Data3DTexture` to `grid.texture`.
6. The specular-only environment node, the `receivedShadowNode` shadow mask, the per-instance lightmap ST node and the WebGL `onBeforeCompile` patches — hooks verified, patterns untested.
7. Blender's current LTS; glTF exporter behaviour for a second UV map; EEVEE probe-volume data access from Python; Unity's 40 texels/unit default.
8. Typical lightmap budgets of shipped web projects — one data point only.
9. `MOZ_lightmap` / `WEBGI_materials_lightmap` details — search snippets only.
10. docs.blender.org and blender.org blocked the fetch tool (403); Blender manual facts come from the manual's source repository (main branch), not the rendered 5.3 pages.

---

## Sources

Local (three@0.187.0, read today): `package.json`; `src/materials/MeshStandardMaterial.js`; `src/materials/nodes/NodeMaterial.js`, `MeshStandardNodeMaterial.js`; `src/textures/Texture.js`; `src/renderers/shaders/ShaderChunk/{lights_fragment_begin, lights_fragment_maps, lights_fragment_end, lights_physical_pars_fragment, lightprobes_pars_fragment, aomap_fragment, common, uv_vertex}.glsl.js`; `src/renderers/shaders/ShaderLib/meshbasic.glsl.js`; `src/renderers/shaders/UniformsLib.js`; `src/renderers/WebGLRenderer.js`; `src/renderers/webgl/{WebGLPrograms, WebGLMaterials, WebGLUtils, WebGLTextures, WebGLRenderStates}.js`; `src/renderers/webgpu/utils/WebGPUTextureUtils.js`; `src/renderers/webgl-fallback/WebGLBackend.js`; `src/nodes/lighting/*.js`; `src/nodes/functions/PhysicalLightingModel.js`; `src/nodes/functions/material/getParallaxCorrectNormal.js`; `src/nodes/accessors/{MaterialNode, TextureNode, BufferAttributeNode}.js`; `src/nodes/{Nodes, TSL}.js`; `src/lights/LightShadow.js`; `examples/jsm/loaders/{KTX2Loader, GLTFLoader}.js`; `examples/jsm/libs/basis/*`; `examples/jsm/lighting/{LightProbeGrid, LightProbeGridWebGL, LightProbeGridUtils, LightMapper}.js`; `examples/jsm/lighting/vxgi/*.js`; `examples/jsm/tsl/lighting/LightProbeGridNode.js`; `examples/jsm/tsl/display/ImportanceSampledEnvironment.js`; `examples/jsm/utils/unwrapUVs.js`; `examples/jsm/lights/SunLight.js`; `examples/jsm/helpers/LightProbeGridHelper.js`.

Web (fetched today):
- https://api.github.com/repos/mrdoob/three.js/releases?per_page=8
- https://api.github.com/repos/mrdoob/three.js/commits?path=examples/jsm/libs/basis&sha=r187&per_page=15
- https://api.github.com/repos/mrdoob/three.js/commits?path=examples/jsm/lighting&sha=r187&per_page=60
- https://api.github.com/repos/mrdoob/three.js/pulls/33125 and /pulls/34991
- https://raw.githubusercontent.com/mrdoob/three.js/r187/examples/files.json
- https://raw.githubusercontent.com/mrdoob/three.js/r187/examples/webgpu_materials_lightmap.html
- https://raw.githubusercontent.com/mrdoob/three.js/r187/examples/webgpu_materials_envmaps_bpcem.html
- https://raw.githubusercontent.com/mrdoob/three.js/r187/examples/webgpu_lightprobes_sponza.html
- https://raw.githubusercontent.com/KhronosGroup/glTF/main/extensions/README.md
- https://github.com/BinomialLLC/basis_universal/blob/master/README.md
- https://github.com/gpuweb/gpuweb/issues/3856
- https://raw.githubusercontent.com/KhronosGroup/WebGL/main/extensions/WEBGL_compressed_texture_astc/extension.xml
- https://raw.githubusercontent.com/google/angle/main/src/libANGLE/renderer/metal/DisplayMtl.mm
- https://web3dsurvey.com/webgl2/extensions/EXT_texture_compression_bptc
- https://web3dsurvey.com/webgl2/extensions/WEBGL_compressed_texture_astc
- https://web3dsurvey.com/webgpu/features/texture-compression-bc
- https://web3dsurvey.com/webgpu/features/texture-compression-astc
- https://github.khronos.org/KTX-Software/ktxtools/ktx_create.html
- https://docs.unity.com/en-us/engine/current/manual/lighting-overview/direct-and-indirect-lighting/lightmap-data/lightmaps-technical-information
- https://docs.unity.com/en-us/engine/current/manual/lighting-overview/lighting-light-sources/components/configuring/lighting-mode/lighting-mode
- https://docs.unity.com/en-us/engine/current/manual/lighting-overview/direct-and-indirect-lighting/lightmapping/configure-lightmapping-settings/directional
- https://docs.unity.com/en-us/engine/6000.3/manual/lighting-overview/direct-and-indirect-lighting/lightmapping/baking-before-runtime/lightmaps-reference
- https://developer.playcanvas.com/user-manual/graphics/lighting/runtime-lightmaps/
- https://therealmjp.github.io/posts/sg-series-part-1-a-brief-and-incomplete-history-of-baked-lighting-representations
- https://discourse.threejs.org/t/directional-light-mapping-in-webgpu/82383
- https://projects.blender.org/blender/blender-manual/raw/branch/main/manual/render/cycles/baking.rst
- https://projects.blender.org/blender/blender-manual/raw/branch/main/manual/render/layers/passes.rst
- https://projects.blender.org/blender/blender-developer-docs/raw/branch/main/docs/release_notes/5.3/index.md
- https://projects.blender.org/blender/blender-developer-docs/raw/branch/main/docs/release_notes/3.0/cycles.md
- https://github.com/Naxela/The_Lightmapper , https://raw.githubusercontent.com/Naxela/The_Lightmapper/master/README.md , https://api.github.com/repos/Naxela/The_Lightmapper
- https://api.github.com/repos/mattedicksoncom/blender-xatlas
- https://maverickframe.com/blog/baked-lighting-three-js/

Failed / blocked today: https://docs.blender.org/manual/en/latest/render/cycles/baking.html (403), https://www.blender.org/download/releases/ (403), https://opengles.gpuinfo.org/listreports.php?extension=GL_KHR_texture_compression_astc_hdr (empty table).
