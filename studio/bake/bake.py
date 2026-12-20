"""Run with the pinned farm Blender. See docs/production/m1 for reproduction."""
import argparse
import hashlib
import json
import pathlib
import sys
import time

import bpy
import numpy as np

HERE = pathlib.Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE.parent)]
import atlas
import air
from sun import write_sky
from colour import write_look
from denoise import denoise
from alexandria import lib, materials, scene
from alexandria.config import D, NS, SHOTS
from alexandria.look import light


def arguments():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=pathlib.Path, required=True)
    parser.add_argument("--size", type=int, default=2048)
    parser.add_argument("--margin", type=int, default=3)
    parser.add_argument("--samples", type=int, default=384)
    parser.add_argument("--raw", action="store_true", help="disable OIDN filtering")
    parser.add_argument("--detail", type=int, choices=(0, 1, 2), default=1)
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])
    if args.size < 128 or args.samples < 1 or args.margin < 1:
        parser.error("positive samples, padding and size >= 128 required")
    args.out.mkdir(exist_ok=True, parents=True)
    return args


def build(args):
    # Meter BEFORE touching the shot. This invokes exactly the same modules, world,
    # portals, volume and camera as studio/scripts/build.py, including future dressing.
    scene.run(NS(shot="S5_reveal", preset="review", set=[], detail=args.detail,
                 only=None, no_render=True, clay=False, save=None, out=str(args.out / "meter.jpg")))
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


def geometry():
    """Flatten evaluated architectural instances for independent GI chart addresses.

    Leave non-architecture in the Cycles scene as occluders and indirect sources.
    Never expand stacks of rolls into unique browser vertices or lightmap charts.
    """
    vertices, faces, normals, weights, indices = [], [], [], [], []
    slots, sources = {}, set()
    collections = [bpy.data.collections.get(key) for key in ("hall_shell", "hall_nave")]
    owners = {obj for coll in collections if coll for obj in coll.all_objects}
    depsgraph = bpy.context.evaluated_depsgraph_get()
    for inst in depsgraph.object_instances:
        obj = inst.object
        source = inst.parent.original if inst.is_instance else obj.original
        if source not in owners or source.hide_render or obj.type != 'MESH':
            continue
        mesh = obj.data
        world = inst.matrix_world.copy()
        normal_matrix = world.to_3x3().inverted_safe().transposed()
        mirrored = world.is_negative
        base = len(vertices)
        vertices.extend(tuple(world @ vertex.co) for vertex in mesh.vertices)
        materials = [slot.material.original if slot.material else None for slot in obj.material_slots]
        corner_normals = mesh.corner_normals
        for poly in mesh.polygons:
            if poly.area < 1e-10:
                continue
            material = materials[poly.material_index] if materials else None
            if material is None:
                raise ValueError(f"Missing material on {obj.name}")
            order = -1 if mirrored else 1
            face = tuple(base + i for i in list(poly.vertices)[::order])
            faces.append(face)
            indices.append(slots.setdefault(material, len(slots)))
            normals.extend(tuple((normal_matrix @ corner_normals[i].vector).normalized())
                           for i in list(poly.loop_indices)[::order])
            weights.append(density([vertices[i] for i in face], (normal_matrix @ poly.normal).normalized(),
                                   poly.use_smooth))
        sources.add(source)
    if not faces:
        raise ValueError("No architecture found. Check the hall modules' collection names.")
    for source in sources:
        source.hide_render = True
    print(f"[bay] {len(sources)} sources, {len(faces)} polygons, {len(slots)} materials", flush=True)
    return vertices, faces, normals, weights, indices, list(slots)


def prepare(args):
    vertices, faces, normals, weights, indices, slots = geometry()
    coords, stats = atlas.unwrap(vertices, faces, weights, args.size, args.margin)
    print("[bay] atlas", stats, flush=True)
    mesh = bpy.data.meshes.new("Hall")
    mesh.from_pydata(vertices, [], faces)
    for mat in slots:
        mesh.materials.append(mat)
    mesh.polygons.foreach_set("material_index", np.asarray(indices, dtype=np.int32))
    mesh.polygons.foreach_set("use_smooth", np.ones(len(faces), dtype=bool))
    mesh.update()
    mesh.normals_split_custom_set(normals)
    # Both UV sets are explicit. The first is a metre projection for tileable
    # material maps. Only TEXCOORD_1 is unique and used for lighting.
    uv0 = mesh.uv_layers.new(name="Metres")
    metres = []
    for face, poly in zip(faces, mesh.polygons):
        axis = max(range(3), key=lambda i: abs(poly.normal[i]))
        axes = ((1, 2), (0, 2), (0, 1))[axis]
        metres.extend((vertices[index][axes[0]], vertices[index][axes[1]]) for index in face)
    uv0.uv.foreach_set("vector", np.asarray(metres, dtype=np.float32).ravel())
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


