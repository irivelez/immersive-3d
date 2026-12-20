#!/usr/bin/env python3
"""Download the scanned PBR sets the material library uses. Standard library only.

    python3 studio/scripts/fetch_assets.py --preset draft        # texture_k 1 -> 1k maps
    python3 studio/scripts/fetch_assets.py --preset final        # texture_k 4 -> 4k maps
    python3 studio/scripts/fetch_assets.py --k 2 --verify        # re-hash what is already there

Reads studio/assets/manifest.json, fetches every file of every CC0 asset at the resolution
the preset asks for into studio/.cache/assets/<id>/<res>/<map>.jpg, and checks it:
SHA-256 when the manifest pins one, otherwise the upstream MD5 and size. Files already
there are skipped. Downloads go to a temporary name and are renamed into place, and a lock
serialises concurrent runs, so two jobs never see half a file.

It never fails a build: a missing network or a bad file prints one warning and the
material library falls back to its procedural surfaces. Pass --strict to get a non-zero
exit code instead. --report PATH writes the SHA-256 of every file it holds, to pin them
in the manifest.
"""
import argparse
import fcntl
import hashlib
import json
import os
import pathlib
import sys
import time
import urllib.request
import zipfile

STUDIO = pathlib.Path(__file__).resolve().parents[1]
MANIFEST = STUDIO / "assets" / "manifest.json"
ROOT = STUDIO / ".cache" / "assets"
AGENT = "immersive-3d-studio/1.0 (fetch_assets.py; github.com/irivelez/immersive-3d)"
ALLOWED = {"CC0-1.0"}


def texture_k(preset):
    sys.path.insert(0, str(STUDIO))
    try:
        from alexandria.config import PRESETS  # plain Python: config imports no bpy
        return int(PRESETS[preset].texture_k)
    except Exception as error:  # an unknown preset should not stop a render
        print(f"[fetch] warning: preset {preset!r} unknown ({error}); using 1k")
        return 1


def hashes(path):
    sha, md5 = hashlib.sha256(), hashlib.md5()
    with open(path, "rb") as f:
        for block in iter(lambda: f.read(1 << 20), b""):
            sha.update(block)
            md5.update(block)
    return sha.hexdigest(), md5.hexdigest()


def download(url, dest, size=None, md5=None, sha256=None, tries=3):
    """Fetch url to dest through a temporary file. Returns the SHA-256, or raises."""
    part = dest.with_name(f"{dest.name}.part-{os.getpid()}")
    last = None
    for attempt in range(tries):
        try:
            request = urllib.request.Request(url, headers={"User-Agent": AGENT})
            sha, digest = hashlib.sha256(), hashlib.md5()
            with urllib.request.urlopen(request, timeout=60) as response, open(part, "wb") as f:
                for block in iter(lambda: response.read(1 << 20), b""):
                    f.write(block)
                    sha.update(block)
                    digest.update(block)
            got = part.stat().st_size
            if size and got != size:
                raise ValueError(f"size {got} != {size}")
            if md5 and digest.hexdigest() != md5:
                raise ValueError(f"md5 {digest.hexdigest()} != {md5}")
            if sha256 and sha.hexdigest() != sha256:
                raise ValueError(f"sha256 {sha.hexdigest()} != pinned {sha256}")
            os.replace(part, dest)
            return sha.hexdigest()
        except Exception as error:  # network or check failure: retry, then give up
            last = error
            part.unlink(missing_ok=True)
            time.sleep(2 * (attempt + 1))
    raise RuntimeError(f"{url}: {last}")


def stamp(path, sha):
    tmp = path.with_name(path.name + f".sha256.tmp-{os.getpid()}")
    tmp.write_text(sha + "\n")
    os.replace(tmp, path.with_name(path.name + ".sha256"))


def stamped(path):
    s = path.with_name(path.name + ".sha256")
    return s.read_text().strip() if s.exists() and path.exists() else None


