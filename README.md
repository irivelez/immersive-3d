# Alejandría · The Living Library

A first-person visit to an imagined Library of Alexandria. Enter the hall, stand still and let the woman in blue walk on. The Mediterranean is through the columns on your left. The reader has her own destination.

**Play offline.** Download [Alejandria.html](play/Alejandria.html) with GitHub’s **Download raw file** button or open the file from a clone in a browser that runs local HTML. Sound starts off. The full hall uses WebGL 2. The illustrated route, the experiment and the lost book work without it. The portable [Web folder](play/Web) is the same visit for a static HTTP server. Keep its contents together.

- [Continue the project](HANDOFF.md) identifies the playable build, earlier studies, production brief and review workflow for the next agent.
- [Visiting the hall](docs/first-visit.md) covers walking, touch, the tour, the two encounters and their sources.
- [Engineering and reproduction](docs/living-library.md) covers clocks, geometry, interactions, audio, checks and release files.
- [Daylight and surfaces](docs/daylight-study.md) explains the lighting model, study controls and how to regenerate the static assets.

## Work in the prepared checkout

Use the version in [`.node-version`](.node-version) with the matching existing workspaces and Playwright Chromium. Run commands from the repository root.

```sh
npm run dev --workspace @immersive-3d/web
```

For verification and a portable build, run the following separately from the development server.

```sh
npm run check
npm run offline --workspace @immersive-3d/web
```

The build writes `apps/web/dist/index.html`, its relative assets and the standalone `apps/web/dist/Alejandria.html`. The standalone file embeds the display font, opening images, scripts, styles and licences. The [static packaging steps](docs/living-library.md#build-and-recover) include both notices.

The original scene, models, movement and sound are generated locally. Three.js is the only runtime dependency. There is no account, API service or persistent player profile. Only the source links a visitor chooses to open require internet access. The checks include a standalone [WebGL environment probe](tests/environment.spec.ts).
