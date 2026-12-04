#!/usr/bin/env bash
# Rebuild, render from a matched camera, and overlay on the reference photo.
# Usage: tools/check.sh <camera key> <photo path> <tag> [crop x0 y0 x1 y1 ...]
# The check model (work/jet-figure.blend) carries the figure aft of the door, which the photos show.
set -e
key=$1; photo=$(realpath "$2"); tag=$3; shift 3
cd "$(dirname "$0")/.."
B="C:/Program Files/Blender Foundation/Blender 5.3/blender.exe"
blender() {
  if ! log=$("$B" --background --python-exit-code 1 "$@" 2>&1); then
    echo "$log" | tail -n 30
    echo "Blender failed: $*" >&2
    exit 1
  fi
  echo "$log" | grep -E "BUILD_OK|CHECK_RENDER" || true
}
blender --python build.py -- --figure
blender work/jet-figure.blend --python render_check.py -- "$key" 24
if [ $# -lt 4 ]; then
  python tools/compare.py "$photo" "work/check-$key.png" "compare/overlay-$key-$tag.jpg"
fi
n=0
while [ $# -ge 4 ]; do
  n=$((n+1))
  python tools/compare.py "$photo" "work/check-$key.png" "compare/overlay-$key-$tag-$n.jpg" "$1" "$2" "$3" "$4"
  shift 4
done
