"""Run with the pinned farm Blender. See docs/production/m1 for reproduction."""
import argparse
import hashlib
import json
import math
import pathlib
import sys
import time

import bpy
import numpy as np

HERE = pathlib.Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE.parent)]
import atlas
import air
import detail
import dressing
import grain
import surfaces
import tiles
from geometry import adapt, clean, paper_normals
from source_id import object_random
from compact import gltf_precision
from revision import studio_revision
from partition import split
from pack import pack
from sun import write_sky
from colour import write_look
from denoise import denoise
from alexandria import lib, materials, scene
from alexandria.config import D, NS, SHOTS, PRESETS, load_json
from alexandria.look import light, finish


def arguments():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=pathlib.Path, required=True)
    parser.add_argument("--only", choices=["hall"], help="diagnostic without dressing or figures")
    parser.add_argument("--views", type=pathlib.Path, help="use this paired reference's S5 meter")
    parser.add_argument("--size", type=int, default=2048)
    parser.add_argument("--margin", type=int, default=3)
    parser.add_argument("--samples", type=int, default=384)
    parser.add_argument("--raw", action="store_true", help="disable OIDN filtering")
    parser.add_argument("--project", action="store_true",
                        help="project untouched studio meshes onto the UV receivers")
    parser.add_argument("--focus", type=int, choices=range(1, D.hall.bays),
                        help="isolate a bay centred on this column pair")
    parser.add_argument("--focus-size", type=int, default=1024)
    parser.add_argument("--grain", action="store_true",
                        help="add the shared 512² studio mineral and wood detail texture")
    parser.add_argument("--reading", action="store_true",
                        help="bake both nearby reading tables, seats, open and stacked rolls")
    parser.add_argument("--fine-shafts", action="store_true",
                        help="use the studio's fine bevels and flute stops on the focal pair")
    parser.add_argument("--marble-size", type=int, default=0,
                        help="optional fine luminance atlas for the two lower focal columns")
    parser.add_argument("--page-bays", type=int, help="cut the rest of the hall every N bays")
    parser.add_argument("--detail", type=int, choices=(0, 1, 2), default=1)
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])
    if args.page_bays is not None and args.page_bays < 1:
        parser.error("positive integer required for --page-bays")
    if min(args.size, args.focus_size) < 128 or args.samples < 1 or args.margin < 1:
        parser.error("positive samples, padding and size >= 128 required")
    if args.reading and (not args.focus or args.only):
        parser.error("reading furniture needs a dressed scene and a focus")
    if args.fine_shafts and (not args.focus or args.detail != 1):
        parser.error("fine shafts require a focus and the review kit")
    if args.marble_size and (not args.focus or not 512 <= args.marble_size <= 4096):
        parser.error("marble detail needs a focus and a size from 512 to 4096")
    args.out.mkdir(exist_ok=True, parents=True)
    return args


def reference_ev(args):
    views = load_json(args.views)
    if views.get("studioRevision", studio_revision()) != studio_revision():
        raise ValueError("Studio sources changed since the reference. Render both again.")
    if (views.shot != "S5_reveal" or views.views.s5.camera != SHOTS.S5_reveal.camera
            or views.clearHeight != D.hall.ceiling.clear_height or views.only != args.only
            or views.detail != args.detail or views.whiteBalance != SHOTS.S5_reveal.get("white_balance")
            or views.finish != finish.settings(SHOTS.S5_reveal)):
        raise ValueError("Reference and bake must use the same S5 kit, camera and finish")
    return views.exposure


def build(args):
    # A reference job may be rendering concurrently. All bakes are scene linear
    # and the LUT uses zero EV. Only the viewer needs the final S5 meter.
    materials.set_texture_k(PRESETS.review.texture_k)
    overrides = []
    if args.views:
        exposure = reference_ev(args) if args.views.exists() else 0.
        overrides.append(f"exposure={exposure}")
    scene.run(NS(shot="S5_reveal", preset="review", set=overrides, detail=args.detail,
                 only=args.only, no_render=True, clay=False, save=None, out=str(args.out / "meter.jpg")))
    return bpy.context.scene, SHOTS.S5_reveal


