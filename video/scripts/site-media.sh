#!/usr/bin/env bash
# The page's copy of the film and its responsive posters, from a finished render.
# Usage: bash scripts/site-media.sh out/film.mp4
#   -> ../site/media/film.mp4 (H.264, web bitrate, starts playing before it has all arrived)
#      ../site/media/poster.jpg (1920x1080 JPEG for Open Graph / fallback)
#      ../site/media/poster.webp, poster-768.webp, poster-1280.avif, poster-768.avif (responsive posters)
set -euo pipefail
cd "$(dirname "$0")/.."
src="$1"
mkdir -p ../site/media
ffmpeg -hide_banner -loglevel error -y -i "$src" -c:v libx264 -preset slow -crf 23 -maxrate 4500k -bufsize 9000k -pix_fmt yuv420p -profile:v high -movflags +faststart -c:a aac -b:a 160k ../site/media/film.mp4
ffmpeg -hide_banner -loglevel error -y -i "$src" -vf "select=eq(n\,0)" -frames:v 1 -q:v 3 ../site/media/poster.jpg
ffmpeg -hide_banner -loglevel error -y -i ../site/media/poster.jpg -vf "scale=1280:720:flags=lanczos" -c:v libwebp -quality 76 -compression_level 6 ../site/media/poster.webp
ls -la ../site/media/film.mp4 ../site/media/poster.jpg ../site/media/poster.webp
