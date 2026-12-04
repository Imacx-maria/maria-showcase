"""Airframe geometry as plain functions (numpy only, no bpy).

Axes: X aft from the nose tip, Y to starboard (port is -Y), Z up, ground at Z = 0. Metres.
Every number here was read off reference photo 12 (port side, camera 12 degrees ahead of the
beam, 72.8 px per metre) or the dimensioned three-view; see 3d/jet/README.md.
"""
import numpy as np


class Curve:
    """Monotone cubic (Fritsch-Carlson) through control points; no overshoot between them."""

    def __init__(self, pts, sqrt_x=False):
        pts = np.asarray(pts, dtype=float)
        self.sqrt_x = sqrt_x
        self.x = np.sqrt(pts[:, 0]) if sqrt_x else pts[:, 0].copy()
        self.y = pts[:, 1].copy()
        h = np.diff(self.x)
        d = np.diff(self.y) / h
        m = np.zeros_like(self.y)
        m[0], m[-1] = d[0], d[-1]
        for i in range(1, len(m) - 1):
            if d[i - 1] * d[i] > 0:
                w1, w2 = 2 * h[i] + h[i - 1], h[i] + 2 * h[i - 1]
                m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i])
        self.m = m

    def __call__(self, x):
        x = np.asarray(x, dtype=float)
        u = np.sqrt(np.clip(x, 0, None)) if self.sqrt_x else x
        u = np.clip(u, self.x[0], self.x[-1])
        i = np.clip(np.searchsorted(self.x, u) - 1, 0, len(self.x) - 2)
        h = self.x[i + 1] - self.x[i]
        t = (u - self.x[i]) / h
        h00 = (1 + 2 * t) * (1 - t) ** 2
        h10 = t * (1 - t) ** 2
        h01 = t * t * (3 - 2 * t)
        h11 = t * t * (t - 1)
        return h00 * self.y[i] + h10 * h * self.m[i] + h01 * self.y[i + 1] + h11 * h * self.m[i + 1]


class Body:
    """A lofted body with elliptical sections: centre (yc, zc), half-width a, half-height b.

    theta = 0 is the starboard equator, pi/2 the crown, pi the port equator, -pi/2 the keel.
    """

    def __init__(self, x0, x1, zc, half_w, half_h, yc=0.0, power=2.0):
        self.x0, self.x1 = x0, x1
        self.zc, self.a, self.b = zc, half_w, half_h
        self.yc = yc
        self.power = power

    def section(self, x, theta):
        e = 2.0 / self.power
        c, s = np.cos(theta), np.sin(theta)
        y = self.yc + self.a(x) * np.sign(c) * np.abs(c) ** e
        z = self.zc(x) + self.b(x) * np.sign(s) * np.abs(s) ** e
        return y, z

    def point(self, x, theta):
        y, z = self.section(x, theta)
        return np.stack([np.broadcast_to(x, np.shape(y)), y, z], axis=-1)

    def normal(self, x, theta, eps=1e-4):
        """Outward unit normal by finite differences."""
        p = self.point(x, theta)
        dx = self.point(np.asarray(x) + eps, theta) - p
        dt = self.point(x, np.asarray(theta) + eps) - p
        n = np.cross(dt, dx)
        ln = np.linalg.norm(n, axis=-1, keepdims=True)
        return n / np.where(ln < 1e-20, 1.0, ln)

    # --- port-side helpers for decals -------------------------------------------------
    def theta_of_z(self, x, z):
        """Port-side theta of the skin point at height z (side projection)."""
        s = np.clip((np.asarray(z) - self.zc(x)) / self.b(x), -1, 1)
        return np.pi - np.arcsin(s)

    def arc_table(self, x, n=721):
        """Arc length s(theta) on the port half, s = 0 at the equator, positive upward."""
        th = np.linspace(np.pi * 1.5, np.pi * 0.5, n)  # keel -> port equator -> crown
        y, z = self.section(np.full(n, x), th)
        seg = np.hypot(np.diff(y), np.diff(z))
        s = np.concatenate([[0.0], np.cumsum(seg)])
        s -= np.interp(np.pi, th[::-1], s[::-1])
        return th, s

    def s_of_z(self, x, z):
        th, s = self.arc_table(x)
        return float(np.interp(-self.theta_of_z(x, z), -th, s))

    def port_xz(self, x, z):
        """Port skin points and outward normals at station x and height z (side projection)."""
        x = np.asarray(x, dtype=float)
        theta = self.theta_of_z(x, z)
        return self.point(x, theta), self.normal(x, theta)

    def port_xs(self, x, v, z_ref=None):
        """Map decal coordinates to the port skin. Returns points and outward normals.

        x is the station. v is arc length measured up the section, from the equator when z_ref
        is None, otherwise from the skin point at height z_ref (so a line of constant v is level
        in a true side view while heights stay true arc lengths).
        """
        x = np.asarray(x, dtype=float)
        v = np.asarray(v, dtype=float)
        xs = np.linspace(x.min() - 1e-6, x.max() + 1e-6, max(2, int(np.ptp(x) / 0.02) + 2))
        th_at = []
        for xx in xs:
            th, s = self.arc_table(xx)
            s0 = 0.0 if z_ref is None else np.interp(-self.theta_of_z(xx, z_ref), -th, s)
            th_at.append(np.interp(v.ravel() + s0, s, th))
        th_at = np.array(th_at)
        fi = (x.ravel() - xs[0]) / (xs[1] - xs[0])
        i0 = np.clip(np.floor(fi).astype(int), 0, len(xs) - 2)
        f = fi - i0
        cols = np.arange(x.size)
        theta = ((1 - f) * th_at[i0, cols] + f * th_at[i0 + 1, cols]).reshape(x.shape)
        return self.point(x, theta), self.normal(x, theta)


