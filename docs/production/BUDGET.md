# GPU budget

RunPod is prepaid. On 20 December 2026 the owner authorized about $9 for the studio's renders. **That $9 is spent: $0.18 was left at 21:35 CST on 21 December. Ask her before spending more.** Only the lead starts pods. Every pod stops itself when idle (`--idle`) and at its `stopAt` time, and the lead terminates pods when the work is done: `python3 studio/farm/runpod.py down <id>`. Check spending with `python3 studio/farm/runpod.py balance`. The RunPod key is never stored in the repository. The owner will revoke the key used on 20 and 21 December now that the run is over.

## Balance

| When (CST) | Balance | What ran |
| --- | --- | --- |
| 20 Dec 15:33 | $9.22 | Before the first pod |
| 21 Dec 12:10 | $8.31 | One overnight pod, which ended itself when idle |
| 21 Dec 12:37 | $7.96 | Three RTX A5000 pods since 12:13 |
| 21 Dec 13:54 | $6.62 | Four A5000 pods: team reviews, Astra's M1 bakes, the panorama tour |
| 21 Dec 16:27 | $5.11 | The same pods until they ended themselves during the 14:10–16:28 sleep |
| 21 Dec 16:54 | $4.40 | Five pods from 16:29: the first 4K finals and the film |
| 21 Dec 18:43 | $1.78 | The same pods until they ended themselves during the 17:00–18:41 sleep |
| 21 Dec 21:35 | $0.18 | Two A40 pods from 18:45: the last five 4K finals and the film's missing frames |

## Pods on 21 December

All of them ended themselves or were terminated. None is left.

| Pod | GPU | $/h | Started (CST) | Use | End |
| --- | --- | --- | --- | --- | --- |
| 5wlsk8a1swbvbg | RTX A5000, secure | 0.27 | 12:13 | Astra (M1 bakes), through the bridge | Ended itself when idle, during the 14:10 sleep |
| tyu4t333gfunaj, wjp20eonhrk95s | RTX A5000, secure | 0.27 each | 12:13 | Teams | The same |
| 3wkg9mhbm94dot | RTX A5000, secure | 0.27 | early afternoon | Teams, the tour | The same |
| rkjt5i6ujsx4ib | RTX 4000 Ada, secure | 0.28 | 16:29 | The film | Ended itself when idle, during the 17:00 sleep |
| 0iq51m7hl4b7r2 | RTX 3090, secure | 0.50 | 16:29 | 4K finals | The same |
| pzhps56eoea2dw, p59u9ooyno4ea2 | A40, secure | 0.59 each | 16:29 | The film; 4K finals | The same |
| ko7kotaas4qog5 | RTX A4500, community | 0.19 | 16:29 | Never answered on its proxy | Terminated at 16:50 |
| 4ro2x794op3x9n, s7m547bxm2271x | A40, secure | 0.59 each | 18:45 | The last five finals and the film's missing frames | Ended themselves when idle, after the last fetch |

## What the $9 bought

- The eight 4K finals of the look bible (S1–S6 at 512 samples, S7 and S8 at 1024), and the review and draft renders that led to them.
- 562 of the arrival film's 696 frames at 1600 x 670. The other 134 were lost with pods that ended themselves before the frames were fetched. The 562 are only on the owner's Mac.
- The ten tour panoramas, rendered before the day's changes to the air, the people and the harbour.
- Astra's 36 m bake of the M1 bay, and the teams' review renders.

A large share of the GPU money on 21 December was lost, though it was not measured exactly, because the lead's Mac slept with its lid closed three times (14:10–16:28, 17:00–18:41, 19:15–21:34). Jobs finished, but the pods ended themselves while idle before their results were fetched. A lead in the cloud avoids this: see [HANDOFF.md](HANDOFF.md).

## What things cost

| Render | GPU | Time | Cost |
| --- | --- | --- | --- |
| Review frame (1920 x 1080, 384 samples) | RTX A5000 | 3–6 minutes | about $0.02 |
| 4K final, 512 samples | RTX 3090 | 6 minutes (S6) | about $0.05 |
| 4K final, 512 samples | A40, alone or shared with a film chunk | 7–12 minutes (S2, S3, S5) | about $0.07–0.12 |
| 4K final, 1024 samples | RTX 3090 / A40 shared | 11–24 minutes (S8, S7) | about $0.10–0.25 |
| Film frame, 1600 x 670, 48–64 samples | A40 / RTX 4000 Ada, two jobs at once | 4.5–6.2 s per frame | about $0.001 a frame |
| Tour panorama, 4096 x 2048 | RTX A5000 | about 15 minutes | about $0.07 |

The owed work, at these prices:
- The tour's re-renders: about 1.5 GPU-hours, about $1.
- The film again, all 696 frames from main, so the sea is back and both door leaves are open: about 30 minutes on two A40s, about $1. Rendering only the 134 missing frames costs about $0.30, but the other 562 are only on the owner's Mac.
- Baking and exporting the whole arrival route and the M3 spaces for the browser: tens of GPU-hours. Estimate it from Astra's bay bake in #8 and ask the owner.
