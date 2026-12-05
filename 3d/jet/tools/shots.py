"""Rebuild the model, render a set of test frames, and make a contact sheet.

Usage: python tools/shots.py <tag> <frames comma list> [scale] [samples] [--no-build]
Frames go to 3d/jet/work/<tag>/, the sheet to 3d/jet/work/<tag>-sheet.jpg.
"""
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parents[1]
BLENDER = r"C:\Program Files\Blender Foundation\Blender 5.3\blender.exe"
KEEP = ("BUILD_OK", "FRAME", "Error", "Traceback", "line ", "WARN ")


def run(cmd):
    proc = subprocess.run(cmd, cwd=HERE, capture_output=True, text=True, errors="replace")
    for line in (proc.stdout + proc.stderr).splitlines():
        if any(k in line for k in KEEP) and "CUEW" not in line:
            print(line)
    if proc.returncode:
        sys.exit(f"Blender failed ({proc.returncode}): {' '.join(cmd[1:])}")


def main():
    args = [a for a in sys.argv[1:] if a != "--no-build"]
    tag, frames = args[0], args[1]
    scale = args[2] if len(args) > 2 else "0.5"
    samples = args[3] if len(args) > 3 else "96"
    out = HERE / "work" / tag
    if Path(tag).name != tag or out.resolve().parent != HERE / "work":
        sys.exit("the tag is a folder name under 3d/jet/work/, not a path")
    out.mkdir(parents=True, exist_ok=True)
    for old in out.glob("jet_*.png"):
        old.unlink()
    if "--no-build" not in sys.argv:
        run([BLENDER, "--background", "--python-exit-code", "1", "--python", "build.py"])
    run([BLENDER, "--background", "jet.blend", "--python-exit-code", "1", "--python", "render_hero.py",
         "--", "--frames", frames,
         "--scale", scale, "--samples", samples, "--out", str(out)])
    files = [str(out / f"jet_{int(f):04d}.png") for f in frames.split(",")]
    cols = "2" if len(files) > 2 else str(len(files))
    subprocess.run([sys.executable, "tools/contact.py", str(HERE / "work" / f"{tag}-sheet.jpg"), cols, "960", *files],
                   cwd=HERE, check=True)


if __name__ == "__main__":
    main()
