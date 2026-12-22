#!/usr/bin/env bash
# Render one chunk of the arrival film on the farm and bring its frames back.
#   studio/film/render.sh SEGMENT A-B [film.py arguments]
#   studio/film/render.sh walk 192-287
#   studio/film/render.sh hall 552-599 --scale 0.5
# A-B are the film's frame numbers (timeline.json). Commit first: the pod renders the pushed
# commit. FARM_POD picks the pod (farm.env sets one at random). HARBOUR_REF=BRANCH lays
# that branch's harbour files over the commit on the pod, for the sea segment while the
# harbour has not reached main (or pass --harbour BRANCH right after A-B). The frames, a timing record and the log land in
# $FARM_OUT/JOB/ (studio/out/farm/JOB/ by default); see studio/film/assemble.sh.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
segment="${1:?usage: render.sh SEGMENT A-B [film.py arguments]}"
frames="${2:?usage: render.sh SEGMENT A-B [film.py arguments]}"
shift 2
if [[ "${1:-}" == "--harbour" ]]; then HARBOUR_REF="${2:?--harbour needs a branch}"; shift 2; fi
extra=""
for arg in "$@"; do extra+=" $(printf '%q' "$arg")"; done
overlay=""
if [[ -n "${HARBOUR_REF:-}" ]]; then
  overlay="( flock 8; git fetch -q --depth 1 origin $HARBOUR_REF && git checkout FETCH_HEAD -- studio/alexandria/spaces/harbour.py 'studio/alexandria/kit/harbour_*.py' ) 8>/workspace/jobs/git.lock && "
fi
line="${overlay}( flock 7; python3 studio/scripts/fetch_assets.py --preset review ) 7>/workspace/jobs/fetch.lock; "
line+='$BLENDER --background --factory-startup --threads 8 --python-exit-code 1 --python studio/scripts/film.py -- '
line+="--segment $segment --frames $frames --out \$OUT$extra"
export FARM_JOB_PREFIX="${FARM_JOB_PREFIX:-film}-$segment" FARM_TIMEOUT="${FARM_TIMEOUT:-5400}"
exec "$here/../farm/run" "$line"
