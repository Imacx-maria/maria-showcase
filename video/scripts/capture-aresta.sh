#!/usr/bin/env bash
# Material for the Aresta Online chapter (src/clips/Aresta.tsx):
#   1. the commits per day, read from the store's repository with git (read-only), written to
#      src/clips/aresta/commits.json;
#   2. the engineering facts of that repository (importers, tests, migrations, stack), counted
#      read-only, written to src/clips/aresta/repo.json;
#   3. the live store, filmed as a customer uses it: catalogue, category, product, print
#      technique, quantity, price table (scripts/capture-aresta-store.mjs). Frames go to
#      public/captures/aresta/ (ignored by git); what the pages said goes to
#      src/clips/aresta/store.json.
# Usage: bash scripts/capture-aresta.sh [path to the aresta-online repo]
set -euo pipefail
cd "$(dirname "$0")/.."
repo="${1:-D:/Projects/aresta-online}"

node scripts/capture-aresta-commits.mjs "$repo" src/clips/aresta/commits.json
node scripts/capture-aresta-repo.mjs "$repo" src/clips/aresta/repo.json
node scripts/capture-aresta-store.mjs public/captures/aresta src/clips/aresta/store.json
