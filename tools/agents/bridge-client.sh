#!/usr/bin/env bash
# Commit this clone, push it and run a job on the render farm, through the lead's bridge.
#   .bridge/farm [-m "commit message"] try SHOT PRESET [-- build.py arguments]
#   .bridge/farm [-m "commit message"] run 'SHELL LINE'      runs on the pod with OUT and BLENDER set
#   .bridge/farm -m "commit message" commit
#   .bridge/farm pr "Pull request title"                     body from .bridge/pr-body.md
#   .bridge/farm merge        commit, then merge origin/main into this branch and push; on a
#                             conflict, fix the files and send '.bridge/farm -m "Merge main" commit'
# Arguments must not contain spaces. Waits for the answer and prints it; the exit code is the job's.
# Files come back under studio/out/farm/<job>/ (paths are printed at the end).
set -euo pipefail
cd "$(dirname "$0")/.."
message="Work in progress"
if [[ "${1:-}" == -m ]]; then message="$2"; shift 2; fi
kind="${1:?usage: .bridge/farm [-m message] try|run|commit|pr ...}"; shift
id="$(date +%s)-$$"
tmp=".bridge/req/$id.tmp"
case "$kind" in
  try)  shot="$1"; preset="$2"; shift 2; [[ "${1:-}" == -- ]] && shift
        printf '%s\n%s\n' "try $shot $preset $*" "$message" >"$tmp" ;;
  run)  printf 'run\n%s\n%s\n' "$message" "$1" >"$tmp" ;;
  commit) printf 'commit\n%s\n' "$message" >"$tmp" ;;
  pr)   printf 'pr\n%s\n' "$1" >"$tmp" ;;
  merge) printf 'merge\nmerge\n' >"$tmp" ;;
  *)    echo "unknown kind $kind" >&2; exit 2 ;;
esac
mv "$tmp" ".bridge/req/$id.cmd"
for _ in $(seq 1 1500); do
  [[ -f ".bridge/res/$id.exit" ]] && break
  sleep 3
done
[[ -f ".bridge/res/$id.exit" ]] || { echo "no answer from the bridge after 75 minutes" >&2; exit 124; }
cat ".bridge/res/$id.log"
exit "$(cat ".bridge/res/$id.exit")"
