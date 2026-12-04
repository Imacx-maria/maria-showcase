"""Livery elements laid on the skin as thin conformed meshes: the mark, door, windows, glazing.

Decal coordinates are (x, v): station and arc length up the fuselage section from a reference
height (see Body.port_xs). A shape drawn in (x, v) keeps its true size on the curved skin.
"""
import re
from pathlib import Path

import bmesh
import bpy
import numpy as np
from mathutils import Vector
from mathutils.geometry import tessellate_polygon

from . import bl
from . import geom as g

REPO = Path(__file__).resolve().parents[3]
MARK_SVG = REPO / "assets" / "logo" / "cr7-mark-black-gold.svg"

PAINT_OFFSET = 0.0004

# Placement of the mark (door close-up and photo 09). Cap height in metres, the station of the
# gold stroke's upper right corner, and the height of the letters' baseline.
MARK_CAP_H = 0.248
MARK_RIGHT_X = 4.130
MARK_BASE_Z = 2.920
SVG_CAP, SVG_BASE, SVG_RIGHT = 124.0, 261.0, 335.01

DOOR_X0, DOOR_X1 = 4.201, 5.133
DOOR_Z0, DOOR_Z1 = 1.72, 3.78
DOOR_STROKE = 0.052
Z_EQ = g.Z_TOP - g.R_FUS


# --- SVG ---------------------------------------------------------------------------------
def _arc(p0, rx, ry, rot_deg, large, sweep, p1, tol=0.01):
    """Flatten an SVG elliptical arc (endpoint form) to points, excluding p0."""
    phi = np.radians(rot_deg)
    c, s = np.cos(phi), np.sin(phi)
    d = (np.asarray(p0) - np.asarray(p1)) / 2
    x1p, y1p = c * d[0] + s * d[1], -s * d[0] + c * d[1]
    lam = (x1p / rx) ** 2 + (y1p / ry) ** 2
    if lam > 1:
        rx, ry = rx * np.sqrt(lam), ry * np.sqrt(lam)
    num = max(rx * rx * ry * ry - rx * rx * y1p * y1p - ry * ry * x1p * x1p, 0.0)
    coef = np.sqrt(num / (rx * rx * y1p * y1p + ry * ry * x1p * x1p))
    if large == sweep:
        coef = -coef
    cxp, cyp = coef * rx * y1p / ry, -coef * ry * x1p / rx
    mid = (np.asarray(p0) + np.asarray(p1)) / 2
    cx, cy = c * cxp - s * cyp + mid[0], s * cxp + c * cyp + mid[1]
    a0 = np.arctan2((y1p - cyp) / ry, (x1p - cxp) / rx)
    a1 = np.arctan2((-y1p - cyp) / ry, (-x1p - cxp) / rx)
    da = a1 - a0
    if sweep and da < 0:
        da += 2 * np.pi
    if not sweep and da > 0:
        da -= 2 * np.pi
    n = max(4, int(abs(da) / (2 * np.arccos(1 - tol / max(rx, ry)))) + 1)
    t = a0 + da * np.arange(1, n + 1) / n
    px, py = rx * np.cos(t), ry * np.sin(t)
    return np.stack([c * px - s * py + cx, s * px + c * py + cy], axis=1)


def parse_svg(path):
    """Return [(fill, [loop, ...])] for an SVG whose paths use absolute M L H V A Z only."""
    text = Path(path).read_text(encoding="utf-8")
    out = []
    for fill, d in re.findall(r'<path fill="(#[0-9a-fA-F]+)" d="([^"]+)"', text):
        tokens = re.findall(r"[MLHVAZ]|-?\d*\.?\d+(?:[eE][-+]?\d+)?", d)
        loops, cur, i, pos = [], [], 0, np.zeros(2)
        while i < len(tokens):
            cmd = tokens[i]
            i += 1
            if cmd == "M":
                pos = np.array([float(tokens[i]), float(tokens[i + 1])])
                i += 2
                cur = [pos]
            elif cmd == "L":
                pos = np.array([float(tokens[i]), float(tokens[i + 1])])
                i += 2
                cur.append(pos)
            elif cmd == "H":
                pos = np.array([float(tokens[i]), pos[1]])
                i += 1
                cur.append(pos)
            elif cmd == "V":
                pos = np.array([pos[0], float(tokens[i])])
                i += 1
                cur.append(pos)
            elif cmd == "A":
                rx, ry, rot, large, sweep, x, y = (float(tokens[i + k]) for k in range(7))
                i += 7
                pts = _arc(pos, rx, ry, rot, int(large), int(sweep), (x, y))
                cur.extend(pts)
                pos = np.array([x, y])
            elif cmd == "Z":
                loops.append(np.array(cur))
                cur = []
            else:
                raise ValueError(f"unsupported SVG command {cmd!r}")
        out.append((fill.lower(), loops))
    return out


