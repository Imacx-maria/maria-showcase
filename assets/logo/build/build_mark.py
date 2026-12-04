"""Build the CR7 mark as SVG from the fitted parameters.

Reads params.json (written by fit_logo.py), fits the thin MUSEU lettering as
monoline strokes, snaps shared design values (cap line, baseline, stem weight,
slant) and writes:

  assets/logo/cr7-museu-lockup.svg   full museum lockup, white and gold
  assets/logo/cr7-mark-white-gold.svg  CR7 + stroke, no MUSEU
  assets/logo/cr7-mark-black-gold.svg  as painted on the jet
  assets/logo/build/check-400.svg      lockup on black at source scale, for the overlay check

Units are source pixels (400 x 400). Run: python assets/logo/build/build_mark.py
"""
from __future__ import annotations

import json
import math
import pathlib

import cv2
import numpy as np
from scipy.optimize import brentq, minimize

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parents[2]
LOGO = HERE.parent
SRC = ROOT / "refs" / "logo" / "cr7-museu-source.png"
P = json.loads((HERE / "params.json").read_text())

# ---- shared design values, snapped from the fit
CAP, BASE = 137.0, 261.0
STEM = 18.2
SLOPE = P["stroke"]["slope"]  # dx/dy of the gold stroke; the 7's bar end is parallel to it
GOLD = "#867747"
WHITE = "#ffffff"
BLACK = "#0b0b0c"
ROT_C = (330.0, 200.0)  # rotation centre in OpenCV pixel-index coordinates
SVG_ROT_C = (330.5, 200.5)  # the same point in SVG coordinates (pixel centres sit at +0.5)
ROT_DEG = 90 - math.degrees(math.atan(-SLOPE))  # MUSEU baseline runs along the stroke


def f(v):
    return f"{v:.2f}".rstrip("0").rstrip(".")


def pt(x, y):
    return f"{f(x)} {f(y)}"


# ------------------------------------------------------------------ C
def c_paths():
    c = P["C"]
    cx, cy, rx, ry, t = c["cx"], c["cy"], c["rx"], c["ry"], c["t"]
    g1, g2 = c["gap_x"], c["gap_x"] + c["gap_w"]
    irx, iry = rx - t, ry - t

    def yoff(x, a, b):
        return b * math.sqrt(1 - ((x - cx) / a) ** 2)

    yo, yi = yoff(g1, rx, ry), yoff(g1, irx, iry)
    big = 1 if g1 > cx else 0
    left = (
        f"M{pt(g1, cy - yo)} A{f(rx)} {f(ry)} 0 {big} 0 {pt(g1, cy + yo)} "
        f"L{pt(g1, cy + yi)} A{f(irx)} {f(iry)} 0 {big} 1 {pt(g1, cy - yi)} Z"
    )
    th, psi = c["theta"], c["psi"]
    px, py = cx + (rx - t / 2) * math.cos(th), cy - (ry - t / 2) * math.sin(th)
    dx, dy = math.cos(psi), -math.sin(psi)

    def hit(a, b, outward):
        qa = (dx / a) ** 2 + (dy / b) ** 2
        qb = 2 * ((px - cx) * dx / a**2 + (py - cy) * dy / b**2)
        qc = ((px - cx) / a) ** 2 + ((py - cy) / b) ** 2 - 1
        disc = math.sqrt(qb * qb - 4 * qa * qc)
        s1, s2 = (-qb - disc) / (2 * qa), (-qb + disc) / (2 * qa)
        s = max(s1, s2) if outward else max(s for s in (s1, s2) if s < 0)
        return px + s * dx, py + s * dy

    to, ti = hit(rx, ry, True), hit(irx, iry, False)
    yo2, yi2 = yoff(g2, rx, ry), yoff(g2, irx, iry)
    top = (
        f"M{pt(g2, cy - yo2)} A{f(rx)} {f(ry)} 0 0 1 {pt(*to)} L{pt(*ti)} "
        f"A{f(irx)} {f(iry)} 0 0 0 {pt(g2, cy - yi2)} Z"
    )

    def flip(p):
        return p[0], 2 * cy - p[1]

    bottom = (
        f"M{pt(g2, cy + yo2)} A{f(rx)} {f(ry)} 0 0 0 {pt(*flip(to))} L{pt(*flip(ti))} "
        f"A{f(irx)} {f(iry)} 0 0 1 {pt(g2, cy + yi2)} Z"
    )
    return [left, top, bottom]


