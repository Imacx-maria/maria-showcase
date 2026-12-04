"""Fit a parametric model of the CR7 mark to Maria's source PNG.

No vector of the logo exists, so the geometry is recovered by fitting clean
primitives (ellipse arcs, bars, parallelograms) to the 400 px source and
scoring the fit by overlap. Units are source pixels. Output: params.json.

Run:  python assets/logo/build/fit_logo.py
"""
from __future__ import annotations

import json
import pathlib

import cv2
import numpy as np
from scipy.optimize import minimize

ROOT = pathlib.Path(__file__).resolve().parents[3]
SRC = ROOT / "refs" / "logo" / "cr7-museu-source.png"
OUT = pathlib.Path(__file__).resolve().parent / "params.json"
SS = 6  # supersampling factor
BLUR = 0.75  # source softness, px


def load_targets():
    im = cv2.imread(str(SRC)).astype(np.float32)
    lum = im.mean(axis=2)
    sat = im.max(axis=2) - im.min(axis=2)
    core = im[(sat > 55)]
    gold_bgr = np.median(core, axis=0)
    gold_sat = float(gold_bgr.max() - gold_bgr.min())
    gold = np.clip(sat / gold_sat, 0, 1)
    white = np.clip((lum - 4) / 251.0, 0, 1) * (1 - np.clip(sat / 25.0, 0, 1))
    return white, gold, gold_bgr


def grid(box):
    x0, y0, x1, y1 = box
    xs = (np.arange((x1 - x0) * SS) + 0.5) / SS + x0
    ys = (np.arange((y1 - y0) * SS) + 0.5) / SS + y0
    return np.meshgrid(xs, ys)


def down(mask, box):
    x0, y0, x1, y1 = box
    m = mask.astype(np.float32).reshape(y1 - y0, SS, x1 - x0, SS).mean(axis=(1, 3))
    return cv2.GaussianBlur(m, (0, 0), BLUR)


def side(X, Y, px, py, dx, dy):
    return dx * (Y - py) - dy * (X - px)


# ---------------------------------------------------------------- C
def c_mask(p, X, Y):
    cx, cy, rx, ry, t, gx, gw, th, psi = p
    e_out = ((X - cx) / rx) ** 2 + ((Y - cy) / ry) ** 2 <= 1
    e_in = ((X - cx) / (rx - t)) ** 2 + ((Y - cy) / (ry - t)) ** 2 <= 1
    ring = e_out & ~e_in
    rm_x, rm_y = rx - t / 2, ry - t / 2
    tx, ty = cx + rm_x * np.cos(th), cy - rm_y * np.sin(th)
    by = cy + rm_y * np.sin(th)
    dtx, dty = np.cos(psi), -np.sin(psi)
    s_top = side(X, Y, tx, ty, dtx, dty)
    ref_top = side(cx + rx, cy, tx, ty, dtx, dty)
    s_bot = side(X, Y, tx, by, dtx, -dty)
    ref_bot = side(cx + rx, cy, tx, by, dtx, -dty)
    opening = (s_top * ref_top > 0) & (s_bot * ref_bot > 0) & (X > cx)
    gap = (X >= gx) & (X <= gx + gw)
    return ring & ~opening & ~gap


# ---------------------------------------------------------------- R
def r_mask(p, X, Y):
    (sx0, sx1, yt, yb, bx0, bxr, bow_b, xa, tb, ts, tc, l0, l1, lw) = p
    stem = (X >= sx0) & (X <= sx1) & (Y >= yt) & (Y <= yb)
    ry = (bow_b - yt) / 2
    cyb = yt + ry
    rx = bxr - xa
    out = ((X >= bx0) & (X <= xa) & (Y >= yt) & (Y <= bow_b)) | (
        (X > xa) & (((X - xa) / rx) ** 2 + ((Y - cyb) / ry) ** 2 <= 1)
    )
    iry = ry - tb
    irx = rx - tc
    inn = ((X >= bx0 + ts) & (X <= xa) & (np.abs(Y - cyb) <= iry)) | (
        (X > xa) & (((X - xa) / irx) ** 2 + ((Y - cyb) / iry) ** 2 <= 1)
    )
    bowl = out & ~inn
    ytop = bow_b - tb
    f = (Y - ytop) / (yb - ytop)
    lx = l0 + (l1 - l0) * f
    leg = (Y >= ytop) & (Y <= yb) & (X >= lx) & (X <= lx + lw)
    return stem | bowl | leg


