"""Install and enable MPFB2 (MakeHuman for Blender) inside a running Blender.

Runs on the farm only. The extension zip comes from the Blender extensions platform and
is cached in studio/.cache/people/ (shared between jobs on a pod). It is unpacked into the
user extension repository `user_default` and enabled for this process only: nothing is
written to the user preferences, so other jobs on the pod are not affected.

MPFB2 code is GPL-3.0; the MakeHuman base mesh, targets and rigs it ships are CC0.
"""
import fcntl
import importlib
import json
import os
import pathlib
import shutil
import sys
import urllib.request
import zipfile

import bpy

CACHE = pathlib.Path(__file__).resolve().parents[3] / ".cache" / "people"
API = "https://extensions.blender.org/api/v1/extensions/"
GITHUB_ZIP = "https://github.com/makehumancommunity/mpfb2/archive/refs/heads/master.zip"
MODULE = "bl_ext.user_default.mpfb"


def log(*words):
    print("[mpfb]", *words, flush=True)


def fetch(url, dest):
    dest.parent.mkdir(parents=True, exist_ok=True)
    part = dest.with_name(f"{dest.name}.{os.getpid()}.part")
    request = urllib.request.Request(url, headers={"User-Agent": "Blender/5.2 studio-figures"})
    with urllib.request.urlopen(request, timeout=120) as response, open(part, "wb") as handle:
        shutil.copyfileobj(response, handle)
    os.replace(part, dest)          # whole or not at all, for the other jobs on the pod
    return dest


def listing():
    request = urllib.request.Request(API, headers={"User-Agent": "Blender/5.2 studio-figures",
                                                   "Accept": "application/json"})
    with urllib.request.urlopen(request, timeout=60) as response:
        data = json.load(response)
    for item in data.get("data", []):
        if item.get("id") == "mpfb":
            return item
    raise RuntimeError("mpfb not in the extensions listing")


def archive():
    """Path of the cached MPFB zip, downloading it on first use."""
    CACHE.mkdir(parents=True, exist_ok=True)
    found = sorted(CACHE.glob("mpfb-*.zip"))
    if found:
        return found[-1], "cache"
    try:
        item = listing()
        log("listing", item.get("version"), item.get("blender_version_min"), item.get("blender_version_max"))
        dest = CACHE / f"mpfb-{item['version']}.zip"
        fetch(item["archive_url"], dest)
        return dest, item["archive_url"]
    except Exception as error:  # the platform is down or changed: take the source from GitHub
        log("platform failed:", repr(error), "- trying GitHub")
        raw = fetch(GITHUB_ZIP, CACHE / "mpfb2-master-src.zip")
        return raw, GITHUB_ZIP


def unpack(zip_path, target):
    """Unpack the extension so that target/__init__.py exists."""
    tmp = target.parent / f"{target.name}.tmp{os.getpid()}"
    shutil.rmtree(tmp, ignore_errors=True)
    with zipfile.ZipFile(zip_path) as handle:
        handle.extractall(tmp)
    # The platform zip has __init__.py at its root; the GitHub zip has it in mpfb2-master/src/mpfb.
    roots = [p.parent for p in tmp.rglob("blender_manifest.toml")] or [p.parent for p in tmp.rglob("__init__.py")]
    root = min(roots, key=lambda p: len(p.parts))
    shutil.rmtree(target, ignore_errors=True)
    shutil.move(str(root), str(target))
    shutil.rmtree(tmp, ignore_errors=True)
    manifest = target / "blender_manifest.toml"
    if manifest.exists():  # drop an upper Blender version bound so 5.2 accepts it
        lines = [ln for ln in manifest.read_text().splitlines() if not ln.strip().startswith("blender_version_max")]
        manifest.write_text("\n".join(lines) + "\n")


def enable():
    """Return the imported MPFB package, installing it first if needed."""
    if MODULE in sys.modules:
        return sys.modules[MODULE]
    repo = pathlib.Path(bpy.utils.user_resource('EXTENSIONS', path="user_default", create=True))
    target = repo / "mpfb"
    # one job at a time unpacks: two bakes started together on a fresh pod used to clobber
    # each other's half-unpacked add-on
    with open(repo / ".mpfb.lock", "w") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        if not (target / "__init__.py").exists() or not (target / "services").is_dir():
            zip_path, source = archive()
            log("unpacking", zip_path.name, "from", source, "into", target)
            unpack(zip_path, target)
    importlib.invalidate_caches()
    import addon_utils
    try:
        bpy.ops.extensions.repo_refresh_all()
    except Exception as error:
        log("repo refresh:", repr(error))
    # default_set registers the add-on in the (unsaved) preferences before register(): MPFB reads them on import.
    module = addon_utils.enable(MODULE, default_set=True, persistent=True, handle_error=None)
    if module is None:
        raise RuntimeError("addon_utils.enable returned None for " + MODULE)
    log("enabled", MODULE, "from", target)
    return module


def services():
    """Import the MPFB services we use, as a namespace."""
    enable()
    ns = {}
    for name in ("humanservice", "targetservice", "rigservice", "objectservice", "locationservice"):
        try:
            ns[name] = importlib.import_module(f"{MODULE}.services.{name}")
        except Exception as error:
            log("import", name, "failed:", repr(error))
    return ns