# ------------------------------------------------------------------ R
def r_paths():
    r = P["R"]
    sx0 = r["stem_x0"]
    stem = f"M{pt(sx0, CAP)} H{f(sx0 + STEM)} V{f(BASE)} H{f(sx0)} Z"
    bx0, xa, bot, tb = r["bowl_x0"], r["arc_x"], r["bowl_bottom"], STEM
    rx, ry = r["bowl_xr"] - xa, (bot - CAP) / 2
    cyb = CAP + ry
    irx, iry = rx - r["t_curve"], ry - tb
    ytop = r["bowl_bottom"] - r["t_bar"]

    def lx(y):
        return r["leg_x0"] + (r["leg_x1"] - r["leg_x0"]) * (y - ytop) / (r["y_base"] - ytop)

    lw = r["leg_w"]
    y_at_xa = brentq(lambda y: lx(y) + lw - xa, cyb - ry, bot)
    yq = brentq(lambda y: ((lx(y) + lw - xa) / rx) ** 2 + ((y - cyb) / ry) ** 2 - 1, y_at_xa, bot)
    q = (lx(yq) + lw, yq)
    bowl = (
        f"M{pt(bx0, CAP)} H{f(xa)} A{f(rx)} {f(ry)} 0 0 1 {pt(*q)} "
        f"L{pt(lx(BASE) + lw, BASE)} H{f(lx(BASE))} L{pt(lx(bot), bot)} H{f(bx0)} V{f(bot - tb)} "
        f"H{f(xa)} A{f(irx)} {f(iry)} 0 0 0 {pt(xa, CAP + tb)} H{f(bx0)} Z"
    )
    return [stem, bowl]


# ------------------------------------------------------------------ 7
def seven_paths():
    b, s = P["bar"], P["stroke"]
    bar = (
        f"M{pt(b['x0'], CAP)} H{f(b['x1_top'])} L{pt(b['x1_top'] + SLOPE * STEM, CAP + STEM)} "
        f"H{f(b['x0'])} Z"
    )
    y0, y1, w = CAP, s["y_bottom"], s["w"]
    xl = lambda y: s["x_at_y0"] + SLOPE * y  # noqa: E731
    stroke = f"M{pt(xl(y0), y0)} H{f(xl(y0) + w)} L{pt(xl(y1) + w, y1)} H{f(xl(y1))} Z"
    return [bar], stroke


# ------------------------------------------------------------------ MUSEU (monoline, fitted in the rotated frame)
SS = 8


def rotated_source():
    src = cv2.imread(str(SRC))
    m = cv2.getRotationMatrix2D(ROT_C, -ROT_DEG, 1.0)
    rot = cv2.warpAffine(src, m, (400, 400), flags=cv2.INTER_LANCZOS4)
    return cv2.cvtColor(rot, cv2.COLOR_BGR2GRAY).astype(np.float32) / 255.0


def bez(p0, p1, p2, p3, n=24):
    t = np.linspace(0, 1, n)[:, None]
    return ((1 - t) ** 3) * p0 + 3 * ((1 - t) ** 2) * t * p1 + 3 * (1 - t) * t**2 * p2 + t**3 * p3


def s_beziers(pts):
    pts = np.asarray(pts, dtype=float).reshape(-1, 2)
    ext = np.vstack([2 * pts[0] - pts[1], pts, 2 * pts[-1] - pts[-2]])
    segs = []
    for i in range(1, len(ext) - 2):
        p0, p3 = ext[i], ext[i + 1]
        segs.append((p0, p0 + (ext[i + 1] - ext[i - 1]) / 6, p3 - (ext[i + 2] - ext[i]) / 6, p3))
    return segs


def arc_pts(cx, cy, rx, ry, a0, a1, n=40):
    a = np.linspace(a0, a1, n)
    return np.stack([cx + rx * np.cos(a), cy + ry * np.sin(a)], axis=1)


