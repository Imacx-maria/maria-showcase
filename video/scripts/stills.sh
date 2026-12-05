#!/usr/bin/env bash
# Render stills of a composition at the given frames and tile them into one sheet.
# Usage: bash scripts/stills.sh <CompositionId> <cols> <frame> [<frame> ...]
set -euo pipefail
cd "$(dirname "$0")/.."
comp="$1"; cols="$2"; shift 2
out="work/stills/$comp"
rm -rf "$out"; mkdir -p "$out"
# one bundle folder per composition, so several stills runs can go at once
bundle="work/bundle-$comp"
npx remotion bundle src/index.ts --out-dir "$bundle" --log=error >/dev/null
for f in "$@"; do
  npx remotion still "$bundle" "$comp" "$out/s$(printf '%03d' "$f").jpg" --frame="$f" --image-format=jpeg --jpeg-quality=92 --log=error >/dev/null
done
python "${AI_BRAIN:-D:/Projects/ai-brain}/tools/contact-sheet.py" "work/stills/$comp-sheet.jpg" --dir "$out" --glob "*.jpg" --cols "$cols" --cell 720 | tail -n 1
