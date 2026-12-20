#!/usr/bin/env python3
"""Drive the render farm: RunPod GPU pods that render shots from a commit of this repository.

The key is read from the environment (RUNPOD_API_KEY) or from the file named by
RUNPOD_API_KEY_FILE. It is never written anywhere and never sent to a pod.

    runpod.py balance
    runpod.py gpus                         prices of the GPU types
    runpod.py up [--gpu NAME] [--count N] [--cloud COMMUNITY|SECURE] [--ref REF] [--minutes N] [--idle N]
    runpod.py ls
    runpod.py get POD
    runpod.py exec POD -- COMMAND...       run a short command (25 s at most)
    runpod.py job POD NAME REF SHOT PRESET [-- build.py arguments]   REF: a branch or a full commit hash
    runpod.py task POD NAME REF 'SHELL LINE'   run a line in a checkout of REF (see job.sh)
    runpod.py wait POD NAME [--timeout S]  wait for a job to finish and print the end of its log
    runpod.py fetch POD PATH DEST          download /workspace/out/PATH
    runpod.py fetchdir POD NAME DEST       download everything a job left, except very large files

`studio/farm/try` and `studio/farm/run` wrap job, wait and fetch for the current commit.
    runpod.py down POD                     terminate the pod

A pod ends itself after --minutes, or after --idle minutes without a job (see bootstrap.sh).
"""
import argparse
import datetime
import json
import os
import pathlib
import re
import shlex
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

API = "https://api.runpod.io/v2"
REPO = "https://github.com/irivelez/immersive-3d"
IMAGE = "runpod/pytorch:1.0.2-cu1281-torch280-ubuntu2404"


def key():
    value = os.environ.get("RUNPOD_API_KEY")
    if not value and os.environ.get("RUNPOD_API_KEY_FILE"):
        value = pathlib.Path(os.environ["RUNPOD_API_KEY_FILE"]).read_text().strip()
    if not value:
        sys.exit("Set RUNPOD_API_KEY or RUNPOD_API_KEY_FILE.")
    return value


def call(method, path, body=None, timeout=60):
    request = urllib.request.Request(API + path, method=method,
                                     data=None if body is None else json.dumps(body).encode())
    request.add_header("Authorization", "Bearer " + key())
    request.add_header("Content-Type", "application/json")
    request.add_header("User-Agent", "immersive-3d-farm")
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            text = response.read().decode()
            return json.loads(text) if text.strip() else {}
    except urllib.error.HTTPError as error:
        detail = error.read().decode(errors="replace")[:2000]
        raise SystemExit(f"{method} {path}: HTTP {error.code} {detail}")


def run(pod, command, timeout=20):
    return call("POST", f"/pods/{pod}/exec", {"command": command, "timeoutSeconds": timeout}, timeout=timeout + 30)


def shell(pod, script, timeout=20):
    return run(pod, ["bash", "-c", script], timeout)


def proxy(pod, path=""):
    return f"https://{pod}-8000.proxy.runpod.net/{path}"


def cmd_balance(args):
    print(json.dumps(call("GET", "/billing/balance")))


def cmd_gpus(args):
    for gpu in sorted(call("GET", "/catalog/gpus")["gpus"], key=lambda g: g["price"]["community"] or 99):
        print(f'{gpu["id"]:55s} {gpu["memory"]:4d} GB  community ${gpu["price"]["community"]:<5} '
              f'x{gpu["maxCount"]["community"]}  secure ${gpu["price"]["secure"]:<5} x{gpu["maxCount"]["secure"]}')