# --- 2D meshing --------------------------------------------------------------------------
def fill_mesh(loops, cell=0.012):
    """Triangulate simple polygons, then cut along a grid so the mesh can follow curvature."""
    bm = bmesh.new()
    for loop in loops:
        loop = np.asarray(loop, dtype=float)
        if np.allclose(loop[0], loop[-1]):
            loop = loop[:-1]
        vs = [bm.verts.new((p[0], p[1], 0.0)) for p in loop]
        for tri in tessellate_polygon([[Vector((p[0], p[1], 0.0)) for p in loop]]):
            try:
                bm.faces.new([vs[k] for k in tri])
            except ValueError:
                pass
    return _grid_cut(bm, cell)


def refine(verts, faces, cell=0.012):
    """Cut an existing flat mesh along a grid."""
    bm = bmesh.new()
    vs = [bm.verts.new((p[0], p[1], 0.0)) for p in verts]
    for f in faces:
        try:
            bm.faces.new([vs[k] for k in f])
        except ValueError:
            pass
    return _grid_cut(bm, cell)


def _grid_cut(bm, cell):
    allp = np.array([v.co[:2] for v in bm.verts])
    for axis in (0, 1):
        lo, hi = allp[:, axis].min(), allp[:, axis].max()
        normal = (1, 0, 0) if axis == 0 else (0, 1, 0)
        for c in np.arange(np.floor(lo / cell) * cell + cell, hi, cell):
            co = (c, 0, 0) if axis == 0 else (0, c, 0)
            geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
            bmesh.ops.bisect_plane(bm, geom=geom, plane_co=co, plane_no=normal, dist=1e-7)
    bm.verts.index_update()
    verts = np.array([v.co[:2] for v in bm.verts])
    faces = []
    for f in bm.faces:
        idx = [v.index for v in f.verts]
        pts = verts[idx]
        area = 0.5 * np.sum(pts[:, 0] * np.roll(pts[:, 1], -1) - np.roll(pts[:, 0], -1) * pts[:, 1])
        faces.append(idx if area > 0 else idx[::-1])
    bm.free()
    return verts, faces


def resample(path, step=0.008, closed=False):
    path = np.asarray(path, dtype=float)
    if closed:
        path = np.vstack([path, path[:1]])
    seg = np.linalg.norm(np.diff(path, axis=0), axis=1)
    out = []
    for a, b, length in zip(path[:-1], path[1:], seg):
        n = max(1, int(np.ceil(length / step)))
        out.extend(a + (b - a) * (k / n) for k in range(n))
    if not closed:
        out.append(path[-1])
    return np.array(out)


def stroke_mesh(path, width, closed=False, step=0.008):
    """A ribbon of the given width along a polyline: three vertices across, quads along."""
    p = resample(path, step, closed)
    nxt = np.roll(p, -1, axis=0) if closed else np.vstack([p[1:], 2 * p[-1] - p[-2]])
    prv = np.roll(p, 1, axis=0) if closed else np.vstack([2 * p[0] - p[1], p[:-1]])
    tan = nxt - prv
    tan /= np.linalg.norm(tan, axis=1, keepdims=True)
    nrm = np.stack([-tan[:, 1], tan[:, 0]], axis=1)
    verts = np.concatenate([p - nrm * width / 2, p, p + nrm * width / 2])
    n = len(p)
    faces = []
    last = n if closed else n - 1
    for i in range(last):
        j = (i + 1) % n
        for row in (0, 1):
            a, b = row * n + i, row * n + j
            # counter-clockwise when the left side of the path is +normal
            faces.append((b, a, a + n, b + n) if _ccw(verts, (b, a, a + n, b + n)) else (a, b, b + n, a + n))
    return verts, faces


def _ccw(verts, idx):
    pts = verts[list(idx)]
    return np.sum(pts[:, 0] * np.roll(pts[:, 1], -1) - np.roll(pts[:, 0], -1) * pts[:, 1]) > 0


def rounded_rect(x0, y0, x1, y1, r, n=14):
    """Counter-clockwise rounded rectangle outline."""
    pts = []
    for cx, cy, a0 in ((x1 - r, y1 - r, 0), (x0 + r, y1 - r, 90), (x0 + r, y0 + r, 180), (x1 - r, y0 + r, 270)):
        for a in np.radians(np.linspace(a0, a0 + 90, n)):
            pts.append((cx + r * np.cos(a), cy + r * np.sin(a)))
    return np.array(pts)


