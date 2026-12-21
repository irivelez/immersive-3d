"""Bake static visibility separately from the broad sky and indirect light field."""
import math

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

from alexandria import lib
from alexandria.config import D
from sun import probe_lighting


def sunlight(geometry, out, sun):
    """Parallel ray height field. Shear world XY to the sun's footprint at z=0.

    Each texel holds the topmost hit height. This also resolves slanted rays
    through deep window reveals and behind shafts, without intersecting any
    hand-authored window shapes at runtime.
    """
    if sun.z <= .05:
        raise ValueError("The S5 height-field parameterization requires elevated sun")
    hall = D.hall
    reach = hall.nave_width / 2 + hall.aisle_width + hall.wall_thickness * .5
    end = hall.wall_thickness * .5
    top = hall.ceiling.clear_height + hall.ceiling.beam_depth + .2
    minimum = [-reach, -end, 0.]
    maximum = [reach, hall.length + end, top]
    offset = [sun[axis] * top / sun.z for axis in range(2)]
    low = [minimum[i] - max(0, offset[i]) for i in range(2)]
    span = [maximum[i] - minimum[i] + abs(offset[i]) for i in range(2)]
    width, height = [math.ceil(d * 8) for d in span]  # 12.5 cm in sun space
    vertices, faces = geometry[:2]
    tree = BVHTree.FromPolygons(vertices, faces)
    z = max(top, max(v[2] for v in vertices)) + 1.
    direction = -sun
    origin = Vector((0, 0, z))
    heights = np.empty((height, width), dtype='<f2')
    xs = [low[0] + (i + .5) * span[0] / width + sun.x * z / sun.z for i in range(width)]
    for j in range(height):
        origin.y = low[1] + (j + .5) * span[1] / height + sun.y * z / sun.z
        for i, x in enumerate(xs):
            origin.x = x
            hit = tree.ray_cast(origin, direction)[0]
            heights[j, i] = hit.z if hit is not None else -1.
    heights.tofile(out / "visibility.bin")
    print(f"[air] {width} x {height} shadow field, {heights.nbytes} bytes", flush=True)
    return dict(minimum=minimum, maximum=maximum, low=low, span=span, shadowSize=[width, height])