def density(points, normal, continuous):
    """Relative pixels/metre. Spend the most where feet or hands can reach."""
    hall = D.hall
    x, y, z = (sum(axis) / len(points) for axis in zip(*points))
    inner = hall.nave_width / 2 + hall.aisle_width
    if (abs(x) > inner + 0.01 or y < -0.01 or y > hall.length + 0.01
            or z < -0.01 or z > hall.ceiling.clear_height + hall.ceiling.beam_depth + 0.01):
        return .12
    if z < .01 and normal.z > .9:
        return 1.
    if z > hall.column.height:
        return .42
    # Avoid a density break across continuous, smoothly shaded shafts.
    if continuous:
        return 1.
    if z > hall.aisle.gallery_levels[0]:
        return .65
    return 1.


def geometry(furniture=()):
    """Flatten evaluated architectural instances for independent GI chart addresses.

    Leave non-architecture in the Cycles scene as occluders and indirect sources.
    Never expand stacks of rolls into unique browser vertices or lightmap charts.
    """
    vertices, faces, normals, weights, indices = [], [], [], [], []
    slots, sources, tags = {}, set(), []
    collections = [bpy.data.collections.get(key) for key in ("hall_shell", "hall_nave")]
    owners = {obj for coll in collections if coll for obj in coll.all_objects}
    owners.update(furniture)
    depsgraph = bpy.context.evaluated_depsgraph_get()
    for inst in depsgraph.object_instances:
        obj = inst.object
        source = inst.parent.original if inst.is_instance else obj.original
        if source not in owners or source.hide_render or obj.type != 'MESH':
            continue
        mesh = obj.data
        world = inst.matrix_world.copy()
        normal_matrix = world.to_3x3().inverted_safe().transposed()
        inverse = world.inverted_safe()
        seed = object_random(obj.name, inst.random_id if inst.is_instance else None)
        blocks = mesh.attributes.get("ax_random")
        mirrored = world.is_negative
        base = len(vertices)
        vertices.extend(tuple(world @ vertex.co) for vertex in mesh.vertices)
        materials = [slot.material.original if slot.material else None for slot in obj.material_slots]
        corner_normals = mesh.corner_normals
        reading = source in furniture
        paper = reading and obj.name.startswith(("open_", "stack_"))
        # Preserve Blender's diagonal on the curled paper. A folded tip can
        # disagree with a smooth quad normal once transformed to hall metres.
        for poly in (mesh.loop_triangles if paper else mesh.polygons):
            if poly.area < 1e-10:
                continue
            material = materials[poly.material_index] if materials else None
            if material is None:
                raise ValueError(f"Missing material on {obj.name}")
            order = -1 if mirrored else 1
            face = tuple(base + i for i in list(poly.vertices)[::order])
            faces.append(face)
            index = poly.polygon_index if paper else poly.index
            tags.append((inverse, seed, blocks.data[index].value if blocks else 0., reading))
            indices.append(slots.setdefault(material, len(slots)))
            loops = poly.loops if paper else poly.loop_indices
            vectors = [tuple((normal_matrix @ corner_normals[i].vector).normalized())
                       for i in list(loops)[::order]]
            normals.extend(paper_normals([vertices[k] for k in face], vectors) if paper else vectors)
            # Bring the small, nearby reading surfaces above the chart floor.
            weights.append(3. if reading else density(
                [vertices[i] for i in face], (normal_matrix @ poly.normal).normalized(), poly.use_smooth))
        sources.add(source)
    if not faces:
        raise ValueError("No architecture found. Check the hall modules' collection names.")
    print(f"[bay] {len(sources)} sources, {len(faces)} polygons, {len(slots)} materials", flush=True)
    return (vertices, faces, normals, weights, indices, list(slots), tags), sources


def prepare(page, size, margin, library):
    vertices, faces, normals, weights, indices, slots, tags = page
    coords, stats = atlas.unwrap(vertices, faces, weights, size, margin, snap=True)
    print("[bay] atlas", stats, flush=True)
    mesh = bpy.data.meshes.new("Hall")
    mesh.from_pydata(vertices, [], faces)
    for mat in slots:
        if mat not in library:
            library[mat] = surfaces.receiver_material(mat)
        mesh.materials.append(library[mat])
    mesh.polygons.foreach_set("material_index", np.asarray(indices, dtype=np.int32))
    mesh.polygons.foreach_set("use_smooth", np.ones(len(faces), dtype=bool))
    mesh.update()
    mesh.normals_split_custom_set(normals)
    surfaces.attributes(mesh, vertices, faces, tags)
    # TEXCOORD_1 carries the paired surface and diffuse maps. TEXCOORD_0
    # stays at zero outside the optional close-range marble patches.
    mesh.uv_layers.new(name="Reserved", do_init=False)
    uv1 = mesh.uv_layers.new(name="Light")
    uv1.uv.foreach_set("vector", np.asarray([uv for chart in coords for uv in chart], dtype=np.float32).ravel())
    mesh.uv_layers.active_index = 1
    uv1.active_render = True
    obj = lib.add("Hall", mesh, "bake")
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.context.view_layer.update()
    return obj, stats


