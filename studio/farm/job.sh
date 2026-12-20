#!/usr/bin/env bash
# One job on a pod: check out a commit into its own tree, then render a shot or run a line.
#   job.sh NAME REF SHOT PRESET [build.py arguments]     REF: a branch or a full commit hash
#   job.sh NAME REF --run 'SHELL LINE'                    bash, at the root of the tree, with
#                                                         OUT (results folder) and BLENDER set
# Results land in /workspace/out/NAME/: SHOT.jpg (SHOT.png for the final preset) or whatever
# the line leaves in $OUT, plus log.txt and, at the end, a file `exit` holding the exit code.
# FARM_SLOTS jobs run at once (default 4, or one per GPU on a pod with more than four);
# the rest queue. On a pod with several GPUs each slot renders on its own GPU. Downloads
# are shared between jobs in /workspace/cache.
set -uo pipefail
name="$1"; ref="$2"
line=""; shot=""; preset=""
if [[ "$3" == "--run" ]]; then line="$4"; else shot="$3"; preset="$4"; fi
shift 4
out="/workspace/out/$name"
tree="/workspace/trees/$name"
gpus="$(nvidia-smi -L 2>/dev/null | grep -c '^GPU')"
slots="${FARM_SLOTS:-$(( gpus > 4 ? gpus : 4 ))}"
ext=jpg; [[ "$preset" == final ]] && ext=png
mkdir -p "$out" /workspace/trees /workspace/cache /workspace/jobs
rm -f "$out/exit"
echo "queued $(date -u +%FT%TZ)" >"$out/log.txt"

while true; do                                   # take one of the slots
  for i in $(seq 1 "$slots"); do
    exec 9>"/workspace/jobs/slot$i"
    flock -n 9 && break 2
  done
  sleep 1
done
touch /workspace/jobs/.activity
if (( gpus > 1 )); then export CUDA_VISIBLE_DEVICES=$(( (i - 1) % gpus )); fi
{
  echo "job $name: ${line:-$shot at $preset} from $ref, slot $i${CUDA_VISIBLE_DEVICES:+ on GPU $CUDA_VISIBLE_DEVICES}, $(date -u +%FT%TZ)"
  code=0
  (                                              # one git operation at a time on the shared clone
    flock 8
    cd /workspace/repo && git fetch -q --depth 1 origin "$ref" && sha="$(git rev-parse FETCH_HEAD)" || exit 1
    git worktree remove --force "$tree" 2>/dev/null; rm -rf "$tree"; git worktree prune
    git worktree add -q --detach "$tree" "$sha"
  ) 8>/workspace/jobs/git.lock || code=$?
  if (( code == 0 )); then
    cd "$tree" && git log -1 --oneline
    rm -rf studio/.cache && ln -s /workspace/cache studio/.cache
    if [[ -n "$line" ]]; then
      ( export OUT="$out" BLENDER=/opt/blender/blender PATH="/opt/blender:$PATH"; bash -c "$line" ) || code=$?
    else
      if [[ -f studio/scripts/fetch_assets.py ]]; then
        ( flock 7; python3 studio/scripts/fetch_assets.py --preset "$preset" ) 7>/workspace/jobs/fetch.lock || code=$?
      fi
      if (( code == 0 )); then
        /opt/blender/blender --background --factory-startup --threads "${FARM_THREADS:-8}" --python-exit-code 1 \
          --python studio/scripts/build.py -- --shot "$shot" --preset "$preset" --out "$out/$shot.$ext" "$@" || code=$?
      fi
    fi
  fi
  echo "exit $code $(date -u +%FT%TZ)"
} >>"$out/log.txt" 2>&1
echo "$code" >"$out/exit"
cd / && git -C /workspace/repo worktree remove --force "$tree" 2>/dev/null
touch /workspace/jobs/.activity
