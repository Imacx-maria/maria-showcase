#!/usr/bin/env bash
# Bring the rendered jet shot (3d/jet/frames/jet_0001.png ...) into the film as footage:
# public/captures/jet/f00000.jpg ... (git-ignored, regenerable). Run again after a re-render.
set -euo pipefail
cd "$(dirname "$0")/.."
out="public/captures/jet"
mkdir -p "$out"
find "$out" -name "f*.jpg" -delete
ffmpeg -hide_banner -loglevel error -y -start_number 1 -i ../3d/jet/frames/jet_%04d.png -q:v 2 -start_number 0 "$out/f%05d.jpg"
echo "$(find "$out" -name "f*.jpg" | wc -l) frames in $out"
