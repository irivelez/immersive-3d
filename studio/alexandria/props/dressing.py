"""Dressing of the great hall: roll cupboards in the aisle-wall niches, the rolls piled in
them, ladders, and the reading floor. Entry point: build(ctx).

Level of detail is chosen per niche by its distance from the shot's camera:
  hi   every roll an instance of a modelled variant with the spiral at its end
  mid  every roll an instance of a plain variant (no spiral relief)
  lo   one merged stand-in per pigeonhole (the front 16 cm of each roll, 7-sided)
`ctx.detail` 0 dresses only niches within 40 m of the camera.
"""
import math
import random
import time

from mathutils import Vector

from .. import lib
from ..config import D, niches
from . import casework, furniture, reading, rolls, scatter

# distance limits (m) per detail level: dress up to `reach`, rolls one by one up to `mid`,
# with the modelled spiral up to `hi`
LOD = {
    0: {"reach": 40.0, "hi": 6.0, "mid": 14.0},
    1: {"reach": 1e9, "hi": 9.0, "mid": 22.0},
    2: {"reach": 1e9, "hi": 13.0, "mid": 32.0},
}
EMPTY_CELL = 0.035          # share of pigeonholes left empty
CAPSA = 0.025               # share of pigeonholes (in cupboards not kept full) holding a roll box
TAGGED = 0.24               # share of rolls (with room below) that carry a title tag


