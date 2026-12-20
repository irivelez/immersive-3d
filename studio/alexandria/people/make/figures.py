"""The cast: who they are, how they stand, what they wear. Read by bake_cast.py on the farm.

Frame of a figure while it is built: metres, feet on the floor at z = 0, facing -Y, +X is the
figure's own left. Pose rotations are about armature-space axes through the bone's head:
  +X tips an upward bone forward (a nod), -X tips it back; for a foot, + lowers the toes;
  +Y tips an upward bone toward the figure's left (and raises the right clavicle);
  +Z turns the front toward the figure's left.
IK targets are the wrist (lowerarm_*) and ankle (calf_*) positions in that frame.

Dress, by what we know (evidence), what we borrow (analogy) and what we chose (invention):
  chiton    evidence: a rectangle of linen sewn into a tube, pinned on the shoulders,
            belted; ankle-length for older men, priests and women, knee-length for working
            and travelling men (vase painting, Tanagra figurines, Hellenistic statuary).
  himation  evidence: a large wool rectangle over the left shoulder, wrapped round the body
            under the right arm, the right arm free (the Sophocles and Aeschines types).
            Colours are invention within attested dyes (indigo blue, madder red, ochre);
            plain undyed wool is shown as linen-coloured.
  kilt      evidence for Egyptian dress: the linen shendyt and the long priest's kilt, bare
            torso, shaved heads (temple reliefs, Ptolemaic period). That Egyptian priests and
            scribes worked in the Mouseion is analogy (the Ptolemies employed both traditions).
  hair      invention at these distances: short caps, beards on the older men, a bun on the
            woman, none on the priest.
"""
import math

# Flat colours for the close renders only; cast.py swaps in materials.get(name).
COLOURS = {
    "skin": (0.50, 0.30, 0.20),
    "hair": (0.03, 0.02, 0.015),
    "linen": (0.78, 0.74, 0.64),
    "wool_blue": (0.08, 0.14, 0.30),
    "wool_red": (0.36, 0.07, 0.05),
    "wool_ochre": (0.55, 0.36, 0.10),
    "papyrus": (0.66, 0.54, 0.33),
    "wood_oak": (0.36, 0.23, 0.12),
    "wood_dark": (0.12, 0.07, 0.04),
    "paving": (0.55, 0.53, 0.50),
}

SKIN = {  # linear RGB, also stored on each figure as `skin_tone`
    "greek": (0.52, 0.33, 0.22),
    "greek_pale": (0.60, 0.40, 0.29),
    "egyptian": (0.36, 0.21, 0.13),
    "nubian": (0.16, 0.09, 0.055),
}

FINGERS_L = [f"{f}_{i:02d}_l" for f in ("thumb", "index", "middle", "ring", "pinky") for i in (1, 2, 3)]
FINGERS_R = [n[:-1] + "r" for n in FINGERS_L]
ARMS_FREE = {"lowerarm_l", "hand_l", "lowerarm_r", "hand_r", "upperarm_r"} | set(FINGERS_L) | set(FINGERS_R)


def race(caucasian, african, asian):
    total = caucasian + african + asian
    return {"caucasian": caucasian / total, "african": african / total, "asian": asian / total}


def age(years):
    """MakeHuman age macro: 0.5 is 25 years, 1.0 is 90."""
    return 0.5 + (years - 25) / 130 if years >= 25 else 0.1875 + (years - 11) / 14 * 0.3125


def man(years, muscle=0.5, weight=0.5, height=0.5, mix=(0.75, 0.05, 0.2)):
    return {"gender": 1.0, "age": age(years), "muscle": muscle, "weight": weight, "height": height,
            "proportions": 0.6, "race": race(*mix)}


STAND_R = {"calf_r": (-0.10, 0.0, 0.069), "calf_l": (0.13, -0.08, 0.069)}    # weight on the right leg
STAND_L = {"calf_l": (0.10, 0.0, 0.069), "calf_r": (-0.13, -0.07, 0.069)}    # weight on the left leg
CONTRA_R = [("pelvis", 'Y', 3.0), ("spine_01", 'Y', -2.0), ("spine_02", 'Y', -1.5), ("spine_03", 'Y', -1.0)]
CONTRA_L = [(b, a, -d) for b, a, d in CONTRA_R]

