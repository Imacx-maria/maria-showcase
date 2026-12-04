"""Render the model from a reference-matched camera in flat light, for overlay on the photo.

Run: blender --background 3d/jet/jet.blend --python 3d/jet/render_check.py -- <camera key> [samples]
Writes 3d/jet/work/check-<key>.png with a transparent background.
"""
import sys
from pathlib import Path

import bpy

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

from jetlib import scene as sc  # noqa: E402


def main():
    args = sys.argv[sys.argv.index("--") + 1:]
    key = args[0]
    samples = int(args[1]) if len(args) > 1 else 48
    scene = bpy.context.scene
    cam, (w, h) = sc.matched_camera(key)
    scene.camera = cam
    sc.check_light(scene)
    scale = min(1.0, 2600 / w)
    sc.setup_cycles(scene, int(w * scale), int(h * scale), samples, transparent=True)
    out = HERE / "work" / f"check-{key}.png"
    out.parent.mkdir(exist_ok=True)
    scene.render.filepath = str(out)
    bpy.ops.render.render(write_still=True)
    print("CHECK_RENDER", out)


if __name__ == "__main__":
    main()
