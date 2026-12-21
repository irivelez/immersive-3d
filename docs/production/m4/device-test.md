# M4 device test · about an hour

This is for the owner's own laptop and phone, once the photographic bay is on `main`. It records what only real hardware can show: the GPU, the first frame, the frame rate, heat, offline use, and whether the hall feels like footage. Nothing is published. The phone reaches the laptop over home Wi-Fi.

You need the laptop on power with other apps closed, the phone on the same Wi-Fi, and this repository on `main`.

## 1 · Prepare (10 min; an agent can do this part)

```sh
git pull && ./scripts/setup
# Put the bake named in the bay's pull request in studio/out/bay, then:
node studio/bake/verify.mjs studio/out/bay
npm exec -- vite build --config apps/web/vite.bay.config.mjs           # writes studio/out/web-bay
node apps/web/offline.mjs package --dir studio/out/web-bay --tier desktop --out .scratch/m4/bay
node .scratch/m4/bay/serve.mjs --lan
```

Leave the server running. It prints a `127.0.0.1` address for the laptop and a `192.168.…` address for the phone. If macOS asks whether `node` may accept incoming connections, allow it. One desktop package serves both devices: the phone loads only its own, smaller subset. Copy the results table at the end into `.scratch/m4/results.md`.

## 2 · Laptop (25 min)

1. **Automatic runs (5 min, hands off).** In a second terminal:

   ```sh
   node scripts/benchmark/measure.mjs --dir studio/out/web-bay --page bay.html --channel chrome --out .scratch/m4/laptop.json
   node scripts/benchmark/measure.mjs --dir studio/out/web-bay --page bay.html --channel chrome --network profile --out .scratch/m4/laptop-20mbps.json
   node scripts/benchmark/measure.mjs --dir studio/out/web-bay --page bay.html --channel chrome --tier desktop-high --out .scratch/m4/laptop-high.json
   ```

   Each run takes about a minute and prints a summary. Its first line must read `hardware-rendered: … Apple M2 …`. If it reads `software-rendered`, turn on Chrome's hardware acceleration (Settings → System) and run it again. Skip the third run until the bay imports the delivery tiers ([README](README.md#what-each-entry-needs-to-adopt-it)). Before then, `?tier=desktop-high` gives a preview-only bay.
2. **Chrome (10 min).** Open `http://127.0.0.1:8080/bay.html?meter` and go full screen (⌃⌘F). The corner card shows the tier, the GPU and the first composed frame. Walk and look for 30 s with WASD or the arrows, and drag to look. The card then shows frames per second, p90 and frames over 50 ms. Screenshot it (⇧⌘4). Reload once and note the first frame again: a reload has a warm shader cache. Then play for five minutes with the card hidden (open the address without `?meter`).
3. **Safari (5 min).** Open the same `?meter` address, walk 30 s and screenshot the card. Safari names the GPU only "Apple GPU".
4. **While playing, note:** whether you feel small within ten seconds of entering, and whether a still or five seconds could pass as footage. Note any stutter, sharper lighting popping in, fan noise or heat.

## 3 · Phone (20 min)

1. In Safari (or Chrome on Android), open the `192.168.…` address the server printed, with `?meter` at the end, for example `http://192.168.1.23:8080/bay.html?meter`. The card should say `tier phone`. Until the bay imports the tiers, that is the probe's choice, and the bay applies its own phone rule.
2. Touch to walk and look for 30 s, then screenshot the card (side button and volume up).
3. Turn the phone to landscape, reload, and repeat once.
4. **Sustained (4 min).** Open the address with `?meter=180` and keep walking for three minutes. Note whether the frame rate falls by the end, whether the phone gets warm, and whether the page reloaded or crashed.
5. Play for five minutes without `?meter`. Ask the same questions as on the laptop, and note anything awkward with touch.

You cannot save it offline on the phone over Wi-Fi from the laptop. Browsers save a site for offline use only over https or from the device itself, so this waits for the hosting decision.

## 4 · Offline on the laptop (5 min, last)

Open `http://127.0.0.1:8080/bay.html` in Chrome without `?meter`. Open the console (⌥⌘J) and wait for "Offline copy saved". Then stop the server (Ctrl+C), turn Wi-Fi off and reload. Note whether the hall opens and how long its first frame takes. Turn Wi-Fi back on.

## Pass marks, from the brief

| | Laptop | Phone |
| --- | --- | --- |
| First composed frame | 2.5 s or less | 3.5 s or less |
| Walk | 60 fps (p90 ≤ 17 ms) | 30 fps (p90 ≤ 34 ms) |
| Transferred, whole visit | 150 MB or less | 60 MB or less |
| Renderer | hardware | hardware |

Over loopback or Wi-Fi, the first frame leaves out a real network. `--network profile` and the table in [offline.md](offline.md) give the modelled times.

## Results

| | Laptop Chrome | Laptop Safari | Phone portrait | Phone landscape | Phone 3 min |
| --- | --- | --- | --- | --- | --- |
| Device, system, browser version | | | | | |
| Tier on the card, GPU | | | | | |
| First composed frame: first open / reload | | | | | |
| fps, p90, frames over 50 ms | | | | | |
| Transferred | | | | | |
| Heat, fan, reload or crash | | | | | |
| Small within 10 s? Footage? | | | | | |
| Offline reopen (laptop only) | | | | | |

Give the screenshots, `.scratch/m4/*.json` and this table to an agent. It records them in the M4 pull request and revises the tier table from them.
