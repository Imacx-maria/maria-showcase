"""Builds the airframe meshes: fuselage, fairing, wings, winglets, tail, nacelles, pylons."""
import numpy as np

from . import bl
from . import geom as g

N_THETA = 200


def build_fuselage():
    xs = g.fuselage_stations()
    theta = np.linspace(0, 2 * np.pi, N_THETA, endpoint=False)
    rings = g.FUSELAGE.point(xs[:, None], theta[None, :])
    obj = bl.loft("fuselage", rings, cap=(False, True), materials=("body",), weld=1e-5)
    co = bl.coords(obj)
    bl.set_attr(obj, "zrel", co[:, 2] - g.stripe_top_z(co[:, 0]))
    return obj


def build_fairing():
    xs = np.linspace(g.FAIRING.x0, g.FAIRING.x1, 160)
    theta = np.linspace(0, 2 * np.pi, 96, endpoint=False)
    rings = g.FAIRING.point(xs[:, None], theta[None, :])
    return bl.loft("fairing", rings, materials=("belly",), weld=1e-5)


def _section(x_le, y, z_le, chord, inc_deg, thick, camber=0.015, n=56):
    af = g.airfoil(n, thick, camber)
    ci, si = np.cos(np.radians(inc_deg)), np.sin(np.radians(inc_deg))
    x = x_le + chord * (af[:, 0] * ci + af[:, 1] * si)
    z = z_le + chord * (-af[:, 0] * si + af[:, 1] * ci)
    pts = np.stack([x, np.full_like(x, y), z], axis=1)
    upper = np.concatenate([np.ones(n), np.zeros(n - 1)])
    return pts, af[:, 0], upper


def _interp_sections(table, per_panel=10):
    """Linear interpolation between rows of a section table, per_panel steps each."""
    table = np.asarray(table, dtype=float)
    rows = []
    for i in range(len(table) - 1):
        for t in np.linspace(0, 1, per_panel, endpoint=False):
            rows.append(table[i] * (1 - t) + table[i + 1] * t)
    rows.append(table[-1])
    return np.array(rows)


def build_wing(side):
    """One wing with its winglet. side = -1 port, +1 starboard."""
    rows = _interp_sections(g.WING, 12)
    rings, chordf, upper, span = [], [], [], []
    for y, x_le, z_le, chord, inc, thick in rows:
        pts, cf, up = _section(x_le, y * side, z_le, chord, inc, thick)
        rings.append(pts)
        chordf.append(cf)
        upper.append(up)
        span.append(np.full(len(cf), y / 13.98))
    # winglet: the tip section swept up along a curved path, its thickness turning outward
    y_t, x_t, z_t, c_t, inc_t, th_t = g.WING[-1]
    path = np.array([(y_t, z_t, x_t, c_t)] + list(g.WINGLET))
    fine = _interp_sections(path, 6)[1:]
    af = g.airfoil(56, 0.09, 0.0)
    for k, (y, z, x_le, chord) in enumerate(fine):
        j = min(k + 1, len(fine) - 1)
        d = fine[j, :2] - fine[max(j - 1, 0), :2]
        d = d / (np.linalg.norm(d) + 1e-9)        # path direction in (y, z)
        nrm = np.array([-d[1], d[0]])             # section thickness direction in (y, z)
        x = x_le + chord * af[:, 0]
        yy = y + chord * af[:, 1] * nrm[0]
        zz = z + chord * af[:, 1] * nrm[1]
        rings.append(np.stack([x, yy * side, zz], axis=1))
        chordf.append(af[:, 0])
        upper.append(np.concatenate([np.ones(56), np.zeros(55)]))
        span.append(np.full(len(af), 1.0 + (k + 1) / len(fine)))
    rings = np.array(rings)
    name = "wing_port" if side < 0 else "wing_stbd"
    obj = bl.loft(name, rings, cap=(False, True), materials=("wing",), flip=side > 0)
    bl.set_attr(obj, "chord", np.concatenate(chordf))
    bl.set_attr(obj, "upper", np.concatenate(upper))
    bl.set_attr(obj, "span", np.concatenate(span))
    return obj