def build(ctx):
    started = time.time()
    detail = ctx.detail
    limits = LOD[detail]
    camera = Vector(ctx.shot.camera.pos)
    # Preview aid until the shell cuts the recesses: --set dressing.proud=0.75 stands every
    # cupboard that far out of the wall face, so the rolls can be judged in the hall's light.
    proud = float((ctx.shot.get("dressing") or {}).get("proud", 0.0))
    coll = lib.collection("dressing")
    rng = random.Random(ctx.seed * 7919 + 101)

    # --- sources ------------------------------------------------------------------------
    cupboards = [casework.cupboard(ctx.seed * 31 + i, detail) for i in range(4 if detail else 2)]
    specs = rolls.variant_specs(ctx.seed)
    layout_w = casework.CELL_W - 0.014
    layout_h = casework.CELL_H - 0.006
    piles = rolls.layouts(ctx.seed + 5, layout_w, layout_h, count=72 if detail else 36)
    tagged = rolls.weighted(specs, True)
    plain = rolls.weighted(specs, False)

    hi_src = scatter.source_collection("props_rolls_hi")
    mid_src = scatter.source_collection("props_rolls_mid")
    pile_src = scatter.source_collection("props_piles")
    hi_meshes = rolls.variant_meshes(specs, "hi")
    mid_meshes = rolls.variant_meshes(specs, "mid")
    pile_meshes = rolls.pile_meshes(specs, piles, ctx.seed + 9)
    scatter.add_sources(hi_src, hi_meshes, "roll_hi")
    scatter.add_sources(mid_src, mid_meshes, "roll_mid")
    scatter.add_sources(pile_src, pile_meshes, "pile")

    # a few pigeonholes hold a capsa, a cedar roll box bound in leather, standing on end
    capsa = reading.roll_box_mesh(detail, 0.12, 0.3, "cedar")
    capsa_lid = reading.lid_mesh(detail, 0.127, "cedar")
    boxes = 0

    # piles sorted by height: some cupboards are kept well stocked, some have been thinned
    heights = [max((z + r for _, z, r in c), default=0.0) for c in piles]
    order = sorted(range(len(piles)), key=lambda i: heights[i])
    low, high = order[:len(order) * 2 // 5], order[len(order) * 3 // 5:]

    points = {key: ([], [], [], []) for key in ("hi", "mid", "lo")}
    counts = {"niches": 0, "cells": 0, "rolls_hi": 0, "rolls_mid": 0, "rolls_lo": 0}

    # --- niches -------------------------------------------------------------------------
    shared = rng
    for niche in niches():
        yc = (niche.y0 + niche.y1) / 2
        centre = Vector((niche.x, yc, (niche.z0 + niche.z1) / 2))
        distance = (centre - camera).length
        if distance > limits["reach"]:
            continue
        side = niche.side
        yaw = 0.0 if side > 0 else math.pi
        # Each cupboard draws from its own stream, keyed by where it stands, and each cell
        # from its own: a cupboard holds the same rolls in every shot, whatever the camera
        # and the level of detail it is seen at.
        crng = random.Random(f"{ctx.seed}:{'LR'[side > 0]}{niche.bay}:{niche.level}{niche.tier}")
        mesh, cells = cupboards[crng.randrange(len(cupboards))]
        lib.add(f"cupboard_{'LR'[side > 0]}{niche.bay:02d}_{niche.level}{niche.tier}", mesh, coll,
                loc=(niche.x - side * proud, yc, niche.z0), rot=(0.0, 0.0, yaw))
        counts["niches"] += 1
        lod = "hi" if distance < limits["hi"] else "mid" if distance < limits["mid"] else "lo"

        def world(lx, ly, lz):
            return (niche.x + side * (lx - proud), yc + side * ly, niche.z0 + lz)

        stock = crng.random()
        stock = "full" if stock < 0.24 else "thin" if stock < 0.32 else "mixed"
        previous = -1
        for row, col, y0, y1, z0, z1 in cells:
            rng = random.Random(crng.getrandbits(48))
            if stock != "full" and rng.random() < CAPSA:
                ly = (y0 + y1) / 2 + rng.uniform(-0.04, 0.04)
                spot = f"{'LR'[side > 0]}{niche.bay:02d}_{niche.level}{niche.tier}_{row}{col}"
                lib.add(f"capsa_{spot}", capsa, coll, loc=world(0.19, ly, z0), rot=(0.0, 0.0, rng.uniform(0, 6.28)))
                boxes += 1
                if rng.random() < 0.7:      # lid on
                    lib.add(f"capsa_lid_{spot}", capsa_lid, coll, loc=world(0.19, ly, z0 + 0.3 - 0.035),
                            rot=(0.0, 0.0, rng.uniform(0, 6.28)))
                else:                       # open: rolls standing in it, their tops showing
                    pos, rot, scl, var = points["mid" if lod == "lo" else lod]
                    for a in range(rng.randint(4, 7)):
                        ang = rng.uniform(0, 2 * math.pi)
                        rr = 0.0 if a == 0 else rng.uniform(0.035, 0.07)
                        r = rng.uniform(0.018, 0.027)
                        length = rng.uniform(0.27, 0.34)
                        pos.append(world(0.19 + rr * math.cos(ang), ly + rr * math.sin(ang), z0 + 0.012 + length))
                        rot.append((rng.uniform(0, 6.28), math.pi / 2 + rng.uniform(-0.08, 0.08),
                                    rng.uniform(0, 6.28)))
                        scl.append((length / rolls.L0, r / rolls.R0, r / rolls.R0))
                        var.append(rng.choice(plain))
                continue
            if rng.random() < EMPTY_CELL * (3.0 if stock == "thin" else 1.0):
                continue
            if stock == "full" and rng.random() < 0.8:
                k = rng.choice(high)
            elif stock == "thin" and rng.random() < 0.65:
                k = rng.choice(low)
            else:
                k = rng.randrange(len(piles))
            if k == previous:
                k = (k + 1) % len(piles)
            previous = k
            shift = y0 + rng.uniform(0.0, max(0.0, (y1 - y0) - layout_w))
            counts["cells"] += 1
            if lod == "lo":
                pos, rot, scl, var = points["lo"]
                pos.append(world(0.0, shift, z0))
                rot.append((0.0, 0.0, yaw))
                scl.append((1.0, 1.0, 1.0))
                var.append(k)
                counts["rolls_lo"] += len(piles[k])
                continue
            mirror = rng.random() < 0.5
            low_pile = heights[k] < 0.8 * layout_h
            placed = _pile(rng, piles[k], mirror, layout_w, specs, tagged, plain,
                           front_max=0.06 if low_pile else None)
            if heights[k] < 0.62 * layout_h and rng.random() < 0.2:
                # rolls just put back: one or two lying across the front of the shelf,
                # the pile pushed in behind them
                placed = [(e[0] + 0.07, *e[1:4], max(0.18, min(e[4], 0.36 - e[0] - 0.07)), *e[5:])
                          for e in placed]
                r0 = min(0.032, max(0.022, rng.gauss(rolls.R0, 0.003)))
                y_left = rng.uniform(0.01, max(0.012, layout_w - 0.31))
                below = 0.0
                for n in range(rng.choice((1, 1, 2))):      # a second one lies on the first
                    r = r0 if n == 0 else min(r0, max(0.022, rng.gauss(rolls.R0, 0.003)))
                    length = rng.uniform(0.24, 0.3)
                    placed.append((r0 + 0.004, max(0.005, y_left + n * rng.uniform(-0.03, 0.03)), below + r, r, length,
                                   rng.uniform(0, 6.28), 0.0, math.pi / 2 + rng.uniform(-0.08, 0.08),
                                   rng.choice(plain)))
                    below += 2 * r
            if low_pile:
                # a low pile in front: a second, taller row of rolls shows behind it
                back = rng.choice(high)
                placed += _pile(rng, piles[back], rng.random() < 0.5, layout_w, specs, tagged, plain,
                                tags=False, depth=(0.37, 0.41))
            pos, rot, scl, var = points[lod]
            for p, y, z, r, length, spin, pitch, turn, v in placed:
                pos.append(world(p, shift + y, z0 + z))
                rot.append((spin, pitch, yaw + turn))
                oval = rng.uniform(-0.035, 0.05)
                scl.append((length / rolls.L0, r / rolls.R0 * (1 + oval), r / rolls.R0 * (1 - oval)))
                var.append(v)
            counts[f"rolls_{lod}"] += len(placed)

    rng = shared
    for key, source in (("hi", hi_src), ("mid", mid_src), ("lo", pile_src)):
        pos, rot, scl, var = points[key]
        if pos:
            scatter.instance(f"rolls_{key}", coll, source, pos, rot, scl, var)

    # --- ladders and the reading floor --------------------------------------------------
    ladders, spots = _ladders(ctx, coll, rng, proud)
    floor = reading.build(ctx, coll, rng, hi_meshes, spots)

    tris = {key: [_tris(m) for m in meshes] for key, meshes in
            (("hi", hi_meshes), ("mid", mid_meshes), ("lo", pile_meshes))}
    instanced = sum(sum(tris[key][v] for v in points[key][3]) for key in tris)
    cupboard_tris = _tris(cupboards[0][0]) * counts["niches"]
    unique = sum(sum(t) for t in tris.values()) + sum(_tris(m) for m, _ in cupboards)
    print(f"[props] {counts['niches']} cupboards, {counts['cells']} pigeonholes, {boxes} roll boxes, rolls: "
          f"{counts['rolls_hi']} hi + {counts['rolls_mid']} mid instances, {counts['rolls_lo']} in "
          f"{len(points['lo'][0])} stand-ins; {ladders} ladders; {floor}")
    print(f"[props] triangles: {(instanced + cupboard_tris) / 1e6:.1f} M rendered, "
          f"{unique / 1e6:.2f} M unique; {time.time() - started:.1f} s")


def _tris(mesh):
    mesh.calc_loop_triangles()
    return len(mesh.loop_triangles)


def _pile(rng, circles, mirror, width, specs, tagged, plain, tags=True, depth=None, front_max=None):
    """Turn a layout into rolls: variant, how far each end sits back, a little twist.
    `depth` (lo, hi) sets how far back the ends sit instead (a back row, without tags);
    `front_max` keeps a front row short and forward, to leave room for a back row.
    Returns tuples (p, y, z, r, length, spin, pitch, turn, variant)."""
    rolls_out = []
    aged_plain = rolls.aged(specs, plain)
    order = sorted(range(len(circles)), key=lambda i: circles[i][1])
    for i in order:
        y, z, r = circles[i]
        if mirror:
            y = width - y
        has_tag = tags and z - r > 0.07 and rng.random() < TAGGED
        variant = rng.choice(tagged if has_tag else plain)
        spin = rng.uniform(-0.25, 0.25) if has_tag else rng.uniform(0.0, 2 * math.pi)
        p = rolls.protrusion(rng) if depth is None else rng.uniform(*depth)
        if not has_tag and (p > 0.05 or depth is not None) and rng.random() < 0.85:
            variant = rng.choice(aged_plain)        # set deep, an older roll: the hole reads dark
        length = min(0.33, max(0.21, rng.gauss(rolls.L0, 0.022)))
        if front_max is not None:
            p, length = min(p, front_max), min(length, 0.3)
        p = min(p, casework.CELL_DEPTH - length - 0.01)
        if has_tag:
            foot = rolls.tag_footprint(specs[variant], r, spin)
            ty0, ty1, tz0, tz1 = y + foot[0], y + foot[1], z + foot[2], z + foot[3]
            limit = p
            for q in rolls_out:
                qp, qy, qz, qr = q[0], q[1], q[2], q[3]
                if qz < z and qy + qr > ty0 and qy - qr < ty1 and qz + qr > tz0 and qz - qr < tz1:
                    limit = min(limit, qp - 0.012)
            if limit < -0.05:
                variant = rng.choice(plain)
                spin = rng.uniform(0.0, 2 * math.pi)
            else:
                p = limit
        squash = specs[variant].get("flat")
        if squash is not None:
            # a roll pressed flat lies on its broad side and settles onto what is below it
            spin = (0.0 if "tag" in specs[variant] else rng.choice((0.0, math.pi))) + rng.uniform(-0.15, 0.15)
            z -= (1.0 - squash[1]) * r
        rolls_out.append((p, y, z, r, length, spin, rng.gauss(0.0, 0.012), rng.gauss(0.0, 0.02), variant))
    # now and then a roll put back crosswise on top of a pile that has room above it
    top = max((z + r for _, _, z, r, *_ in rolls_out), default=0.0)
    if tags and rolls_out and top < casework.CELL_H - 0.08 and rng.random() < 0.22:
        r = min(0.032, max(0.022, rng.gauss(rolls.R0, 0.003)))
        length = rng.uniform(0.24, 0.3)
        y_mid = rng.uniform(length / 2 + 0.02, width - length / 2 - 0.02)
        y_left = y_mid - length / 2
        support = max((z + rr for _, yy, z, rr, *_ in rolls_out if y_left - rr < yy < y_left + length + rr),
                      default=0.0)
        rolls_out.append((rng.uniform(0.04, 0.12), y_left, support + r, r, length, rng.uniform(0, 6.28),
                          0.0, math.pi / 2 + rng.uniform(-0.08, 0.08), rng.choice(plain)))
    return rolls_out


def _ladders(ctx, coll, rng, proud=0.0):
    """Tall ladders leaning on the cupboards: one at bay 13 on the right (shot S7 looks at
    it), a few more on the ground floor and the galleries."""
    niche = D.hall.aisle.niche
    face = D.hall.nave_width / 2 + D.hall.aisle_width - casework.PROUD - proud
    bay = D.hall.bay
    floors = [0.0] + list(D.hall.aisle.gallery_levels)

    # (side, bay, level, offset along y, reach: top as a share of the two tiers, lean, tilt, yaw,
    #  climb: the rung, counted from 0, where a climbing figure's feet stand, or None)
    plan = [(1, 13, 0, 0.6, 0.9, 75.5, 1.2, 0.0, 6),
            (1, 4, 0, 0.7, 0.55, 74.0, -2.0, 1.5, None),
            (-1, 9, 0, -0.4, 0.88, 76.0, 0.8, 0.0, None),
            (-1, 17, 0, 0.9, 0.6, 73.0, 2.6, -2.0, None),
            (1, 21, 0, -1.1, 0.85, 75.0, -1.0, 0.0, None),
            (-1, 25, 0, 0.3, 0.7, 74.5, 1.5, 1.0, None),
            (1, 9, 1, 0.5, 0.8, 76.0, -1.5, 0.0, None),
            (-1, 13, 1, -0.6, 0.75, 75.0, 2.0, 0.0, None),
            (1, 17, 2, 0.2, 0.72, 75.5, 1.0, 0.0, None),
            (-1, 10, 2, 0.8, 0.7, 74.0, -1.8, 0.0, 5)]     # in S8's view from the left gallery
    count = 0
    spots = []
    for side, b, level, offset, reach, lean, tilt, yaw, climb in plan:
        if ctx.detail == 0 and level > 0:
            continue
        spots.append((side, level, (b + 0.5) * bay + offset))
        foot_z = floors[level]
        top_z = foot_z + niche.first_sill + 2 * niche.tier_height * reach
        length = (top_z - foot_z) / math.sin(math.radians(lean))
        y = (b + 0.5) * bay + offset
        name = f"{'LR'[side > 0]}{b:02d}_{level}"
        obj, _ = furniture.place_ladder(coll, f"ladder_{name}", furniture.ladder_mesh(length, count + 3, ctx.detail),
                                        side, y, foot_z, top_z, face, lean_deg=lean, tilt_deg=tilt, yaw_deg=yaw)
        if climb is not None:
            _climb_marker(coll, obj, name, climb, lean)
        count += 1
    return count, spots


def _climb_marker(coll, ladder, name, rung, lean):
    """An empty on a rung, for the figures team: a climber's feet stand at its origin, its +Z
    runs up the ladder and its +X points into the wall. Parented to the ladder."""
    z = D.kit.ladder.rung_spacing * (0.85 + rung)
    marker = lib.add(f"climb_{name}", None, coll, loc=(0.0, 0.0, z))
    marker.empty_display_type = "ARROWS"
    marker.empty_display_size = 0.3
    marker.parent = ladder
    marker["rung"] = rung + 1
    marker["lean_deg"] = lean
    feet = ladder.location + ladder.rotation_euler.to_matrix() @ Vector((0.0, 0.0, z))
    print(f"[props] climb position climb_{name}: feet at ({feet.x:.2f}, {feet.y:.2f}, {feet.z:.2f}) on rung "
          f"{rung + 1}, ladder leaning {lean:.1f} deg")
