#!/usr/bin/env bash
# Install the pinned Blender (studio/blender.json) for Linux x64 into studio/.cache/blender
# or $BLENDER_HOME. Safe to run again: it returns at once when the right version is there.
set -euo pipefail
studio="$(cd "$(dirname "$0")/.." && pwd)"
dest="${BLENDER_HOME:-$studio/.cache/blender}"

read -r version url sha < <(python3 - "$studio/blender.json" <<'PY'
import json, sys
pin = json.load(open(sys.argv[1]))
print(pin["version"], pin["linux-x64"]["url"], pin["linux-x64"]["sha256"])
PY
)

if [[ -x "$dest/blender" ]] && "$dest/blender" --version 2>/dev/null | grep -q "Blender $version"; then
  echo "Blender $version already installed at $dest"
  exit 0
fi

[[ "$(uname -s)-$(uname -m)" == "Linux-x86_64" ]] || { echo "This script installs the Linux x64 build only." >&2; exit 1; }

# Shared libraries Blender needs even when it runs headless.
if command -v apt-get >/dev/null 2>&1; then
  sudo=""; [[ "$(id -u)" == "0" ]] || sudo="sudo -n"
  export DEBIAN_FRONTEND=noninteractive
  $sudo apt-get update -qq || true
  $sudo apt-get install -y -qq --no-install-recommends \
    ca-certificates curl xz-utils libx11-6 libxi6 libxxf86vm1 libxfixes3 libxrender1 \
    libgl1 libegl1 libxkbcommon0 libsm6 libice6 libgomp1 >/dev/null || \
    echo "warning: could not install system libraries; Blender may still run" >&2
fi

tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
echo "Downloading Blender $version"
curl -fsSL --retry 5 --retry-delay 3 -o "$tmp/blender.tar.xz" "$url"
echo "$sha  $tmp/blender.tar.xz" | sha256sum -c - >/dev/null
rm -rf "$dest"
mkdir -p "$dest"
tar -xJf "$tmp/blender.tar.xz" -C "$dest" --strip-components=1
"$dest/blender" --version | head -1
