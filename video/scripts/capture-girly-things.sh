#!/usr/bin/env bash
# Film the Girly Things chapter: six public pages of girly-things.com at a phone viewport
# (390x682 at 2x), one scroll each, eased in the take and played one frame per frame.
# A take is filmed over the old one (same frame count, same names).
# Usage: bash scripts/capture-girly-things.sh [take ...]   (no argument films all six)
set -euo pipefail
cd "$(dirname "$0")/.."
out="public/captures/girly-things"
#  take     path                              from  to    frames ease
takes=(
  "home     -                                 0     560   87  inout"
  "planners agendas-escolha/                  0     900   96  inout"
  "blog     blog/                             0     1100  105 inout"
  "shop     loja/                             711   1711  99  out"
  "product  produto/agenda-blooming-yellow/   0     555   99  out"
  "finance  planner-financeiro/               885   1985  99  out"
)
for row in "${takes[@]}"; do
  read -r take path from to frames ease <<<"$row"
  if [ $# -gt 0 ] && [[ ! " $* " == *" $take "* ]]; then continue; fi
  [ "$path" = "-" ] && path=""
  node scripts/capture-girly-things-scroll.mjs --path "$path" --out "$out/$take" --from "$from" --to "$to" --frames "$frames" --ease "$ease"
done