CAST = {
    # A Greek scholar in his fifties, standing, reading an open roll held in both hands.
    "reader": {
        "macro": man(52, 0.45, 0.55),
        "height": 1.69, "skin": SKIN["greek"], "hair": "cap_beard",
        "pose": {
            "pelvis": (-0.025, 0.0, -0.014),
            "rot": CONTRA_R + [("spine_02", 'X', 4.0), ("spine_03", 'X', 3.0),
                               ("neck_01", 'X', 7.0), ("head", 'X', 11.0), ("head", 'Z', -4.0)],
            "ik": dict(STAND_R, lowerarm_l=(0.205, -0.25, 1.11), lowerarm_r=(-0.215, -0.26, 1.12)),
        },
        "dress": [("chiton", {"long": True}), ("himation", {"material": "wool_blue"})],
        "props": ["roll_open"],
        "note": "Greek scholar reading an open roll; long chiton, blue himation.",
    },
    # Walking with a bundle of rolls under the left arm.
    "walker": {
        "macro": man(34, 0.55, 0.45, 0.55),
        "height": 1.71, "skin": SKIN["greek"], "hair": "cap",
        "pose": {
            "pelvis": (0.0, -0.02, -0.035),
            "rot": [("pelvis", 'Z', -5.0), ("spine_02", 'Z', 3.0), ("spine_03", 'Z', 3.0),
                    ("spine_01", 'X', 3.0), ("neck_01", 'X', 2.0), ("head", 'X', 4.0)],
            "ik": {"calf_l": (0.10, -0.32, 0.085), "calf_r": (-0.10, 0.25, 0.13),
                   "lowerarm_l": (0.17, -0.21, 1.00), "lowerarm_r": (-0.20, -0.12, 0.87)},
            "foot_pitch": {"l": -10.0, "r": 24.0},
        },
        "dress": [("chiton", {"long": False}), ("himation", {"material": "wool_ochre", "below_knee": 0.08})],
        "props": ["rolls_under_arm"],
        "note": "Young scholar walking with rolls under his arm; knee-length chiton, ochre himation.",
    },
    # Two in quiet conversation: talker_a speaks with an open hand, talker_b listens.
    "talker_a": {
        "macro": man(60, 0.4, 0.6, 0.45, (0.8, 0.05, 0.15)),
        "height": 1.67, "skin": SKIN["greek_pale"], "hair": "cap_beard",
        "pose": {
            "pelvis": (0.022, 0.0, -0.012),
            "rot": CONTRA_L + [("spine_02", 'X', 2.0), ("neck_01", 'X', 4.0), ("head", 'Z', 6.0), ("head", 'X', 3.0)],
            "ik": dict(STAND_L, lowerarm_r=(-0.25, -0.30, 1.13), lowerarm_l=(0.21, -0.03, 0.86)),
        },
        "dress": [("chiton", {"long": True}), ("himation", {"material": "wool_red"})],
        "props": [],
        "note": "Older scholar speaking, right hand open; long chiton, red himation.",
    },
    "talker_b": {
        "macro": man(42, 0.5, 0.5, 0.6, (0.6, 0.2, 0.2)),
        "height": 1.73, "skin": SKIN["greek"], "hair": "cap_beard",
        "pose": {
            "pelvis": (-0.02, 0.0, -0.012),
            "rot": CONTRA_R + [("spine_02", 'X', 3.0), ("neck_01", 'X', 6.0), ("head", 'Y', 5.0), ("head", 'X', 4.0)],
            "ik": dict(STAND_R, lowerarm_l=(0.07, -0.18, 0.94), lowerarm_r=(-0.07, -0.19, 0.96)),
        },
        "dress": [("chiton", {"long": True}), ("himation", {"material": "linen"})],
        "props": [],
        "note": "Scholar listening, hands together; long chiton, undyed himation.",
    },
    # Standing still, head tilted back, looking up at the ceiling.
    "looker": {
        "macro": man(28, 0.5, 0.45, 0.5, (0.5, 0.3, 0.2)),
        "height": 1.66, "skin": SKIN["egyptian"], "hair": "cap",
        "pose": {
            "pelvis": (0.0, 0.012, -0.008),
            "rot": [("spine_02", 'X', -4.0), ("spine_03", 'X', -5.0), ("neck_01", 'X', -16.0), ("head", 'X', -26.0)],
            "ik": {"calf_l": (0.12, -0.03, 0.069), "calf_r": (-0.12, 0.02, 0.069),
                   "lowerarm_l": (0.22, 0.0, 0.86), "lowerarm_r": (-0.22, 0.01, 0.86)},
        },
        "dress": [("chiton", {"long": True}), ("himation", {"material": "wool_blue"})],
        "props": [],
        "note": "A visitor standing still, looking up at the ceiling; long chiton, blue himation.",
    },
    # An Egyptian priest with a staff.
    "priest": {
        "macro": man(46, 0.5, 0.5, 0.5, (0.45, 0.45, 0.1)),
        "height": 1.70, "skin": SKIN["egyptian"], "hair": "none",
        "pose": {
            "pelvis": (0.0, 0.0, -0.006),
            "rot": [("neck_01", 'X', 4.0), ("head", 'X', 3.0)],
            "ik": {"calf_l": (0.11, -0.02, 0.069), "calf_r": (-0.11, 0.0, 0.069),
                   "lowerarm_r": (-0.24, -0.17, 1.00), "lowerarm_l": (0.22, -0.02, 0.86)},
        },
        "dress": [("kilt", {"long": True})],
        "props": ["staff_r"],
        "note": "Egyptian priest, shaved head, long linen kilt, staff.",
    },
    # Reaching up to a pigeonhole (the S7 figure, seen from behind).
    "reacher": {
        "macro": man(30, 0.55, 0.45, 0.6, (0.7, 0.1, 0.2)),
        "height": 1.72, "skin": SKIN["greek"], "hair": "cap",
        "pose": {
            "pelvis": (0.015, -0.01, -0.006),
            "rot": [("pelvis", 'Y', -2.0), ("spine_02", 'Y', 3.0), ("spine_03", 'X', 3.0),
                    ("clavicle_r", 'Y', 14.0), ("neck_01", 'X', -10.0), ("head", 'X', -14.0)],
            "ik": {"calf_l": (0.10, -0.02, 0.069), "calf_r": (-0.11, -0.07, 0.069),
                   "lowerarm_r": (-0.09, -0.36, 1.97), "lowerarm_l": (0.22, -0.10, 0.95)},
        },
        "dress": [("chiton", {"long": False}), ("himation", {"material": "wool_red", "below_knee": 0.12})],
        "props": ["roll_closed_l"],
        "note": "Scholar reaching up to a pigeonhole, a roll in his left hand; short chiton, red himation.",
    },
    # Seated on a stool, reading an open roll on his knees.
    "seated": {
        "macro": man(66, 0.4, 0.55, 0.45, (0.8, 0.05, 0.15)),
        "height": 1.66, "skin": SKIN["greek_pale"], "hair": "cap_beard",
        "pose": {
            "pelvis": (0.0, 0.06, -0.335),
            "rot": [("spine_01", 'X', 6.0), ("spine_02", 'X', 7.0), ("spine_03", 'X', 4.0),
                    ("neck_01", 'X', 12.0), ("head", 'X', 12.0)],
            "ik": {"calf_l": (0.12, -0.36, 0.069), "calf_r": (-0.13, -0.32, 0.069),
                   "lowerarm_l": (0.17, -0.36, 0.80), "lowerarm_r": (-0.18, -0.37, 0.81)},
        },
        "dress": [("chiton", {"long": True}), ("himation", {"material": "wool_ochre", "below_knee": -0.05})],
        "props": ["stool", "roll_open"],
        "note": "Old scholar seated on a stool, reading; long chiton, ochre himation over the knees.",
    },
    # Kneeling at a low chest, taking out a roll.
    "kneeler": {
        "macro": man(24, 0.55, 0.45, 0.5, (0.4, 0.45, 0.15)),
        "height": 1.70, "skin": SKIN["egyptian"], "hair": "cap",
        "pose": {
            "pelvis": (0.0, 0.10, -0.36),
            "rot": [("spine_01", 'X', 10.0), ("spine_02", 'X', 9.0), ("spine_03", 'X', 6.0),
                    ("neck_01", 'X', 10.0), ("head", 'X', 10.0)],
            "ik": {"calf_r": (-0.11, 0.42, 0.10), "calf_l": (0.12, -0.26, 0.069),
                   "lowerarm_l": (0.15, -0.42, 0.55), "lowerarm_r": (-0.16, -0.44, 0.53)},
            "foot_pitch": {"r": 55.0},
            "free_feet": (),
        },
        "dress": [("chiton", {"long": False})],
        "props": ["chest"],
        "note": "Young library servant kneeling at a low chest; knee-length chiton.",
    },
    # A Greek woman walking slowly.
    "woman": {
        "macro": {"gender": 0.0, "age": age(30), "muscle": 0.45, "weight": 0.5, "height": 0.45,
                  "proportions": 0.6, "cupsize": 0.5, "firmness": 0.5, "race": race(0.75, 0.1, 0.15)},
        "height": 1.58, "skin": SKIN["greek_pale"], "hair": "bun",
        "pose": {
            "pelvis": (0.0, -0.01, -0.022),
            "rot": [("pelvis", 'Z', -3.0), ("spine_02", 'Z', 2.0), ("spine_03", 'Z', 1.5), ("head", 'X', 4.0)],
            "ik": {"calf_l": (0.08, -0.22, 0.08), "calf_r": (-0.08, 0.15, 0.11),
                   "lowerarm_l": (0.11, -0.16, 1.00), "lowerarm_r": (-0.19, -0.09, 0.85)},
            "foot_pitch": {"l": -6.0, "r": 15.0},
        },
        "dress": [("chiton", {"long": True, "belt_lift": 0.09}), ("himation", {"material": "wool_blue"})],
        "props": [],
        "note": "Greek woman walking; long chiton belted high, blue himation, hair in a bun.",
    },
}


