"""Small farm-only Cycles comparison between original and joined scan coordinates."""
import math
from pathlib import Path
import sys
from tempfile import TemporaryDirectory

import bpy
import numpy as np

HERE = Path(__file__).resolve().parent
sys.path[:0] = [str(HERE), str(HERE.parent)]
from alexandria.materials.nodes import G
from surfaces import attributes, receiver_material


def gradient():
    image = bpy.data.images.new("UV", 32, 32, float_buffer=True)
    image.colorspace_settings.name = "Non-Color"
    v, u = (np.indices((32, 32), dtype=np.float32) + .5) / 32
    image.pixels.foreach_set(np.stack((u, v, u * v, np.ones_like(u)), axis=2).ravel())
    image.update()
    mat = bpy.data.materials.new("Test")
    g = G(mat)
    vector = g.vadd(g.vscale(g.obj(), .32), (.40, .55, .65))
    texture = g.image(image, vector)
    n = g.texcoord().outputs["Normal"]
    transform = g.node("ShaderNodeVectorTransform", vector_type='NORMAL', convert_from='OBJECT', convert_to='WORLD')
    g.put(transform.inputs[0], n)
    signal = g.vadd(g.vscale(texture, .7), g.vscale(g.vadd(n, transform.outputs[0]), .06))
    emit = g.node("ShaderNodeEmission")
    g.put(emit.inputs["Color"], g.vadd(signal, (.15, .15, .15)))
    g.output(emit.outputs[0])
    return mat


def main():
    sc = bpy.context.scene
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete()
    original = gradient()
    sources, points, faces, tags = [], [], [], []
    for i, (degrees, sign) in enumerate(((90, 1), (-90, 1), (180, 1), (0, -1))):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, location=(i * 2.5, 0, 0))
        obj = bpy.context.object
        sources.append(obj)
        obj.rotation_euler = (math.radians(12 * i), 0, math.radians(degrees))
        obj.scale.x = sign
        obj.data.materials.append(original)
        bpy.context.view_layer.update()
        world = obj.matrix_world.copy()
        inverse = world.inverted()
        base = len(points)
        points.extend(tuple(world @ v.co) for v in obj.data.vertices)
        for poly in obj.data.polygons:
            poly.use_smooth = False
            faces.append(tuple(base + v for v in list(poly.vertices)[::sign]))
            tags.append((inverse, 0., 0.))
    mesh = bpy.data.meshes.new("Joined")
    mesh.from_pydata(points, [], faces)
    attributes(mesh, points, faces, tags)
    mesh.materials.append(receiver_material(original))
    merged = bpy.data.objects.new("Joined", mesh)
    sc.collection.objects.link(merged)
    cam = bpy.data.cameras.new("Check")
    sc.camera = bpy.data.objects.new("Check", cam)
    sc.collection.objects.link(sc.camera)
    sc.camera.location = (3.75, 0, 5)
    cam.type, cam.ortho_scale = 'ORTHO', 10.
    sc.render.engine = 'CYCLES'
    sc.cycles.samples, sc.cycles.use_denoising = 1, False
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 512, 128, 100
    sc.render.image_settings.file_format, sc.render.image_settings.color_depth = 'OPEN_EXR', '32'
    comparison = []
    with TemporaryDirectory() as folder:
        for joined in (False, True):
            merged.hide_render = not joined
            for obj in sources:
                obj.hide_render = joined
            sc.render.filepath = str(Path(folder) / f"joined-{joined}.exr")
            bpy.ops.render.render(write_still=True)
            image = bpy.data.images.load(sc.render.filepath)
            comparison.append(np.asarray(image.pixels[:]).reshape(128, 512, 4)[:, :, :3])
    delta = np.abs(comparison[0] - comparison[1])
    # Exclude silhouettes where tiny vertex rounding can change ray hits.
    y, x = np.indices((128, 512))
    mask = (x % 128 - 64) ** 2 + (y - 64) ** 2 < 45 ** 2
    assert comparison[0][mask].std() > .08
    mean, p99 = delta[mask].mean(), np.percentile(delta[mask], 99)
    print(f"[box] four transformed instances, mean {mean:.7f}, P99 {p99:.7f}", flush=True)
    assert mean < .0001 and p99 < .001


if __name__ == "__main__":
    main()
