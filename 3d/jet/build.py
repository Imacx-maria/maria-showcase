"""Build the LX-GOL model and save 3d/jet/jet.blend.

Run: blender --background --python 3d/jet/build.py
"""
import sys
import time
from pathlib import Path

import bpy

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

from jetlib import airframe, bl, decals, gear, materials  # noqa: E402


def main():
    t0 = time.time()
    bl.reset_scene()
    materials.build_all()
    objs = airframe.build_all() + gear.build_all() + decals.build_all()
    out = HERE / "jet.blend"
    bpy.ops.wm.save_as_mainfile(filepath=str(out), compress=True)
    tris = sum(len(o.data.polygons) for o in objs)
    print(f"BUILD_OK objects={len(objs)} polygons={tris} seconds={time.time() - t0:.1f} file={out}")


if __name__ == "__main__":
    main()
