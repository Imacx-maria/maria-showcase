# LX-GOL: the jet and its closing shot

A Bombardier Global Express XRS in the "Carboneum" livery, built in Blender 5.3 from scripts, and
the nine-second shot that starts on the aircraft and lands on the CR7 mark.

Everything is generated: no downloaded airframe, no image textures, no photo projected on
geometry. The mark is the vector file `assets/logo/cr7-mark-black-gold.svg`, parsed and laid on
the curved skin at true size.

## Run

PowerShell, from the repository root:

```powershell
$blender = 'C:\Program Files\Blender Foundation\Blender 5.3\blender.exe'
& $blender --background --python 3d/jet/build.py                      # writes 3d/jet/jet.blend
& $blender --background 3d/jet/jet.blend --python 3d/jet/render_hero.py -- --samples 256
ffmpeg -framerate 30 -i 3d/jet/frames/jet_%04d.png -c:v libx264 -crf 14 -pix_fmt yuv420p 3d/jet/shot/jet-hero-preview.mp4
```

`render_hero.py` skips frames that exist, so an interrupted render resumes. It does not check
them against the current model or settings: after changing either, render into an empty folder.
Frames are 16-bit PNG, 1920x1080, 270 of them at 30 fps, in `3d/jet/frames/` (git-ignored).

## Layout

| Path | What it holds |
| --- | --- |
| `jetlib/geom.py` | The airframe as numbers: profile curves, sections, stations. Axes: X aft from the nose tip, Y to starboard, Z up, ground at 0, metres. |
| `jetlib/airframe.py`, `jetlib/gear.py` | Fuselage, wing, tail, nacelles, pylons, gear, antennas, probes. |
| `jetlib/materials.py` | Paint, pinstripe rings, carbon weave, metals, glass. All procedural. |
| `jetlib/decals.py` | Thin meshes conformed to the skin: the mark, door outline and honeycomb, windows, glazing, the figure, the registration. |
| `jetlib/scene.py` | Cycles setup and the cameras matched to the reference photos (`cameras.json`). |
| `jetlib/hero.py` | The closing shot: apron, lights, camera move, the wash that arrives on the mark, bloom. |
| `tools/` | Checks: `check.sh` and `compare.py` (overlay on a photo), `gridpair.py` (photo and render under one pixel grid), `fitcam.py` (camera fit from `camera_points.json`), `shots.py` and `contact.py` (test frames and sheets), `flicker.py` (consecutive-frame difference). |
| `shot/` | The preview video and the contact sheet. |

## Checking against the photos

The reference photos are third-party and stay out of the repository (`refs/jet/` in the main
checkout). `tools/check.sh <camera> <photo> <tag> [crop]` rebuilds the model with the figure,
renders it from the matched camera and writes an overlay into `3d/jet/compare/`, which is
git-ignored because those sheets contain the photos. The photo tools refuse any other output
folder.

## Measured, assumed

- Fuselage: 26.34 m nose to tailcone tip, circular section 2.69 m, crown 4.09 m above ground,
  from the port-side photo at 72.8 px/m. No section drawing was found: the section is assumed
  circular.
- Fin top 7.44 m, from the same photo. The published overall height is 7.77 m; the photo wins.
- Planform (wing, tailplane, track) from a manufacturer three-view that is schematic and
  unevenly scaled; heights come from the photos.
- The mark: cap height 0.248 m, its upper right corner 71 mm ahead of the door outline, letter
  baseline 2.92 m above ground, measured on the door close-up to within about two pixels. The
  port-side photo of October 2026 shows it about 0.26 m higher and smaller; the close-up and
  the three-quarter photo agree with each other and were followed.
- Pinstripes: pitch 0.1297 m, broader on the nose; a ring under a cabin window starts 43 mm
  lower. They run faintly to the tailcone.
- Starboard side: 14 windows, mirrored glazing, no hatch. Not checked against a photo.
- Registration typeface: Bahnschrift, as a stand-in for a face that could not be identified.
- The figure aft of the door is in the livery and not in the film: `VISION.md` rules out a
  likeness. `build.py -- --figure` paints it, as a plain dark figure with no number, into a
  separate file (`work/jet-figure.blend`) that only the photo checks use.
