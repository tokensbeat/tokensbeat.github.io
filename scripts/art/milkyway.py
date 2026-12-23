#!/usr/bin/env python3
"""The Milky Way as it looks from the Sun, computed: the ground of the home page's sky.

No photograph is in it. A small model of the galaxy: old stars in the disc and in the bar in the middle, young ones in
the arms, and fifteen sheets of torn, branching dust, with the clouds everybody can see at about their true directions
and distances. The light along every line of sight is added up behind the dust it has to cross, which dims blue more
than red, and glowing gas and light caught on the dust are laid over it. It writes sky-light.webp (cool, for the day) and
sky-dark.webp (warm, for the night), 100 degrees left and right of the middle and 34 up and down; src/home/sky.ts strews
the stars over them.

  python3 scripts/art/milkyway.py [folder]        into src/home/img, or the folder; half a minute on 32 cores
  needs Linux or macOS, numpy, scipy and Pillow; the published pictures are from numpy 2.5.0, scipy 1.18.0, Pillow 12.2.0
"""

import os
import sys
from multiprocessing import get_context

os.environ.setdefault("OMP_NUM_THREADS", "1")
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates

SPAN, HALF, PX = 100.0, 34.0, 16  # degrees left and right of the middle, up and down; pixels a degree
R0, Z0 = 8.2, 0.02
EXT = np.array([0.64, 1.0, 1.45])
H0 = 0.085  # how strongly dust takes red, green and blue; how thick the dust lies, kpc


def cube(n, k0, dk, seed):
    """A periodic cube of soft noise whose features are about n / k0 cells wide."""
    r = np.random.default_rng(seed)
    k = np.fft.fftfreq(n) * n
    kx, ky, kz = np.meshgrid(k, k, np.fft.rfftfreq(n) * n, indexing="ij")
    q = np.sqrt(kx**2 + ky**2 + kz**2)
    f = np.fft.irfftn(np.fft.rfftn(r.standard_normal((n, n, n))) * np.exp(-(((q - k0) / dk) ** 2)), s=(n, n, n), axes=(0, 1, 2))
    return ((f - f.mean()) / f.std()).astype(np.float32)


A, B = None, None
K0 = 13
look = lambda F, x, y, z, edge: map_coordinates(F, [np.mod(c / edge, 1) * F.shape[0] for c in (x, y, z)], order=1, mode="grid-wrap", output=np.float32)


def soft(x, y, z, size, s=1.0, n=None, fall=0.55):
    """Billows, features about `size` kpc wide at the distance s, down to what the picture can show; unit variance."""
    n = n or int(np.clip(np.log2(size / s * 57.3 * PX / 1.7), 3, 9))
    t = sum(fall**k * look(A if k % 2 else B, x + 1.7 * k, y - 0.9 * k, z + 0.4 * k, size * K0 / 2**k) for k in range(n))
    return t / np.sqrt(sum(fall ** (2 * k) for k in range(n)))


def threads(x, y, z, size, s, warp=0.55):
    """Branching threads (a ridged multifractal, its ground gently bent): about 0 in the holes, 1 on a thread, more where threads meet. No finer than the picture can show."""
    e = size * K0
    n = int(np.clip(np.log2(size / s * 57.3 * PX / 4.5), 2, 6))
    wx, wy, wz = (warp * size * look(B, x + k, y, z, e * 2.4) for k in (0.31, 1.13, 2.27))
    x, y, z = x + wx, y + wy, z + wz
    t, w, total = 0, 1, 0
    for k in range(n):
        r = np.exp(-((look(A if k % 2 else B, x + 2.1 * k, y + 0.7 * k, z - 1.3 * k, e / 2.05**k) / (0.50 - 0.03 * k)) ** 2))
        t = t + 0.56**k * r * w
        total += 0.56**k
        w = np.clip(r * 1.7, 0, 1) * 0.75 + 0.25
    return t / total * 1.75


