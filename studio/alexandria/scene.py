"""Assemble a shot: build its module groups, light it, place the camera, render."""
import importlib
import json
import time

import bpy

from . import lib, materials
from .config import NS, OUT, PRESETS, SHOTS, ns
from .look import camera, finish, light, render

# A shot lists groups; a group is one or more modules, each with build(ctx).
# A module that does not exist yet is skipped, so the scene always builds.
GROUPS = {
    "hall": ["alexandria.spaces.hall_shell", "alexandria.spaces.hall_nave"],
    "approach": ["alexandria.spaces.approach"],
    "harbour": ["alexandria.spaces.harbour"],
    "dressing": ["alexandria.props.dressing"],
    "people": ["alexandria.people.cast"],
    "syssition": ["alexandria.spaces.syssition", "alexandria.props.dining"],
}


def override(shot, assignments):
    """Apply --set a.b=value pairs to a shot."""
    for assignment in assignments:
        path, _, raw = assignment.partition("=")
        try:
            value = json.loads(raw)
        except json.JSONDecodeError:
            value = raw
        node = shot
        *parents, leaf = path.split(".")
        for key in parents:
            if not isinstance(node.get(key), dict):
                node[key] = NS()
            node = node[key]
        node[leaf] = ns(value)


def run(args):
    started = time.time()
    if args.shot not in SHOTS or args.shot.startswith("_"):
        raise SystemExit(f"unknown shot {args.shot!r}; shots: {[k for k in SHOTS if not k.startswith('_')]}")
    shot = SHOTS[args.shot]
    if isinstance(shot.sun, str):
        shot.sun = ns(dict(light.sun_of(shot)))
    override(shot, args.set)
    preset = ns(dict(PRESETS[args.preset]))
    for key in ("detail", "samples", "scale"):
        if getattr(args, key, None) is not None:
            preset[key] = getattr(args, key)
    groups = args.only.split(",") if args.only else list(shot.modules)
    ctx = NS(name=args.shot, shot=shot, preset=preset, detail=preset.detail, groups=groups,
             clay=bool(args.clay), seed=shot.get("seed", 7))

    lib.reset()
    for group in groups:
        for module_name in GROUPS[group]:
            try:
                module = importlib.import_module(module_name)
            except ModuleNotFoundError as error:
                if error.name != module_name:
                    raise
                print(f"[build] {module_name}: not there yet, skipped")
                continue
            t0 = time.time()
            module.build(ctx)
            print(f"[build] {module_name}: {time.time() - t0:.1f} s")

    light.apply(ctx)
    camera.apply(ctx)
    if ctx.clay:
        bpy.context.view_layer.material_override = materials.get("clay")
    objects, triangles = lib.stats()
    print(f"[build] {objects} mesh instances, {triangles / 1e6:.2f} M triangles, {time.time() - started:.1f} s")

    out = args.out or str(OUT / f"{args.shot}-{args.preset}.jpg")
    render.apply(ctx, out)
    if args.save:
        bpy.ops.wm.save_as_mainfile(filepath=args.save)
    if not args.no_render:
        t0 = time.time()
        bpy.ops.render.render(write_still=True)
        print(f"[render] {out} in {time.time() - t0:.1f} s on {ctx.device}")
        if ctx.get("linear_out"):
            t0 = time.time()
            render.output(ctx.final_out)
            finish.process(ctx, ctx.linear_out, ctx.final_out)
            print(f"[finish] {time.time() - t0:.1f} s")
