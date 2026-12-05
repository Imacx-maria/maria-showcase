#!/usr/bin/env bash
# Pull single frames out of a rendered video and tile them into one sheet, to check motion.
# Usage: bash scripts/pull-frames.sh <video> <name> <cols> <frame> [<frame> ...]
#   -> work/frames/<name>/f<frame>.jpg and work/frames/<name>-sheet.jpg
set -euo pipefail
cd "$(dirname "$0")/.."
video="$1"; name="$2"; cols="$3"; shift 3
out="work/frames/$name"
mkdir -p "$out"
find "$out" -name "*.jpg" -delete
for f in "$@"; do
  ffmpeg -hide_banner -loglevel error -y -i "$video" -vf "select=eq(n\,$f)" -fps_mode passthrough -frames:v 1 -q:v 3 "$out/f$(printf '%04d' "$f").jpg"
done
python "${AI_BRAIN:-D:/Projects/ai-brain}/tools/contact-sheet.py" "work/frames/$name-sheet.jpg" --dir "$out" --glob "*.jpg" --cols "$cols" --cell 720 | tail -n 1
