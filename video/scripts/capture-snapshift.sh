#!/usr/bin/env bash
# Footage of SnapShift: the game's production build (dist/ in its repo, the same bundle the
# live site serves) played by keyboard on a virtual clock, 30 fps, one JPEG per frame
# (scripts/capture-snapshift-film.mjs; the key plan is scripts/capture-snapshift-plan.json).
# The courier's speed, its place on screen and the game's file counts are read per frame and
# written to src/clips/snapshift/telemetry.json, which the chapter draws its figures from.
# Output frames stay local (video/public/captures/snapshift/ is ignored).
# Usage: bash scripts/capture-snapshift.sh [path to the snapshift repo]
set -euo pipefail
cd "$(dirname "$0")/.."
game="${1:-D:/Projects/snapshift}"
port=8790
[ -f "$game/dist/index.html" ] || { echo "no build in $game/dist: run 'npm run build' there first" >&2; exit 1; }
python -m http.server "$port" --bind 127.0.0.1 --directory "$game/dist" >/dev/null 2>&1 &
server=$!
trap 'kill $server 2>/dev/null || true' EXIT
sleep 1.2
node scripts/capture-snapshift-film.mjs --base "http://127.0.0.1:$port/" --plan scripts/capture-snapshift-plan.json \
  --out public/captures/snapshift/play --state work/snapshift/play-state.json
python scripts/capture-snapshift-telemetry.py work/snapshift/play-state.json src/clips/snapshift/telemetry.json
