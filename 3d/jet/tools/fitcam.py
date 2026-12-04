"""Fit a perspective camera to a reference photo from 3D-to-pixel correspondences.

Usage: python tools/fitcam.py <key>
Reads camera_points.json[key] = {"image": [w, h], "guess": [x, y, z], "points": [[P, [u, v]], ...]}
where P is [X, Y, Z] or {"skin": [x, z]} for a point on the port fuselage skin. Writes the fitted
camera into cameras.json[key] and prints each point's residual in pixels.
"""
import json
import sys
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares

HERE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(HERE))
from jetlib import geom as g  # noqa: E402


def frame(yaw, pitch, roll):
    look = np.array([np.sin(yaw) * np.cos(pitch), np.cos(yaw) * np.cos(pitch), np.sin(pitch)])
    right = np.cross(look, (0, 0, 1))
    right /= np.linalg.norm(right)
    up = np.cross(right, look)
    right, up = right * np.cos(roll) + up * np.sin(roll), up * np.cos(roll) - right * np.sin(roll)
    return right, up, look


def project(params, pts, w, h):
    pos, (yaw, pitch, roll, logf) = params[:3], params[3:]
    right, up, look = frame(yaw, pitch, roll)
    d = pts - pos
    depth = d @ look
    fpx = np.exp(logf) / 36.0 * w
    return np.stack([w / 2 + fpx * (d @ right) / depth, h / 2 - fpx * (d @ up) / depth], axis=1)


def main():
    key = sys.argv[1]
    cfg = json.loads((HERE / "camera_points.json").read_text(encoding="utf-8"))[key]
    w, h = cfg["image"]
    pts, uv, names = [], [], []
    for name, p, px in cfg["points"]:
        if isinstance(p, dict):
            x, z = p["skin"]
            p = g.FUSELAGE.port_xs(np.array([x]), np.array([0.0]), z_ref=z)[0][0]
        pts.append(p)
        uv.append(px)
        names.append(name)
    pts, uv = np.array(pts, dtype=float), np.array(uv, dtype=float)
    # stage 1: weak perspective (orientation, scale, offset), many starting azimuths
    def weak(angles):
        right, up, _ = frame(*angles)
        a = np.concatenate([np.stack([pts @ right, np.ones(len(pts)), np.zeros(len(pts))], axis=1),
                            np.stack([-(pts @ up), np.zeros(len(pts)), np.ones(len(pts))], axis=1)])
        b = np.concatenate([uv[:, 0], uv[:, 1]])
        sol = np.linalg.lstsq(a, b, rcond=None)[0]
        return a @ sol - b, sol

    stage1 = None
    for yaw in np.radians(range(-170, 181, 10)):
        r1 = least_squares(lambda q: weak(q)[0], [yaw, -0.03, 0.0])
        if weak(r1.x)[1][0] > 0 and (stage1 is None or r1.cost < stage1.cost):
            stage1 = r1
    resid, (scale, u0, v0) = weak(stage1.x)
    print("weak perspective: yaw %.1f pitch %.1f roll %.1f deg, %.1f px/m, rms %.1f px" % (
        *np.degrees(stage1.x), scale, np.sqrt((resid ** 2).mean())))
    # stage 2: full perspective, started at several distances along that view direction
    right, up, look = frame(*stage1.x)
    centre = pts.mean(axis=0)
    cu, cv = scale * (centre @ right) + u0, -scale * (centre @ up) + v0
    best = None
    for dist in (30, 60, 120, 250, 500, 1000):
        f_px = scale * dist
        pos = centre - look * dist - right * (cu - w / 2) / scale + up * (cv - h / 2) / scale
        x0 = np.array([*pos, *stage1.x, np.log(f_px * 36.0 / w)])
        res = least_squares(lambda q: (project(q, pts, w, h) - uv).ravel(), x0)
        if best is None or res.cost < best.cost:
            best = res
    res = best
    q = res.x
    err = project(q, pts, w, h) - uv
    for n, e in zip(names, err):
        print(f"{n:22s} dx={e[0]:7.1f} dy={e[1]:7.1f}")
    print("rms px", float(np.sqrt((err ** 2).mean())))
    _, _, look = frame(*q[3:6])
    out = {"type": "persp", "image": [w, h], "pos": [round(float(v), 4) for v in q[:3]],
           "target": [round(float(v), 4) for v in q[:3] + look * 100.0],
           "roll_deg": round(float(np.degrees(q[5])), 4), "focal_mm": round(float(np.exp(q[6])), 3)}
    path = HERE / "cameras.json"
    cams = json.loads(path.read_text(encoding="utf-8"))
    cams[key] = out
    path.write_text(json.dumps(cams, indent=2) + "\n", encoding="utf-8")
    print(key, out)


if __name__ == "__main__":
    main()
