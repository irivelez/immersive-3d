#!/usr/bin/env bash
# One render job on a pod: check out a commit, build a shot, render it.
#   job.sh NAME REF SHOT PRESET [build.py arguments]     REF: a branch or a full commit hash
# Results land in /workspace/out/NAME/: SHOT.png, log.txt and, at the end, a file `exit`
# holding the exit code. Jobs queue on a lock, so the GPU renders one frame at a time.
set -uo pipefail
name="$1"; ref="$2"; shot="$3"; preset="$4"; shift 4
out="/workspace/out/$name"
mkdir -p "$out"
rm -f "$out/exit"
exec 9>/workspace/jobs/lock
echo "queued $(date -u +%FT%TZ)" >"$out/log.txt"
flock 9
touch /workspace/jobs/.activity
{
  echo "job $name: $shot at $preset from $ref, $(date -u +%FT%TZ)"
  cd /workspace/repo && git fetch -q --depth 1 origin "$ref" && git checkout -q --detach FETCH_HEAD && git log -1 --oneline
  code=$?
  if (( code == 0 )) && [[ -f studio/scripts/fetch_assets.py ]]; then
    python3 studio/scripts/fetch_assets.py --preset "$preset"; code=$?
  fi
  if (( code == 0 )); then
    /opt/blender/blender --background --factory-startup --python-exit-code 1 \
      --python studio/scripts/build.py -- --shot "$shot" --preset "$preset" --out "$out/$shot.png" "$@"
    code=$?
  fi
  echo "exit $code $(date -u +%FT%TZ)"
} >>"$out/log.txt" 2>&1
echo "$code" >"$out/exit"
touch /workspace/jobs/.activity
