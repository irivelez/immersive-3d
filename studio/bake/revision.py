"""Identify studio inputs independently of viewer-only changes."""
import hashlib
from pathlib import Path


def studio_revision():
    studio = Path(__file__).resolve().parent.parent
    files = [studio / file for file in ("dimensions.json", "blender.json", "shots/shots.json", "assets/manifest.json")]
    for pattern in ("*.py", "*.json"):
        files.extend((studio / "alexandria").rglob(pattern))
    digest = hashlib.sha256()
    for path in sorted(files):
        digest.update(path.relative_to(studio).as_posix().encode() + b"\0")
        digest.update(hashlib.sha256(path.read_bytes()).digest())
    return digest.hexdigest()
