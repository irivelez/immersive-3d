# Earlier interactive builds

Keep these as references for how Alejandría evolved. The editable application is in `apps/web` at the repository root. The HTML players here are self-contained. Open them locally after checkout, with a recent browser. There is no need to enable GitHub Pages.

| Study | Player and record | Scope |
| --- | --- | --- |
| First visit | [Offline player](first-visit/Alejandria.html) · [Walk](first-visit/walk.mp4) | Guided arrival and the Earth measurement. Source checkpoint `3aeabcb`. |
| Meridian Hall | [Offline player](meridian/Alejandria.html) · [Light study](meridian/light-walk.mp4) · [Real-time recording](meridian/realtime.webm) | Shared daylight, catalogue and staged loading. Source checkpoint `96a4ed1`. |
| Two readings | [Interactive study](two-readings.html) | Reorder lines of the Iliad. This early study is separate from the later missing-lines encounter. |
| Pacing | [Route chart](pacing.html) | Two historical routes. Remeasure in the current build before drawing conclusions about pacing. |
| Review | [Blind comparison](blind-review.html) | Compare two local stills or two recordings at normal speed. Audio can be switched between recordings. Save feedback locally. |

The two walkthrough films document the art. A video encoded at a fixed frame rate does not measure interactive performance. The earlier game stills are in [plates](meridian/plates) and [art references](../docs/production/reference). The audio in these studies is synthesized in the app.

The editable source history retains the greybox (`4dff9e5`), first integrated walk (`a4d70aa`), calibrated instrument (`3aeabcb`) and shared daylight study (`96a4ed1`). The original local identifiers were remapped to avoid publishing private commit addresses.

## Repeating the Meridian checks

Use the pinned Node version and existing dependencies. The smoke tests below use the historical player and its original controls. Run them from the repository root.

```sh
node docs/production/checks/visit.cjs studies/meridian/Alejandria.html
node docs/production/checks/visit.cjs studies/meridian/Alejandria.html --webgl
```

The remaining [baseline probes](../docs/production/checks) target the earlier source and its generated bundle. Reproduce their original inputs at the Meridian checkpoint. The [navigation contract](../docs/production/CONTRACT.md) and [baseline measurements](../docs/production/reference/SPEED.md) describe the transition from this version.
