"""Render the closing shot.

Run: blender --background 3d/jet/jet.blend --python 3d/jet/render_hero.py -- [options]
  --frames 1,90,270   render these frames (default: the whole shot)
  --range A B         render frames A..B inclusive
  --scale 0.5         resolution scale (1.0 = 1920x1080)
  --samples 256       Cycles samples per pixel
  --out DIR           output folder (default 3d/jet/frames)
  --save-blend        also save the lit, animated scene as 3d/jet/work/hero.blend
Existing frames are skipped, so an interrupted run can be resumed. They are not checked against
the current model or settings: after changing either, render into an empty folder.
"""
import sys
import time
from pathlib import Path

import bpy

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

from jetlib import hero  # noqa: E402


def main():
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    opt = {"scale": 1.0, "samples": 256, "out": str(HERE / "frames")}
    frames = list(range(1, hero.N_FRAMES + 1))
    i = 0
    while i < len(args):
        if args[i] == "--frames":
            frames = [int(v) for v in args[i + 1].split(",")]
            i += 2
        elif args[i] == "--range":
            frames = list(range(int(args[i + 1]), int(args[i + 2]) + 1))
            i += 3
        elif args[i] == "--save-blend":
            opt["save"] = True
            i += 1
        else:
            opt[args[i][2:]] = args[i + 1]
            i += 2
    scene = bpy.context.scene
    hero.setup(scene, samples=int(opt["samples"]), scale=float(opt["scale"]))
    scene.render.dither_intensity = 1.0
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGB"
    scene.render.image_settings.color_depth = "16"
    out = Path(opt["out"]).resolve()
    out.mkdir(parents=True, exist_ok=True)
    if opt.get("save"):
        (HERE / "work").mkdir(exist_ok=True)
        bpy.ops.wm.save_as_mainfile(filepath=str(HERE / "work" / "hero.blend"), compress=True)
    for frame in frames:
        path = out / f"jet_{frame:04d}.png"
        if path.exists():
            continue
        t0 = time.time()
        scene.frame_set(frame)
        part = out / f"part_{frame:04d}.png"
        part.unlink(missing_ok=True)       # nothing left over from an interrupted run
        scene.render.filepath = str(part)
        if "FINISHED" not in bpy.ops.render.render(write_still=True):
            sys.exit(f"frame {frame} did not finish rendering")
        part.replace(path)                 # a frame takes its name only once it is whole
        print(f"FRAME {frame} {time.time() - t0:.1f}s {path}", flush=True)


if __name__ == "__main__":
    main()