# --- fuselage -------------------------------------------------------------------------
FUS_LEN = 26.34          # nose tip to tailcone tip (three-view: 86 ft 5 in)
R_FUS = 1.345            # constant section radius (2.69 m)
Z_TOP = 4.09             # crown of the constant section above ground (photo 12)
Z_BELLY = Z_TOP - 2 * R_FUS

_top = Curve([(0, 2.10), (0.355, 2.445), (0.89, 2.79), (1.59, 3.13), (2.29, 3.56), (3.0, 3.87),
              (3.7, 4.06), (4.4, Z_TOP), (21.0, Z_TOP), (22.5, 4.0), (23.8, 3.75), (24.8, 3.40),
              (25.47, 3.10), (FUS_LEN, 2.98)])
_bot = Curve([(0, 2.10), (0.355, 1.88), (0.89, 1.70), (1.59, 1.59), (2.29, 1.525), (3.0, 1.47),
              (3.7, 1.42), (5.0, Z_BELLY), (17.0, Z_BELLY), (18.5, 1.45), (20.5, 1.62),
              (22.66, 1.98), (24.77, 2.39), (26.0, 2.70), (FUS_LEN, 2.78)])
_halfw = Curve([(0, 0.0), (0.02, 0.07), (0.08, 0.14), (0.2, 0.225), (0.355, 0.30), (0.89, 0.56),
                (1.59, 0.87), (2.29, 1.08), (3.0, 1.25), (3.7, 1.33), (4.3, R_FUS), (17.0, R_FUS),
                (18.5, 1.25), (19.5, 1.12), (21.0, 1.0), (23.0, 0.8), (24.8, 0.52), (25.8, 0.28),
                (FUS_LEN, 0.11)], sqrt_x=True)
_nose_h = Curve([(0, 0.0), (0.02, 0.067), (0.08, 0.134), (0.2, 0.213), (0.355, 0.2825)],
                sqrt_x=True)


def _fus_zc(x):
    return 0.5 * (_top(x) + _bot(x))


def _fus_b(x):
    x = np.asarray(x, dtype=float)
    return np.where(x < 0.355, _nose_h(x), 0.5 * (_top(x) - _bot(x)))


FUSELAGE = Body(0.0, FUS_LEN, _fus_zc, _halfw, _fus_b)


def fuselage_stations():
    """Stations dense at the nose (uniform in sqrt x), then every 4 cm."""
    nose = np.linspace(0.0, 2.0, 170) ** 2
    rest = np.arange(4.0, FUS_LEN, 0.04)[1:]
    return np.concatenate([nose, rest, [FUS_LEN]])


def stripe_top_z(x):
    """Height where the pinstripes start: the window sill aft, dropping to the nose tip."""
    return 2.845 - 0.81 * np.exp(-np.asarray(x, dtype=float) / 1.03)


# Wing-body fairing: a canoe under the centre section (photo 12: lowest point 0.88 m).
_fair_bot = Curve([(9.9, 1.50), (10.6, 1.25), (11.6, 1.02), (13.0, 0.89), (16.0, 0.88),
                   (17.5, 0.98), (19.0, 1.22), (20.4, 1.62)])
_fair_w = Curve([(9.9, 0.0), (10.1, 0.55), (10.6, 1.05), (11.6, 1.45), (13.0, 1.62), (16.0, 1.62),
                 (17.5, 1.45), (19.0, 1.05), (20.2, 0.5), (20.4, 0.0)])
FAIRING_TOP = 2.15


def _fair_zc(x):
    return 0.5 * (FAIRING_TOP + _fair_bot(x))


def _fair_b(x):
    return np.maximum(0.5 * (FAIRING_TOP - _fair_bot(x)), 1e-3)


FAIRING = Body(9.9, 20.4, _fair_zc, _fair_w, _fair_b, power=2.6)

# --- nacelles (BR710), bodies of revolution about a slightly nose-up axis --------------
NAC_X0, NAC_LEN = 18.43, 5.25
NAC_Y, NAC_Z = 2.36, 3.14
NAC_PITCH = np.radians(1.2)
# (fraction of length, radius): outer skin from the lip highlight to the nozzle
NAC_OUTER = [(0.0, 0.705), (0.012, 0.76), (0.04, 0.815), (0.10, 0.872), (0.20, 0.915),
             (0.32, 0.935), (0.48, 0.925), (0.64, 0.86), (0.80, 0.735), (0.92, 0.60), (1.0, 0.50)]
