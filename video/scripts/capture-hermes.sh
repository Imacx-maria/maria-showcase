#!/usr/bin/env bash
# Hermes messenger footage: screenshots that already exist in the app's repo on another machine, taken by
# its own scripts/screenshots.sh with the app's built-in sample data
# (MockHermes.kt, "use sample data" on first run): no account, no real conversation.
# Read-only there: files are copied here with scp and re-saved as JPEG.
# Usage: HERMES_HOST=user@host HERMES_REPO=/path/to/hermes-android-app-v3 bash scripts/capture-hermes.sh
set -euo pipefail
cd "$(dirname "$0")/.."
host="${HERMES_HOST:?set HERMES_HOST to the ssh destination that holds the checkout of the app}"
repo="${HERMES_REPO:?set HERMES_REPO to the path of the checkout on that host}"
take="build/screenshots/pr7-after" # the sweep of 2026-09-19, 1080x2400
raw="work/hermes/raw"
out="public/captures/hermes"
mkdir -p "$raw" "$out"
for name in 01-bots 04-chat-rune; do
  scp -q -o BatchMode=yes "$host:$repo/$take/$name.png" "$raw/$name.png"
done
python scripts/capture-hermes-convert.py "$raw" "$out"
