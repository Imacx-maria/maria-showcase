#!/usr/bin/env bash
# Bake the book's printed pages (src/book/Pages.tsx) to PNG textures in public/book/pages/.
# Run after changing a page design. Usage: bash scripts/bake-pages.sh
set -euo pipefail
cd "$(dirname "$0")/.."
names=(dev creative imacx plate-left plate-right app v2)
mkdir -p public/book/pages
npx remotion bundle src/index.ts --out-dir work/bundle --log=error >/dev/null
for i in "${!names[@]}"; do
  npx remotion still work/bundle BookPages "public/book/pages/${names[$i]}.png" --frame="$i" --image-format=png --log=error >/dev/null
done
ls public/book/pages