def bake(args, sc, obj, size, suffix, sources=(), marble=None):
    bpy.ops.object.select_all(action="DESELECT")
    for source in sources:
        source.select_set(True)
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    image = bpy.data.images.new("IrradianceOverPi", size, size, alpha=False, float_buffer=True)
    image.colorspace_settings.name = 'Non-Color'
    targets = []
    for mat in obj.data.materials:
        tree = mat.node_tree
        target = tree.nodes.new("ShaderNodeTexImage")
        target.image = image
        target.select = True
        tree.nodes.active = target
        targets.append((tree, target))
    sc.cycles.samples = args.samples
    sc.cycles.use_adaptive_sampling = False
    sc.render.bake.use_clear = True
    result = bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'},
                                 uv_layer="Light", margin=args.margin, margin_type='EXTEND',
                                 use_selected_to_active=bool(sources), target='IMAGE_TEXTURES',
                                 cage_extrusion=.002, max_ray_distance=.004)
    if result != {'FINISHED'}:
        raise RuntimeError(f"Bake failed: {result}")
    for source in sources:
        source.select_set(False)

    def read(source=image):
        w, h = source.size
        pixels = np.empty(w * h * 4, dtype=np.float32)
        source.pixels.foreach_get(pixels)
        return pixels.reshape(h, w, 4)[:, :, :3].copy()

    rgb = read()
    if not np.isfinite(rgb).all() or rgb.max() <= 0:
        raise ValueError("Invalid irradiance")
    print("[bay] linear RGB percentiles", np.percentile(rgb, [10, 50, 90, 99, 100]), flush=True)
    if not args.raw:
        rgb = denoise(rgb, bpy.app.binary_path)
    # Preserve the scan, dust, block colour and roughness that a GI denoiser
    # would otherwise smooth away. They are filtered independently in WebGL.
    sc.cycles.samples = min(4, args.samples)
    layers = []
    for factors in (False, True):
        with surfaces.material_output(obj.data.materials, factors):
            for tree, target in targets:
                tree.nodes.active = target
            bpy.context.view_layer.update()
            result = bpy.ops.object.bake(type='EMIT', uv_layer="Light", margin=args.margin,
                                         margin_type='EXTEND', use_selected_to_active=False,
                                         target='IMAGE_TEXTURES')
            if result != {'FINISHED'}:
                raise RuntimeError(f"Material export failed: {result}")
            layers.append(read())
            if not factors and marble:
                width = marble["size"]
                close = bpy.data.images.new("Marble", width, width, alpha=False, float_buffer=True)
                close.colorspace_settings.name = 'Non-Color'
                for tree, target in targets:
                    target.image = close
                    tree.nodes.active = target
                bpy.context.view_layer.update()
                result = bpy.ops.object.bake(type='EMIT', uv_layer="Reserved", margin=marble["margin"],
                                             margin_type='EXTEND', use_selected_to_active=False,
                                             target='IMAGE_TEXTURES')
                if result != {'FINISHED'}:
                    raise RuntimeError(f"Marble detail export failed: {result}")
                detail.write(args.out / "marble.bin", read(close))
                for _, target in targets:
                    target.image = image
                bpy.data.images.remove(close)
    for tree, target in targets:
        tree.nodes.remove(target)
    bpy.data.images.remove(image)
    sc.cycles.samples = args.samples
    print("[bay] material peaks", [a.max(axis=(0, 1)).tolist() for a in layers], flush=True)
    return tiles.write(args.out, suffix, rgb, *layers, args.margin)