def letter_polylines(kind, p):
    if kind == "M":
        xl, xr, yt, yb, vx, vy = p
        return [np.array([[xl, yb], [xl, yt], [vx, vy], [xr, yt], [xr, yb]])]
    if kind == "U":
        xl, xr, yt, yc, ry = p
        r = (xr - xl) / 2
        arc = arc_pts(xl + r, yc, r, ry, math.pi, 0)
        return [np.vstack([[xl, yt], arc, [xr, yt]])]
    if kind == "E":
        x, yt, ym, yb, at, am, ab = p
        return [np.array([[x + at, yt], [x, yt], [x, yb], [x + ab, yb]]), np.array([[x, ym], [x + am, ym]])]
    if kind == "S":
        return [np.vstack([bez(*s) for s in s_beziers(p)])]
    raise ValueError(kind)


def render(polys, box, w):
    x0, y0, x1, y1 = box
    canvas = np.zeros(((y1 - y0) * SS, (x1 - x0) * SS), np.uint8)
    for pl in polys:
        q = np.round((pl - [x0, y0]) * SS * 16).astype(np.int32)
        cv2.polylines(canvas, [q], False, 255, max(1, int(round(w * SS))), cv2.LINE_AA, 4)
    m = canvas.reshape(y1 - y0, SS, x1 - x0, SS).mean(axis=(1, 3)) / 255.0
    return cv2.GaussianBlur(m.astype(np.float32), (0, 0), 0.6)


MUSEU0 = [
    ("M", (266, 184, 296, 218), [271.5, 290.5, 189.5, 212.0, 281.0, 201.5]),
    ("U", (296, 184, 324, 218), [300.5, 319.5, 189.5, 203.0, 9.5]),
    ("S", (323, 184, 348, 218), [343.8, 191.8, 336.5, 189.2, 329.6, 194.5, 336.0, 200.6, 343.4, 206.5, 336.0, 212.3, 327.6, 208.6]),
    ("E", (347, 184, 368, 218), [351.5, 189.5, 200.5, 212.0, 13.5, 12.0, 13.5]),
    ("U", (367, 184, 395, 218), [371.5, 390.5, 189.5, 203.0, 9.5]),
]


def fit_museu():
    rot = rotated_source()
    out, w = [], 2.2
    for kind, box, p0 in MUSEU0:
        x0, y0, x1, y1 = box
        tgt = rot[y0:y1, x0:x1]
        peak = float(np.percentile(tgt, 99.5))

        def loss(p, w=w):
            return float(((render(letter_polylines(kind, p), box, w) * peak - tgt) ** 2).sum())

        best = np.array(p0, float)
        for _ in range(2):
            best = minimize(loss, best, method="Powell", options={"xtol": 5e-3, "ftol": 1e-6}).x
        print(f"MUSEU {kind}: loss {loss(np.array(p0, float)):.3f} -> {loss(best):.3f}")
        out.append((kind, [float(v) for v in best]))
    return out, w


def museu_svg_paths(letters):
    paths = []
    for kind, p in letters:
        if kind == "M":
            xl, xr, yt, yb, vx, vy = p
            paths.append(f"M{pt(xl, yb)} V{f(yt)} L{pt(vx, vy)} L{pt(xr, yt)} V{f(yb)}")
        elif kind == "U":
            xl, xr, yt, yc, ry = p
            r = (xr - xl) / 2
            paths.append(f"M{pt(xl, yt)} V{f(yc)} A{f(r)} {f(ry)} 0 0 0 {pt(xr, yc)} V{f(yt)}")
        elif kind == "E":
            x, yt, ym, yb, at, am, ab = p
            paths.append(f"M{pt(x + at, yt)} H{f(x)} V{f(yb)} H{f(x + ab)} M{pt(x, ym)} H{f(x + am)}")
        elif kind == "S":
            segs = s_beziers(p)
            d = f"M{pt(*segs[0][0])}"
            for _, c1, c2, e in segs:
                d += f" C{pt(*c1)} {pt(*c2)} {pt(*e)}"
            paths.append(d)
    return paths


