#!/usr/bin/env bash
# Put the arrival film together from the farm's frames: collect them, encode, add the sound.
#   studio/film/assemble.sh [NAME] [FIRST-LAST]
#   studio/film/assemble.sh arrival-v1               # the whole film, 0-959
#   studio/film/assemble.sh arrival-cut1 192-839     # a cut of segments 2 to 4
# Every $FARM_OUT/film-*/arrival_NNNN.jpg at the timeline's size is a candidate (the newest copy wins);
# a missing frame holds the one before it and is reported. SKIP=A-B leaves frames A to B out of the
# span (a shortened hold) and joins the sound there with an equal-power crossfade of XFADE seconds
# (0.4) centred on the join. STRIP=f1,f2,... picks the strip's frames (source numbers). Writes, in
# .scratch/film/:
#   NAME.mp4          H.264 High, CRF 18, 24 fps, BT.709, the timeline's fades, AAC sound
#   NAME-preview.mp4  1280 x 536, under 20 MB
#   NAME-strip.jpg    contact strip, two frames a segment
# The sound is .scratch/film/sound/arrival-mix.wav (or .m4a), from ax-sound, cut to the same
# span as the picture; SOUND=path picks another mix and SOUND=none leaves the sound out.
# Encoding only: nothing is rendered here.
set -euo pipefail
root="$(cd "$(dirname "$0")/../.." && pwd)"
project="$(git -C "$root" rev-parse --path-format=absolute --git-common-dir)/.."
project="$(cd "$project" && pwd)"
ffmpeg="${FFMPEG:-$(command -v ffmpeg || echo /opt/homebrew/bin/ffmpeg)}"
name="${1:-arrival-v1}"
span="${2:-}"
film="$project/.scratch/film"
farm="${FARM_OUT:-$project/.scratch/farm}"
timeline="$root/studio/film/timeline.json"

read -r fps total fade_in fade_out_start fade_out_end < <(python3 -c "
import json; t = json.load(open('$timeline'))
print(t['fps'], t['frames'], t['fade_in']['end'] - t['fade_in']['start'], t['fade_out']['start'], t['fade_out']['end'])")
first=0; last=$((total - 1))
if [[ -n "$span" ]]; then first="${span%-*}"; last="${span#*-}"; fi
count=$((last - first + 1))
skip_a=-1; skip_b=-2
if [[ -n "${SKIP:-}" ]]; then skip_a="${SKIP%-*}"; skip_b="${SKIP#*-}"; count=$((count - (skip_b - skip_a + 1))); fi

frames="$film/frames-$name"
rm -rf "$frames"; mkdir -p "$frames"
python3 - "$farm" "$frames" "$first" "$last" "$timeline" "$skip_a" "$skip_b" <<'PY'
import json, os, pathlib, sys
from PIL import Image
farm, out, first, last = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4])
skip = range(int(sys.argv[6]), int(sys.argv[7]) + 1)
size = tuple(json.load(open(sys.argv[5]))["resolution"])
best, skipped = {}, 0
for path in farm.glob("film-*/arrival_*.jpg"):
    n = int(path.stem.split("_")[1])
    if not first <= n <= last or (n in best and path.stat().st_mtime <= best[n].stat().st_mtime):
        continue
    if Image.open(path).size != size:     # tests at half or quarter size never reach the film
        skipped += 1
        continue
    best[n] = path
missing, held, kept = [], None, []
for n in range(first, last + 1):
    src = best.get(n, held)
    if n not in best:
        missing.append(n)
    if src is None:
        sys.exit(f"no frame at or before {n}")
    held = src
    if n in skip:
        continue
    os.symlink(src, out / f"{len(kept):04d}.jpg")
    kept.append(n)
(out / "kept.txt").write_text("".join(f"{n}\n" for n in kept))
print(f"{len(kept)} frames from {first}-{last}" + (f" without {skip.start}-{skip.stop - 1}" if skip else "")
      + (f"; missing {missing[:6]}{'...' if len(missing) > 6 else ''} ({len(missing)}), held" if missing else ""))
PY

