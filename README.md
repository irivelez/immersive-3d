# Alejandría · The Meridian Hall

A browser visit to the Library of Alexandria imagined in 2026. Walk behind the reader in blue, measure a shadow and compare two accounts of Earth's circumference. The [daylight study](docs/daylight-study.md) adds a second encounter, shared illumination and an early start. The [first visit](docs/first-visit.md) records the earlier prototype.

## Run in the prepared workspace

Use the Node version in [`.node-version`](.node-version) and run these commands from the repository root with the existing dependencies.

```sh
npm run dev --workspace @immersive-3d/web
```

Run `npm run check` to type-check and run the Playwright tests. Run `npm run offline --workspace @immersive-3d/web` to build the production app and create `apps/web/dist/Alejandria.html`. Open that file directly in a recent browser. The visit runs offline. Following an external citation requires a connection.

## Start a cloud workspace

Use a cloud agent with a clean checkout of `main`, or [open the Codespaces configuration](https://github.com/codespaces/new?repo=1499971630). The dev container installs dependencies on creation. For a different Linux workspace, use the Node version in [`.node-version`](.node-version) and run the following from the repository root.

```sh
./scripts/setup
npm run check
```

The setup requires npm registry and Playwright browser download access. A minimal Linux image may need the system libraries installed with `npx playwright install-deps chromium` after setup. No project secrets, local files or external services are required at runtime.

## Verify the environment

[GitHub Actions](https://github.com/irivelez/immersive-3d/actions/workflows/check.yml) runs `./scripts/check` on a clean Ubuntu runner for pull requests, pushes to `main` and manual runs. This installs the locked dependencies and runs the checks. The independent environment test bundles a Three.js import in memory with Vite and checks WebGL 2 in Chromium at desktop and touch-phone sizes. Software rendering checks compatibility in CI. It cannot measure real-device GPU performance.

## Where work belongs

- [`apps/web`](apps/web) contains the browser experience. Three.js is the only runtime dependency.
- [`tests`](tests) contains the standalone environment probe, evidence tests and automated visits.
- [`AGENTS.md`](AGENTS.md) has the instructions for cloud agents. Track changes in issues and pull requests.

## Release and rollback

The build is local. There is no automatic deployment. The [visit notes](docs/first-visit.md) list the greybox and first integrated checkpoints.
