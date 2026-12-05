"""Reduce the per-frame game state written by capture-snapshift-film.mjs to what the chapter draws:
speed in m/s (the length of the courier's velocity), where its feet are on screen, the game's
count of changed and staged files, and the frames on which the courier's state changes."""
import json
import sys

src, dest = sys.argv[1], sys.argv[2]
frames = json.load(open(src, encoding="utf8"))
bad = [i for i, f in enumerate(frames) if f["state"] in ("rescue", "hit", "fail") or f["mode"] != "playing" or f["health"] != 3]
if bad:
    sys.exit(f"the take went wrong at frames {bad[:8]}")
out = {
    "speed": [round((f["vx"] ** 2 + f["vy"] ** 2 + f["vz"] ** 2) ** 0.5, 1) for f in frames],
    "feet": [f["feet"] for f in frames],
    "changed": [f["unstaged"] for f in frames],
    "staged": [f["staged"] for f in frames],
    "state": [f["state"] for f in frames],
}
json.dump(out, open(dest, "w", encoding="utf8"), separators=(",", ":"))
moves = [(i, f["state"]) for i, f in enumerate(frames) if i == 0 or f["state"] != frames[i - 1]["state"]]
edits = [(i, f["unstaged"]) for i, f in enumerate(frames) if i == 0 or f["unstaged"] != frames[i - 1]["unstaged"]]
print(f"telemetry: {len(frames)} frames, top speed {max(out['speed'])} m/s; states {moves}; changed files {edits}")