start=$(python3 -c "print($first / $fps)")
duration=$(python3 -c "print($count / $fps)")
# fades: the film's own fade in and out where the span reaches them, else 0.5 s so a partial
# span does not start or end on a hard edge (FADE_IN, FADE_OUT override), and the sound fades with
# the picture there. At the
# film's own ends the mix carries its fades and only a 50 ms guard is added.
read -r fades afin afout < <(python3 -c "
import os
first, last, fps = $first, $last, $fps
fin = $fade_in if first == 0 else float(os.environ.get('FADE_IN', 0.5))
end = (last + 1) / fps
fout = ($fade_out_end - $fade_out_start) if last + 1 == $total else float(os.environ.get('FADE_OUT', 0.5))
afin = 0.05 if first == 0 else fin
afout = 0.05 if last + 1 == $total else fout
k = round(fout * fps)                    # the fade's frames, the last of them black
print(f'fade=t=in:st=0:d={fin},fade=t=out:st={($count - k) / fps:.4f}:d={(k - 1) / fps:.4f}', afin, afout)")
colour="scale=in_color_matrix=bt601:in_range=pc:out_color_matrix=bt709:out_range=tv,format=yuv420p,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv"
mixes=("$film/sound/arrival-mix.wav" "$film/sound/arrival-mix.m4a")
if [[ -n "${SOUND:-}" ]]; then
  mixes=()
  if [[ "$SOUND" != none ]]; then
    [[ -f "$SOUND" ]] || { echo "no sound file $SOUND" >&2; exit 1; }
    mixes=("$SOUND")
  fi
fi
audio=()
for candidate in ${mixes[@]+"${mixes[@]}"}; do
  if [[ -f "$candidate" ]]; then audio=(-ss "$start" -t "$duration" -i "$candidate"); break; fi
done
sound=(-an)
afades="afade=t=in:st=0:d=$afin,afade=t=out:st=$(python3 -c "print($duration - $afout)"):d=$afout"
if (( ${#audio[@]} )) && [[ -n "${SKIP:-}" ]]; then
  mix="${audio[5]}"
  audio=(-i "$mix")
  sr=$("${ffmpeg%ffmpeg}ffprobe" -v error -select_streams a:0 -show_entries stream=sample_rate -of csv=p=0 "$mix")
  read -r s0 e0 s1 e1 xs < <(python3 -c "
fps, sr, x, first, last, a, b = $fps, $sr, ${XFADE:-0.4}, $first, $last, $skip_a, $skip_b
h = round(x * sr / 2)
print(round(first / fps * sr), round(a / fps * sr) + h, round((b + 1) / fps * sr) - h, round((last + 1) / fps * sr), 2 * h)")
  sound=(-filter_complex "[1:a]asplit=2[p][q];[p]atrim=start_sample=$s0:end_sample=$e0,asetpts=PTS-STARTPTS[a0];[q]atrim=start_sample=$s1:end_sample=$e1,asetpts=PTS-STARTPTS[a1];[a0][a1]acrossfade=ns=$xs:c1=qsin:c2=qsin,$afades[aout]"
         -map 0:v -map "[aout]" -c:a aac -b:a 256k)
  echo "sound: $mix, samples $s0-$e0 + $s1-$e1, crossfade $xs samples"
elif (( ${#audio[@]} )); then
  sound=(-map 0:v -map 1:a -c:a aac -b:a 256k -af "$afades")
  echo "sound: ${audio[5]}"
fi
tags=(-color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv)

"$ffmpeg" -hide_banner -loglevel error -y -framerate "$fps" -i "$frames/%04d.jpg" "${audio[@]}" \
  -vf "$fades,$colour" -c:v libx264 -preset slow -crf 18 -profile:v high -tune film \
  "${tags[@]}" "${sound[@]}" -movflags +faststart "$film/$name.mp4"
"$ffmpeg" -hide_banner -loglevel error -y -i "$film/$name.mp4" \
  -vf "scale=1280:536:flags=lanczos" -c:v libx264 -preset slow -b:v 2800k -maxrate 3500k -bufsize 7000k \
  -profile:v high "${tags[@]}" -c:a aac -b:a 160k -movflags +faststart "$film/$name-preview.mp4"

# contact strip: STRIP's frames, or two of each segment in the span (a third and two thirds in)
picks=$(python3 -c "
import bisect, json; t = json.load(open('$timeline'))
first, last = $first, $last
kept = [int(n) for n in open('$frames/kept.txt')]
spans = [(max(a, first), min(b - 1, last)) for a, b in (s['frames'] for s in t['segments'])]
spans = [(a, b) for a, b in spans if a <= b] or [(first, last)]
wanted = [int(f) for f in '${STRIP:-}'.split(',') if f] or [f for a, b in spans for f in (a + (b - a) // 3, a + 2 * (b - a) // 3)]
picks = [min(bisect.bisect_left(kept, f), len(kept) - 1) for f in wanted]
print('+'.join(f'eq(n\\\\,{p})' for p in picks), len(picks))")
expr="${picks% *}"; n="${picks##* }"
cols=$(( n < 5 ? n : n == 8 ? 4 : 5 )); rows=$(( (n + cols - 1) / cols ))
"$ffmpeg" -hide_banner -loglevel error -y -framerate "$fps" -i "$frames/%04d.jpg" \
  -vf "select='$expr',scale=384:160:flags=lanczos,tile=${cols}x${rows}:padding=4:color=black" \
  -frames:v 1 -q:v 5 "$film/$name-strip.jpg"

for f in "$film/$name.mp4" "$film/$name-preview.mp4" "$film/$name-strip.jpg"; do
  printf '%s  %s\n' "$(du -h "$f" | cut -f1)" "$f"
done
