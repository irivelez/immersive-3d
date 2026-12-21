# How you work here (read first; it overrides the brief where they differ)

You work for the lead on the owner's Mac while seven other teams build a Blender scene in
other worktrees. The brief that follows was written for a cloud machine. The task and the
quality bar stand. The way of working is replaced by this page.

- Repository: `<repo>` (GitHub `irivelez/immersive-3d`, public).
- Your worktree `<repo>/.scratch/wt/web` already
  exists on branch `web/monumental-greybox`, cut from `main`. Work only inside it. Never
  touch the main checkout or another worktree. Do not create another branch.
- Do the work yourself. Do not start other agents or sessions. Never run Blender.
- Node 24.23.0 is pinned: prefix commands with `fnm exec --using=24.23.0`, for example
  `fnm exec --using=24.23.0 ./scripts/setup` and `fnm exec --using=24.23.0 npm run check`.
- This Mac has 8 GB of memory and is shared. Run one heavy thing at a time. Run single
  specs while you develop (`npx playwright test tests/NAME.spec.ts`) and the whole check
  only before you open the pull request and before your last push.
- Bash runs in a sandbox that blocks writes to `.git`, the network and browser launches.
  Run git, `gh`, npm installs and Playwright with `dangerouslyDisableSandbox: true`.
- Captures: Playwright on this Mac is fine. Record browser, viewport, drawing-buffer size
  and commit for each capture, as the brief says. Look at every capture with the Read tool.
- Open a **draft** pull request against `main` as soon as the page walks. Do not merge it;
  the lead integrates. GitHub Actions also runs the check on the pull request
  (`gh pr checks <number>`).
- No secrets in commits. Keep new assets out of `apps/web/public/`.
- Check the clock with `date`. Your instructions give the time the first version is due
  and the time to stop. Stop on time with the branch green.
- Your last message goes to the lead only. Keep it under 200 words: the pull request link,
  what works, what is unmeasured, what is still wrong. No preamble.

## Do not lose work

Commit and push at least every 30 minutes, and always before a long step. A team before you was cut off by a usage limit and lost everything it had not pushed. If you find uncommitted changes in your worktree when you start, they are from that team: read them, keep what is good and carry on.