def snap_museu(letters):
    """One cap line and one baseline for the straight letters; the two U's share one shape."""
    tops = [p[2] for k, p in letters if k in "MU"] + [p[1] for k, p in letters if k == "E"]
    bases = [p[3] for k, p in letters if k in "ME"]
    yt, yb = float(np.mean(tops)), float(np.mean(bases))
    us = [p for k, p in letters if k == "U"]
    uw = float(np.mean([u[1] - u[0] for u in us]))
    uyc = float(np.mean([u[3] for u in us]))
    ury = float(np.mean([u[4] for u in us]))
    out = []
    for k, p in letters:
        p = list(p)
        if k == "M":
            p[2], p[3] = yt, yb
        elif k == "U":
            mid = (p[0] + p[1]) / 2
            p = [mid - uw / 2, mid + uw / 2, yt, uyc, ury]
        elif k == "E":
            p[1], p[3] = yt, yb
        out.append((k, p))
    return out, yt, yb


# ------------------------------------------------------------------ write
def svg(view, body, bg=None):
    x, y, w, h = view
    rect = f'<rect x="{f(x)}" y="{f(y)}" width="{f(w)}" height="{f(h)}" fill="{bg}"/>' if bg else ""
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{f(x)} {f(y)} {f(w)} {f(h)}">'
        f"{rect}{body}</svg>\n"
    )


def main():
    letters_c, letters_r = c_paths(), r_paths()
    bar, stroke = seven_paths()
    fitted, w = fit_museu()
    letters, yt, yb = snap_museu(fitted)
    museu = museu_svg_paths(letters)

    def mark(ink):
        d = " ".join(letters_c + letters_r + bar)
        return f'<path fill="{ink}" d="{d}"/><path fill="{GOLD}" d="{stroke}"/>'

    museu_g = (
        f'<g transform="rotate({f(-ROT_DEG)} {f(SVG_ROT_C[0])} {f(SVG_ROT_C[1])})" fill="none" stroke="{WHITE}" '
        f'stroke-width="{f(w)}" stroke-linecap="round" stroke-linejoin="round">'
        + "".join(f'<path d="{d}"/>' for d in museu)
        + "</g>"
    )
    s = P["stroke"]
    x_min = P["C"]["cx"] - P["C"]["rx"]
    x_max = s["x_at_y0"] + SLOPE * CAP + s["w"]
    pad = 12.0
    mark_view = (x_min - pad, P["C"]["cy"] - P["C"]["ry"] - pad, x_max - x_min + 2 * pad, s["y_bottom"] - (P["C"]["cy"] - P["C"]["ry"]) + 2 * pad)
    lock_view = (x_min - pad, 125.0, 372.0 - (x_min - pad) + pad, s["y_bottom"] - 125.0 + pad)

    (LOGO / "cr7-mark-white-gold.svg").write_text(svg(mark_view, mark(WHITE)), encoding="utf-8")
    (LOGO / "cr7-mark-black-gold.svg").write_text(svg(mark_view, mark(BLACK)), encoding="utf-8")
    (LOGO / "cr7-museu-lockup.svg").write_text(svg(lock_view, mark(WHITE) + museu_g), encoding="utf-8")
    (HERE / "check-400.svg").write_text(svg((0, 0, 400, 400), mark(WHITE) + museu_g, bg="#030303"), encoding="utf-8")
    geometry = {
        "cap_line": CAP, "baseline": BASE, "stem": STEM, "slant_deg_from_vertical": math.degrees(math.atan(-SLOPE)),
        "gold": GOLD, "museu": {"stroke_w": w, "cap_line": yt, "baseline": yb, "rotate_deg": -ROT_DEG, "about": SVG_ROT_C,
                                 "letters": [{"glyph": k, "p": p} for k, p in letters]},
        "mark_viewbox": mark_view,
    }
    (HERE / "geometry.json").write_text(json.dumps(geometry, indent=2) + "\n", encoding="utf-8")
    print("wrote 3 SVGs + check-400.svg; MUSEU cap", round(yt, 2), "base", round(yb, 2))


if __name__ == "__main__":
    main()
