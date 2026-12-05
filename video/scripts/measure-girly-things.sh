#!/usr/bin/env bash
# Measure girly-things.com for the film's "measured" page: Lighthouse (mobile and desktop, three
# runs a page) and on-page SEO, with scripts/measure-site.mjs.
#   raw reports: work/girly-things-tech/girly-things/   what the film reads: src/data/girly-things-measured.json
# Reports already on disk are reused; delete work/girly-things-tech/girly-things/lighthouse to measure again.
set -euo pipefail
cd "$(dirname "$0")/.."
# Git Bash would rewrite the page paths ("/", "/loja/") into Windows paths
export MSYS_NO_PATHCONV=1
node scripts/measure-site.mjs https://girly-things.com work/girly-things-tech/girly-things \
  --data src/data/girly-things-measured.json \
  / /loja/ /produto/agenda-blooming-yellow/
