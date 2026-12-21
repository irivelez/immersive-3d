"""Lossless transfer packing. Repack an existing bake with pack.py SOURCE NEW_DEST."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import shutil
import zlib


def _check_file(directory, asset):
    name = asset["file"]
    path = directory / name
    if not re.fullmatch(r"[a-z0-9-]+\.(?:glb|bin|exr)", name) or path.is_symlink():
        raise ValueError(f"Invalid asset filename: {name}")
    data = path.read_bytes()
    if len(data) != asset["bytes"] or hashlib.sha256(data).hexdigest() != asset["sha256"]:
        raise ValueError(f"Asset differs from the manifest: {name}")
    return path, data


def pack(directory, manifest):
    """Replace compressible meshes and lighting fields in a fresh bake in place."""
    directory = Path(directory)
    for key, asset in manifest["assets"].items():
        if "compression" in asset:
            continue
        if key not in ("visibility", "lut", "density", "ambient") and not asset["file"].endswith(".glb"):
            continue
        path, data = _check_file(directory, asset)
        encoded = zlib.compress(data, level=6)
        if len(encoded) >= len(data):
            continue
        # Use ordinary binary files, independent of HTTP Content-Encoding.
        suffix = "-glb.bin" if path.suffix == ".glb" else "-z.bin"
        target = path.with_name(path.stem + suffix)
        with target.open("xb") as output:
            output.write(encoded)
        asset.update(file=target.name, bytes=len(encoded), sha256=hashlib.sha256(encoded).hexdigest(),
                     compression="deflate", rawBytes=len(data))
        path.unlink()
    return manifest


def repack(source, destination):
    """Copy only verified manifest assets. Never rewrite the original export."""
    source, destination = Path(source), Path(destination)
    manifest = json.loads((source / "bay.json").read_bytes())
    destination.mkdir()
    try:
        for asset in manifest["assets"].values():
            path, data = _check_file(source, asset)
            with (destination / path.name).open("xb") as output:
                output.write(data)
        pack(destination, manifest)
        (destination / "bay.json").write_text(json.dumps(manifest, indent=2) + "\n")
    except Exception:
        shutil.rmtree(destination)
        raise


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("destination", type=Path)
    args = parser.parse_args()
    repack(args.source, args.destination)