def cmd_up(args):
    boot = (
        "set -e; export DEBIAN_FRONTEND=noninteractive; "
        "(command -v git >/dev/null && command -v curl >/dev/null) || "
        "(apt-get update -qq && apt-get install -y -qq git curl ca-certificates); "
        "mkdir -p /workspace/bin /workspace/repo; cd /workspace/repo; git init -q; "
        f"git remote add origin {REPO}; git fetch -q --depth 1 origin {shlex.quote(args.ref)}; "
        "git checkout -q --detach FETCH_HEAD; "
        "cp studio/farm/job.sh studio/farm/bootstrap.sh /workspace/bin/; "
        "exec bash /workspace/bin/bootstrap.sh"
    )
    stop_at = datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(minutes=args.minutes + 15)
    body = {
        "name": args.name,
        "image": IMAGE,
        "cloud": args.cloud,
        "gpu": {"id": args.gpu, "count": args.count},
        "disk": args.disk,
        "ports": ["8000/http"],
        "env": {"NVIDIA_DRIVER_CAPABILITIES": "all",
                "FARM_MAX_MINUTES": str(args.minutes), "FARM_IDLE_MINUTES": str(args.idle)},
        "entrypoint": ["/bin/bash", "-c"],
        "cmd": [boot],
        "stopAt": stop_at.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "restarts": {"policy": "NEVER", "terminateOnExit": True},
    }
    pod = call("POST", "/pods", body)
    print(json.dumps({k: pod.get(k) for k in ("id", "name", "status", "cost", "dataCenterId", "stopAt")}))


def cmd_ls(args):
    for pod in call("GET", "/pods").get("pods", []):
        gpu = (pod.get("gpu") or {}).get("id")
        print(pod["id"], pod.get("name"), pod.get("status"), f'${pod.get("cost")}/h', gpu, pod.get("createdAt"))


def cmd_get(args):
    print(json.dumps(call("GET", f"/pods/{args.pod}"), indent=1))


def cmd_exec(args):
    result = run(args.pod, args.command, args.timeout)
    sys.stdout.write(result.get("stdout", ""))
    sys.stderr.write(result.get("stderr", ""))
    if result.get("timedOut"):
        print("[timed out]", file=sys.stderr)
    sys.exit(result.get("exitCode") or 0)


def launch(pod, name, words):
    script = "nohup bash " + " ".join(shlex.quote(w) for w in words) + " >/dev/null 2>&1 & echo started"
    print(shell(pod, script).get("stdout", "").strip(), proxy(pod, name + "/"))


def cmd_job(args):
    launch(args.pod, args.name, ["/workspace/bin/job.sh", args.name, args.ref, args.shot, args.preset, *args.extra])


def cmd_task(args):
    launch(args.pod, args.name, ["/workspace/bin/job.sh", args.name, args.ref, "--run", args.line])


def http_get(url, timeout=60):
    """GET through the pod's HTTP proxy. Returns (status, body)."""
    stamp = ("&" if "?" in url else "?") + f"t={time.time():.3f}"
    request = urllib.request.Request(url + stamp, headers={"User-Agent": "immersive-3d-farm"})
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            return response.status, response.read()
    except urllib.error.HTTPError as error:
        return error.code, b""
    except (urllib.error.URLError, TimeoutError, ConnectionError):
        return 0, b""


def cmd_wait(args):
    """Poll the pod's file server, not the API, so many waiters do not hit rate limits."""
    deadline = time.time() + args.timeout
    code = 124
    while time.time() < deadline:
        status, body = http_get(proxy(args.pod, args.name + "/exit"))
        text = body.decode(errors="replace").strip()
        if status == 200 and text.lstrip("-").isdigit():
            code = int(text)
            break
        time.sleep(args.every)
    log = http_get(proxy(args.pod, args.name + "/log.txt"))[1].decode(errors="replace")
    print("\n".join(log.splitlines()[-args.lines:]))
    sys.exit(code)


def download(pod, path, dest):
    dest = pathlib.Path(dest)
    dest.parent.mkdir(parents=True, exist_ok=True)
    url = proxy(pod, urllib.parse.quote(path))
    for attempt in range(4):
        try:
            request = urllib.request.Request(url, headers={"User-Agent": "immersive-3d-farm"})
            with urllib.request.urlopen(request, timeout=300) as response, open(dest, "wb") as handle:
                while chunk := response.read(1 << 20):
                    handle.write(chunk)
            break
        except (urllib.error.URLError, TimeoutError, ConnectionError) as error:
            if attempt == 3:
                raise SystemExit(f"fetch {path}: {error}")
            time.sleep(3)
    print(dest)


def cmd_fetch(args):
    download(args.pod, args.path, args.dest)


