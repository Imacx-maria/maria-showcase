#!/usr/bin/env bash
# Hermes messenger footage: the built app, walked through one flow on its built-in sample data
# (MockHermes.kt, "use sample data" on first run): no account, no real conversation, nothing on
# the network. The flow: the roster, one conversation and its approval (preview, run, receipt),
# the groups, one room, the menu, the cron jobs.
#
# The app runs on an Android emulator on the machine that holds its checkout, from the debug
# build already in that checkout (app/build/outputs/apk/debug/app-debug.apk); nothing is built
# and the checkout is only read. Start the emulator there first, read-only, so that nothing this
# capture does to the device (a fresh install, the screen's size) is kept:
#   emulator -avd <name> -read-only -no-window -no-audio -no-boot-anim
#
# Frames go to public/captures/hermes/ (ignored by git); where each tap landed goes to
# src/clips/hermes/flow.json, which the film draws its taps from.
# Usage: HERMES_HOST=user@host HERMES_REPO=/path/to/hermes-android-app-v3 bash scripts/capture-hermes.sh
set -euo pipefail
cd "$(dirname "$0")/.."
host="${HERMES_HOST:?set HERMES_HOST to the ssh destination that holds the checkout of the app}"
repo="${HERMES_REPO:?set HERMES_REPO to the path of the checkout on that host}"
# MSYS_NO_PATHCONV: on Windows, Git Bash would rewrite the checkout's path, which is the other machine's
MSYS_NO_PATHCONV=1 python -X utf8 scripts/capture-hermes-flow.py "$host" "$repo/app/build/outputs/apk/debug/app-debug.apk" public/captures/hermes src/clips/hermes/flow.json
