#!/usr/bin/env bash
# Optional Linux x64 runner when local Chrome cannot start. From a farm checkout:
# bash studio/bake/compare-farm.sh /path/to/bake /path/to/S5_reveal.jpg ['?query']
# bash studio/bake/compare-farm.sh /path/to/bake /path/to/views-directory ['?query']
# Set BAY_REVIEW_ONLY=1 to keep only the JPEGs and metrics in OUT.
# Set BAY_VERIFY=1 to write verification.json and report failure after capturing.
# bash studio/bake/compare-farm.sh --check  # run the complete workspace suite
# The farm owns OUT. Keep the install disposable and never modify system packages.
set -euo pipefail
if [[ "${1:-}" == --check ]]; then
  [[ $# == 1 ]] || { echo '--check takes no other arguments' >&2; exit 2; }
  if [[ -n "${BAY_ASSETS:-}" ]]; then
    BAY_ASSETS="$(realpath "$BAY_ASSETS")"
    export BAY_ASSETS
  fi
else
  BAY_ASSETS="$(realpath "${1:?pass the baked asset directory}")"
  export BAY_ASSETS
  reference="$(realpath "${2:?pass the Cycles review JPEG or views directory}")"
  output="$(realpath "${OUT:?requires a farm job}")"
fi
cache="$(realpath studio/.cache)/bay-browser"
mkdir -p "$cache"
temp="$(mktemp -d)"
trap 'rm -rf "$temp"' EXIT

# Cache verified archives only. Each job gets a fresh extraction and profile.
fetch_archive() {
  local url="$1" checksum="$2" path="$cache/${1##*/}"
  if ! echo "$checksum  $path" | sha256sum --check --status 2>/dev/null; then
    curl -fsSL --retry 3 "$url" -o "$temp/download"
    echo "$checksum  $temp/download" | sha256sum --check
    mv "$temp/download" "$path"
  fi
  tar -xzf "$path" -C "$temp"
}
version="$(cat .node-version)"
[[ "$version" == 24.23.0 ]] || { echo 'Refresh the Linux Node checksum for .node-version' >&2; exit 1; }
fetch_archive "https://nodejs.org/dist/v$version/node-v$version-linux-x64.tar.gz" \
  87245483164e626bcc267117435d5642609c53df37a26cc51d9545cc9956b49a
export PATH="$temp/node-v$version-linux-x64/bin:$PATH"

# @sparticuz/chromium (MIT) bundles SwiftShader, fonts and the portable
# libraries missing from minimal GPU images. No npm install hooks needed.
fetch_archive https://registry.npmjs.org/@sparticuz/chromium/-/chromium-158.0.1.tgz \
  7501f4d7659320a25c86568246c2ca87f5517860fb4af0e165d67c2e940fb84e
inflate() {
  node -e 'process.stdin.pipe(require("node:zlib").createBrotliDecompress()).pipe(process.stdout)' \
    < "$temp/package/bin/$1.br"
}
export BAY_CHROMIUM="$temp/chromium"
inflate chromium > "$BAY_CHROMIUM"
chmod +x "$BAY_CHROMIUM"
for bundle in al2023 fonts swiftshader; do
  inflate "$bundle.tar" | tar -xf - -C "$temp"
done
printf '<fontconfig><dir>%s/fonts</dir><cachedir>%s/font-cache</cachedir></fontconfig>\n' \
  "$temp" "$temp" > "$temp/fonts.conf"

mkdir -p "$temp/project/studio/bake"
cp -R apps package.json package-lock.json tsconfig.json "$temp/project/"
cp studio/dimensions.json "$temp/project/studio/"
cp -R studio/shots "$temp/project/studio/"
cp studio/bake/compare*.mjs studio/bake/verify.mjs studio/bake/mid.json studio/bake/details.json "$temp/project/studio/bake/"
if [[ "$1" == --check ]]; then
  cp -R tests scripts docs playwright.config.ts "$temp/project/"
fi
cd "$temp/project"
export npm_config_cache="$cache/npm"
npm ci --no-audit --no-fund --ignore-scripts
export FONTCONFIG_PATH="$temp" FONTCONFIG_FILE="$temp/fonts.conf"
export LD_LIBRARY_PATH="$temp/lib${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}"
verified=0
if [[ "${BAY_VERIFY:-0}" == 1 ]]; then
  node studio/bake/verify.mjs "${BAY_ASSETS:?requires a baked asset directory}" \
    > "${OUT:?requires a farm job}/verification.json" || verified=$?
  if ((verified)); then echo "Verification failed, continuing diagnostics." >&2; fi
fi
if [[ "$1" == --check ]]; then
  # Resolve the shell path from this checkout's Playwright revision. Only the
  # temporary registry uses the portable Chromium binary, never the host cache.
  export PLAYWRIGHT_BROWSERS_PATH="$temp/browsers"
  revision="$(node -p 'require("./node_modules/playwright-core/browsers.json").browsers.find(b => b.name === "chromium-headless-shell").revision')"
  shell_dir="$PLAYWRIGHT_BROWSERS_PATH/chromium_headless_shell-$revision/chrome-headless-shell-linux64"
  mkdir -p "$shell_dir"
  ln -s "$BAY_CHROMIUM" "$shell_dir/chrome-headless-shell"
  echo "Using @sparticuz/chromium 158.0.1 for Playwright headless checks on Linux x64"
  node --test studio/bake/compare.test.mjs
  npm run check
else
  node studio/bake/compare.mjs "auto${3:-}" "$reference" "$output"
fi
exit "$verified"