def build_flap_fairings(side):
    """Flap-track canoes under the trailing edge: slim bodies drawn out to a point aft."""
    objs = []
    wing = np.asarray(g.WING, dtype=float)
    t = np.linspace(0, 1, 40)
    radius = np.sin(np.pi * t ** 0.62) ** 0.85                     # fullest at a third, pointed aft
    for i, y in enumerate((3.9, 7.0, 10.1)):
        row = np.array([np.interp(y, wing[:, 0], wing[:, k]) for k in range(6)])
        _, x_le, z_le, chord = row[:4]
        length = 2.3 - 0.2 * i
        half_w, half_h = 0.085, 0.14 - 0.012 * i
        x0 = x_le + chord * 0.62
        z0 = z_le - chord * 0.085 - 0.02
        phi = np.linspace(0, 2 * np.pi, 20, endpoint=False)
        rings = np.stack([np.broadcast_to((x0 + t * length)[:, None], (40, 20)),
                          y * side + radius[:, None] * half_w * np.cos(phi)[None, :],
                          z0 - 0.07 * t[:, None] + radius[:, None] * half_h * np.sin(phi)[None, :]],
                         axis=-1)
        objs.append(bl.loft(f"flapfair_{'p' if side < 0 else 's'}{i}", rings, materials=("belly",),
                            weld=1e-5))
    return objs


def build_tailplane(side):
    rows = _interp_sections(g.TAILPLANE, 10)
    rings, chordf, upper = [], [], []
    for y, x_le, z, chord, thick in rows:
        pts, cf, up = _section(x_le, y * side, z, chord, -1.0, thick, camber=0.0, n=40)
        rings.append(pts)
        chordf.append(cf)
        upper.append(up)
    name = "tailplane_port" if side < 0 else "tailplane_stbd"
    obj = bl.loft(name, np.array(rings), cap=(False, True), materials=("tailplane",), flip=side > 0)
    bl.set_attr(obj, "chord", np.concatenate(chordf))
    bl.set_attr(obj, "upper", np.concatenate(upper))
    return obj


def build_fin():
    rows = _interp_sections(g.FIN, 10)
    rings = []
    for z, x_le, x_te, thick in rows:
        af = g.airfoil(48, thick, 0.0)
        chord = x_te - x_le
        rings.append(np.stack([x_le + chord * af[:, 0], chord * af[:, 1], np.full(len(af), z)], axis=1))
    fin = bl.loft("fin", np.array(rings), cap=(False, True), materials=("weave",))
    # fairing where the tailplane crosses the fin
    acorn = bl.ellipsoid("fin_acorn", (26.75, 0, 6.70), (2.05, 0.19, 0.20), materials=("belly",))
    return [fin, acorn]


def _nac_profile():
    """(axial fraction, radius, material index) from the fan face round the lip to the nozzle."""
    inner = g.Curve(g.NAC_INNER)
    outer = g.Curve(g.NAC_OUTER)
    f_in = np.concatenate([np.linspace(0.16, 0.03, 8), np.linspace(0.03, 0.0, 14)[1:]])
    f_out = np.concatenate([np.linspace(0, g.NAC_LIP_END, 14)[1:], [g.NAC_LIP_END + 0.004],
                            np.linspace(g.NAC_LIP_END + 0.004, 1.0, 70)[1:]])
    prof = [(f, float(inner(f))) for f in f_in] + [(f, float(outer(f))) for f in f_out]
    prof += [(0.995, 0.47), (0.93, 0.45), (0.86, 0.43)]          # inside the nozzle
    mats = []
    for _ in range(len(prof) - 1):
        k = len(mats)
        if k < 7:
            mats.append(3)                       # duct liner
        elif k < 7 + 13 + 13:
            mats.append(1)                       # polished lip
        elif k == 7 + 26:
            mats.append(2)                       # thin gold line behind the lip
        elif k >= len(prof) - 4:
            mats.append(3)                       # nozzle interior
        else:
            mats.append(0)
    return np.array(prof), mats