# Clouds everybody can see: longitude, latitude, distance in kpc, half widths in degrees, tilt, magnitudes of dust.
CLOUDS = [
    (11, 5.6, 0.24, 9, 3.0, 12, 2.6),
    (22, 5.4, 0.30, 11, 3.6, 2, 3.8),
    (33, 4.0, 0.38, 11, 3.2, -10, 3.8),
    (28, 9.6, 0.28, 9, 3.0, -14, 2.4),
    (17, 12, 0.2, 8, 3, 8, 1.7),
    (44, 2.2, 0.50, 11, 2.6, -10, 3.4),
    (54, 0.8, 0.55, 10, 2.3, -7, 3.2),
    (65, -0.7, 0.65, 10, 2.1, -4, 3.0),
    (75.5, -0.7, 0.8, 7, 2.1, 6, 3.4),
    (84, 0.8, 0.7, 6, 2.6, 14, 3.0),
    (94, 3, 0.6, 7, 3.2, 10, 2.8),
    (0, 4.5, 0.14, 6.4, 1.2, -9, 3.8),
    (4.6, 5.8, 0.14, 3, 2.0, 20, 3.6),
    (355.5, 6.8, 0.14, 4.6, 1.2, 34, 2.6),
    (357.2, 10.6, 0.13, 7.2, 1.3, 38, 2.6),
    (353.2, 15.8, 0.13, 3.4, 2.0, 40, 3.0),
    (3.4, 9.4, 0.15, 5, 1.4, -30, 1.9),
    (345, 5.8, 0.35, 7, 2.6, -18, 2.4),
    (338.5, 8, 0.22, 7, 3.2, -30, 2.6),
    (332, 4.4, 0.4, 6, 2.0, 10, 1.6),
    (325, 2.0, 0.5, 7, 1.4, 4, 1.7),
    (315, 0.9, 0.6, 6, 1.2, -6, 1.6),
    (302.6, -0.8, 0.18, 3.1, 2.3, 25, 3.2),
    (309.8, 0.9, 0.4, 3.4, 1.0, -20, 1.3),
    (296, -2.8, 0.3, 5, 1.2, 15, 1.0),
    (283, -2.4, 0.5, 5, 1.2, -12, 1.0),
    (267, 0.4, 0.8, 7, 1.8, 0, 1.8),
]
BRIGHT = [
    (1.5, -3.4, 6, 2.4, 4, 0.8),
    (27, -2.6, 3.4, 1.8, 0, 0.9),
    (12.6, -1.5, 1.4, 0.8, 20, 1.3),
    (18, -2.8, 3.4, 1.4, 0, 0.5),
    (38, -3.2, 5, 1.7, 0, 0.4),
    (70, 3.6, 9, 2.4, -4, 0.9),
    (54, 4.6, 9, 2.0, -9, 0.6),
    (88, -3.8, 6, 2.1, 10, 0.6),
    (333, -1.8, 6, 1.7, 0, 1.0),
    (321, -1.4, 8, 1.9, 0, 0.9),
    (308, 1.8, 7, 2.2, 0, 1.0),
    (296, 0.3, 7, 2.1, 0, 1.1),
    (287.5, -0.9, 5, 2.0, -8, 1.6),
    (274, -1.8, 9, 2.2, 0, 0.9),
]
SHEETS = [0.14, 0.22, 0.30, 0.40, 0.55, 0.72, 1.0, 1.45, 2.0, 2.8, 3.7, 4.8, 6.2, 8.2, 11]


