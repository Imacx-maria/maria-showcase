#!/usr/bin/env bash
# Film the Flow Party site for the FlowParty chapter.
#
# The site's own domain (joinflowparty.com) no longer serves Flow Party: on 2026-12-04 it
# answered with an unrelated gambling page. The footage is therefore the Internet Archive's
# snapshot taken on the day of the award, 26 Feb 2024 (13:06 UTC), replayed without the
# archive's toolbar ("if_"). Frames land in public/captures/flow-party/<take>/, which the
# repository ignores.
#
# One take, 162 frames at 30 fps: the hero holds, the page scrolls until the Events panel has
# risen over it and comes back to the hero, at rest again on frame 108 (the chapter's sixth
# beat), then holds. The scroll stops before the Events cards: they carry photographs of the
# speakers, who are real people and not part of this film.
# capture-flow-party-take.mjs is capture-scroll.mjs's virtual clock with a keyframed path;
# capture-flow-party-hold.mjs keeps the page's two <video>s on their posters.
#
# Usage: bash scripts/capture-flow-party.sh
set -euo pipefail
cd "$(dirname "$0")/.."
SNAPSHOT="https://web.archive.org/web/20240226130615if_/https://www.joinflowparty.com/"
OUT="public/captures/flow-party/scroll"

mkdir -p "$OUT"
find "$OUT" -name 'f*.jpg' -delete
node scripts/capture-flow-party-take.mjs --url "$SNAPSHOT" --out "$OUT" \
  --path "${FP_PATH:-0:0,20:0,62:520,108:0,161:0}" --fps 30 --settle 2 \
  --transform scripts/capture-flow-party-hold.mjs
