#!/usr/bin/env bash
# The page's copy of the film and its poster, from a finished render.
# Usage: bash scripts/site-media.sh out/film.mp4
#   -> ../site/media/film.mp4 (H.264, web bitrate, starts playing before it has all arrived)
#      ../site/media/poster.jpg (the film's first frame: the opening page is whole on it)
set -euo pipefail
cd "$(dirname "$0")/.."
src="$1"
mkdir -p ../site/media
ffmpeg -hide_banner -loglevel error -y -i "$src" -c:v libx264 -preset slow -crf 23 -maxrate 4500k -bufsize 9000k -pix_fmt yuv420p -profile:v high -movflags +faststart -c:a aac -b:a 160k ../site/media/film.mp4
ffmpeg -hide_banner -loglevel error -y -i "$src" -vf "select=eq(n\,0)" -frames:v 1 -q:v 3 ../site/media/poster.jpg
ls -la ../site/media/film.mp4 ../site/media/poster.jpg
