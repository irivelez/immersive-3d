# Immersive 3D

Cloud development environment for a future 3D experience on desktop and mobile browsers. The creative brief is pending. This repository contains tooling and environment tests only.

## Start a cloud workspace

Use a cloud agent with a clean checkout of `main`, or [open the Codespaces configuration](https://github.com/codespaces/new?repo=1499971630). The dev container installs dependencies on creation. For a different Linux workspace, use the Node version in [`.node-version`](.node-version) and run the following from the repository root.

```sh
./scripts/setup
npm run check
```

The setup requires npm registry and Playwright browser download access. A minimal Linux image may need the system libraries installed with `npx playwright install-deps chromium` after setup. No project secrets, local files or external services are required at runtime.

## Verify the environment

[GitHub Actions](https://github.com/irivelez/immersive-3d/actions/workflows/check.yml) runs `./scripts/check` on a clean Ubuntu runner for pull requests, pushes to `main` and manual runs. This installs the locked dependencies, type-checks the tests, bundles a Three.js import in memory with Vite and checks WebGL 2 in Chromium at desktop and touch-phone sizes. Software rendering checks compatibility in CI. It cannot measure real-device GPU performance.

## Where work belongs

- [`apps/web`](apps/web) is the npm workspace reserved for browser code. Three.js is the only runtime dependency.
- [`tests`](tests) contains the environment checks. They produce no app, artwork or distributable bundle.
- [`AGENTS.md`](AGENTS.md) has the instructions for cloud agents. Track changes in issues and pull requests.

## Release and rollback

There is no site, preview server or automatic deployment. Merge verified environment changes into `main`. To roll back a change, revert its commit in a pull request and wait for the same checks to pass.
