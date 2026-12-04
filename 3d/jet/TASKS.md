# TASKS: jet model and hero shot (`claude/jet-model`)

Opened 2026-12-04. Delete when the run closes. Scope: `3d/jet/` only.

## Reference
- [x] Read VISION, AI_OS, the photo manifest, photos 12, 09, 09a, door close-up
- [x] Three-view search: dimensioned Bombardier figure, `3d/jet/compare/refs/` (git-ignored)
- [x] Measure photo 12 and the door close-up with gridded crops

## Airframe
- [x] Fuselage, wing, tail, nacelles, gear, windows, glazing, antennas, probes
- [x] Matched cameras for refs 12, 09 and the door; overlays (done_when a)

## Livery
- [x] Body paint, pinstripe rings, door outline and honeycomb, weave, nacelle ring, LX-GOL, polished wing
- [x] The mark from the SVG, conformed, sized and placed on the door close-up (done_when c)
- [x] Figure aft of the door (plain dark figure)

## Shot
- [x] Environment, lighting, camera move, 270 frames, ends on the mark
- [x] Test frames across the shot, paused inspection, fixes (done_when e)
- [ ] Final sequence 1920x1080 in `3d/jet/frames/` (render running), H.264 preview, contact sheet

## Close
- [ ] Final comparison sheets vs 12, 09, door close-up viewed after the last model change
- [ ] `python scripts/verify.py` PASS, files under 1000 lines
- [ ] Remove `3d/jet/work/` scratch; report the empty `C:\work\t1` and `C:\work` folders
- [ ] AI_OS/CURRENT.md jet lines, PR, merge gate, worktree removed

## Ledger (assumptions, provisional items)
- Fuselage section taken as circular, 2.69 m; no section drawing.
- Fin top 7.44 m from photo 12 against 7.77 m published.
- Mark placed per the door close-up and photo 09; photo 12 (Oct 2026) shows it higher and smaller.
- Photo 09 camera fit leaves the starboard winglet peeking ahead of the nose, where the photo hides it.
- Starboard side, registration typeface, honeycomb cell size (0.065 m) are estimates.
