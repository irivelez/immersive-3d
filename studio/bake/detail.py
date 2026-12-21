"""Close-range colour detail on the marble at the focal bay."""
import zlib

import numpy as np


def patches(page, hall, focus):
    """Select both low shafts and plinths by geometry, independent of the camera."""
    vertices, faces, _, _, indices, slots, _ = page
    station = hall.bay * focus
    # Include complete drum rows. The return to ordinary sampling is above
    # eye level, and the shader fades out the high frequencies before it.
    axis = hall.nave_width / 2
    reach = hall.column.lower_diameter
    return [i for i, face in enumerate(faces)
            if slots[indices[i]].name == "AX_marble_white"
            and all(abs(abs(vertices[j][0]) - axis) < reach
                    and abs(vertices[j][1] - station) < reach
                    and vertices[j][2] < 5.0 for j in face)]


def assign(mesh, page, hall, focus, size, unwrap):
    """Use the glTF mesh's first UV set only for these close-range surfaces."""
    vertices, faces = page[:2]
    selected = patches(page, hall, focus)
    if not selected:
        raise ValueError("No marble columns found in the selected bay")
    coords, stats = unwrap(vertices, [faces[i] for i in selected], [1.] * len(selected), size, 3)
    uv = np.zeros((len(mesh.loops), 2), dtype=np.float32)
    for index, loops in zip(selected, coords):
        start = mesh.polygons[index].loop_start
        uv[start:start + len(loops)] = loops
    mesh.uv_layers[0].uv.foreach_set("vector", uv.ravel())
    stats["faces"] = len(selected)
    print("[bay] marble detail", stats, flush=True)
    return stats


def write(path, rgb):
    """Store one high-resolution luminance channel. The page keeps chroma."""
    luma = rgb @ np.array([.2126, .7152, .0722], dtype=np.float32)
    if not np.isfinite(luma).all() or np.count_nonzero(luma) < .05 * luma.size:
        raise ValueError("Missing marble detail samples")
    codes = np.rint(np.sqrt(np.clip(luma, 0., 1.)) * 255.).astype(np.uint8)
    path.write_bytes(zlib.compress(codes, level=6))