def tile(cols):
    W, H = int(2 * SPAN * PX), int(2 * HALF * PX)
    l = np.radians(SPAN - (cols + 0.5) / PX)[None, :]
    b = np.radians(HALF - (np.arange(H) + 0.5) / PX)[:, None]
    cl, sl, cb, sb = np.cos(l), np.sin(l), np.cos(b), np.sin(b)
    one = np.ones((H, len(cols)), np.float32)
    far = lambda l0: np.degrees(np.angle(np.exp(1j * (l - np.radians(l0))))) * cb
    ell = lambda l0, b0, wl, wb, turn: (lambda x, y, q: ((x * np.cos(q) + y * np.sin(q)) / wl) ** 2 + ((-x * np.sin(q) + y * np.cos(q)) / wb) ** 2)(
        far(l0), np.degrees(b) - b0, np.radians(turn)
    )
    at = lambda s: (R0 - s * cb * cl, s * cb * sl, s * sb * one + Z0)

    def spiral(x, y):
        R = np.hypot(x, y)
        phi = np.arctan2(y, x)
        return R, sum(
            np.exp(-(((np.angle(np.exp(1j * (phi - np.log(np.maximum(R, 0.3) / r0) / np.tan(np.radians(12.6))))) * R * np.sin(np.radians(12.6))) / w) ** 2)) * a
            for r0, w, a in ((8.45, 0.30, 0.5), (6.75, 0.38, 1.0), (5.1, 0.44, 1.1), (10.1, 0.42, 0.8))
        )

    # the dust, sheet by sheet: what the disc holds between two sheets, gathered on threads
    tau = []
    for k, s in enumerate(SHEETS):
        x, y, z = at(s)
        R, arms = spiral(x, y)
        ds = (SHEETS[min(k + 1, len(SHEETS) - 1)] - SHEETS[max(k - 1, 0)]) / 2
        size = 0.070 * s**0.62 + 0.004
        f = threads(x, y, z * 1.3, size, s)
        body = soft(x + 4, y * 1.15, z * 1.35, size * 1.9, s, None, 0.60)
        wave = 0.020 * np.sin(x * 2.1) + 0.016 * np.cos(y * 1.7) + 0.35 * H0 * soft(x, y, 0 * z, size * 2.5, s, 2)
        lie = np.exp(-((np.abs(z - wave) / H0) ** 1.35))
        t = (
            1.25
            * ds
            * np.exp(-(R - R0) / 5.0)
            * (1 - 0.45 * np.exp(-((R / 2.6) ** 2)))
            * (0.6 + 0.85 * arms)
            * lie
            * (np.exp(1.0 * body - 0.5) * (0.75 + 0.3 * f) * 0.42 if s < 0.9 else np.exp(1.32 * body - 0.92) * (0.46 + 0.82 * f))
        )
        for q, (l0, b0, d, wl, wb, turn, av) in enumerate(CLOUDS):
            if np.argmin(np.abs(np.log(np.array(SHEETS) / d))) != k:
                continue
            E = np.exp(-ell(l0, b0, wl, wb, turn) * 0.8)
            if E.max() < 0.01:
                continue
            g = threads(x + q, y, z, size, s)
            m = soft(x - q, y, z * 1.1, size * 2.0, s, None, 0.60)
            t = t + av * 0.92 * np.clip(E * (0.78 + 0.46 * m + 0.20 * g) - 0.15 + 0.24 * m * np.sqrt(E) + 0.10 * g * np.sqrt(E), 0, 1.7) ** 1.5 * (
                0.74 + 0.34 * g
            )
        if k in (0, 1, 2):
            t = (
                t
                + 1.05
                * np.exp(-ell(358, 5.5, 19, 7.5, -4) * 0.9)
                * np.clip(0.52 * soft(x + 7 + k, y, z, size * 1.9, s, None, 0.61) + 0.55 * threads(x + 7 + k, y, z, size * 1.1, s) - 0.62, 0, 2) ** 1.15
                * 1.9
            )  # the threads before the dome over the middle
        tau.append(t.astype(np.float32))
    glow = one.copy()
    x, y, z = at(1.0)
    puff = soft(x, y, z, 0.10, 1.0, 6, 0.55)
    for l0, b0, wl, wb, turn, more in BRIGHT:
        glow += more * np.exp(-ell(l0, b0, wl, wb, turn) * 0.9) * np.clip(1 + 0.55 * puff, 0.1, 3)
    old, young, scat = (np.zeros((3, H, len(cols)), np.float32) for _ in range(3))
    gas = np.zeros((H, len(cols)), np.float32)
    T0 = np.zeros((H, len(cols)), np.float32)
    j = 0
    edges = np.geomspace(0.04, 17, 90)
    for s0, s1 in zip(edges[:-1], edges[1:]):
        s, ds = (s0 + s1) / 2, s1 - s0
        while j < len(SHEETS) and SHEETS[j] < s:  # through the next sheet: a little light is caught on it
            x, y, z = at(SHEETS[j])
            R, arms = spiral(x, y)
            lit = (0.30 + arms) * np.exp(-(R - R0) / 3.4) * np.exp(-((z / 0.22) ** 2))
            hot = (
                np.clip(soft(x + 9, y, z, 0.16 * SHEETS[j] ** 0.5, SHEETS[j], None, 0.58) - 1.05, 0, 3) ** 1.3
                * arms
                * np.exp(-((z / 0.055) ** 2))
                * (SHEETS[j] > 0.9)
            )
            for c in range(3):
                scat[c] += (1 - np.exp(-tau[j] * 1.1)) * lit * np.exp(-EXT[c] * (T0 + 0.5 * tau[j]))
            gas += hot * np.exp(-0.75 * (T0 + 0.3 * tau[j]))
            T0 = T0 + tau[j]
            j += 1
        x, y, z = at(s)
        R, arms = spiral(x, y)
        base = np.exp(-(R - R0) / 2.7) * (1 - 0.9 * np.exp(-((R / 2.6) ** 2)))
        a = np.radians(27)
        xb, yb = x * np.cos(a) + y * np.sin(a), -x * np.sin(a) + y * np.cos(a)
        bar = 13 * np.exp(-0.5 * np.sqrt(((xb / 1.85) ** 2 + (yb / 0.92) ** 2) ** 2 + (z / 0.74) ** 4)) + 2.6 * np.exp(
            -np.sqrt(x**2 + y**2 + (z / 0.74) ** 2) / 0.95
        )
        o, n = (base * (0.72 * np.cosh(z / 0.30) ** -2.0 + 0.05 * np.exp(-np.abs(z) / 1.0)) + bar) * ds * glow, base * 1.25 * arms * np.cosh(
            z / 0.17
        ) ** -2.0 * ds * glow
        for c in range(3):
            T = np.exp(-EXT[c] * T0)
            old[c] += o * T
            young[c] += n * T
    return cols[0], old, young, scat, gas, T0


