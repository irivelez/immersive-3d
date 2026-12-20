# Cloud workspace

Work in a hosted checkout. Read [README.md](README.md) and the assigned issue first.
The creative brief is [docs/production/BRIEF.md](docs/production/BRIEF.md). Follow it
for scenes, interface, assets and camera behavior, and ask the owner before any deployment.
Keep the environment tests independent of any future application.

Use the pinned Node version and npm workspaces. Install with `./scripts/setup`.
Run `npm run check` during development and `./scripts/check` before merging.
Use a separate branch for each change. Record decisions, results and remaining
work on GitHub so a new cloud agent can continue. Keep private data and secrets
out of the repository. Keep every build and test reproducible in the cloud. The owner's
Mac and existing subscriptions may serve reviews, look development and device tests,
never as the only place a build or test can run. Never copy personal credentials.
