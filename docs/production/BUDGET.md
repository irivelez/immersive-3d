# GPU budget

RunPod is prepaid. On 20 December 2026 the owner authorized about $9 for the studio's renders. **Ask her before spending more.** Only the lead starts pods. Every pod stops itself when idle (`--idle`) and at its `stopAt` time, and the lead terminates pods when the work is done: `python3 studio/farm/runpod.py down <id>`. Check spending with `python3 studio/farm/runpod.py balance`. The RunPod key is never stored in the repository. The owner will revoke the key used on 20 and 21 December once the run is over.

## Balance

| When (CST) | Balance | What ran |
| --- | --- | --- |
| 20 Dec, evening | about $9.00 | Credit for the overnight studio |
| 21 Dec 12:10 | $8.31 | One overnight pod, which ended itself when idle |
| 21 Dec 12:37 | $7.96 | Three RTX A5000 pods since 12:13 |

## Pods on 21 December

| Pod | Name | GPU | $/h | Stops itself (CST) | Use |
| --- | --- | --- | --- | --- | --- |
| 5wlsk8a1swbvbg | ax-farm | RTX A5000, secure | 0.27 | 17:58 | Astra (M1 bakes), through the bridge |
| tyu4t333gfunaj | ax-farm-2 | RTX A5000, secure | 0.27 | 17:58 | Teams |
| wjp20eonhrk95s | ax-farm-3 | RTX A5000, secure | 0.27 | 17:58 | Teams |
| 3wkg9mhbm94dot | ax-farm-4 | RTX A5000, secure | 0.27 | 19:22 | Teams, then the 4K finals |

## Plan for 21 December

About 21 GPU-hours, or roughly $6 including idle time:

| Work | GPU-hours |
| --- | --- |
| 4K finals and the v2 review set | 6 |
| Arrival film | 4 |
| Astra's M1 bakes | 4–5 |
| Panorama tour | 1.5 |
| Team review renders | 4–5 |

## What things cost (RTX A5000, $0.27 per hour)

| Render | Time | Cost |
| --- | --- | --- |
| Review frame (1920 x 1080, 384 samples) | 3–6 minutes | about $0.02 |
| 4K final (1024–1536 samples) | 30–45 minutes | about $0.15–0.20 |
| S5 at final settings, half scale | 682 s | |

Baking and exporting the whole arrival route and the M3 spaces will need more credit than is left. Estimate it from these numbers and ask the owner.