# ---------------------------------------------------------------- 7
def seven_masks(p, X, Y):
    bx0, bx1, yt, tbar, m, gl, gw, gy0, gy1 = p
    bar = (Y >= yt) & (Y <= yt + tbar) & (X >= bx0) & (X <= bx1 + m * (Y - yt))
    left = gl + m * Y
    stroke = (Y >= gy0) & (Y <= gy1) & (X >= left) & (X <= left + gw)
    return bar, stroke


def fit(name, fn, p0, box, target, steps=None):
    X, Y = grid(box)
    x0, y0, x1, y1 = box
    tgt = target[y0:y1, x0:x1]

    def loss(p):
        return float(((down(fn(p, X, Y), box) - tgt) ** 2).sum())

    best = np.array(p0, dtype=float)
    for _ in range(3):
        res = minimize(loss, best, method="Powell", options={"xtol": 1e-3, "ftol": 1e-6, "maxiter": 40000})
        best = res.x
    model = down(fn(best, X, Y), box)
    inter = ((model > 0.5) & (tgt > 0.5)).sum()
    union = ((model > 0.5) | (tgt > 0.5)).sum()
    print(f"{name}: loss {loss(p0):.1f} -> {loss(best):.2f}  IoU {inter / union:.4f}")
    return best, inter / union


def main():
    white, gold, gold_bgr = load_targets()
    res = {}

    c0 = [98.5, 198.5, 62.0, 63.5, 20.0, 90.0, 7.0, np.radians(42), np.radians(30)]
    c, iou = fit("C", c_mask, c0, (25, 125, 150, 272), white)
    res["C"] = dict(zip("cx cy rx ry t gap_x gap_w theta psi".split(), map(float, c)), iou=float(iou))

    r0 = [152, 170, 137, 261, 179, 244, 213, 206, 19, 19, 19, 180, 220, 24]
    r, iou = fit("R", r_mask, r0, (146, 128, 250, 270), white)
    res["R"] = dict(zip("stem_x0 stem_x1 y_top y_base bowl_x0 bowl_xr bowl_bottom arc_x t_bar t_bstem t_curve leg_x0 leg_x1 leg_w".split(), map(float, r)), iou=float(iou))

    def bar_only(p, X, Y):
        return seven_masks(list(p) + [0, 0, 0, 0], X, Y)[0]

    b0 = [245, 305, 137, 18, -0.468]
    b, iou = fit("7 bar", bar_only, b0, (240, 128, 315, 165), white)
    res["bar"] = dict(zip("x0 x1_top y_top t slope".split(), map(float, b)), iou=float(iou))

    def stroke_only(p, X, Y):
        m, gl, gw, gy0, gy1 = p
        return seven_masks([0, 0, 0, 0, m, gl, gw, gy0, gy1], X, Y)[1]

    g0 = [-0.468, 380.65, 16.9, 137, 300]
    g, iou = fit("gold stroke", stroke_only, g0, (232, 128, 345, 310), gold)
    res["stroke"] = dict(zip("slope x_at_y0 w y_top y_bottom".split(), map(float, g)), iou=float(iou))

    res["gold_hex"] = "#%02x%02x%02x" % tuple(int(round(v)) for v in gold_bgr[::-1])
    OUT.write_text(json.dumps(res, indent=2) + "\n", encoding="utf-8")
    print("gold", res["gold_hex"], "->", OUT)


if __name__ == "__main__":
    main()
