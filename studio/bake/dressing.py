"""Compact, probe-lit dressing from the studio's S5 collection.

Keep the actual furniture placement and share indexed meshes across instances.
The shelf scatter can hold hundreds of thousands of rolls. Rasterise the open
ends of each source pile once in local space, then place its cutout at each
authored scatter point. Neither camera nor light is baked into these cutouts.
"""
import math
import struct
import zlib
from collections import defaultdict

import numpy as np


TILE = 64
GUTTER = 3
OAK_SIZE = 512


def _grain(rgb, mean, size=OAK_SIZE):
    """Downsample the scan in linear light and encode 1× the recipe tone as 0.5."""
    height, width, _ = rgb.shape
    if width % size or height % size:
        raise ValueError("Expected a whole-number reduction of the oak scan")
    # Like alexandria.materials.scans._measure, read the stored byte-image
    # values as sRGB. Average linear luminance, never encoded display values.
    luminance = np.zeros((height, width), dtype=np.float32)
    for channel, weight in enumerate((.2126, .7152, .0722)):
        c = rgb[:, :, channel]
        luminance += weight * np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
    small = luminance.reshape(size, height // size, size, width // size).mean(axis=(1, 3))
    if not np.isfinite(small).all() or mean <= 0 or small.max() <= 0:
        raise ValueError("Invalid oak scan")
    return np.rint(np.clip(small * (127.5 / mean), 0., 255.)).astype('u1')


def _oak():
    from alexandria.materials import library, scans
    recipe = library.RECIPES["wood_oak"]
    name = recipe["asset"]
    source = scans.manifest()[name]
    paths = scans.find(name)
    if not paths or source["licence"] != "CC0-1.0":
        raise ValueError("Missing or unlicensed oak scan")
    image = scans.image(paths["color"], True)
    w, h = image.size
    pixels = np.empty((h, w, image.channels), dtype=np.float32)
    image.pixels.foreach_get(pixels.ravel())
    return _grain(pixels, scans.calibration()[name]["luminance"]), recipe.get("tile") or source["real_size_m"]


def _swatch(mat):
    from alexandria.materials import PALETTE, library
    name = mat.name.removeprefix("AX_")
    base, roughness, metal = PALETTE[name]
    recipe = library.RECIPES.get(name, {})
    base = recipe.get("target", base)
    roughness = recipe.get("rough", roughness)
    # 0 marks the lamp flame, 255 marks metallic bronze.
    layer = 0 if name == "flame" else 255 if metal == 1 else round(254 * roughness)
    return (*[round(255 * math.sqrt(min(1., c))) for c in base], layer)


def _prototype(mesh):
    """Split hard corners and material boundaries, keeping true metre positions."""
    mesh.calc_loop_triangles()
    swatches = list(map(_swatch, mesh.materials))
    # Reuse the padding byte of the signed normal. Cord, wool and papyrus
    # can share a prototype with oak, so mark each face independently.
    oak = [127 if mat.name == "AX_wood_oak" else 0 for mat in mesh.materials]
    normals = mesh.corner_normals
    vertices, directions, colours, indices = [], [], [], []
    lookup = {}
    for tri in mesh.loop_triangles:
        if tri.area < 1e-12:
            continue  # repeated pole on a lamp or a turned lid
        shade = swatches[tri.material_index]
        for vertex, loop in zip(tri.vertices, tri.loops):
            n = tuple(round(127 * x) for x in normals[loop].vector)
            key = vertex, n, shade, oak[tri.material_index]
            if key not in lookup:
                lookup[key] = len(vertices)
                vertices.append(tuple(mesh.vertices[vertex].co))
                directions.append((*n, oak[tri.material_index]))
                colours.append(shade)
            indices.append(lookup[key])
    return (np.asarray(vertices, '<f4'), np.asarray(directions, 'i1'),
            np.asarray(colours, 'u1'), np.asarray(indices, '<u4'))


def _model(mesh):
    """Keep the source silhouettes without propagating every joinery bevel."""
    import bpy
    from alexandria.props import casework, reading
    name = mesh.name
    if name.startswith("cupboard_"):
        return casework.cupboard(int(name.split("_")[-1]), 0)[0]
    if name.startswith("stool_"):
        cushion = mesh.materials[2].name.removeprefix("AX_") if len(mesh.materials) > 2 else None
        return reading.stool_mesh(int(name.split("_")[-1]), 0, cushion)
    if name.startswith("table_"):
        return reading.table_mesh(int(name.split("_")[-1]), 0)
    if name.startswith("roll_hi_"):
        return bpy.data.meshes.get(name.replace("roll_hi_", "roll_mid_")) or mesh
    return mesh


def _end(mesh):
    """Trace a local orthographic silhouette of the pile towards +X.

    Store a single-channel paper tone. An empty texel is transparent. Darkening
    the sides and deep cores distinguishes the loosely wound ends at a distance.
    """
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree
    verts = [tuple(v.co) for v in mesh.vertices]
    tree = BVHTree.FromPolygons(verts, [tuple(f.vertices) for f in mesh.polygons])
    low, high = np.min(verts, axis=0), np.max(verts, axis=0)
    span = high - low
    start = low[0] - 1.
    image = np.zeros((TILE, TILE), dtype='u1')
    random = mesh.attributes.get("ax_random")
    ray = Vector((1., 0., 0.))
    origin = Vector((start, 0., 0.))
    size = TILE - 2 * GUTTER
    paper = [_swatch(m)[1] / 255 for m in mesh.materials]
    for row in range(size):
        origin.z = low[2] + (row + .5) / size * span[2]
        for col in range(size):
            origin.y = low[1] + (col + .5) / size * span[1]
            p, n, face, _ = tree.ray_cast(origin, ray)
            if p is None:
                continue
            tint = .8 + .4 * random.data[face].value if random else 1.
            depth = max(0., p.x - low[0])
            tone = paper[mesh.polygons[face].material_index] ** 2
            tone *= tint * (.4 + .6 * abs(n.x)) * math.exp(-4. * depth)
            image[row + GUTTER, col + GUTTER] = max(1, round(255 * min(1., tone)))
    if not image.any():
        raise ValueError(f"Empty pile image for {mesh.name}")
    # The source roll runs along +X. Keep the end at its own authored setback.
    origin = Vector((low[0], low[1], low[2]))
    return image, origin, Vector((0., span[1], 0.)), Vector((0., 0., span[2]))


def _shelves(scatters):
    """Read the same point attributes as props.scatter, without realising instances."""
    import bpy
    from mathutils import Matrix, Euler
    names = {"rolls_lo": "props_piles", "rolls_mid": "props_rolls_mid", "rolls_hi": "props_rolls_hi"}
    variants = []
    cards = []
    for obj in scatters:
        collection = bpy.data.collections[names[obj.name]]
        sources = sorted(collection.objects, key=lambda o: o.name)
        data = obj.data
        attr = data.attributes
        info = {}
        for i, v in enumerate(data.vertices):
            variant = attr["variant"].data[i].value
            if variant not in info:
                image, origin, dy, dz = _end(sources[variant].data)
                info[variant] = len(variants), origin, dy, dz
                variants.append(image)
            tile, origin, dy, dz = info[variant]
            rotation = Euler(attr["rot"].data[i].vector, 'XYZ')
            transform = obj.matrix_world @ Matrix.LocRotScale(v.co, rotation, attr["scale"].data[i].vector)
            basis = transform.to_3x3()
            cards.append((*tuple(transform @ origin), tile, *tuple(basis @ dy), *tuple(basis @ dz)))
    tiles = math.ceil(math.sqrt(len(variants)))
    sheet = np.zeros((tiles * TILE, tiles * TILE), dtype='u1')
    for i, image in enumerate(variants):
        x, y = i % tiles * TILE, i // tiles * TILE
        sheet[y:y + TILE, x:x + TILE] = image
    frames = np.asarray(cards, '<f4').reshape(-1, 10)
    # Submillimetre transport precision. Discard only the low, uncorrelated
    # bits that make 65,000 slightly rotated roll ends expensive to deflate.
    frames[:, :3] = np.rint(frames[:, :3] * 4096) / 4096
    frames[:, 4:] = np.rint(frames[:, 4:] * 32768) / 32768
    return sheet, frames


def pack(out, models, sheet, cards, oak=None):
    """Little-endian AXD2 adds one shared oak tile after the AXD1 shelf sheet."""
    parts = [struct.pack("<5I", len(models), len(cards), len(sheet), TILE, GUTTER)]
    instances = triangles = 0
    geometry = cards.nbytes + (4 * 3 * 4 + 6 * 2 if len(cards) else 0)
    for (position, normal, colour, index), matrix in models:
        parts.append(struct.pack("<3I", len(position), len(index), len(matrix)))
        for a in (position, normal, colour, index, matrix):
            parts.append(a.tobytes())
            geometry += a.nbytes
        triangles += len(matrix) * (len(index) // 3)
        instances += len(matrix)
    parts.extend([cards.tobytes(), sheet.tobytes()])
    texture_bytes = sheet.nbytes
    if oak is not None:
        grain, metres = oak
        size = len(grain)
        if grain.shape != (size, size) or grain.dtype != np.uint8 or size & (size - 1) or not 0 < size <= 1024:
            raise ValueError("Expected a square power-of-two R8 oak tile")
        parts.extend([struct.pack("<If", size, metres), grain.tobytes()])
        texture_bytes += (4 * size * size - 1) // 3  # R8 with all mip levels
    raw = b"".join(parts)
    encoded = struct.pack("<4sI", b"AXD2" if oak is not None else b"AXD1", len(raw)) + zlib.compress(raw, level=6)
    out.write_bytes(encoded)
    # The single-channel pile sheet uses linear filtering and no mip chain.
    stats = dict(prototypes=len(models), instances=instances, piles=len(cards),
                 triangles=triangles + 2 * len(cards), geometryBytes=geometry, textureBytes=texture_bytes)
    print(f"[bay] dressing {stats}, {len(encoded)} bytes", flush=True)
    return stats


def reading_set(name, station):
    """The nearest pair of nave tables. See props.reading._table_set.

    Nave tables alternate with clear bays. A station has one such bay next
    to it. Do not expand shelf roll scatters or the rest of the reading floor.
    """
    if not station:
        return False
    kind, _, suffix = name.partition("_")
    tag = suffix.partition("_")[0]
    bay = station if station % 2 else station - 1
    return (kind in ("table", "stool", "chair", "open", "stack")
            and tag in (f"NL{bay:02d}", f"NR{bay:02d}"))


def footprint(corners):
    """Return the same walk barrier as an instance, in the viewer's XZ plane."""
    x, y, z = zip(*corners)
    if min(z) < .15 and max(z) > .25:
        return dict(minX=min(x), maxX=max(x), minZ=-max(y), maxZ=-min(y))
    return None


def focal(station):
    import bpy
    from mathutils import Vector
    coll = bpy.data.collections.get("dressing")
    if not coll or not station:
        return set(), []
    selected = [obj for obj in coll.all_objects if not obj.hide_render and obj.type == 'MESH'
                and reading_set(obj.name, station)]
    obstacles = []
    for obj in selected:
        bounds = footprint(obj.matrix_world @ Vector(p) for p in obj.bound_box)
        if bounds:
            obstacles.append(bounds)
    print(f"[bay] baking {len(selected)} reading objects with {len(obstacles)} floor bounds", flush=True)
    return set(selected), obstacles


def write(out, receivers=()):
    import bpy
    coll = bpy.data.collections.get("dressing")
    if not coll:
        return None
    linked = defaultdict(list)
    scatters = []
    for obj in coll.all_objects:
        if obj.type != 'MESH' or obj.hide_render or obj in receivers:
            continue
        if obj.name in ("rolls_hi", "rolls_mid", "rolls_lo"):
            scatters.append(obj)
        elif obj.data.polygons:
            linked[obj.data].append(np.asarray(obj.matrix_world).T)
    models = [(_prototype(_model(mesh)), np.asarray(transforms, '<f4'))
              for mesh, transforms in linked.items()]
    sheet, cards = _shelves(scatters)
    return pack(out / "dressing.bin", models, sheet, cards, _oak())