def extract(zpath, members, folder):
    """Pull the maps out of an ambientCG zip by their name suffix, each through a temp name."""
    with zipfile.ZipFile(zpath) as z:
        names = z.namelist()
        for map_name, suffix in members.items():
            match = [n for n in names if n.endswith(suffix)]
            if not match:
                print(f"[fetch] warning: {zpath.name} has no *{suffix}")
                continue
            dest = folder / f"{map_name}.jpg"
            tmp = dest.with_name(f"{dest.name}.part-{os.getpid()}")
            with z.open(match[0]) as src, open(tmp, "wb") as out:
                out.write(src.read())
            os.replace(tmp, dest)


def fetch_asset(asset, res, verify, report):
    """Returns (downloaded, present, failed) counts for one asset."""
    counts = [0, 0, 0]
    if asset.get("licence") not in ALLOWED:
        print(f"[fetch] refused {asset['id']}: licence {asset.get('licence')!r} is not CC0")
        return 0, 0, 1
    files = asset.get("files", {}).get(res)
    if not files:
        print(f"[fetch] warning: {asset['id']} has no {res} files")
        return 0, 0, 1
    folder = ROOT / asset["id"] / res
    folder.mkdir(parents=True, exist_ok=True)
    for entry in files:
        is_zip = entry["map"] == "zip"
        dest = folder / ("source.zip" if is_zip else f"{entry['map']}.jpg")
        pinned = entry.get("sha256")
        try:
            have = stamped(dest)
            if have and verify:
                have = hashes(dest)[0] if dest.exists() else None
            if have and (not pinned or have == pinned) and (not entry.get("bytes") or dest.stat().st_size == entry["bytes"]):
                counts[1] += 1
                sha = have
            else:
                sha = download(entry["url"], dest, entry.get("bytes"), entry.get("md5"), pinned)
                stamp(dest, sha)
                counts[0] += 1
            if is_zip:
                members = entry.get("members", {})
                if verify or not all((folder / f"{m}.jpg").exists() for m in members):
                    extract(dest, members, folder)
            report[entry["url"]] = sha
        except Exception as error:
            print(f"[fetch] warning: {asset['id']} {res} {entry['map']}: {error}")
            counts[2] += 1
    return tuple(counts)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--preset", default="draft", help="draft, review or final (texture_k 1, 2, 4)")
    parser.add_argument("--k", type=int, help="texture size in thousands of pixels, overriding the preset")
    parser.add_argument("--only", help="comma-separated asset ids")
    parser.add_argument("--verify", action="store_true", help="re-hash files that are already there")
    parser.add_argument("--report", help="write {url: sha256} of every file held to this path")
    parser.add_argument("--strict", action="store_true", help="exit non-zero if anything failed")
    args = parser.parse_args()

    k = args.k or texture_k(args.preset)
    res = f"{k}k"
    try:
        manifest = json.loads(MANIFEST.read_text())
    except Exception as error:
        print(f"[fetch] warning: cannot read {MANIFEST}: {error}; materials stay procedural")
        return 1 if args.strict else 0
    wanted = set(args.only.split(",")) if args.only else None
    ROOT.mkdir(parents=True, exist_ok=True)
    started = time.time()
    totals = [0, 0, 0]
    report = {}
    with open(ROOT / ".lock", "w") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)          # one fetch at a time on a shared cache
        for asset in manifest.get("assets", []):
            if wanted and asset["id"] not in wanted:
                continue
            for i, n in enumerate(fetch_asset(asset, res, args.verify, report)):
                totals[i] += n
    print(f"[fetch] {res}: {totals[0]} downloaded, {totals[1]} present, {totals[2]} failed "
          f"in {time.time() - started:.1f} s -> {ROOT}")
    if args.report:
        pathlib.Path(args.report).write_text(json.dumps(report, indent=1, sort_keys=True) + "\n")
    return 1 if (args.strict and totals[2]) else 0


if __name__ == "__main__":
    sys.exit(main())