def size_of(url):
    request = urllib.request.Request(url, method="HEAD", headers={"User-Agent": "immersive-3d-farm"})
    try:
        with urllib.request.urlopen(request, timeout=60) as response:
            return int(response.headers.get("Content-Length") or 0)
    except (urllib.error.URLError, TimeoutError, ConnectionError, ValueError):
        return 0


def cmd_fetchdir(args):
    folders = [args.name.strip("/") + "/"]
    root = len(folders[0])
    while folders:
        folder = folders.pop()
        page = http_get(proxy(args.pod, urllib.parse.quote(folder)))[1].decode(errors="replace")
        for href in re.findall(r'href="([^"?#]+)"', page):
            entry = folder + urllib.parse.unquote(href)
            if href.startswith(("/", "..")):
                continue
            if entry.endswith("/"):
                folders.append(entry)
                continue
            size = size_of(proxy(args.pod, urllib.parse.quote(entry)))
            if size > args.max_mb * 1e6:
                print(f"left on the pod ({size / 1e6:.0f} MB): {entry}")
                continue
            download(args.pod, entry, pathlib.Path(args.dest) / entry[root:])


def cmd_down(args):
    call("POST", f"/pods/{args.pod}/action", {"action": "terminate"})
    print("terminated", args.pod)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = parser.add_subparsers(dest="action", required=True)
    sub.add_parser("balance").set_defaults(func=cmd_balance)
    sub.add_parser("gpus").set_defaults(func=cmd_gpus)
    up = sub.add_parser("up")
    up.add_argument("--name", default="ax-farm")
    up.add_argument("--gpu", default="NVIDIA GeForce RTX 4090")
    up.add_argument("--cloud", default="COMMUNITY", choices=["COMMUNITY", "SECURE"])
    up.add_argument("--count", type=int, default=1, help="GPUs on the pod; each job slot gets one")
    up.add_argument("--ref", default="main", help="a branch name or a full commit hash")
    up.add_argument("--minutes", type=int, default=240)
    up.add_argument("--idle", type=int, default=45)
    up.add_argument("--disk", type=int, default=40)
    up.set_defaults(func=cmd_up)
    sub.add_parser("ls").set_defaults(func=cmd_ls)
    for name, func in (("get", cmd_get), ("down", cmd_down)):
        one = sub.add_parser(name)
        one.add_argument("pod")
        one.set_defaults(func=func)
    ex = sub.add_parser("exec")
    ex.add_argument("pod")
    ex.add_argument("--timeout", type=int, default=20)
    ex.add_argument("command", nargs=argparse.REMAINDER)
    ex.set_defaults(func=cmd_exec)
    job = sub.add_parser("job")
    for name in ("pod", "name", "ref", "shot", "preset"):
        job.add_argument(name)
    job.add_argument("extra", nargs=argparse.REMAINDER)
    job.set_defaults(func=cmd_job)
    task = sub.add_parser("task")
    for name in ("pod", "name", "ref", "line"):
        task.add_argument(name)
    task.set_defaults(func=cmd_task)
    wait = sub.add_parser("wait")
    wait.add_argument("pod")
    wait.add_argument("name")
    wait.add_argument("--timeout", type=int, default=900)
    wait.add_argument("--every", type=int, default=4)
    wait.add_argument("--lines", type=int, default=30)
    wait.set_defaults(func=cmd_wait)
    fetch = sub.add_parser("fetch")
    for name in ("pod", "path", "dest"):
        fetch.add_argument(name)
    fetch.set_defaults(func=cmd_fetch)
    fetchdir = sub.add_parser("fetchdir")
    for name in ("pod", "name", "dest"):
        fetchdir.add_argument(name)
    fetchdir.add_argument("--max-mb", type=float, default=40)
    fetchdir.set_defaults(func=cmd_fetchdir)
    args = parser.parse_args()
    for attr in ("command", "extra"):
        value = getattr(args, attr, None)
        if isinstance(value, list) and value[:1] == ["--"]:
            setattr(args, attr, value[1:])
    args.func(args)


if __name__ == "__main__":
    main()
