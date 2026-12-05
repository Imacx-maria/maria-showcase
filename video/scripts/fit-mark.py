#!/usr/bin/env python
"""Fit a homography that lays the vector CR7 mark over the painted one in a frame of the jet shot.

The closing chapter cuts from the painted mark to the drawn one (src/clips/Closing.tsx, FIT).
The mark is painted on a cylinder and seen through a lens, so a scale and an offset are not
enough: this aligns a raster of the SVG to the frame with OpenCV's ECC and prints the 3x3 matrix
from SVG user units to frame pixels, where a few landmarks fall, and the overlap. It also writes
work/jet/fit-<frame>.jpg, the frame with the vector's outline in green, for the eye.

Usage: node scripts/fit-mark-raster.mjs && python scripts/fit-mark.py [frame, default 270]
Run again and paste the matrix into Closing.tsx if the shot's camera ever changes."""
import pathlib
import sys

import cv2
import numpy as np

frame_no = int(sys.argv[1]) if len(sys.argv) > 1 else 270
S = 6.0  # the raster is drawn at 6 px per SVG unit (fit-mark-raster.mjs)
VIDEO = pathlib.Path(__file__).resolve().parent.parent
VB = (23.29, 122.77)
frame = cv2.imread(str(VIDEO.parent / f"3d/jet/frames/jet_{frame_no:04d}.png")).astype(np.float32)
mark = cv2.imread(str(VIDEO / "work/jet/mark-raster.png")).astype(np.float32)


def labels(img, region=None):
    b, g, r = img[..., 0], img[..., 1], img[..., 2]
    gold = (r - b > 45) & (r > 90) & (g > 60)
    black = ((r + g + b) / 3 < 24) & ~gold
    if region is not None:
        x0, y0, x1, y1 = region
        keep = np.zeros_like(black)
        keep[y0:y1, x0:x1] = True
        black &= keep
        gold &= keep
    return black, gold


fb, fg = labels(frame, (150, 150, 1470, 905))
mb, mg = labels(mark)
# one image per side: black 1.0, gold -1.0, ground 0; blurred so ECC has a gradient to follow
F = cv2.GaussianBlur(fb.astype(np.float32) - fg.astype(np.float32), (0, 0), 3)
T = cv2.GaussianBlur(mb.astype(np.float32) - mg.astype(np.float32), (0, 0), 3 * S / 4.1)

# start: scale 4.1 per unit, gold top-left corner (316.47,137) on (1362,198)
s = 4.1 / S
warp = np.array([[s, 0, 1362 - (316.47 - VB[0]) * 4.1], [0, s, 198 - (137 - VB[1]) * 4.1], [0, 0, 1]], dtype=np.float32)
# ECC finds the warp W with template(x) ~ input(W x): template = raster, input = frame
cc, warp = cv2.findTransformECC(T, F, warp, cv2.MOTION_HOMOGRAPHY, (cv2.TERM_CRITERIA_EPS | cv2.TERM_CRITERIA_COUNT, 2000, 1e-9), None, 5)
# to SVG user units: raster px = (u - VB) * S
U = np.array([[S, 0, -VB[0] * S], [0, S, -VB[1] * S], [0, 0, 1]], dtype=np.float64)
Hm = warp.astype(np.float64) @ U
Hm /= Hm[2, 2]
print("ecc", round(float(cc), 5))
print("H", np.array2string(Hm, separator=", ", floatmode="unique"))
for name, (u, v) in {"gold TL": (316.47, 137), "gold TR": (335.01, 137), "gold BR": (258.04, 301.27), "gold BL": (239.49, 301.27), "C left": (29.64, 198.93), "7 bar TL": (244.94, 137), "R foot": (243.74, 261)}.items():
    p = Hm @ np.array([u, v, 1.0])
    print(f"{name:9s} -> {p[0] / p[2]:8.1f} {p[1] / p[2]:8.1f}")

# overlap, and an overlay: the frame with the vector outline warped on top
size = (frame.shape[1], frame.shape[0])
wb = cv2.warpPerspective(mb.astype(np.uint8), warp, size) > 0
wg = cv2.warpPerspective(mg.astype(np.uint8), warp, size) > 0
iou = lambda a, b: (a & b).sum() / max((a | b).sum(), 1)
print("IoU black", round(float(iou(wb, fb)), 4), "gold", round(float(iou(wg, fg)), 4))
over = frame.copy()
edge = cv2.morphologyEx((wb | wg).astype(np.uint8), cv2.MORPH_GRADIENT, np.ones((3, 3), np.uint8)) > 0
over[edge] = (0, 255, 0)
cv2.imwrite(str(VIDEO / f"work/jet/fit-{frame_no}.jpg"), over.astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 90])
