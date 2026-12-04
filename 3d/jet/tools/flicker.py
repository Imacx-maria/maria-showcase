"""Paused-frame and motion check: magnified crops of consecutive frames and their difference.

Usage: python tools/flicker.py <out.jpg> <x> <y> <w> <h> <zoom> <frame.png> <frame.png> [...]
Row 1 holds the crops, row 2 the absolute difference between neighbours, amplified 8x.
Prints the mean absolute difference (0-255) per pair: detail that crawls shows up as a high
value and as structure in the difference image.
"""
import sys

import numpy as np
from PIL import Image


def main():
    out, x, y, w, h, zoom = sys.argv[1], *map(int, sys.argv[2:7])
    files = sys.argv[7:]
    crops = [np.asarray(Image.open(f).convert("RGB").crop((x, y, x + w, y + h)), dtype=np.float32)
             for f in files]
    tiles = [Image.fromarray(c.astype(np.uint8)).resize((w * zoom, h * zoom), Image.NEAREST) for c in crops]
    diffs = []
    for a, b in zip(crops, crops[1:]):
        d = np.abs(a - b)
        print(f"mean abs diff {d.mean():.3f}  max {d.max():.0f}")
        diffs.append(Image.fromarray(np.clip(d * 8, 0, 255).astype(np.uint8)).resize((w * zoom, h * zoom),
                                                                                    Image.NEAREST))
    sheet = Image.new("RGB", (w * zoom * len(tiles) + 6 * (len(tiles) + 1), h * zoom * 2 + 18), (16, 16, 16))
    for i, t in enumerate(tiles):
        sheet.paste(t, (6 + i * (w * zoom + 6), 6))
    for i, d in enumerate(diffs):
        sheet.paste(d, (6 + i * (w * zoom + 6), 12 + h * zoom))
    sheet.save(out, quality=92)
    print(out, sheet.size)


if __name__ == "__main__":
    main()
