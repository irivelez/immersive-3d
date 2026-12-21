#!/usr/bin/env bash
# Bridge between a sandboxed Codex agent and the render farm.
# Codex may not write git data, so it cannot commit. It drops a request file instead; this
# loop (run by the lead, outside any sandbox) commits the clone, pushes its branch and runs
# the job on the farm with the commit it just made. Nothing else can be triggered.
#
#   FARM_ENV=/private/farm.env [ASTRA_POD=pod-id] tools/agents/astra-bridge.sh /path/to/clone
#   (install the client first: mkdir -p CLONE/.bridge && cp tools/agents/bridge-client.sh CLONE/.bridge/farm)
#
# Requests: CLONE/.bridge/req/<id>.cmd
#   line 1   try SHOT PRESET [build.py arguments]  |  run  |  commit  |  pr  |  merge
#   line 2   commit message (try, run, commit) or pull request title (pr)
#   line 3+  run: the shell line(s) for the pod; pr: ignored (body comes from .bridge/pr-body.md)
# Answers: CLONE/.bridge/res/<id>.log (everything printed) and, last, <id>.exit (exit code).
# Images and files come back under CLONE/studio/out/farm/<job>/.
set -uo pipefail
clone="$(cd "$1" && pwd -P)"
here="$(cd "$(dirname "$0")" && pwd -P)"
cd "$clone" || exit 1
mkdir -p .bridge/req .bridge/res .bridge/done
exclude="$(git rev-parse --git-path info/exclude)"
grep -qx '/.bridge/' "$exclude" 2>/dev/null || echo '/.bridge/' >>"$exclude"
branch="$(git branch --show-current)"

commit() {  # commit everything with message $1, push, print the commit
  local message="${1:-Work in progress}"
  git add -A
  if ! git diff --cached --quiet; then
    git commit -q -m "$message" -m "Written by Astra (gpt-6.3-astra, Codex) through the studio bridge." \
      -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" || return 1
  fi
  git push -q -u origin "$branch" 2>&1 | grep -v '^remote:' || true
  git rev-parse HEAD
}

serve() {  # serve one request in the background; $1 = id, $2 = kind, $3 = sha, rest = words
  local id="$1" kind="$2" sha="$3"; shift 3
  local res=".bridge/res/$id" name="astra-$(date +%H%M%S)-$RANDOM" code=0
  # shellcheck disable=SC1091
  source "${FARM_ENV:?set FARM_ENV to the farm environment file, see studio/farm/farm.env.example}"
  FARM_POD="${ASTRA_POD:-$FARM_POD}"           # Astra keeps one pod: its jobs may share files there
  local farm="$clone/studio/farm"
  {
    echo "commit $sha"
    if [[ "$kind" == try ]]; then
      local shot="$1" preset="$2"; shift 2
      local ext=jpg; [[ "$preset" == final ]] && ext=png
      python3 "$farm/runpod.py" job "$FARM_POD" "$name" "$sha" "$shot" "$preset" -- "$@" &&
        python3 "$farm/runpod.py" wait "$FARM_POD" "$name" --timeout 2400 --lines 60 || code=$?
      if (( code == 0 )); then
        python3 "$farm/runpod.py" fetch "$FARM_POD" "$name/$shot.$ext" "$clone/studio/out/farm/$name/$shot.$ext" || code=$?
      fi
    else
      python3 "$farm/runpod.py" task "$FARM_POD" "$name" "$sha" "$(cat ".bridge/done/$id.line")" &&
        python3 "$farm/runpod.py" wait "$FARM_POD" "$name" --timeout 3600 --lines 60 || code=$?
      python3 "$farm/runpod.py" fetchdir "$FARM_POD" "$name" "$clone/studio/out/farm/$name" --max-mb 300 || true
    fi
  } >"$res.log" 2>&1
  echo "$code" >"$res.exit"
}

echo "bridge on $clone ($branch)"
while true; do
  for request in .bridge/req/*.cmd; do
    [[ -e "$request" ]] || continue
    id="$(basename "$request" .cmd)"
    sleep 0.5                                   # let the writer finish the file
    mv "$request" ".bridge/done/$id.cmd"
    kind="$(sed -n 1p ".bridge/done/$id.cmd")"
    message="$(sed -n 2p ".bridge/done/$id.cmd" | cut -c1-200)"
    read -r -a words <<<"$kind"
    case "${words[0]:-}" in
      try|run)
        sed -n '3,$p' ".bridge/done/$id.cmd" >".bridge/done/$id.line"
        if sha="$(commit "$message" | tail -1)" && [[ -n "$sha" ]]; then
          serve "$id" "${words[0]}" "$sha" "${words[@]:1}" &
        else
          echo "commit failed" >".bridge/res/$id.log"; echo 1 >".bridge/res/$id.exit"
        fi ;;
      commit)
        commit "$message" >".bridge/res/$id.log" 2>&1; echo $? >".bridge/res/$id.exit" ;;
      merge)
        {
          commit "Work in progress" >/dev/null
          git fetch -q origin main && git merge -q --no-edit origin/main && {
            git push -q origin "$branch" 2>&1 | grep -v '^remote:' || true
            git log --oneline -1
          }
        } >".bridge/res/$id.log" 2>&1
        code=$?
        if (( code != 0 )); then
          { echo "merge stopped: resolve the conflicts below, then '.bridge/farm -m \"Merge main\" commit'"; git status --short | grep -E '^(UU|AA|DU|UD) '; } >>".bridge/res/$id.log"
        fi
        echo "$code" >".bridge/res/$id.exit" ;;
      pr)
        {
          commit "Work in progress" >/dev/null
          if gh pr view "$branch" --json url -q .url 2>/dev/null; then
            gh pr edit "$branch" --title "$message" --body-file .bridge/pr-body.md
          else
            gh pr create --draft --base main --head "$branch" --title "$message" --body-file .bridge/pr-body.md
          fi
        } >".bridge/res/$id.log" 2>&1; echo $? >".bridge/res/$id.exit" ;;
      *)
        echo "unknown request: $kind" >".bridge/res/$id.log"; echo 2 >".bridge/res/$id.exit" ;;
    esac
  done
  sleep 2
done