# --- conforming --------------------------------------------------------------------------
def decal(name, verts, faces, material, z_ref=None, offset=PAINT_OFFSET, body=g.FUSELAGE,
          mirror=False, fade=None, thickness=0.0):
    """Place a 2D (x, v) mesh on the port skin (or mirrored to starboard)."""
    verts = np.asarray(verts, dtype=float)
    p, n = body.port_xs(verts[:, 0], verts[:, 1], z_ref)
    pts = p + n * offset
    if mirror:
        pts = pts * np.array([1.0, -1.0, 1.0])
        faces = [f[::-1] for f in faces]
    obj = bl.new_object(name, pts, [tuple(f) for f in faces], materials=(material,), col="livery",
                        recalc=False)
    obj.visible_shadow = False
    if fade is not None:
        bl.set_attr(obj, "fade", fade)
    if thickness:
        mod = obj.modifiers.new("solid", "SOLIDIFY")
        mod.thickness = thickness
        mod.offset = 1.0
    return obj


# --- elements ----------------------------------------------------------------------------
def build_mark():
    k = MARK_CAP_H / SVG_CAP
    # the letters shorten a little along the nose taper: keep true length along the skin
    slope = float((g.FUSELAGE.a(MARK_RIGHT_X) - g.FUSELAGE.a(MARK_RIGHT_X - 0.6)) / 0.6)
    meridian = 1.0 / np.sqrt(1 + slope * slope)
    objs = []
    for fill, loops in parse_svg(MARK_SVG):
        local = [np.stack([MARK_RIGHT_X + (lp[:, 0] - SVG_RIGHT) * k * meridian,
                           (SVG_BASE - lp[:, 1]) * k], axis=1) for lp in loops]
        verts, faces = fill_mesh(local, cell=0.008)
        material = "mark_gold" if fill == "#867747" else "mark_black"
        objs.append(decal("mark_" + material.split("_")[1], verts, faces, material, z_ref=MARK_BASE_Z,
                          offset=PAINT_OFFSET * 1.5))
    return objs


def _figure_outline():
    """A plain standing figure, arms out and down, legs apart (height 1, feet at 0)."""
    right = [(0.0, 0.995), (0.040, 0.985), (0.062, 0.955), (0.066, 0.920), (0.052, 0.885),
             (0.036, 0.868), (0.045, 0.850), (0.110, 0.832), (0.300, 0.662), (0.372, 0.592),
             (0.384, 0.570), (0.360, 0.560), (0.270, 0.632), (0.118, 0.742), (0.100, 0.620),
             (0.096, 0.520), (0.126, 0.440), (0.152, 0.360), (0.192, 0.200), (0.226, 0.045),
             (0.272, 0.016), (0.270, 0.0), (0.168, 0.0), (0.176, 0.034), (0.140, 0.200),
             (0.090, 0.345), (0.0, 0.402)]
    pts = np.array(right)
    left = pts[-2:0:-1] * np.array([-1.0, 1.0])
    loop = np.concatenate([pts, left])
    for _ in range(2):                                   # corner cutting, keeps it soft
        nxt = np.roll(loop, -1, axis=0)
        loop = np.stack([0.75 * loop + 0.25 * nxt, 0.25 * loop + 0.75 * nxt], axis=1).reshape(-1, 2)
    return loop


def build_figure(height=0.554, x_centre=5.400, z_feet=2.827):
    """The figure painted aft of the door. Left out of the film: it reads as a likeness."""
    loop = _figure_outline() * height
    loop[:, 0] += x_centre
    if not _ccw(loop, range(len(loop))):
        loop = loop[::-1]
    verts, faces = fill_mesh([loop], cell=0.012)
    return [decal("figure", verts, faces, "figure", z_ref=z_feet)]