C = lambda *v: np.array(v, np.float32)[:, None, None]
# nebulae: longitude, latitude, radius in degrees, strength (glowing hydrogen, at their true places)
NEB = [
    (6, -1.2, 0.55, 1),
    (7, -0.2, 0.3, 0.6),
    (15.1, -0.7, 0.4, 1),
    (17, 0.8, 0.45, 0.8),
    (18.7, 1.9, 0.9, 0.4),
    (351.2, 0.7, 0.5, 0.9),
    (353.2, 0.9, 0.55, 1),
    (345.2, 1.3, 0.9, 0.5),
    (348.7, -1, 0.3, 0.4),
    (337, -0.3, 0.5, 0.35),
    (327.3, -0.6, 0.4, 0.4),
    (287.5, -0.7, 1.0, 1.5),
    (291.3, -0.7, 0.45, 0.8),
    (294.8, -1.7, 0.7, 0.6),
    (305.3, 0.1, 0.4, 0.3),
    (79, 1, 3.4, 0.45),
    (85.2, -0.8, 1.1, 0.8),
    (78.5, 2.2, 1.8, 0.5),
    (268, -1.2, 1.2, 0.4),
    (49.2, -0.4, 0.4, 0.4),
    (30.8, 0, 0.4, 0.3),
    (23.5, 0, 0.8, 0.3),
    (8.2, 0.2, 0.3, 0.25),
]
LOOKS = {
    # old stars, young stars, light on dust, gas, night sky away from the band and near it, exposure, contrast, colourfulness, tint of faint light, tint of all
    "light": dict(
        old=(1, 0.88, 0.78),
        young=(0.34, 0.62, 1),
        scat=(0.16, 0.38, 1),
        gas=(0.80, 0.22, 0.95),
        sky=(0.0012, 0.0036, 0.0150),
        rim=(0.0040, 0.0120, 0.0520),
        open=0.92,
        bend=1.10,
        colour=1.20,
        faint=(0.26, 0.80, 2.10),
        lens=(0.80, 0.97, 1.16),
    ),
    "dark": dict(
        old=(1, 0.66, 0.29),
        young=(1, 0.66, 0.46),
        scat=(0.80, 0.30, 0.40),
        gas=(1, 0.24, 0.26),
        sky=(0.0072, 0.0030, 0.0052),
        rim=(0.0250, 0.0080, 0.0170),
        open=1.10,
        bend=0.97,
        colour=1.20,
        faint=(1.22, 0.68, 1.02),
    ),
}