def bake(args, sc, obj):
    image = bpy.data.images.new("IrradianceOverPi", args.size, args.size, alpha=False, float_buffer=True)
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
                                 use_selected_to_active=False, target='IMAGE_TEXTURES')
    if result != {'FINISHED'}:
        raise RuntimeError(f"Bake failed: {result}")
    for tree, target in targets:
        tree.nodes.remove(target)
    pixels = np.empty(args.size * args.size * 4, dtype=np.float32)
    image.pixels.foreach_get(pixels)
    rgb = pixels.reshape(-1, 4)[:, :3]
    if not np.isfinite(rgb).all() or rgb.max() <= 0:
        raise ValueError("Invalid irradiance")
    print("[bay] linear RGB percentiles", np.percentile(rgb, [10, 50, 90, 99, 100]), flush=True)
    if not args.raw:
        rgb[:] = denoise(rgb.reshape(args.size, args.size, 3), bpy.app.binary_path).reshape(-1, 3)
        image.pixels.foreach_set(pixels)
        image.update()
    settings = sc.render.image_settings
    settings.file_format = 'OPEN_EXR'
    settings.color_mode = 'RGB'
    settings.color_depth = '16'
    settings.exr_codec = 'ZIP'
    image.save_render(str(args.out / "light.exr"), scene=sc)


def material_proxy(mat):
    """Preserve library keys and scalar factors, even for a node-group material."""
    name = mat.name
    shader = next((n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    fallback = getattr(materials, "PALETTE", {}).get(name.removeprefix("AX_"))
    if not fallback:
        fallback = (mat.diffuse_color[:3], mat.roughness, mat.metallic)
    keys = ("Base Color", "Roughness", "Metallic")
    factors = []
    for key, default in zip(keys, fallback):
        socket = shader.inputs[key] if shader else None
        if socket is None or socket.is_linked:
            print(f"[bay] approximate {name} {key} with library/viewport value")
            factors.append(default)
        else:
            factors.append(socket.default_value)
    mat.name = "Source " + name
    proxy = bpy.data.materials.new(name)
    bsdf = next(n for n in proxy.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    bsdf.inputs["Base Color"].default_value = (*factors[0][:3], 1.)
    bsdf.inputs["Roughness"].default_value = factors[1]
    bsdf.inputs["Metallic"].default_value = factors[2]
    return proxy


def export(args, obj):
    # Never ship bake targets or automatically embed the materials team's scans.
    for i, mat in enumerate(list(obj.data.materials)):
        obj.data.materials[i] = material_proxy(mat)
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    obj.data.uv_layers.active_index = 0
    obj.data.uv_layers[0].active_render = True
    path = args.out / "hall.glb"
    # Blender 5.2.6 hardcodes a 12-bit shared mantissa. At y=162 m this
    # collapses adjacent column vertices. Raise it only for this export.
    from io_scene_gltf2.io.exp import meshopt
    bits = meshopt.EXP_FILTER_BITS
    try:
        meshopt.EXP_FILTER_BITS = 24
        bpy.ops.export_scene.gltf(filepath=str(path), export_format='GLB', use_selection=True,
                                  export_yup=True, export_texcoords=True, export_normals=True,
                                  export_meshopt_compression_enable=True,
                                  export_meshopt_extension="EXT_meshopt_compression",
                                  export_materials='EXPORT', export_cameras=False, export_lights=False)
    finally:
        meshopt.EXP_FILTER_BITS = bits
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


def main():
    started = time.monotonic()
    args = arguments()
    sc, shot = build(args)
    sun = light.sun_of(shot)
    vector = lib.sun_vector(sun.elevation, sun.azimuth, D.site.hall_axis_azimuth)
    lut = write_look(sc, args.out)
    obj, stats = prepare(args)
    bake(args, sc, obj)
    volume = air.sunlight(obj, args.out, vector)
    air.ambient(sc, volume, args.out)
    geometry_stats = export(args, obj)
    solar = write_sky(sc, args.out, vector)
    manifest = {
        "solar": solar, "lut": lut, "volume": volume,
        "schema": 1, "shot": "S5_reveal", "camera": shot.camera, "sun": list(vector),
        "exposure": sc.view_settings.exposure, "look": sc.view_settings.look,
        "haze": {"density": shot.haze, "anisotropy": shot.get("haze_anisotropy", .55),
                 "colour": shot.get("haze_colour", [.92, .90, .86])},
        "detail": args.detail, "samples": args.samples, "denoised": not args.raw, "atlas": stats, "geometry": geometry_stats,
        "assets": {key: asset(args.out / file) for key, file in
                   (("mesh", "hall.glb"), ("light", "light.exr"), ("lut", "agx.bin"), ("sky", "sky.exr"),
                    ("ambient", "ambient.bin"), ("visibility", "visibility.bin"))},
    }
    (args.out / "bay.json").write_text(json.dumps(manifest, indent=2) + "\n")
    print(f"[bay] {geometry_stats}, {time.monotonic() - started:.1f}s")


if __name__ == "__main__":
    main()
