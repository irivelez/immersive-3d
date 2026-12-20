#!/usr/bin/env bash
# Main process of a render pod. It installs the pinned Blender, serves /workspace/out over
# HTTP on port 8000 and then waits for jobs (job.sh) that the lead starts through the pod
# API. When this script exits the pod is terminated, so a forgotten pod ends itself:
#   FARM_MAX_MINUTES   hard lifetime, default 240
#   FARM_IDLE_MINUTES  ends earlier when no job has run for this long, default 45
# No credentials ever reach the pod: it reads the public repository and nothing else.
set -uo pipefail
max_minutes="${FARM_MAX_MINUTES:-240}"
idle_minutes="${FARM_IDLE_MINUTES:-45}"

mkdir -p /workspace/out /workspace/jobs
( cd /workspace/out && exec python3 -m http.server 8000 ) >/workspace/http.log 2>&1 &

{
  date -u +%FT%TZ
  BLENDER_HOME=/opt/blender /workspace/repo/studio/scripts/install-blender.sh
  nvidia-smi --query-gpu=name,memory.total,driver_version --format=csv,noheader
  nproc; free -g | sed -n 2p; df -h /workspace | tail -1
} >/workspace/out/bootstrap.log 2>&1
date -u +%FT%TZ >/workspace/out/READY
touch /workspace/jobs/.activity

start=$(date +%s)
while sleep 30; do
  now=$(date +%s)
  [[ -f /workspace/jobs/STOP ]] && { echo "stop requested"; break; }
  (( now - start > max_minutes * 60 )) && { echo "lifetime reached"; break; }
  last=$(stat -c %Y /workspace/jobs/.activity)
  if ! pgrep -f "/workspace/bin/job.sh" >/dev/null && (( now - last > idle_minutes * 60 )); then
    echo "idle"; break
  fi
done