def grade(P, look):
    """From light to picture: every kind of light gets its colour, then the whole is exposed like a photograph."""
    o = LOOKS[look]
    H, W = P["tau"].shape
    l = SPAN - (np.arange(W) + 0.5) / W * 2 * SPAN
    b = HALF - (np.arange(H) + 0.5) / H * 2 * HALF
    px = W / 2 / SPAN
    noise = lambda deg, seed: (lambda n: n / n.std())(gaussian_filter(np.random.default_rng(seed).standard_normal((H, W)), deg * px))
    gas = P["gas"] * 6
    ll = ((l + 180) % 360) - 180
    ripple = 0.8 * noise(0.5, 4) + 0.55 * noise(0.22, 9) + 0.35 * noise(0.10, 2)
    tex = np.exp(0.75 * ripple - 0.4) * (0.45 + np.exp(-((noise(0.42, 21) / 0.45) ** 2)))
    for l0, b0, r, a in NEB:
        d2 = ((((l - l0 + 180) % 360) - 180)[None, :] ** 2 + (b - b0)[:, None] ** 2) / r**2
        gas = gas + a * 3.4 / max(1, r) ** 0.7 * np.exp(-d2 * 1.7) * (0.15 + tex) * np.exp(-0.12 * P["tau"])
    I = P["old"] * C(*o["old"]) + P["young"] * C(*o["young"]) * 1.5 + P["scat"] * C(*o["scat"]) * 0.30 + gas[None] * C(*o["gas"]) * 1.0
    Y = (I * C(0.25, 0.62, 0.13)).sum(0)
    k = 1 / np.percentile(Y, 99.75)
    y = Y * k * 14 * o["open"]
    T = (np.arcsinh(y) / np.arcsinh(14 * o["open"] * 1.9)) ** (1.34 * o["bend"])
    T = np.minimum(T, 1.06)
    hue = I / np.maximum(Y, 1e-6)[None]
    grey = np.ones_like(hue)
    sat = o["colour"] * (1 - 0.42 * np.clip(T - 0.62, 0, 1) / 0.5)
    lin = np.maximum(grey + (hue - grey) * sat[None], 0.02) * (T**2.0)[None]
    cold = np.clip((0.62 - T) / 0.5, 0, 1) ** 1.2
    lin = lin * (1 + cold[None] * (C(*o["faint"]) - 1)) * C(*o.get("lens", (1, 1, 1)))
    edge = np.exp(-((np.abs(b) / 17.0) ** 1.6))[:, None]
    veil = np.exp(-((np.abs(ll) / 38) ** 2))[None, :] * np.exp(-((np.abs(b) / 9) ** 2))[:, None]
    lin = lin + veil[None] * C(*o["old"]) * 0.010 + C(*o["sky"]) + (C(*o["rim"]) - C(*o["sky"])) * edge[None]
    lin = lin / (1 + np.maximum(lin.max(0) - 0.9, 0))[None]
    return np.clip(np.where(lin <= 0.0031308, 12.92 * lin, 1.055 * np.clip(lin, 0, 1) ** (1 / 2.4) - 0.055), 0, 1)


if __name__ == "__main__":
    A, B = cube(256, K0, 5, 3), cube(256, K0, 5, 11)
    # A fork, so that every process has the two cubes.
    with get_context("fork").Pool(min(32, os.cpu_count() or 1)) as p:
        out = sorted(p.map(tile, np.array_split(np.arange(int(2 * SPAN * PX)), 128), chunksize=1), key=lambda o: o[0])
    P = {n: np.concatenate([o[k + 1] for o in out], axis=-1).astype(np.float32) for k, n in enumerate(("old", "young", "scat", "gas", "tau"))}
    to = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../src/home/img")
    os.makedirs(to, exist_ok=True)
    for k in LOOKS:
        f = f"{to}/sky-{k}.webp"
        Image.fromarray((np.moveaxis(grade(P, k), 0, -1) * 255).round().astype(np.uint8)).save(f, quality=82, method=5)
        print(f, os.path.getsize(f) // 1024, "KB")
