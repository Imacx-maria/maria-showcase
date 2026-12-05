#!/usr/bin/env bash
# Footage of the Jocril online shop, filmed from the live public site (loja.jocril.pt): sixty
# product photos for the specimen sheet, the storefront, and the path from a product page through
# its price by quantity to the cart and the checkout's payment step.
# Read-only for the shop: no sign-in, no order, nothing typed but a quantity; see
# scripts/capture-jocril-shop.mjs.
# Output is git-ignored (video/public/captures/jocril/); run this once before rendering `Jocril`.
# Usage: bash scripts/capture-jocril.sh [specimens|pages]
set -euo pipefail
cd "$(dirname "$0")/.."
node scripts/capture-jocril-shop.mjs "$@"
