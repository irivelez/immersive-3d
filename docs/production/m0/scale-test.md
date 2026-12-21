# M0 scale test

The milestone's test is the brief's first question: **would a first-time visitor feel
physically small within ten seconds of entering the hall?** It was put on 2026-12-20 to two
fresh reviewers who had no part in the work, with the five greybox captures in this folder
([README](README.md)) and nothing else.

| Reviewer | How | Verdict for the hall |
|---|---|---|
| Astra (`gpt-6.3-astra`, Codex CLI) | `scripts/ask-astra`, a fresh read-only session, images attached | **Pass** for visual scale; the stills cannot show the ten seconds |
| Claude (Opus 5.5) | a fresh agent told to open only the five images | **Pass** |

## What they saw

- **Columns against people.** At the threshold a figure about 20 m away is 70 to 85 px tall,
  and the column beside it is wider than a person is tall and still runs off the top of the
  frame: more than eight people high (Astra), about ten (Claude).
- **Depth.** From mid-hall the end wall is about fourteen figures high; from the threshold the
  far figures are specks of about 12 px; twenty-odd bays recede into haze.
- **The approach builds.** The walk's columns are about six figures high, so the hall's ten
  are a real step up (Claude); the forecourt confronts the building's height (Astra).

## What works against it

- Identical, legless figures read as bollards or pawns up close.
- Masonry laid in small, even courses reads as brickwork, and the 1.8 m floor grid as tile.
- The greybox light is even: no gloom overhead, no shafts.
- Nothing human stands within about 18 m of the viewer: you see others being small rather
  than feeling it yourself.
- The walk shows the hall's picture first (a colonnade leading to a bright window), so the
  hall arrives as a sequel.

## The two changes both reviewers asked for

They arrived at the same two independently.

1. **Compress before the reveal.** A low, dim passage into the hall, and a walk that does not
   show the hall's far window ahead of time.
2. **Scale references beside and above the visitor.** Figures with human proportions and
   grounded shadows at the nearest column bases and on the galleries, plus tables, ladders and
   railings.

## What happens next

- In the studio frames: figures beside the near column bases and on the galleries (figures
  team), floor bands and larger slabs (shell), quieter stone with fine joints (materials),
  shafts and gloom (look). These land with the M1 and final-frame work.
- The compressed entry is a design change to the threshold and is taken up with the arrival
  sequence (M2), where the walk, door and reveal are designed as one continuous shot.

## Limits

These are judgements of still images by two models. Neither the ten seconds nor a first-time
human visitor was tested; that needs a person walking the page, which is the owner's playtest.
