#!/usr/bin/env python3
"""Three independent reviews of paired captures. Python 3.8+, standard library.

  python3 blind_review.py prepare baseline/ candidate/ trial-01
  python3 blind_review.py tally trial-01

Use two flat folders with identical capture filenames in route order (sorted
lexically, e.g. 01-arrival.png, 02-orbit.mp4). Match route, input, timing and
display settings yourself. Inspect media for identifying marks and metadata.
Copies keep embedded metadata. This exercise hides labels only.

Use a new trial directory each time. Give each fresh reviewer just one copy of
reviewers/01, 02 or 03 in isolation. Keep key.json private. Collect each edited
ballot.json in its original folder before tallying. Tally writes JSON to stdout.
Two candidate votes and zero NEITHER votes pass the preference check. Verify
hard gates separately before advancing anything.
"""

import argparse
import json
import shutil
from pathlib import Path
from random import SystemRandom

MEDIA = {".png", ".jpg", ".jpeg", ".webp", ".mp4", ".webm"}
ROOMS = ("01", "02", "03")
NOTES = ("first_break", "what_you_saw", "falsifiable_retest", "preserves", "next_move", "final_quality")
BALLOT = {
    "instructions": [
        "Work alone. Use only this folder. Keep identifying details out of your notes.",
        "Follow the numbered route for A and B. Each letter stays consistent across the route.",
        "View both at 1x (normal speed and native size) before zooming, pausing or scrubbing.",
        "Choose A or B for a clear preference, TIE for equal merit, or NEITHER to reject both.",
        "For next_move, what made you want to move or change direction? Include what you expect to find.",
        "For final_quality, judge each independently against photorealism in motion. State what you could and could not verify.",
        "Complete every field. Cite neutral filenames. Give the first break's video timestamp or image region, or write NONE.",
        "Describe visible or audible evidence, a repeatable test with a pass condition, and what the next revision should preserve.",
    ],
    "overall": "",
    **dict.fromkeys(NOTES, ""),
}


def captures(folder):
    return sorted(p.name for p in folder.iterdir() if p.is_file() and p.suffix.lower() in MEDIA)


def save(path, data):
    with path.open("x", encoding="utf-8") as file:
        json.dump(data, file, indent=2)
        file.write("\n")


def prepare(args):
    names = captures(args.baseline)
    if args.baseline.samefile(args.candidate) or not names or names != captures(args.candidate):
        raise ValueError("Use two distinct folders with the same nonempty set of media filenames.")
    if any((folder / name).stat().st_size == 0 for folder in (args.baseline, args.candidate) for name in names):
        raise ValueError("Empty media file. Check captures first.")
    args.trial.mkdir(mode=0o700, parents=True, exist_ok=False)
    rng = SystemRandom()
    # Counterbalance presentation order across the panel.
    letters = ["A", "B", rng.choice("AB")]
    rng.shuffle(letters)
    key = dict(zip(ROOMS, letters))
    for room, candidate in key.items():
        dest = args.trial / "reviewers" / room
        dest.mkdir(parents=True)
        for number, name in enumerate(names, start=1):
            for label in "AB":
                source = args.candidate if label == candidate else args.baseline
                shutil.copyfile(source / name, dest / f"{number:03}-{label}{Path(name).suffix.lower()}")
        save(dest / "ballot.json", BALLOT)
    save(args.trial / "key.json", key)
    print(f"Prepared {len(names)} pair(s). Distribute reviewers/01, 02 and 03 separately. Keep key.json private.")


def tally(args):
    def load(path):
        return json.loads(path.read_text(encoding="utf-8"))

    ballots = {}
    for room in ROOMS:
        ballot = load(args.trial / "reviewers" / room / "ballot.json")
        if not isinstance(ballot, dict) or ballot.get("overall") not in ("A", "B", "TIE", "NEITHER"):
            raise ValueError(f"Reviewer {room} needs an overall choice of A, B, TIE or NEITHER.")
        for field in NOTES:
            if not isinstance(ballot.get(field), str) or not ballot[field].strip():
                raise ValueError(f"Reviewer {room} needs a nonempty {field} field.")
        ballots[room] = ballot

    key = load(args.trial / "key.json")
    if not isinstance(key, dict) or set(key) != set(ROOMS) or any(v not in ("A", "B") for v in key.values()):
        raise ValueError("Invalid trial key.")
    counts = dict.fromkeys(("baseline", "candidate", "TIE", "NEITHER"), 0)
    reviews = []
    for room, ballot in ballots.items():
        labels = {x: "candidate" if key[room] == x else "baseline" for x in "AB"}
        choice = labels.get(ballot["overall"], ballot["overall"])
        counts[choice] += 1
        reviews.append({"overall": choice, "labels": labels, **{k: ballot[k] for k in NOTES}})
    reviews.sort(key=lambda review: (review["overall"], review["first_break"], review["what_you_saw"]))
    print(json.dumps({
        "votes": counts,
        "preference_pass": counts["candidate"] >= 2 and counts["NEITHER"] == 0,
        "hard_gates": "Manual review required. No build advanced.",
        "reviews": reviews,
    }, indent=2, ensure_ascii=False))


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    commands = parser.add_subparsers(required=True)
    for action, fields in ((prepare, ("baseline", "candidate", "trial")), (tally, ("trial",))):
        command = commands.add_parser(action.__name__)
        for field in fields:
            command.add_argument(field, type=Path)
        command.set_defaults(run=action)
    args = parser.parse_args()
    try:
        args.run(args)
    except (OSError, ValueError) as error:
        parser.error(str(error))


if __name__ == "__main__":
    main()
