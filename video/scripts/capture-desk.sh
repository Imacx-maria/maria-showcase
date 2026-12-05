#!/usr/bin/env bash
# Serve the IMACX Desk UI folder and film it (scripts/capture-desk.mjs).
# Usage: bash scripts/capture-desk.sh [path to the app-desktop repo]
set -euo pipefail
cd "$(dirname "$0")/.."
app="${1:-D:/Projects/Imacx/app-orc/app-desktop}"
port=8742
python -m http.server "$port" --bind 127.0.0.1 --directory "$app/ui" >/dev/null 2>&1 &
server=$!
trap 'kill $server 2>/dev/null || true' EXIT
sleep 1
node scripts/capture-desk.mjs "http://127.0.0.1:$port/"
