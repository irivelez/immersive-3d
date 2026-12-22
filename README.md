# Alejandría · The Living Library

A first-person visit to an imagined Library of Alexandria. Enter the hall, stand still and let the woman in blue walk on. The Mediterranean is through the columns on your left. The reader has her own destination.

**Play offline.** Download [Alejandria.html](play/Alejandria.html) with GitHub’s **Download raw file** button or open the file from a clone in a browser that runs local HTML. Sound starts off. The full hall uses WebGL 2. The illustrated route, the experiment and the lost book work without it. The portable [Web folder](play/Web) is the same visit for a static HTTP server. Keep its contents together.

- [Visiting the hall](docs/first-visit.md) covers walking, touch, the tour, the two encounters and their sources.
- [Engineering and reproduction](docs/living-library.md) covers clocks, geometry, interactions, audio, checks and release files.
- [Daylight and surfaces](docs/daylight-study.md) explains the lighting model, study controls and how to regenerate the static assets.
- **The cinematic build in progress:** the [creative brief](docs/production/BRIEF.md), the [look bible](docs/production/m0/frames/README.md), and the [handoff](docs/production/HANDOFF.md) that lets any agent lead the work from a clean checkout, with its [GPU budget](docs/production/BUDGET.md).

## M1 bay study

The [36 m comparison](docs/production/m1/README.md) shows the new hall in
Cycles and WebGL. Follow [the separate bake and walk instructions](docs/production/m1/reproduction.md)
to build `bay.html`, run its checks, or restore an earlier export. The large
maps stay outside version control. The offline visit above is unchanged.

## Work in the prepared checkout

Use the version in [`.node-version`](.node-version) with the matching existing workspaces and Playwright Chromium. Run commands from the repository root.

```sh
npm run dev --workspace @immersive-3d/web
```

The M0 greybox, the whole route from the quay to the far wall of the hall at final dimensions in neutral grey, is a separate page with its own build. It is for checking scale, not for visitors.

```sh
npm run dev:monumental --workspace @immersive-3d/web   # then open /monumental.html
node scripts/greybox/capture.mjs
```

The second command renders its five reference captures into [docs/production/m0](docs/production/m0) with a record of each.

For verification and a portable build, run the following separately from the development server.

```sh
npm run check
npm run offline --workspace @immersive-3d/web
```

The build writes `apps/web/dist/index.html`, its relative assets and the standalone `apps/web/dist/Alejandria.html`. The standalone file embeds the display font, opening images, scripts, styles and licences. The [static packaging steps](docs/living-library.md#build-and-recover) include both notices.

The original scene, models, movement and sound are generated locally. Three.js is the only runtime dependency. There is no account, API service or persistent player profile. Only the source links a visitor chooses to open require internet access. The checks include a standalone [WebGL environment probe](tests/environment.spec.ts).