def garment(kind, s, bones, coords, region, is_body):
    """Turn a garment spec into the numbers the loft needs, from the posed skeleton."""
    def head(b):
        return bones[b][0]

    def tail(b):
        return bones[b][1]
    shoulder_z = max(tail("clavicle_l").z, tail("clavicle_r").z)
    top = shoulder_z + s.get("top_lift", 0.045)
    armpit = min(head("upperarm_l").z, head("upperarm_r").z) - 0.085
    waist = head("spine_02").z
    knee = (head("calf_l").z + head("calf_r").z) / 2
    ankle = (tail("calf_l").z + tail("calf_r").z) / 2
    arm_x = (abs(tail("clavicle_l").x) + abs(tail("clavicle_r").x)) / 2
    linen = dict(mass=0.25, tension=40.0, bending=0.5, quality=8, self=True)
    wool = dict(mass=0.45, tension=35.0, bending=2.5, quality=8, self=True)
    hands = set(FINGERS_L) | set(FINGERS_R) | {"hand_l", "hand_r"}
    if kind == "chiton":
        hem = ankle + 0.09 if s.get("long", True) else knee + 0.03
        belt = waist + s.get("belt_lift", 0.0)
        flare = s.get("flare", 0.10 if s.get("long", True) else 0.06)

        def ease(z):
            if z <= belt:
                t = (belt - z) / max(0.01, belt - hem)
                return 0.008 + flare * t ** 0.9, 0.003 + 0.014 * t, 15
            u = (z - belt) / max(0.01, top - belt)
            return 0.010 + 0.034 * math.sin(math.pi * min(1.0, u * 1.15)), 0.006, 11
        return dict(hem=hem, belt=belt, top=top, armpit=armpit, arm_x=arm_x + 0.005, ease=ease,
                    covers=lambda z, th: True, shoulder=(0.35 * arm_x, 0.92 * arm_x),
                    material=s.get("material", "linen"), around=80, dz=0.025, cloth=linen,
                    cut_regions=hands, cut_radius=0.03)
    if kind == "kilt":
        long = s.get("long", False)
        hem = ankle + 0.10 if long else knee + 0.04
        belt = waist - 0.03
        flare = 0.09 if long else 0.05

        def ease(z):
            if z <= belt:
                t = (belt - z) / max(0.01, belt - hem)
                return 0.008 + flare * t ** 0.9, 0.003 + 0.012 * t, 16
            return 0.012, 0.004, 16
        return dict(hem=hem, belt=belt, top=belt + 0.035, armpit=99.0, ease=ease,
                    covers=lambda z, th: True, material="linen", around=80, dz=0.025, cloth=linen,
                    cut_regions=hands, cut_radius=0.03)
    if kind == "himation":
        hem = knee - s.get("below_knee", 0.16)
        low = waist - 0.04                     # the upper edge under the right arm
        high = top + 0.01                      # ... and over the left shoulder
        power = s.get("edge_power", 1.0)

        def edge(th):
            return low + (high - low) * ((1 + math.cos(th)) / 2) ** power

        def ease(z):
            t = max(0.0, min(1.0, (waist - z) / max(0.01, waist - hem)))
            return 0.026 + 0.03 * t, 0.010 + 0.006 * t, 9
        return dict(hem=hem, belt=waist, top=high, armpit=99.0, ease=ease,
                    covers=lambda z, th: z <= edge(th) - 0.012, belt_pin=False,
                    pin_upper_edge=lambda z, th: 1.0,
                    upper_regions={"pelvis", "spine_01", "spine_02", "spine_03", "clavicle_l", "clavicle_r",
                                   "upperarm_l"},
                    material=s.get("material", "wool_blue"), around=88, dz=0.025, cloth=wool,
                    cut_regions=ARMS_FREE, cut_radius=0.045)
    raise KeyError(kind)