def build_door():
    f = g.FUSELAGE
    xm = 0.5 * (DOOR_X0 + DOOR_X1)
    v0, v1 = f.s_of_z(xm, DOOR_Z0), f.s_of_z(xm, DOOR_Z1)
    h = DOOR_STROKE / 2
    objs = []
    outline = rounded_rect(DOOR_X0 + h, v0 + h, DOOR_X1 - h, v1 - h, 0.13)
    verts, faces = stroke_mesh(outline, DOOR_STROKE, closed=True)
    objs.append(decal("door_outline", verts, faces, "silver_paint", z_ref=Z_EQ))
    # honeycomb: flat-topped hexagons on the upper half, down to just above the pinstripes
    rad, line = 0.065, 0.0070
    x_in0, x_in1 = DOOR_X0 + DOOR_STROKE + 0.012, DOOR_X1 - DOOR_STROKE - 0.012
    v_top, v_low = v1 - DOOR_STROKE - 0.012, 0.075
    corner_r = 0.13 - DOOR_STROKE

    def inside(p):
        x, v = p
        if not (x_in0 <= x <= x_in1 and v_low <= v <= v_top):
            return False
        ex = max(abs(x - xm) - ((x_in1 - x_in0) / 2 - corner_r), 0.0)
        ev = max(v - (v_top - corner_r), 0.0)
        return np.hypot(ex, ev) <= corner_r

    segs = set()
    dx, dv = 1.5 * rad, np.sqrt(3) * rad
    for i in range(int((x_in0 - 0.2) / dx), int((x_in1 + 0.2) / dx) + 1):
        for j in range(int((v_low - 0.2) / dv), int((v_top + 0.2) / dv) + 1):
            cx, cv = i * dx, (j + 0.5 * (i % 2)) * dv
            corners = [(cx + rad * np.cos(a), cv + rad * np.sin(a)) for a in np.radians(np.arange(0, 360, 60))]
            for a, b in zip(corners, corners[1:] + corners[:1]):
                key = tuple(sorted(((round(a[0], 5), round(a[1], 5)), (round(b[0], 5), round(b[1], 5)))))
                segs.add(key)
    all_v, all_f, fade = [], [], []
    base = 0
    for a, b in sorted(segs):
        pts = resample(np.array([a, b]), 0.006)
        keep = [inside(p) for p in pts]
        run = []
        for p, ok in zip(list(pts) + [None], keep + [False]):
            if ok:
                run.append(p)
                continue
            if len(run) >= 2:
                vs, fs = stroke_mesh(np.array(run), line, step=0.006)
                all_v.append(vs)
                all_f += [tuple(i + base for i in fc) for fc in fs]
                fade.append(np.full(len(vs), 0.85))
                base += len(vs)
            run = []
    objs.append(decal("door_honeycomb", np.concatenate(all_v), all_f, "silver_fade", z_ref=Z_EQ,
                      fade=np.concatenate(fade)))
    # the small viewing port and the handle recess, as fine outlines
    zc = Z_EQ
    for name, cx, cz, w, hh, r, lw in (("door_port", 4.677, 3.262, 0.20, 0.20, 0.05, 0.006),
                                       ("door_handle", 4.56, 1.99, 0.14, 0.25, 0.035, 0.007)):
        cv = f.s_of_z(cx, cz)
        path = rounded_rect(cx - w / 2, cv - hh / 2, cx + w / 2, cv + hh / 2, r)
        verts, faces = stroke_mesh(path, lw, closed=True, step=0.004)
        objs.append(decal(name, verts, faces, "silver_fade", z_ref=zc, offset=PAINT_OFFSET * 1.5,
                          fade=np.full(len(verts), 0.6)))
    # nose-gear door outline low on the nose
    path = rounded_rect(2.115 - 0.177, -0.235, 2.115 + 0.177, 0.235, 0.11)
    verts, faces = stroke_mesh(path, 0.012, closed=True, step=0.005)
    objs.append(decal("nosegear_outline", verts, faces, "silver_paint", z_ref=1.84))
    return objs


def build_cabin_windows():
    objs = []
    w, h, r = g.WINDOW_W, g.WINDOW_H, 0.092
    for side, count, x_first in ((-1, g.N_WINDOWS_PORT, g.WINDOW_X0),
                                 (1, g.N_WINDOWS_STBD, g.WINDOW_X0 - g.WINDOW_PITCH)):
        glass_v, glass_f, bez_v, bez_f = [], [], [], []
        for i in range(count):
            cx = x_first + i * g.WINDOW_PITCH
            pane = rounded_rect(cx - w / 2, -h / 2, cx + w / 2, h / 2, r)
            verts, faces = fill_mesh([pane], cell=0.03)
            glass_f += [tuple(k + sum(len(a) for a in glass_v) for k in f) for f in faces]
            glass_v.append(verts)
            verts, faces = stroke_mesh(pane, 0.026, closed=True, step=0.006)
            bez_f += [tuple(k + sum(len(a) for a in bez_v) for k in f) for f in faces]
            bez_v.append(verts)
        tag = "port" if side < 0 else "stbd"
        objs.append(decal(f"windows_glass_{tag}", np.concatenate(glass_v), glass_f, "cabin_glass",
                          z_ref=g.WINDOW_Z, mirror=side > 0))
        objs.append(decal(f"windows_bezel_{tag}", np.concatenate(bez_v), bez_f, "bezel",
                          z_ref=g.WINDOW_Z, offset=0.0012, mirror=side > 0, thickness=0.0018))
    return objs