def probe_mesh(bounds):
    """One cube per grid cell. Each face covers exactly one texel in a packed image."""
    lower = np.array(bounds["minimum"])
    upper = np.array(bounds["maximum"])
    count = np.ceil((upper - lower) / 2.7).astype(int)
    # Use a rectangular texture with whole cubes across each scanline.
    width, height = int(count[0] * 6), int(count[1] * count[2])
    mesh = lib.Boxes()
    for z in range(count[2]):
        for y in range(count[1]):
            for x in range(count[0]):
                a, b, c = lower + (upper - lower) * (np.array([x, y, z]) + .5) / count
                mesh.add(a-.004, a+.004, b-.004, b+.004, c-.004, c+.004)
    material = bpy.data.materials.new("Probe")
    tree = material.node_tree
    tree.nodes.clear()
    output = tree.nodes.new("ShaderNodeOutputMaterial")
    diffuse = tree.nodes.new("ShaderNodeBsdfDiffuse")
    diffuse.inputs["Color"].default_value = (1., 1., 1., 1.)
    tree.links.new(diffuse.outputs[0], output.inputs["Surface"])
    target = tree.nodes.new("ShaderNodeTexImage")
    image = bpy.data.images.new("Probes", width, height, alpha=False, float_buffer=True)
    image.colorspace_settings.name = 'Non-Color'
    target.image = image
    tree.nodes.active = target
    data = mesh.mesh("Probes", material)
    layer = data.uv_layers.new(name="Probes")
    coords = np.arange(width * height)
    pixels = np.column_stack((coords % width, coords // width))[:, None, :]
    uv = (pixels + np.array([(0, 0), (1, 0), (1, 1), (0, 1)])) / [width, height]
    layer.uv.foreach_set("vector", uv.astype(np.float32).ravel())
    obj = lib.add("Probes", data, "bake")
    obj.visible_shadow = obj.visible_diffuse = obj.visible_glossy = False
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.context.view_layer.update()
    return obj, image, count


def _density(sc, obj, image, count, base):
    """Sample the actual haze shader on the same metre grid as the light probes.

    Both AX_haze and the probes live at the world origin. Using the studio's
    Object coordinates here preserves the noise scale, seed and height falloff.
    An emission bake reads the scalar socket without integrating any light.
    """
    haze = sc.objects.get("AX_haze")
    if not haze or not base:
        return np.ones(count.prod(), dtype=np.float32)
    if not np.allclose(haze.matrix_world, obj.matrix_world):
        raise ValueError("Haze and probe coordinate systems differ")
    material = haze.active_material.copy()
    tree = material.node_tree
    output = next(node for node in tree.nodes if node.type == 'OUTPUT_MATERIAL')
    scatter = output.inputs["Volume"].links[0].from_node
    source = scatter.inputs["Density"]
    tree.links.remove(output.inputs["Volume"].links[0])
    emission = tree.nodes.new("ShaderNodeEmission")
    if source.is_linked:
        tree.links.new(source.links[0].from_socket, emission.inputs["Color"])
    else:
        emission.inputs["Color"].default_value = (*([source.default_value] * 3), 1.0)
    emission.inputs["Strength"].default_value = 1.0 / base
    tree.links.new(emission.outputs[0], output.inputs["Surface"])
    target = tree.nodes.new("ShaderNodeTexImage")
    target.image = image
    tree.nodes.active = target
    obj.data.materials[0] = material
    sc.cycles.samples = 1
    bpy.context.view_layer.update()
    bpy.ops.object.bake(type="EMIT", uv_layer="Probes", margin=0,
                        use_clear=True, use_selected_to_active=False)
    rgba = np.empty(int(count.prod() * 6 * 4), dtype=np.float32)
    image.pixels.foreach_get(rgba)
    density = rgba.reshape(-1, 6, 4)[:, :, 0].mean(axis=1)
    if not np.isfinite(density).all() or density.min() <= 0.:
        raise ValueError("Invalid studio haze field")
    return density


def _incident(sc, bounds, out=None, haze=None):
    """Low-frequency incident radiance, omitting only the unscattered disc.

    Capture all bounce light with the original sun. Then switch off both
    possible direct sources (world disc or calibrated SUN lamp) for direct
    sky. Otherwise we count the sun again in the shadowed scattering pass.
    """
    obj, image, count = probe_mesh(bounds)
    saved = sc.cycles.samples
    sc.cycles.samples = max(128, min(sc.cycles.samples, 512))
    field = np.zeros((count[2], count[1], count[0], 6, 3), dtype=np.float32)
    try:
        for component in ("INDIRECT", "DIRECT"):
            with probe_lighting(sc, component):
                bpy.context.view_layer.update()
                bpy.ops.object.bake(type="DIFFUSE", pass_filter={component}, uv_layer="Probes",
                                    margin=0, use_clear=True, use_selected_to_active=False)
            rgba = np.empty(int(count.prod() * 6 * 4), dtype=np.float32)
            image.pixels.foreach_get(rgba)
            field += rgba.reshape(*field.shape[:3], 6, 4)[..., :3]
        if out is not None:
            relative = _density(sc, obj, image, count, haze)
            relative.astype('<f2').tofile(out / "density.bin")
            print(f"[air] relative haze density {np.percentile(relative, [0, 50, 100])}", flush=True)
    finally:
        sc.cycles.samples = saved
        bpy.data.objects.remove(obj, do_unlink=True)
    if not np.isfinite(field).all() or field.max() <= 0.:
        raise ValueError("Invalid incident radiance field")
    return field, count


def reveal(sc):
    """The far grille sits beyond the main volume. Probe inside its reveal."""
    h = D.hall
    half = h.far_end.window_width / 2
    # The outer border of hall_shell.far_grille starts 0.49 m into the
    # wall from outside. Stay 15 cm on the room side of that border.
    y = h.length + h.wall_thickness - .64
    field, count = _incident(sc, dict(minimum=[-half, y-.05, h.far_end.window_sill],
                                      maximum=[half, y+.05, h.far_end.window_head]))
    # Pack the six lib.Boxes faces in separate strips, bottom to top.
    return dict(size=[int(count[0]), int(count[2])],
                rgb=field[:, 0].transpose(2, 0, 1, 3).ravel().astype(float).round(6).tolist())


def ambient(sc, bounds, out, haze):
    field, count = _incident(sc, bounds, out, haze)
    # Outside probes see open sky over the aisle roofs. Extend the inside
    # field before filtering so daylight cannot bleed through solid slabs.
    lower, upper = np.array(bounds["minimum"]), np.array(bounds["maximum"])
    xs = lower[0] + (np.arange(count[0]) + .5) * (upper[0] - lower[0]) / count[0]
    zs = lower[2] + (np.arange(count[2]) + .5) * (upper[2] - lower[2]) / count[2]
    nave = (D.hall.nave_width - D.hall.clerestory.pier_depth) / 2
    top = np.flatnonzero(zs <= D.hall.aisle.clear_height)[-1]
    for i in np.flatnonzero(np.abs(xs) > nave):
        field[top+1:, :, i] = field[top, :, i]
    # Blur across a single cell to suppress Monte Carlo noise in the broad term.
    for axis in range(3):
        before = np.maximum(np.arange(field.shape[axis]) - 1, 0)
        after = np.minimum(np.arange(field.shape[axis]) + 1, field.shape[axis] - 1)
        field = .5 * field + .25 * (field.take(before, axis) + field.take(after, axis))
    # Correct the first angular moment of the cosine-weighted probe faces.
    # For L(w) = A + B.w, the irradiance/pi on a face n is A + 2/3 B.n.
    # Face order is lib.Boxes, -Z +Z -Y +X +Y -X. Pack one RGBA volume
    # per colour, with (A, B.x, B.y, B.z) in each texel.
    mean = field.mean(axis=3)
    moments = [mean]
    for plus, minus in ((3, 5), (4, 2), (1, 0)):
        moments.append(.75 * (field[..., plus, :] - field[..., minus, :]))
    volume = np.stack(moments, axis=-1).transpose(3, 0, 1, 2, 4).astype('<f2')
    volume.tofile(out / "ambient.bin")
    print(f"[air] {count} probes, radiance percentiles {np.percentile(mean, [10, 50, 90])}", flush=True)
    bounds["gridSize"] = count.tolist()
    bounds["bands"] = 3
