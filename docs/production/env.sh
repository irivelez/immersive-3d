# Source from the root of the repository in the shell that runs the checks.
export npm_config_offline=true
if [ -x /workspace/.tools/node-v24.23.0-linux-x64/bin/node ]; then
  export PATH="/workspace/.tools/node-v24.23.0-linux-x64/bin:$PATH"
fi
if [ -d /workspace/.tools/ms-playwright ]; then
  export PLAYWRIGHT_BROWSERS_PATH=/workspace/.tools/ms-playwright
fi
