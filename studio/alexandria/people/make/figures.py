"""The cast: who they are, how they stand, what they wear. Read by bake_cast.py on the farm.

Frame of a figure while it is built: metres, feet on the floor at z = 0, facing -Y, +X is the
figure's own left. Pose rotations are about armature-space axes through the bone's head:
  +X tips an upward bone forward (a nod), -X tips it back;
  +Y tips an upward bone toward the figure's left; +Z turns the front toward the figure's left.
IK targets are the wrist (lowerarm_*) and ankle (calf_*) positions in that frame.

Dress, by what we know (evidence), what we borrow (analogy) and what we chose (invention):
  chiton    evidence: a rectangle of linen sewn into a tube, pinned on the shoulders,
            belted; ankle-length for older men, priests and women, knee-length for working men
            (vase painting, Tanagra figurines; Ptolemaic period).
  himation  evidence: a large wool rectangle over the left shoulder, wrapped round the body
            (statuary of the period, e.g. the Sophocles type). The colours are invention
            within attested dyes (indigo blue, madder red, ochre).
  kilt      evidence for Egyptian dress: the linen shendyt and long kilt, the priests'
            shaved heads (temple reliefs of the Ptolemaic period). Analogy: worn by Egyptians
            working in a Greek institution.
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
    "paving": (0.55, 0.53, 0.50),
}


def race(caucasian, african, asian):
    total = caucasian + african + asian
    return {"caucasian": caucasian / total, "african": african / total, "asian": asian / total}


def age(years):
    """MakeHuman age macro: 0.5 is 25 years, 1.0 is 90."""
    return 0.5 + (years - 25) / 130 if years >= 25 else 0.1875 + (years - 11) / 14 * 0.3125


CAST = {
    # A Greek scholar in his fifties, standing, reading an open roll held in both hands.
    "reader": {
        "macro": {"gender": 1.0, "age": age(52), "muscle": 0.45, "weight": 0.55, "height": 0.5,
                  "proportions": 0.6, "race": race(0.75, 0.05, 0.2)},
        "height": 1.69,
        "skin": (0.55, 0.36, 0.25),
        "hair": "cap_beard",
        "hidden_below_belt": (0.30, 0.85),
        "pose": {
            "pelvis": (-0.025, 0.0, -0.014),
            "rot": [("pelvis", 'Y', 3.0), ("spine_01", 'Y', -2.0), ("spine_02", 'Y', -1.5),
                    ("spine_03", 'Y', -1.0), ("spine_02", 'X', 4.0), ("spine_03", 'X', 3.0),
                    ("neck_01", 'X', 7.0), ("head", 'X', 11.0), ("head", 'Z', -4.0)],
            "ik": {"calf_r": (-0.10, 0.0, 0.069), "calf_l": (0.13, -0.08, 0.069),
                   "lowerarm_l": (0.205, -0.25, 1.11), "lowerarm_r": (-0.215, -0.26, 1.12)},
        },
        "dress": [("chiton", {"long": True})],
        "props": ["roll_open"],
        "note": "Greek scholar reading; long chiton.",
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
    if kind == "chiton":
        hem = ankle + 0.06 if s.get("long", True) else knee + 0.03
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
                    material=s.get("material", "linen"), around=80, dz=0.025, solidify=0.0025,
                    cloth=dict(mass=0.25, tension=15.0, bending=0.4, quality=8, self=True))
    raise KeyError(kind)
