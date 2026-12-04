#!/usr/bin/env bash
# Rebuild, render from a matched camera, and overlay on the reference photo.
# Usage: tools/check.sh <camera key> <photo path> <tag> [crop x0 y0 x1 y1 ...]
set -e
cd "$(dirname "$0")/.."
B="C:/Program Files/Blender Foundation/Blender 5.3/blender.exe"
key=$1; photo=$2; tag=$3; shift 3
"$B" --background --python build.py 2>&1 | grep -E "BUILD_OK|Error|Traceback|line [0-9]+" || true
"$B" --background jet.blend --python render_check.py -- "$key" 24 2>&1 | grep -E "Error|Traceback|line [0-9]+" || true
n=0
while [ $# -ge 4 ]; do
  n=$((n+1))
  python tools/compare.py "$photo" "work/check-$key.png" "compare/overlay-$key-$tag-$n.jpg" "$1" "$2" "$3" "$4"
  shift 4
done
