# Agent tools

`astra-bridge.sh` lets a sandboxed Codex agent (Astra) work on a branch and the GPU farm without git or network access of its own. The agent writes a request file; the bridge, run by the lead outside any sandbox, commits the agent's clone, pushes its branch, merges main, opens or edits its pull request, or runs a farm job with the commit it just made, and writes the answer back. Nothing else can be triggered, and the agent never sees the RunPod key.

```bash
git clone https://github.com/irivelez/immersive-3d.git /path/clone && git -C /path/clone switch -c my-branch
mkdir -p /path/clone/.bridge && cp tools/agents/bridge-client.sh /path/clone/.bridge/farm
FARM_ENV=/private/farm.env ASTRA_POD=<pod-id> tools/agents/astra-bridge.sh /path/clone &
codex exec -m gpt-6.3-astra -s workspace-write -C /path/clone "<brief that says: use .bridge/farm try|run|commit|merge|pr>"
```

An agent with its own git, network and `RUNPOD_API_KEY` (a cloud session, or Codex with full access) does not need the bridge: it uses `studio/farm/try` directly.