# inner duct from the highlight back to the fan face
NAC_INNER = [(0.0, 0.705), (0.008, 0.665), (0.03, 0.635), (0.08, 0.622), (0.16, 0.63)]
NAC_LIP_END = 0.035      # the polished lip ends this far aft, as a fraction of length


def nacelle_axis(t, side):
    """Point on the nacelle axis; t in [0, 1], side = -1 port, +1 starboard."""
    d = t * NAC_LEN
    return np.array([NAC_X0 + d * np.cos(NAC_PITCH), side * NAC_Y, NAC_Z - d * np.sin(NAC_PITCH)])


def _nac_body(side):
    r = Curve([(NAC_X0 + f * NAC_LEN, v) for f, v in NAC_OUTER])
    return Body(NAC_X0, NAC_X0 + NAC_LEN, lambda x: NAC_Z - (np.asarray(x) - NAC_X0) * np.tan(NAC_PITCH),
                r, r, yc=side * NAC_Y)


NACELLE_PORT = _nac_body(-1)

# --- lifting surfaces -----------------------------------------------------------------


def airfoil(n=60, thickness=0.12, camber=0.015, camber_pos=0.4):
    """Closed airfoil loop (upper TE -> LE -> lower TE), chord 0..1, NACA 4-digit style.

    Returns (m, 2) points and the chord fraction of each, cosine-spaced so the nose is round.
    """
    beta = np.linspace(0, np.pi, n)
    xc = 0.5 * (1 - np.cos(beta))
    yt = 5 * thickness * (0.2969 * np.sqrt(xc) - 0.1260 * xc - 0.3516 * xc ** 2
                          + 0.2843 * xc ** 3 - 0.1036 * xc ** 4)
    yc = np.where(xc < camber_pos, camber / camber_pos ** 2 * (2 * camber_pos * xc - xc ** 2),
                  camber / (1 - camber_pos) ** 2 * ((1 - 2 * camber_pos) + 2 * camber_pos * xc - xc ** 2))
    upper = np.stack([xc, yc + yt], axis=1)[::-1]
    lower = np.stack([xc, yc - yt], axis=1)[1:]
    return np.concatenate([upper, lower])


# Sections: (y, x_le, z_le, chord, incidence_deg, thickness)
WING = [
    (0.00, 9.55, 1.30, 7.55, 3.0, 0.135),
    (1.345, 10.47, 1.36, 6.43, 3.0, 0.135),
    (4.50, 12.89, 1.50, 4.37, 2.0, 0.120),
    (9.00, 16.35, 1.69, 2.55, 0.5, 0.105),
    (13.98, 20.17, 1.90, 1.25, -1.0, 0.100),
]
# Winglet path, continuing from the wing tip: (y, z, x_le, chord)
WINGLET = [
    (14.05, 1.93, 20.30, 1.16),
    (14.13, 2.02, 20.45, 1.05),
    (14.19, 2.20, 20.72, 0.88),
    (14.25, 2.55, 21.20, 0.66),
    (14.31, 2.95, 21.72, 0.44),
    (14.33, 3.12, 21.93, 0.34),
]
# Tailplane half: (y, x_le, z, chord, thickness)
TAILPLANE = [
    (0.00, 24.85, 6.74, 3.65, 0.10),
    (2.40, 27.05, 6.67, 2.25, 0.09),
    (4.70, 29.17, 6.60, 1.05, 0.09),
    (4.84, 29.42, 6.595, 0.75, 0.09),
]
# Fin: (z, x_le, x_te, thickness)
FIN = [
    (3.60, 19.70, 25.60, 0.060),
    (4.09, 20.15, 25.92, 0.075),
    (4.40, 21.20, 26.12, 0.090),
    (4.69, 22.10, 26.30, 0.095),
    (6.40, 24.12, 27.40, 0.095),
    (6.75, 24.52, 27.62, 0.095),
    (7.00, 24.80, 27.60, 0.095),
    (7.16, 25.00, 27.35, 0.090),
    (7.30, 25.30, 26.95, 0.085),
    (7.40, 25.65, 26.55, 0.075),
    (7.44, 25.95, 26.25, 0.060),
]

# --- gear and ground --------------------------------------------------------------------
NOSE_GEAR_X = 2.62
MAIN_GEAR_X = 15.75
MAIN_GEAR_Y = 2.03       # half of the 4.06 m track
NOSE_WHEEL_R, MAIN_WHEEL_R = 0.268, 0.470

# --- windows ----------------------------------------------------------------------------
WINDOW_X0, WINDOW_PITCH, WINDOW_Z = 5.825, 0.819, 3.045
WINDOW_W, WINDOW_H = 0.285, 0.405
N_WINDOWS_PORT, N_WINDOWS_STBD = 13, 14
