#!/usr/bin/env bash
# Footage of the IMACX site: three takes of the live site, plus the site's own intro film.
# Output is git-ignored (video/public/captures/); run this once before rendering a clip that uses it.
# Usage: bash scripts/capture-imacx-site.sh [path to the imacx-homepage repo]
set -euo pipefail
cd "$(dirname "$0")/.."
url="https://imacx-homepage.vercel.app/en/"
site="${1:-D:/Projects/Imacx/imacx-homepage}"
dest="public/captures/imacx-site"
mkdir -p "$dest"
cp "$site/assets/intro/intro-1080.mp4" "$dest/intro.mp4"
mkdir -p "$dest/intro"
ffmpeg -loglevel error -y -i "$dest/intro.mp4" -q:v 2 -start_number 0 "$dest/intro/f%05d.jpg"
take() { # name, then the capture-scroll arguments
  local name="$1"; shift
  node scripts/capture-scroll.mjs --url "$url" --out "work/takes/$name" --fps 60 "$@"
  mkdir -p "$dest/$name"
  ffmpeg -loglevel error -y -start_number 0 -i "work/takes/$name/f%05d.png" -q:v 2 -start_number 0 "$dest/$name/f%05d.jpg"
}
take hero      --from 0    --to 760  --seconds 2.4 --ease inout  --settle 2.5 --hold 0.4
take f1        --from 1500 --to 5650 --seconds 5   --ease linear --settle 1.5 --hold 1.0
take statement --from 5700 --to 7150 --seconds 2.6 --ease inout  --settle 1.5 --hold 0.4
