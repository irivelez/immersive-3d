# Studio

The Library of Alexandria as one Blender scene built from code. The same scene gives us the
look-bible frames (Cycles, 4K) and, later, the baked assets for the browser build.

Blender never runs on the owner's laptop. Build in a cloud session; render on the GPU farm.

## Run it

```bash
studio/scripts/render S5_reveal draft            # installs the pinned Blender on first use
studio/scripts/render S5_reveal draft -- --clay  # geometry only, neutral clay
studio/scripts/render S7_stacks review -- --set sun.elevation=57 --set camera.focal=35
studio/scripts/render S5_reveal draft -- --detail 2 --scale 0.25 --samples 96   # full geometry, small frame
studio/scripts/render S5_reveal draft -- --set camera.pos=[4.5,14,1.6] --set camera.look_at=[8,16.2,1.2] --set camera.focal=50
```

The image lands in `studio/out/SHOT-PRESET.jpg`. `draft` is 640 x 360 and renders on a CPU
in about a minute, so every session can look at its own work. `review` (1920 x 1080) and
`final` (3840 x 2160) are for the GPU farm. Shots live in `shots/shots.json`.

Blender is pinned in `blender.json` (5.2.6 LTS) and installed into `studio/.cache/`, which
git ignores. Nothing binary is committed: scans and textures are downloaded by a fetch
script from their public CC0 sources and recorded in `assets/manifest.json`.

## The frame every module shares

- Metres. Right-handed, **Z up**.
- **Origin**: centre of the great hall's entrance threshold, at floor level.
- **+Y** runs down the nave, the way a visitor looks on entering. **+X** is the visitor's right.
- The approach lies at negative Y: porch, podium steps, forecourt, colonnaded walk, quay, sea.
  `config.stations()` gives those Y coordinates. The ground outside is 2.4 m below the hall floor.
- The morning sun is on the visitor's left (-X) for the whole route.
- A person is 1.68 m tall and the eye is at 1.60 m. Model at true size; never scale a
  space to "look right".

**Every shared number is in `dimensions.json`.** Read it through `alexandria.config.D`
(`D.hall.column.height`). Do not hard-code a shared dimension, and do not change an existing
key: propose the change in your pull request and the lead decides. You may add keys under
your own block.

## How the scene is put together

`scripts/build.py` calls `alexandria/scene.py`, which builds the module groups a shot lists,
then lights it (`look/light.py`), places the camera (`look/camera.py`) and renders
(`look/render.py`). A module is a file with one function:

```python
def build(ctx):   # ctx.detail 0..2, ctx.preset, ctx.shot, ctx.seed, ctx.clay
    ...
```

A module creates its objects inside its own collection (`lib.collection("hall_nave")`) and
returns nothing. A module that is missing is skipped, so the scene always builds.

| Group | Module | Owner | What it builds |
|---|---|---|---|
| hall | `spaces/hall_nave.py`, `kit/orders.py` | orders | colossal colonnades, entablatures, clerestory, the orders themselves |
| hall | `spaces/hall_shell.py` | shell | floor, aisle walls with roll niches, galleries, ceilings, great door, far wall and shrine |
| approach | `spaces/approach.py` | approach | porch, pediment, podium steps, forecourt, colonnaded walk |
| harbour | `spaces/harbour.py` | harbour | sea, quay, Pharos, ships, the city from the water |
| dressing | `props/dressing.py` | props | rolls in the niches, ladders, tables, chests, lamps |
| people | `people/cast.py` | figures | scholars and visitors, small and at a distance |
| (all) | `materials/` | materials | the material library and the asset fetch |
| (all) | `look/`, `shots/`, `farm/`, `scene.py`, `lib.py`, `config.py` | lead | light, cameras, render, farm, assembly |

**Edit only the files you own.** If you need a helper that belongs in a shared file, put it
in your own module and say so in the pull request. That rule is what lets eight sessions
work at once without conflicts.

### Three interfaces that cross module borders

1. **Orders** (`kit/orders.py`): `column_mesh(spec, style, detail)` and
   `entablature_mesh(length, spec, width, style, detail)`. Both return a cached mesh; place
   it with `lib.add(name, mesh, collection, loc=...)` so every column is an instance.
2. **Materials** (`materials/__init__.py`): `materials.get("marble_white")`. The list of
   names is in that file. Never build a one-off material inside a space or prop module;
   ask for a name, and add the name to the library if it is missing.

3. **Niches** (`config.niches()`): the roll cupboards of the aisle walls, one per bay and
   tier. The shell cuts the recesses and the props fill them; both read the same list.

Materials project by object or world coordinates, so modules do not need UV maps. Model the
form; the library supplies the surface.

### Keep it light

The final frames render on one 24 GB GPU, and drafts on a 4-core CPU.

- Repeat by instancing: one mesh, many objects (`lib.add` with the same mesh), or geometry
  nodes instances for thousands of small things such as rolls.
- Use `ctx.detail` to thin drafts: fewer segments, no small ornament at `detail == 0`.
- Model real depth where the eye will be close (joints, bevels, mouldings, flutes); leave
  the rest to materials.

## What we judge

Tests and scores earn nothing on their own. Three questions decide every frame:

1. **Scale.** Does the room make a person feel small, as on entering a cathedral?
2. **Photographic credibility.** Could this be footage? Real light, real materials, the
   imperfection of built things: joints, wear, dust, variation from block to block.
3. **Cinema.** Is the frame composed and lit like a film?

The date is about 240 BCE, under Ptolemy III. Nothing later belongs: no arches used as
decoration, no domes, no Roman concrete, no glass in windows, no codex books (rolls only),
no stirrups, no Latin. Evidence, analogy and invention stay distinct: when you invent, say
so in a comment and in `dimensions.json` labels.

## Pull requests

One branch per module, one draft pull request against `main`, opened early and pushed often.
In the description say what changed, how you checked it, what is invented, and what is
still wrong. Commit two or three small previews (JPEG, under 300 kB each) to
`studio/previews/<module>/` so reviewers can see the state without building.
Run `./scripts/check` before asking for a merge.

## The farm

`farm/runpod.py` starts a GPU pod that clones this public repository, installs the pinned
Blender and renders from any pushed commit. A pod holds no credentials and ends itself when
idle. It spends the project's GPU budget, so only the lead starts and stops pods.

With a pod running (`FARM_POD` set, and the key as `runpod.py` describes), anyone on the
team renders their own commit in a few seconds, four jobs at a time. A pod started with
`--count N` spreads its jobs over its N GPUs, one at a time per GPU when N is four or more:

```bash
studio/farm/try S5_reveal draft -- --clay --detail 2   # commit first; prints the JPEG's path
studio/farm/run '$BLENDER --background --factory-startup --python studio/scripts/board.py -- --out $OUT/board.jpg'
```

`try` builds a shot exactly as `studio/scripts/render` does. `run` runs any shell line in a
checkout of the commit, with `OUT` and `BLENDER` set, and brings back what it leaves in `$OUT`.
