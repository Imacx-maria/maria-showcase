# The CR7 mark, rebuilt as vector

Maria designed this mark as the Museu CR7 branding. No vector survives, so it is rebuilt from her
400 px PNG (`refs/logo/cr7-museu-source.png`) by fitting clean geometry to it: ellipse arcs, bars
and parallelograms for CR7 and the gold stroke, monoline strokes for MUSEU.

| File | Use |
|---|---|
| `cr7-mark-black-gold.svg` | As painted on the jet: black letters, gold stroke, no MUSEU |
| `cr7-mark-white-gold.svg` | The same mark in the museum colours |
| `cr7-museu-lockup.svg` | The full museum lockup with MUSEU |
| `proof/source-vs-vector.png` | Source PNG (left) beside the rendered SVG (right) |

Rebuild: `python assets/logo/build/fit_logo.py` (about six minutes), then
`python assets/logo/build/build_mark.py`. Fitted values are in `build/params.json`, the snapped
design values in `build/geometry.json`.

Check, 2026-12-04: the SVG was rendered in a browser at 1600 px, reduced to 400 px and compared
with the source. Every inked source pixel lies within one pixel of the vector and the reverse
(100.00% and 99.99%). Overlap by hard threshold: CR7 letters 0.973, gold stroke 0.974, MUSEU 0.839
(its strokes are two pixels wide in the source, so that figure is the least certain).

Gold is `#867747`, sampled from the source. Cap height 124 units, stems 18.2, slant 25.1 degrees.