def build_nacelle(side):
    tag = "p" if side < 0 else "s"
    prof, seg_mats = _nac_profile()
    axis = g.nacelle_axis(1.0, side) - g.nacelle_axis(0.0, side)
    seg = 96
    rings = bl.revolve_rings(np.stack([prof[:, 0] * g.NAC_LEN, prof[:, 1]], axis=1),
                             g.nacelle_axis(0.0, side), axis, seg)
    face_mats = np.repeat(seg_mats, seg)
    objs = [bl.loft(f"nacelle_{tag}", rings, materials=("nacelle", "polished", "goldline", "duct"),
                    face_mats=face_mats)]
    # fan: spinner, blades, back plate
    a, u, v = bl.basis(axis)
    fan_c = g.nacelle_axis(0.165, side)
    objs.append(bl.revolve(f"spinner_{tag}", [(-0.42, 0.0), (-0.40, 0.035), (-0.30, 0.11),
                                              (-0.15, 0.19), (0.0, 0.235), (0.02, 0.235)],
                           fan_c, axis, 32, materials=("spinner",)))
    objs.append(bl.revolve(f"fanplate_{tag}", [(0.10, 0.0), (0.10, 0.64)], fan_c, axis, 48,
                           materials=("black",)))
    verts, faces = [], []
    n_blades, n_r = 22, 10
    for b in range(n_blades):
        phi0 = 2 * np.pi * b / n_blades
        base = len(verts)
        for i in range(n_r):
            r = 0.23 + (0.625 - 0.23) * i / (n_r - 1)
            twist = np.radians(28 + 34 * i / (n_r - 1))          # stagger grows to the tip
            half = 0.085 + 0.035 * i / (n_r - 1)
            for sgn in (-1, 1):
                dphi = sgn * half * np.sin(twist) / r
                ax = -0.02 + sgn * half * np.cos(twist) * 0.9
                phi = phi0 + dphi + 0.25 * (i / (n_r - 1)) ** 2  # swept back toward the tip
                verts.append(fan_c + a * ax + r * (np.cos(phi) * u + np.sin(phi) * v))
        for i in range(n_r - 1):
            k = base + 2 * i
            faces.append((k, k + 1, k + 3, k + 2))
    objs.append(bl.new_object(f"fan_{tag}", np.array(verts), faces, materials=("fan",)))
    # exhaust: dark plug deep in the nozzle
    objs.append(bl.revolve(f"plug_{tag}", [(0.0, 0.43), (0.0, 0.0)], g.nacelle_axis(0.86, side), axis,
                           48, materials=("black",)))
    return objs


def build_pylon(side):
    rows = [(0.85, 19.45, 3.12, 3.85), (1.35, 19.60, 3.16, 3.60), (1.80, 19.75, 3.18, 3.35)]
    rings = []
    for y, x_le, z, chord in _interp_sections(rows, 4):
        af = g.airfoil(36, 0.115, 0.0)
        rings.append(np.stack([x_le + chord * af[:, 0], np.full(len(af), y * side),
                               z + chord * af[:, 1]], axis=1))
    return bl.loft("pylon_" + ("p" if side < 0 else "s"), np.array(rings), materials=("nacelle",),
                   flip=side > 0)


def build_all():
    objs = [build_fuselage(), build_fairing()]
    objs += build_fin()
    for side in (-1, 1):
        objs.append(build_wing(side))
        objs += build_flap_fairings(side)
        objs.append(build_tailplane(side))
        objs += build_nacelle(side)
        objs.append(build_pylon(side))
    return objs