GLAZE_Z0, GLAZE_Z1 = 3.10, 3.50      # the glazing is the band of the nose between these heights
GLAZE_X_AFT = 3.36
GLAZE_FRAME = 0.055


def _level_x(z, y_abs):
    """Station where the nose skin at height z is y_abs off the centreline (going aft)."""
    f = g.FUSELAGE
    xs = np.linspace(0.8, 3.2, 4800)
    s = (z - f.zc(xs)) / f.b(xs)
    y = np.where(np.abs(s) < 1, f.a(xs) * np.sqrt(np.clip(1 - s * s, 0, 1)), -1.0)
    return float(xs[np.argmax(y >= y_abs)])


def _b_post(z):
    """The post between windshield and side window leans aft toward the top."""
    return 2.25 + (z - GLAZE_Z0) * 0.80


def _level_patch(name, z_lo, z_hi, x_from, x_to, material, offset, mirror, nz=22, nx=56):
    zs = np.linspace(z_lo, z_hi, nz)
    xg = np.array([np.linspace(x_from(z), x_to(z), nx) for z in zs])
    zg = np.repeat(zs[:, None], nx, axis=1)
    p, n = g.FUSELAGE.port_xz(xg.ravel(), zg.ravel())
    pts = p + n * offset
    faces = bl.grid_faces(nz, nx, close_v=False)
    if mirror:
        pts = pts * np.array([1.0, -1.0, 1.0])
        faces = faces[:, ::-1]
    obj = bl.new_object(name, pts, faces, materials=(material,), col="livery", recalc=False)
    obj.visible_shadow = False
    return obj


def build_cockpit_glazing():
    """Windshield and side window each side, over one silver frame that wraps the nose."""
    objs = []
    fr = GLAZE_FRAME
    for mirror in (False, True):
        tag = "stbd" if mirror else "port"
        objs.append(_level_patch(f"glazing_frame_{tag}", GLAZE_Z0 - fr, GLAZE_Z1 + fr,
                                 lambda z: _level_x(z, 0.0), lambda z: GLAZE_X_AFT + fr,
                                 "cockpit_frame", 0.0008, mirror, nz=30, nx=90))
        objs.append(_level_patch(f"windshield_{tag}", GLAZE_Z0, GLAZE_Z1,
                                 lambda z: _level_x(z, 0.045), lambda z: _b_post(z) - 0.028,
                                 "glass", 0.0018, mirror))
        objs.append(_level_patch(f"sidewindow_{tag}", GLAZE_Z0, GLAZE_Z1,
                                 lambda z: _b_post(z) + 0.028, lambda z: GLAZE_X_AFT,
                                 "glass", 0.0018, mirror))
    return objs


def build_registration(text="LX-GOL", height=0.275, x_start=19.45, font_path=r"C:\Windows\Fonts\bahnschrift.ttf"):
    """The registration on both nacelles, in a plain DIN-style face (the real face is unknown)."""
    curve = bpy.data.curves.new("reg_text", "FONT")
    curve.body = text
    try:
        curve.font = bpy.data.fonts.load(font_path)
    except RuntimeError:
        print("WARN: font not found, using Blender's default:", font_path)
    curve.space_character = 1.25
    tmp = bpy.data.objects.new("reg_tmp", curve)
    bpy.context.scene.collection.objects.link(tmp)
    mesh = tmp.to_mesh()
    co = np.array([v.co[:2] for v in mesh.vertices])
    polys = [list(p.vertices) for p in mesh.polygons]
    tmp.to_mesh_clear()
    bpy.data.objects.remove(tmp)
    co -= co.min(axis=0)
    co *= height / co[:, 1].max()
    co[:, 1] -= height / 2
    co[:, 0] += x_start
    co, faces = refine(co, polys, cell=0.03)
    objs = []
    for side in (-1, 1):
        verts = co.copy()
        if side > 0:                                     # reads left to right on both sides
            verts[:, 0] = 2 * x_start + np.ptp(co[:, 0]) - verts[:, 0]
            flipped = [f[::-1] for f in faces]
        objs.append(decal("registration_" + ("port" if side < 0 else "stbd"), verts,
                          faces if side < 0 else flipped, "reg", body=g.NACELLE_PORT, mirror=side > 0))
    return objs


def build_all(figure=False):
    objs = build_cabin_windows() + build_cockpit_glazing() + build_door()
    objs += build_mark() + (build_figure() if figure else []) + build_registration()
    return objs
