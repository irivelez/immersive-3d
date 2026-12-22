# Q4a. CC0 material and HDRI libraries: licences, APIs, download patterns, candidates

Tags: **[V]** verified 2026-12-20 at the URL given (live API call or page read). **[R]** recalled, not verified. **[I]** inference or calculation. Asset IDs below were all returned by the live APIs today. Nobody has looked at the pixels yet: suitability is judged from metadata and descriptions only.

## 1. Sources, licences and access

| Source | Licence as stated | Size today | Access | Verdict |
|---|---|---|---|---|
| [Poly Haven](https://polyhaven.com/license) | All assets CC0 1.0. No credit needed, any purpose, redistribution allowed. Site text, renders and logos are not CC0, and the site terms bar scraping without permission. [V] | 1,004 HDRIs, 877 textures, 522 models [V: [/categories](https://api.polyhaven.com/categories/hdris)] | Keyless REST API. Photoscanned, real-world scale in mm. | **Primary** |
| [ambientCG](https://docs.ambientcg.com/license/) | CC0 1.0. Raw files may be included in projects. No credit needed. [V] | 2,970 assets in 224 categories [V: [/categories](https://ambientcg.com/api/v3/categories)] | Keyless REST API v3. Run by one person, who warns it may not be stable enough for enterprise use. [V] | **Primary**, but most stone and metal sets are procedural, not scans |
| [TextureCan](https://www.texturecan.com/terms/) | CC0 1.0. User is responsible for any logos shown. [V] | not stated | No API | Manual fallback |
| [3dtextures.me](https://3dtextures.me/about/) | CC0. 4K and Substance files are Patreon perks. [V] | 1,300+ (site menu) | No API, one-by-one downloads | Manual fallback |
| [The Base Mesh](https://www.thebasemesh.com/) | "100% Free. CC0 License." [V] | 1,250+ base meshes, real-world dimensions | No API | Prop blockouts |
| cgbookcase | Reported as CC0 by third parties. Its licence page returned 404 today. [R] | about 566 (third party) | None known | Use only after reading the licence at source |
| [ShareTextures](https://www.sharetextures.com/p/license) | "custom CC0-based license": bans scripted downloads, hotlinking, and redistribution as collections or inside tools without written approval. [V] | 4K max | None | **Avoid** in an automated pipeline |

Museum photographs as texture sources:

| Museum | Licence | Access |
|---|---|---|
| [The Met](https://metmuseum.github.io/) | Dataset CC0. Open Access images of public-domain works, flagged `isPublicDomain`. [V] | Keyless API, 80 requests/s. v1 search retired 1 Oct 2026: use `/v1.1/search`. A live query today returned 488 public-domain Egyptian Art objects with images for "papyrus". [V] |
| [Cleveland Museum of Art](https://www.clevelandart.org/open-access) | CC0 images and data for public-domain works. 3D models hosted on Sketchfab. [V] | Keyless API at openaccess-api.clevelandart.org [V] |
| [Rijksmuseum](https://data.rijksmuseum.nl/policy) | Public-domain or CC0 mark on most items, commercial reuse allowed. Other items CC BY 4.0. [V] | Open data platform. Key rules unclear today. |
| Smithsonian Open Access | CC0 for items tagged CC0. Trademarks and third-party rights excluded. [V only through search summaries of si.edu; the pages returned 403] | api.si.edu [R] |
| Art Institute of Chicago | CC0 for public-domain images, IIIF, `is_public_domain` field. [R: pages returned 403] | api.artic.edu [R] |

### Popular libraries that are not permissive

| Library | Why not |
|---|---|
| Megascans on Fab | Free again since November 2026, but under the Fab licence. Assets may not be distributed on their own, so they cannot sit in our repository or artefact store. Reported by [CG Channel](https://cgchannel.com/2026/11/epic-has-made-megascans-free-again-for-good-this-time) and [Digital Production](https://digitalproduction.com/2026/11/13/quixel-megascans-free-again.md). The controlling text is fab.com/eula, not read today. [V secondary] |
| Poliigon | Proprietary EULA ([terms](https://www.poliigon.com/terms), revised 6 Oct 2026). Redistribution barred. The free tier is a separate, revocable licence. [V through search summary] |
| [FreePBR](https://freepbr.com/about-free-pbr/) | Free tier is non-commercial. Commercial use costs $19. Asks for no redistribution. [V] |
| [textures.com](https://www.textures.com/support/faq-license) | No redistribution. "These materials may not be released under Open Source licenses." [V] |

## 2. API and download patterns

### Poly Haven [V: [OpenAPI spec](https://api.polyhaven.com/api-docs/swagger.json), [ToS](https://raw.githubusercontent.com/Poly-Haven/Public-API/master/ToS.md), [README](https://raw.githubusercontent.com/Poly-Haven/Public-API/master/README.md)]

- **Terms.** The API is free for anyone, commercial use included. Poly Haven says it "will never require payment, a license, or a key". Every request needs a unique `User-Agent` naming the app. A visible "Powered by Poly Haven" style credit is required only when a product shows live API data. Files stored locally or on our servers carry no attribution duty. No rate limit is published except search (150 requests per minute per IP). No uptime promise. Do not scrape the website: use the API.
- **Endpoints.** `/types`. `/assets?t=hdris|textures|models&c=<legacy categories>&category=<taxonomy path>&<attribute>=<value>`. `/search?q=&t=&limit=&min=` (semantic plus keyword). `/info/{id}`. `/files/{id}`. `/categories/{type}`. `/taxonomy/{type}`. `/author/{id}`. `/v2/*` mirrors wrap results in `{message, data}`. Keys exist only for early-access files.
- **Fields.** `name`, `description`, `authors`, `date_published`, `category`, `tags`, `attributes`, `max_resolution`, `files_hash` (SHA-1 of the file tree, changes when files change). Textures add `dimensions` in mm. HDRIs add `coords`, `evs_cap` (exposure brackets captured), `whitebalance`, and `date_taken`, which the spec marks as deprecated and unreliable for time zone.
- **Files.** `/files/{id}` returns map → resolution → format → `{url, md5, size}`. glTF, blend, MaterialX, USD and FBX entries carry an `include` map of dependencies. Resolve URLs through this endpoint instead of constructing them.
- **URL patterns** (observed today):
  - Textures: `https://dl.polyhaven.org/file/ph-assets/Textures/{jpg|png|exr}/{1k..16k}/{id}/{id}_{diff|nor_gl|nor_dx|rough|disp|ao|arm}_{res}.{ext}`
  - HDRIs: `https://dl.polyhaven.org/file/ph-assets/HDRIs/{hdr|exr}/{res}/{id}_{res}.{ext}`, with sizes above 16k under `16k%2B/`
  - Models: `https://dl.polyhaven.org/file/ph-assets/Models/gltf/{1k..8k}/{id}/{id}_{res}.gltf` plus includes. Also blend, fbx, usd.
  - Asset page: `https://polyhaven.com/a/{id}`, which also lists px/cm per resolution.
- **Maximum sizes.** Textures 8K as a floor, 16K for many. HDRIs 16K to 30K (for example `stierberg_sunrise` at 30000×15000).
- **Disk planning.** `coral_fort_wall_01` diffuse: 4K JPG 15 MB, 8K PNG 364 MB, 16K EXR 260 MB. `kourion_stadium`: 4K HDR 26 MB, 4K EXR 84 MB, 8K EXR 325 MB, 20K EXR 1.95 GB.

### ambientCG [V: [v3 docs](https://docs.ambientcg.com/api/v3/assets/), live calls]

- **Base.** `https://ambientcg.com/api/v3/` with `/assets`, `/categories`, `/collections`, `/rss`, `/user`. A token is needed only for Patreon perks. v2 "does not receive updates anymore" ([v2 docs](https://docs.ambientcg.com/api/v2/)) but still answers.
- **`/assets` parameters.** `q`, `type` (material, hdri, substance, decal, atlas, 3d-model, plain-image, brush, terrain, hdri-element), `technique` (surface-photogrammetry, surface-fully-procedural, surface-approximated, surface-photometric-stereo and others), `sort`, `id` (comma list), `date`, `limit` up to 500, `offset`, `include` (title, tags, dimensions, maps, technique, downloads, url, releaseDate and others).
- **Response.** `{totalResults, assets[], nextPageHttp, ...}`. Each download is `{attributes: "4K-JPG", extension: "zip", url, size}`. There is **no checksum**: pin our own SHA-256 on first fetch.
- **Download pattern.** `https://ambientcg.com/get?file={AssetId}_{1K|2K|4K|8K}-{JPG|PNG}.zip`. Asset page `https://ambientcg.com/a/{AssetId}`.
- **Sizes.** `Marble012`: 4K-JPG zip 59 MB, 8K-JPG 269 MB, 8K-PNG 778 MB.
- **Scan or not.** The `technique` field is the honest signal. The Marble, Granite, Onyx, Travertine and Metal sets are almost all `surface-fully-procedural`. Filter with `technique=surface-photogrammetry` when a scan is required.

## 3. Candidate assets by material

PH = Poly Haven (`polyhaven.com/a/{id}`), aCG = ambientCG (`ambientcg.com/a/{id}`). Sizes are maximum resolution and real-world tile width where the API gives them.

| Need | Candidates | Why, and the catch |
|---|---|---|
| Limestone ashlar walls | PH `large_sandstone_blocks` (8K, 3 m), `medieval_blocks_06` (8K, 2 m), `seaworn_sandstone_brick` (8K, 1.7 m). Also PH `white_sandstone_blocks_02`, `large_sandstone_blocks_01`, `stone_block_wall`. aCG `Bricks084` (photogrammetry, beige-yellow). | Pale dressed blocks with eroded arrises. All are sandstone, not limestone, and coursing is medieval: use for surface, lay out joints ourselves. |
| Worn limestone floor slabs | PH `monastery_stone_floor` (8K, 1.8 m), `seaworn_stone_tiles` (8K, 2 m), `rock_tile_floor` (8K, 2 m). aCG `Tiles142`, `Tiles143` (tagged limestone, procedural, 2 m). | Foot-worn slabs. Slab sizes are small for a monumental hall. |
| Soft yellow calcarenite, raw and quarried | PH `worn_rock_natural_01` (8K, 2 m, pocked yellow coastal rock), `rock_06` (8K, 1.5 m), `quarry_wall` and `quarry_wall_02` (8K, 1.8 m, rough-hewn). aCG `Rock056`, `Rock055` (photogrammetry cliffs). | Closest match in colour and pitting to a soft coastal stone. Quarry faces give tool-mark reference. |
| **Shelly or nummulitic limestone** | None labelled as such in either library. aCG `limestone` returns three procedural tiles. Related detail: aCG `Shells001`, `Ground060`, `Ground056` (photogrammetry shells in sand). | **Gap.** See section 4. |
| **Aswan rose granite** | Nearest: PH `granite_tile`, `granite_tile_02`, `granite_tile_03`, `granite_tile_04` (8K, about 2 m, brown-grey), `granite_wall` (8K, 1.9 m, rough blocks). aCG `Granite001A` to `Granite007B` (14 procedural "countertop" sets, 8K). | **Gap.** None is tagged pink, red or rose. The aCG colours need a visual check. |
| Black granite, granodiorite | aCG `Rock041` (photogrammetry, black, smooth), `Rock047`, `Rock048` (dark, rough), `Marble016`, `Marble006` (black, procedural). PH `dark_rock`, `dark_rock_02` (8K). | Usable base for dark hard stone. No polished granodiorite scan. |
| Fine white marble | aCG `Marble012` (white-grey, polished, veined), `Marble021`, `Marble001`, `Marble005` (clean white), `Marble019`, `Marble025` (white, rough: a honed or weathered state). PH `marble_01` (8K, 1.5 m, cream tiles, matte, scanned). | aCG sets are procedural at 8K, with no real-world size. Prefer faint veining. `marble_01` has tile joints. |
| Weathered marble, raw | PH `marble_rock_01`, `marble_rock_02`, `marble_rock_03` (8K, about 2 m). | Scanned natural marble faces for broken or unfinished blocks. |
| Basalt paving | PH `volcanic_herringbone_01` (8K, 1.8 m, pitted dark basalt). aCG `PavingStones049` (dark grey, procedural), `PavingStones033`, `PavingStones119` (photogrammetry, grey). | Partial gap. aCG has no asset matching "basalt". The PH scan has the right stone in the wrong pattern with concrete joints: take the surface, model polygonal slabs. |
| Calcite alabaster, travertine | aCG `Onyx003` (banded beige, polished), `Onyx007` (honey), `Onyx012` (beige), `Travertine009`, `Travertine001` (beige, 1.2 m). | Banded onyx is the nearest look to Egyptian alabaster. All procedural. |
| Lime plaster, plain | PH `white_stucco` (8K, 2 m), `white_stucco_02` (8K, 1.8 m), `plastered_wall` (16K, 2 m), `coral_fort_wall_01` (16K, 1.4 m, porous coral-flecked coastal plaster, 120 px/cm at 16K). aCG `Plaster007`, `PaintedPlaster017` (photogrammetry). | `coral_fort_wall_01` is a strong match for marine-aggregate plaster by the sea. |
| Painted or failing stucco | PH `red_plaster_weathered` (8K, 2 m), `blue_plaster_weathered` (16K, 2 m), `worn_plaster_wall` (8K), `plastered_stone_wall` (16K, 2.5 m, plaster over stone), `plaster_stone_wall_01` (16K, 2.3 m). aCG `PaintedPlaster018` (photogrammetry, yellow, damaged). | Colour zones and plaster breaking back to masonry. Modern paint sheen may need roughness edits. |
| Cedar, cypress, pine, aged timber | PH `japanese_cedar_planks` (8K, 1.1 m, raw sawn), `beam_wall_01`, `medieval_wood`, `old_planks_02`, `weathered_planks`. aCG `Planks021` (photogrammetry, raw, rough), `Planks009`, `Wood080` (old), `TreeEnd004`, `TreeEnd005` (end grain). | Japanese cedar is not Lebanon cedar, but the softwood grain reads alike. End-grain scans finish beam ends. |
| Bronze, copper, gilding | aCG `Metal013`, `Metal015`, `Metal017`, `Metal018` (dark eroded bronze), `Metal008`, `Metal058B`, `Metal058C` (oxidised copper), `Metal057A` (clean copper), `Metal048A`, `Metal034` (gold). | All procedural with metalness maps. PH's 25 metal textures are steel and rust only: no bronze there. |
| Wear overlays | aCG categories SurfaceImperfections (20), Scratches (5), Leaking decals (39), Smear (8), Fingerprints (9). | Roughness breakup, drip streaks and handling marks. |
| **Papyrus, parchment** | None. aCG paper search returns 10 modern paper and cardboard sets (`Paper001` to `Paper006`). | **Gap.** See section 4. |
| Linen, wool | PH `rough_linen` (8K, 27 cm, scanned), `hessian_230`, `hessian_380` (jute sacking), `wool_boucle`, `caban` (napped wool). aCG `Fabric061`, `Fabric062`, `Fabric066` (rough weave, procedural, 40 cm). | `rough_linen` is blue: desaturate and re-tint. |
| Sand, dust, harbour mud | PH `coast_sand_03` (16K, 3 m), `sand_01` to `sand_03`, `damp_sand`, `damp_beach_sand`, `brown_mud_02`, `brown_mud_03`, `mud_cracked_dry_03`. aCG `Ground054` (beach mud, 3.5 m), `Ground055L`, `Ground061`, `Ground057` (wet sand), all photogrammetry. | Good coverage. |
| Sea water normals | None. aCG "water" returns leak decals, ice and HDRIs only. | **Gap by design**: generate. |
| Wet stone | PH `cobblestone_floor_04` (8K, 1.5 m, damp, glossy). | Otherwise drive wetness with a roughness and darkening mask. |
| Terracotta roof tiles | PH `roof_tiles` (16K, 2 m), `clay_roof_tiles` (8K, 4 m), `clay_roof_tiles_02`, `roof_09`. aCG `RoofingTiles012A`, `013A`, `014A` (clay, procedural). PH `terracotta_floor_tiles` (8K) and aCG `Clay003` for the fired-clay surface. | Modern tile profiles. Model Greek pan-and-cover tiles and borrow only the clay surface. |
| Pebble and chip floors | PH `multicolored_pebble_floor` (8K, 2 m), `floor_pebbles_01`, `pebble_cemented_floor`, `old_mosaic_floor` (8K, 2 m, stone-chip terrazzo), `marble_mosaic_tiles`. | Pebble floors suit an early Hellenistic date. Figured designs must be authored and labelled as invented. |
| Rope, wicker, clay | aCG `Rope001`, `Rope003`, `Wicker010A`, `Wicker013` (photogrammetry), `Clay001` to `Clay004`. | Procedural, fine at prop scale. |

## 4. Gaps and fallbacks

1. **Rose granite.** Build a procedural Blender material (pink feldspar crystals of 1 to 3 cm, grey quartz, black mica) and bake to tiling maps. Calibrate colour and crystal size against CC0 museum photographs of Aswan granite objects from the Met or Cleveland APIs. Record the photographs as reference, not as texture source. [I]
2. **Shelly or nummulitic limestone.** Layer a sandstone or cliff scan with a procedural fossil-disc height pattern and the aCG shell scans. For the matched reference photo the brief demands, use a museum or geological-survey image with a confirmed public-domain or CC0 status. [I]
3. **Papyrus.** Either a procedural two-layer crossed-fibre material, or tiling maps derived from Met Open Access papyrus photographs (488 candidates today). Photographs of inscribed papyri carry real text, so blank areas only. [I]
4. **Sea water.** Generate tiling normal and foam maps from Blender's ocean simulation, or simulate waves at runtime. [I]
5. **Date palms.** A web search found no CC0 date palm model: every hit was a paid or royalty-free marketplace listing ([example](https://www.cgtrader.com/3d-models/plant/other/date-palm-1-scan-8k)). Build procedurally, or check the Sketchfab CC0 filter (covered by the scans fork). [V for the negative search]
6. **Original photogrammetry** is the only route to a true Alexandrian stone surface. Nothing in CC0 libraries was captured there.

## 5. HDRIs for a low, clear, early-morning sun

Target: at Alexandria (31.2° N) the sun stands about 11° to 14° up one hour after sunrise at the equinoxes and 24° at 07:00 local mean time in midsummer. [I: own solar-position calculation]

Poly Haven descriptions call each HDRI below "unclipped". [V: `/info/{id}`] Elevation estimates assume `date_taken` is local clock time, which held for the 2024 to 2026 captures and failed for some older ones. **Measure the sun's row in the 1K file before trusting any figure.** [I]

| ID | Place, light | Max size | EVs | Sun elevation (est.) | Note |
|---|---|---|---|---|---|
| `qwantani_morning_puresky` | South Africa, clear morning, sky only | 24576×12288 | 22 | about 20° | Best neutral sky for an early-morning key |
| `qwantani_sunrise_puresky` | Same site, clear sunrise, sky only | 24576×12288 | 22 | about 2° | First light, long shadows, low contrast |
| `kourion_stadium` | Cyprus, 34.7° N, clear golden hour at an ancient stadium | 20480×10240 | 25 | about 14° | Only eastern-Mediterranean capture. Evening: rotate to taste. Published 11 Dec 2026. |
| `zwartkops_start_morning` | South Africa, clear sunrise | 20480×10240 | 22 | about 8° | Open horizon. Ground shows a race track. |
| `zwartkops_curve_morning` | Same site, clear morning | 20480×10240 | 23 | about 15° | Has backplates |
| `lakeside_sunrise` | South Africa, clear sunrise over water | 24576×12288 | 22 | about 5° | Water in the lower hemisphere |
| `bloem_train_track_clear` | South Africa, clear morning | 24576×12288 | 22 | about 10° | High contrast |
| `colosseum` | Rome, 41.9° N, clear November morning | 16384×8192 | 22 | 14° to 22° | Mediterranean light with stone in frame. Useful as reference. |
| `umhlanga_sunrise` | Indian Ocean beach, sunrise, partly cloudy | 16384×8192 | 23 | low | Real sea horizon, has backplates |

URLs follow `https://polyhaven.com/a/{id}`. Files resolve through `https://api.polyhaven.com/files/{id}`. `spiaggia_di_mondello` (Sicily beach, 20000×10000, 25 EVs) is the only clear Mediterranean beach, but the sun is high. ambientCG has 28 "Morning Sky HDRI" assets, ten tagged clear (for example `MorningSkyHDRI009A`, `MorningSkyHDRI012A`), shot over fields.

Alternative: light the bake from a physical sky model set to Alexandria's latitude and a chosen date, and keep an HDRI only as look reference and for reflections. That makes the sun angle exact and repeatable. [I]

## 6. CC0 props

| Need | Candidates | Catch |
|---|---|---|
| Pottery | PH `ceramic_vase_01` to `ceramic_vase_04`, `antique_ceramic_vase_01`, `ceramic_pot`, `jug_01`, `planter_pot_clay`, `brass_vase_01` to `brass_vase_04` | No amphora. Shapes are modern or generic: model amphorae ourselves and reuse materials. |
| Ladders, baskets, buckets | PH `wooden_ladder`, `wooden_ladder_02`, `wicker_basket_01`, `wicker_basket_02`, `wooden_bucket_01`, `wooden_bucket_02` | Check joinery and metal fittings for period fit |
| Tables, stools | PH `wooden_stool_01`, `wooden_stool_02`, `folding_wooden_stool`, `WoodenTable_01` to `WoodenTable_03`, `wooden_bowl_01` | Rustic modern forms |
| Coast rocks | PH `coast_rocks_01` to `coast_rocks_05`, `coast_land_rocks_02` to `04`, `coastal_cliff_04`, `sand_rocks_small_01`, `boulder_01` (8K textures, LODs included) | Good for the harbour edge |
| Sculpture | PH `marble_bust_01`, `lion_head`, `bull_head`, `horse_head` | Subject and period unknown: inspect first |
| Food for the dining hall | aCG 3D scans: bread (13), pears, apples, lemon, melon | Photogrammetry, CC0 |
| Boats | PH has four ships, all early-modern European | Unusable. Model Hellenistic hulls. |
| Blockout meshes | The Base Mesh, 1,250+ CC0 meshes at real scale | Formats not checked |

Poly Haven models ship as glTF, blend, FBX and USD with textures at 1K to 8K. [V: [/files/ceramic_vase_01](https://api.polyhaven.com/files/ceramic_vase_01)] Barrels and crates in the catalogue are out of period.

## 7. Licence manifest

Record per asset: `id`, `title`, `authors`, `source`, `source_page`, `api_record`, `licence_name`, `licence_spdx`, `licence_url`, `licence_evidence` (URL and date the licence was read), `retrieved`, `origin` (scan, procedural, photo, generated), `upstream_version` (for example Poly Haven `files_hash`), `files[]` with `url`, `bytes`, `sha256`, upstream `md5` if given, `map`, `resolution`, `colour_space`, then `real_size_mm`, `modifications[]`, `used_by[]`.

```json
{
  "id": "polyhaven:coral_fort_wall_01",
  "title": "Coral Fort Wall 01",
  "authors": {"Dimitrios Savva": "Photography", "Rico Cilliers": "Processing"},
  "source": "Poly Haven",
  "source_page": "https://polyhaven.com/a/coral_fort_wall_01",
  "api_record": "https://api.polyhaven.com/info/coral_fort_wall_01",
  "licence_name": "CC0 1.0 Universal",
  "licence_spdx": "CC0-1.0",
  "licence_url": "https://creativecommons.org/publicdomain/zero/1.0/",
  "licence_evidence": {"url": "https://polyhaven.com/license", "read": "2026-12-20"},
  "retrieved": "2026-12-20",
  "origin": "scan",
  "upstream_version": "2a0f4b280de061712b9af86a69ca693f6890addb",
  "real_size_mm": [1360, 1360],
  "files": [{
    "map": "diffuse", "resolution": "4k", "colour_space": "sRGB",
    "url": "https://dl.polyhaven.org/file/ph-assets/Textures/jpg/4k/coral_fort_wall_01/coral_fort_wall_01_diff_4k.jpg",
    "bytes": 15179530,
    "md5": "1502fe901c7ba2a89287d9740529fc8d",
    "sha256": "<computed on first fetch>"
  }],
  "modifications": [],
  "used_by": []
}
```

## Not verified / open

- **Visual fit.** Every ID exists and its metadata is as stated, but no texture was viewed. A look-development pass must confirm colour, scale and period fit.
- **HDRI sun elevations** are estimates from unreliable timestamps.
- **cgbookcase** licence could not be read at source. **Smithsonian** and **Art Institute of Chicago** pages returned 403.
- **Megascans and Poliigon** terms come from news reports and search summaries, not from the licence texts.
- **ambientCG** files above 8K were not observed today. [R: some assets offer more]
- Resolution and size were not fetched for a few Poly Haven assets named without figures. All listed Poly Haven textures seen today are 8K or larger. [I]
- Poly Haven's API terms assert rights over "API data" while the assets are CC0. The terms do not reconcile the two. It does not affect files once downloaded.

## Sources

All read 2026-12-20.

- Poly Haven licence: https://polyhaven.com/license
- Poly Haven API README, terms and spec: https://raw.githubusercontent.com/Poly-Haven/Public-API/master/README.md , https://raw.githubusercontent.com/Poly-Haven/Public-API/master/ToS.md , https://api.polyhaven.com/api-docs/swagger.json
- Poly Haven live API: https://api.polyhaven.com/categories/textures , https://api.polyhaven.com/categories/hdris , https://api.polyhaven.com/categories/models , https://api.polyhaven.com/taxonomy/hdris , https://api.polyhaven.com/files/coral_fort_wall_01 , https://api.polyhaven.com/info/coral_fort_wall_01 , https://api.polyhaven.com/files/kourion_stadium , https://api.polyhaven.com/info/kourion_stadium , https://api.polyhaven.com/files/ceramic_vase_01 , plus `/assets`, `/search` and `/info` calls for the IDs above
- Poly Haven asset page: https://polyhaven.com/a/coral_fort_wall_01
- ambientCG licence and API docs: https://docs.ambientcg.com/license/ , https://docs.ambientcg.com/api/ , https://docs.ambientcg.com/api/v2/ , https://docs.ambientcg.com/api/v3/ , https://docs.ambientcg.com/api/v3/assets/
- ambientCG live API: https://ambientcg.com/api/v3/categories , https://ambientcg.com/api/v3/assets?id=Travertine009,Granite006A,Metal013&include=title,downloads,maps,dimensions,technique,releaseDate,url , plus `q=` searches for marble, granite, limestone, sandstone, basalt, travertine, onyx, bronze, copper, gold, plaster, linen, paper, cobblestone, rock, wood, sand, water and morning HDRIs
- Other libraries: https://www.sharetextures.com/p/license , https://3dtextures.me/about/ , https://www.texturecan.com/terms/ , https://www.thebasemesh.com/ , https://freepbr.com/about-free-pbr/ , https://www.textures.com/support/faq-license , https://www.poliigon.com/terms
- Megascans: https://cgchannel.com/2026/11/epic-has-made-megascans-free-again-for-good-this-time , https://digitalproduction.com/2026/11/13/quixel-megascans-free-again.md
- cgbookcase (third party): https://www.cgchannel.com/2019/03/download-380-free-pbr-texture-sets-from-cgbookcase-com/
- Museums: https://metmuseum.github.io/ , https://collectionapi.metmuseum.org/public/collection/v1.1/search?q=papyrus&isPublicDomain=true&hasImages=true&departmentId=10&limit=5 , https://www.clevelandart.org/open-access , https://data.rijksmuseum.nl/policy , https://www.si.edu/node/631369 (search summary only)
