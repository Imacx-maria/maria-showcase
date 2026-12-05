"""Sheets that contain a third-party reference photo are written under 3d/jet/compare/ only."""
import sys
from pathlib import Path

COMPARE = Path(__file__).resolve().parents[1] / "compare"


def local_only(path):
    """The output path, refused unless it lies in the git-ignored compare folder."""
    out = Path(path).resolve()
    if COMPARE not in out.parents:
        sys.exit(f"{out} is outside {COMPARE}: a sheet with a reference photo in it stays there")
    out.parent.mkdir(parents=True, exist_ok=True)
    return out
