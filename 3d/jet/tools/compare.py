"""Overlay a matched-camera render on its reference photo.

Usage: python compare.py <photo> <render.png (RGBA)> <out.jpg> [x0 y0 x1 y1 in photo pixels]
Top: the photo with the model's silhouette edge drawn in magenta. Bottom: the model rendered
over the photo at 60 percent. The output contains the third-party photo: keep it local.
"""
import sys

import numpy as np
from PIL import Image, ImageFilter

from localonly import local_only


def main():
    out = local_only(sys.argv[3])
    photo = Image.open(sys.argv[1]).convert("RGB")
    render = Image.open(sys.argv[2]).convert("RGBA").resize(photo.size, Image.LANCZOS)
    alpha = np.asarray(render.split()[3], dtype=np.float32) / 255
    mask = Image.fromarray((alpha > 0.5).astype(np.uint8) * 255)
    edge = np.asarray(mask.filter(ImageFilter.MaxFilter(3))) != np.asarray(mask.filter(ImageFilter.MinFilter(3)))
    top = np.asarray(photo).copy()
    top[edge] = (255, 0, 255)
    rgb = np.asarray(render.convert("RGB"), dtype=np.float32)
    base = np.asarray(photo, dtype=np.float32)
    a = (alpha * 0.6)[..., None]
    bottom = (base * (1 - a) + rgb * a).astype(np.uint8)
    if len(sys.argv) > 7:
        x0, y0, x1, y1 = (int(v) for v in sys.argv[4:8])
        top, bottom = top[y0:y1, x0:x1], bottom[y0:y1, x0:x1]
    sheet = Image.fromarray(np.vstack([top, bottom]))
    if sheet.width > 2400:
        sheet = sheet.resize((2400, int(sheet.height * 2400 / sheet.width)), Image.LANCZOS)
    sheet.save(out, quality=90)
    print(out, sheet.size)


if __name__ == "__main__":
    main()
