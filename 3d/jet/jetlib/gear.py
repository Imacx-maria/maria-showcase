"""Landing gear, antennas and probes."""
import numpy as np

from . import bl
from . import geom as g


def _wheel(name, centre, radius, width):
    """Tyre and hub, axle along Y."""
    rim = radius * 0.56
    t = np.linspace(0, np.pi, 28)
    tyre = np.stack([(width / 2) * np.sign(np.cos(t)) * np.abs(np.cos(t)) ** 0.55,
                     rim + (radius - rim) * np.sin(t) ** 0.6], axis=1)
    origin = np.asarray(centre, dtype=float)
    objs = [bl.revolve(name + "_tyre", tyre, origin, (0, 1, 0), 72, materials=("tyre",))]
    w = width
    hub = [(-0.40 * w, 0.0), (-0.40 * w, 0.30 * rim), (-0.27 * w, 0.55 * rim), (-0.33 * w, 0.93 * rim),
           (-0.47 * w, 1.01 * rim), (0.47 * w, 1.01 * rim), (0.33 * w, 0.93 * rim),
           (0.27 * w, 0.55 * rim), (0.40 * w, 0.30 * rim), (0.40 * w, 0.0)]
    o = bl.revolve(name + "_hub", hub, origin, (0, 1, 0), 48, materials=("gear_white",))
    bl.sharpen(o, 30)
    objs.append(o)
    return objs


def build_nose_gear():
    x, r = g.NOSE_GEAR_X, g.NOSE_WHEEL_R
    objs = []
    for sgn in (-1, 1):
        objs += _wheel(f"nosewheel_{'p' if sgn < 0 else 's'}", (x, sgn * 0.20, r), r, 0.17)
    t = lambda n, a, b, r0, m="gear_white", r1=None: objs.append(  # noqa: E731
        bl.tube("ng_" + n, a, b, r0, r1, materials=(m,)))
    t("axle", (x, -0.14, r), (x, 0.14, r), 0.035, "chrome")
    t("piston", (x, 0, r), (x + 0.035, 0, 0.84), 0.036, "chrome")
    t("strut", (x + 0.03, 0, 0.78), (x + 0.10, 0, 1.66), 0.062)
    t("collar", (x + 0.03, 0, 0.76), (x + 0.036, 0, 0.84), 0.078)
    t("drag", (x + 0.07, 0, 1.18), (x - 0.62, 0, 1.63), 0.028)
    t("link_a", (x + 0.03, 0, 0.72), (x + 0.26, 0, 0.56), 0.02)
    t("link_b", (x + 0.26, 0, 0.56), (x + 0.02, 0, 0.38), 0.02)
    t("steer", (x - 0.10, 0, 1.02), (x + 0.16, 0, 1.02), 0.045)
    t("light", (x - 0.11, 0, 1.24), (x - 0.03, 0, 1.24), 0.05, "chrome")
    for sgn in (-1, 1):
        objs.append(bl.box(f"ng_door_{sgn}", (x + 0.02, sgn * 0.25, 1.44), (0.46, 0.012, 0.15),
                           materials=("belly",)))
    return objs


def build_main_gear(side):
    x, y, r = g.MAIN_GEAR_X, g.MAIN_GEAR_Y * side, g.MAIN_WHEEL_R
    tag = "p" if side < 0 else "s"
    objs = []
    for k, off in enumerate((-0.31, 0.31)):
        objs += _wheel(f"mainwheel_{tag}{k}", (x, y + off, r), r, 0.30)
    t = lambda n, a, b, r0, m="gear_white", r1=None: objs.append(  # noqa: E731
        bl.tube(f"mg_{tag}_{n}", a, b, r0, r1, materials=(m,)))
    t("axle", (x, y - 0.20, r), (x, y + 0.20, r), 0.05, "chrome")
    t("piston", (x, y, r), (x - 0.03, y - side * 0.10, 0.92), 0.05, "chrome")
    t("strut", (x - 0.03, y - side * 0.09, 0.86), (x - 0.10, y - side * 0.42, 1.42), 0.085)
    t("brace", (x - 0.04, y - side * 0.12, 0.98), (x - 0.05, y - side * 0.95, 1.22), 0.035)
    t("link_a", (x - 0.02, y - side * 0.08, 0.84), (x + 0.30, y - side * 0.07, 0.70), 0.026)
    t("link_b", (x + 0.30, y - side * 0.07, 0.70), (x + 0.02, y - side * 0.02, 0.52), 0.026)
    door = bl.box(f"mg_{tag}_door", (0, 0, 0), (0.62, 0.016, 0.44), materials=("belly",))
    door.location = (x - 0.06, y + side * 0.50, 1.08)      # the tilt turns about the door's centre
    door.rotation_euler[0] = side * np.radians(-9)
    objs.append(door)
    return objs


def _blade(name, x, z, height, chord, sweep, up=1.0, material="antenna"):
    """Swept blade antenna on the centreline, growing up (crown) or down (keel)."""
    rings = []
    for f in np.linspace(0, 1, 6):
        c = chord * (1 - 0.45 * f)
        af = g.airfoil(16, 0.10, 0.0)
        rings.append(np.stack([x + sweep * f * height + c * af[:, 0], c * af[:, 1],
                               np.full(len(af), z + up * height * f)], axis=1))
    return bl.loft(name, np.array(rings), cap=(True, True), materials=(material,))


def build_antennas():
    top = lambda x: float(g.FUSELAGE.zc(x) + g.FUSELAGE.b(x))    # noqa: E731
    bot = lambda x: float(g.FUSELAGE.zc(x) - g.FUSELAGE.b(x))    # noqa: E731
    objs = []
    for i, (x, h, c) in enumerate(((8.35, 0.30, 0.34), (14.75, 0.30, 0.34), (17.05, 0.22, 0.26))):
        objs.append(_blade(f"ant_top{i}", x, top(x) - 0.02, h, c, 0.85))
    for i, x in enumerate((5.7, 6.85, 10.2, 12.3, 13.1)):
        objs.append(bl.ellipsoid(f"radome{i}", (x, 0, top(x) - 0.005), (0.20, 0.09, 0.05),
                                 materials=("antenna",)))
    for i, (x, h) in enumerate(((5.6, 0.24), (8.1, 0.20))):
        objs.append(_blade(f"ant_bot{i}", x, bot(x) + 0.02, h, 0.26, 0.9, up=-1.0, material="belly"))
    return objs


def build_probes():
    """Pitot probes on both sides of the nose: a short strut and a forward tube."""
    objs = []
    for i, (x, z) in enumerate(((1.95, 2.78), (1.72, 2.22))):
        v = np.array([0.0])
        p, n = g.FUSELAGE.port_xs(np.array([x]), v, z_ref=z)
        for side in (-1, 1):
            base = p[0] * np.array([1, -side, 1]) if side > 0 else p[0]
            nrm = n[0] * np.array([1, -side, 1]) if side > 0 else n[0]
            tip = base + nrm * 0.075
            tag = f"{i}{'p' if side < 0 else 's'}"
            objs.append(bl.tube("probe_strut_" + tag, base - nrm * 0.01, tip, 0.012, 0.009,
                                materials=("bezel",)))
            objs.append(bl.tube("probe_tube_" + tag, tip + np.array([0.03, 0, 0]),
                                tip + np.array([-0.17, 0, 0]), 0.0085, 0.006, materials=("bezel",)))
    return objs


def build_all():
    objs = build_nose_gear()
    for side in (-1, 1):
        objs += build_main_gear(side)
    objs += build_antennas()
    objs += build_probes()
    return objs