def material_slot(mat, original):
    """Only a named fallback travels inside glTF. The page contains the full BSDF inputs."""
    name = original.name
    shader = next((n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    fallback = getattr(materials, "PALETTE", {}).get(name.removeprefix("AX_"))
    if not fallback:
        fallback = (mat.diffuse_color[:3], mat.roughness, mat.metallic)
    keys = ("Base Color", "Roughness", "Metallic")
    factors = []
    for key, default in zip(keys, fallback):
        socket = shader.inputs[key] if shader else None
        if socket is None or socket.is_linked:
            factors.append(default)
        else:
            factors.append(socket.default_value)
    original.name = "Source " + name
    proxy = bpy.data.materials.new(name)
    bsdf = next(n for n in proxy.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    bsdf.inputs["Base Color"].default_value = (*factors[0][:3], 1.)
    bsdf.inputs["Roughness"].default_value = factors[1]
    bsdf.inputs["Metallic"].default_value = factors[2]
    return proxy


def export(args, obj, suffix, proxies, originals):
    # Never ship bake targets or automatically embed the materials team's scans.
    for i, mat in enumerate(list(obj.data.materials)):
        if mat not in proxies:
            proxies[mat] = material_slot(mat, originals[mat])
        obj.data.materials[i] = proxies[mat]
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    obj.data.uv_layers.active_index = 0
    obj.data.uv_layers[0].active_render = True
    path = args.out / f"hall{suffix}.glb"
    # Blender 5.2.6 hardcodes a 12-bit shared mantissa. At y=162 m this
    # collapses adjacent column vertices. Raise it only for this export.
    from io_scene_gltf2.io.exp import meshopt
    with gltf_precision(meshopt):
        bpy.ops.export_scene.gltf(filepath=str(path), export_format='GLB', use_selection=True,
                                  export_yup=True, export_texcoords=True, export_normals=True,
                                  export_meshopt_compression_enable=True,
                                  export_meshopt_extension="EXT_meshopt_compression",
                                  export_materials='EXPORT', export_cameras=False, export_lights=False)

    with path.open("rb") as file:
        header = file.read(20)
        doc = json.loads(file.read(int.from_bytes(header[12:16], 'little')))
    primitives = [prim for mesh in doc["meshes"] for prim in mesh["primitives"]]
    if len(primitives) != len(obj.data.materials) or doc.get("images"):
        raise ValueError("Expected one primitive per material and external lighting")
    for primitive in primitives:
        if not {"TEXCOORD_0", "TEXCOORD_1", "NORMAL"} <= primitive["attributes"].keys():
            raise ValueError("Incomplete glTF vertex attributes")
    return {"primitives": len(primitives),
            "triangles": sum(doc["accessors"][p["indices"]]["count"] // 3 for p in primitives)}


def asset(path):
    return {"file": path.name, "bytes": path.stat().st_size,
            "sha256": hashlib.sha256(path.read_bytes()).hexdigest(),
            "source": "studio/bake from alexandria.scene S5_reveal", "license": "LicenseRef-ProjectOriginal"}


def prepare_pages(args, geometry, library):
    """Cut between column axes. Keep receivers on every page live for GI."""
    hall = D.hall
    cuts = set()
    if args.focus:
        cuts.update([args.focus - .5, args.focus + .5])
    if args.page_bays:
        if args.focus and args.focus > 5:
            cuts.add(4.5)  # a separate high-density page for the S5 foreground
        cuts.update(k - .5 for k in range(args.page_bays, hall.bays + 1, args.page_bays))
    cuts = [k * hall.bay for k in sorted(cuts)]
    # The centre of a reading table lies on the architectural page cut.
    # Keep each complete set on the focal page even on the one-map phone tier.
    anchors = {i: args.focus * hall.bay for i, tag in enumerate(geometry[6]) if tag[3]}
    sections = split(geometry, cuts, anchors=anchors,
                     subdivisions=[(i + .5) * hall.bay for i in range(hall.bays)])
    bounds = [0., *cuts, hall.length]
    receivers = []
    for i, section in enumerate(sections):
        if not section:
            continue
        start, end = bounds[i:i+2]
        if args.focus and start < args.focus * hall.bay < end:
            size = args.focus_size
        elif args.focus and args.focus > 5 and start == 0 and args.page_bays:
            size = max(args.focus_size, 1536)
        elif cuts:
            # Keep the base linear density roughly constant for short pages.
            scale = math.sqrt((end - start) / hall.length)
            size = min(args.size, max(768, 256 * math.ceil(scale * args.size / 256)))
        else:
            size = args.size
        obj, stats = prepare(section, size, args.margin, library)
        page = dict(start=start, end=end, atlas=stats)
        if args.marble_size and start < args.focus * hall.bay < end:
            page["marble"] = detail.assign(obj.data, section, hall, args.focus, args.marble_size, atlas.unwrap)
        receivers.append((obj, page))
    return receivers


def main():
    started = time.monotonic()
    args = arguments()
    sc, shot = build(args)
    sun = light.sun_of(shot)
    vector = lib.sun_vector(sun.elevation, sun.azimuth, D.site.hall_axis_azimuth)
    lut = write_look(sc, args.out)
    furniture, obstacles = dressing.focal(args.focus if args.reading else None)
    if args.reading and not obstacles:
        raise ValueError("No reading tables at this station. Choose a dressed bay or omit --reading.")
    with adapt(D.hall, args.focus, args.detail, fine_shafts=args.fine_shafts):
        architecture, sources = geometry(furniture)
    if not furniture <= sources:
        raise ValueError("Some reading objects are missing from the receivers")
    architecture = clean(architecture)
    scans = surfaces.provenance(architecture[5])
    if not args.project:
        for source in sources:
            source.hide_render = True
        sources.clear()
    elif any(source.type != 'MESH' for source in sources):
        raise ValueError("Projection requires selectable studio mesh objects")
    volume = air.sunlight(architecture, args.out, vector)
    library = {}
    receivers = prepare_pages(args, architecture, library)
    originals = {v: k for k, v in library.items()}
    del architecture
    if args.project:
        for obj, _ in receivers:
            obj.hide_render = True
    files = {"lut": "agx.bin", "sky": "sky.exr", "ambient": "ambient.bin",
             "density": "density.bin", "visibility": "visibility.bin"}
    props = dressing.write(args.out, furniture)
    if props:
        files["dressing"] = "dressing.bin"
    for i, (obj, page) in enumerate(receivers):
        suffix = f"-{i}" if i else ""
        obj.hide_render = False
        bpy.context.view_layer.update()
        divisor = bake(args, sc, obj, page["atlas"]["size"], suffix, sources, page.get("marble"))
        if "marble" in page:
            files["marble"] = "marble.bin"
        if args.project:
            obj.hide_render = True
        for key in (["mesh", "light", "preview"] if divisor > 1 else ["mesh", "light"]):
            page[key] = key + suffix
            files[key + suffix] = f"hall{suffix}.glb" if key == "mesh" else f"{key}{suffix}.bin"
    air.ambient(sc, volume, args.out, shot.haze)
    volume["reveal"] = air.reveal(sc)
    proxies = {}
    for i, (obj, page) in enumerate(receivers):
        obj.hide_render = False
        page["geometry"] = export(args, obj, f"-{i}" if i else "", proxies, originals)
    solar = write_sky(sc, args.out, vector)
    if args.views:
        sc.view_settings.exposure = reference_ev(args)
    manifest = {
        "solar": solar, "lut": lut, "volume": volume,
        "studioRevision": studio_revision(), "textureK": materials.texture_k(),
        "schema": 1, "encoding": tiles.ENCODING, "dressing": props, "scans": scans, "only": args.only,
        "clearHeight": D.hall.ceiling.clear_height, "whiteBalance": shot.get("white_balance"),
        "finish": finish.settings(shot), "shot": "S5_reveal", "camera": shot.camera, "sun": list(vector),
        "exposure": sc.view_settings.exposure, "look": sc.view_settings.look,
        "haze": {"density": shot.haze, "anisotropy": shot.get("haze_anisotropy", .35),
                 "colour": shot.get("haze_colour", [.93, .90, .85])},
        "detail": args.detail, "fineShafts": args.fine_shafts, "samples": args.samples, "denoised": not args.raw,
        "pages": [page for _, page in receivers],
        "reading": {"objects": len(furniture), "obstacles": obstacles},
        "assets": {key: asset(args.out / name) for key, name in files.items()},
    }
    for key, record in manifest["assets"].items():
        if key.startswith(("light", "preview", "marble", "dressing")):
            record.update(source="studio/alexandria/materials and studio/assets/manifest.json",
                          license="LicenseRef-ProjectOriginal AND CC0-1.0")
    if args.grain:
        grain.pack(args.out, manifest)
    pack(args.out, manifest)
    (args.out / "bay.json").write_text(json.dumps(manifest, indent=2) + "\n")
    print(f"[bay] {len(receivers)} pages, {time.monotonic() - started:.1f}s")


if __name__ == "__main__":
    main()
