# TASKS: jet model and hero shot (`claude/jet-model`)

Opened 2026-12-04. Delete when the run closes. Scope: `3d/jet/` only.

## Reference
- [x] Read VISION, AI_OS, the photo manifest, photos 12, 09, 09a, door close-up
- [x] Three-view search: dimensioned Bombardier figure, `3d/jet/compare/refs/` (git-ignored)
- [ ] Measure photo 12 (profile stations, windows, door, mark, gear) with gridded crops

## Airframe
- [ ] Fuselage loft (sections by station), nose, tailcone, wing-body fairing
- [ ] Wing, winglets, flap-track fairings
- [ ] Fin, tailplane, bullet fairing
- [ ] Nacelles, pylons, inlet ring, fan
- [ ] Nose and main gear, gear doors
- [ ] Cabin windows (13 port), cockpit glazing, antennas, probes
- [ ] Matched cameras for refs 12 and 09; overlay; iterate (done_when a)

## Livery
- [ ] Body paint: charcoal satin metallic, darker to the belly
- [ ] Pinstripe rings, nose to wing root, below the window line
- [ ] Door outline and honeycomb, nose-gear-door outline
- [ ] Fin carbon weave
- [ ] Nacelle inlet ring, LX-GOL
- [ ] Wing leading edge and inboard upper surface polished
- [ ] The mark from the SVG, conformed, placed against the door close-up (done_when c)
- [ ] Silhouette aft of the door (plain dark figure)

## Shot
- [ ] Environment and lighting (monochrome, gold the only colour)
- [ ] Camera move, 9 s, 270 frames, ends on the mark
- [ ] Test frames across the shot, paused inspection, fixes (done_when e)
- [ ] Final sequence 1920x1080, H.264 preview, contact sheet (done_when d)

## Close
- [ ] Comparison sheets vs 12, 09, door close-up (git-ignored)
- [ ] `python scripts/verify.py` PASS, files under 1000 lines
- [ ] AI_OS/CURRENT.md jet lines, PR, merge gate, worktree removed

## Ledger (assumptions, provisional items)
- Fuselage section taken as near-circular, 2.69 m (three-view plan dimension); no section drawing.
