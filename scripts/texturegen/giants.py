"""Cloud worlds (Venus and the four giants), the ring strips and the sky."""
import numpy as np
from numba import njit, prange

from .common import grid, mix, ramp, save_jpg, save_png, smoothstep, solid, unit
from .noise import fbm, ridged


def _sphere(lon, lat):
    lo, la = np.radians(lon), np.radians(lat)
    return np.cos(la) * np.cos(lo), np.sin(la), -np.cos(la) * np.sin(lo)


@njit(parallel=True, fastmath=True)
def _backtrace(lon, lat, u, v, steps):
    """Follow each pixel backwards through a velocity field (degrees per step)."""
    h, w = lon.shape
    vh, vw = u.shape
    out_lon = np.empty_like(lon)
    out_lat = np.empty_like(lat)
    for i in prange(h):
        for j in range(w):
            x = lon[i, j]
            y = lat[i, j]
            for _ in range(steps):
                fu = (x + 180.0) / 360.0 * vw - 0.5
                fv = (90.0 - y) / 180.0 * vh - 0.5
                i0 = int(np.floor(fv))
                j0 = int(np.floor(fu))
                a = fv - i0
                b = fu - j0
                i0 = min(max(i0, 0), vh - 1)
                i1 = min(i0 + 1, vh - 1)
                j0 = j0 % vw
                j1 = (j0 + 1) % vw
                du = (u[i0, j0] * (1 - b) + u[i0, j1] * b) * (1 - a) + (u[i1, j0] * (1 - b) + u[i1, j1] * b) * a
                dv = (v[i0, j0] * (1 - b) + v[i0, j1] * b) * (1 - a) + (v[i1, j0] * (1 - b) + v[i1, j1] * b) * a
                x -= du
                y -= dv
                if x > 180.0:
                    x -= 360.0
                elif x < -180.0:
                    x += 360.0
                y = min(max(y, -89.9), 89.9)
            out_lon[i, j] = x
            out_lat[i, j] = y
    return out_lon, out_lat


def _curl(seed, freq, strength, width=1440, height=720):
    """Divergence-free turbulence from a noise stream function."""
    _, _, x, y, z = grid(width, height)
    psi = fbm(x, y, z, seed=seed, octaves=4, freq=freq, gain=0.55).astype(np.float64)
    lat = np.pi / 2 - (np.arange(height) + 0.5) / height * np.pi
    coslat = np.clip(np.cos(lat), 0.15, 1)[:, None]
    dlat = (np.vstack([psi[:1], psi[:-1]]) - np.vstack([psi[1:], psi[-1:]])) / 2
    dlon = (np.roll(psi, -1, 1) - np.roll(psi, 1, 1)) / 2 / coslat
    u, v = -dlat, dlon
    scale = strength / (np.percentile(np.hypot(u, v), 95) + 1e-9)
    return u * scale, v * scale


def _vortex(u, v, lon, lat, clon, clat, rx, ry, speed):
    dx = ((lon - clon + 540.0) % 360.0 - 180.0) / rx
    dy = (lat - clat) / ry
    r2 = dx * dx + dy * dy
    s = speed * np.exp(1.0 - r2) * (r2 < 9)
    u += -s * dy
    v += s * dx * (ry / rx)


def _ellipse_r(lon, lat, clon, clat, rx, ry):
    dx = ((lon - clon + 540.0) % 360.0 - 180.0) / rx
    dy = (lat - clat) / ry
    return np.hypot(dx, dy), np.arctan2(dy, dx)


def jupiter():
    w, h = 2048, 1024
    lon_r, lat_r, x, y, z = grid(w, h)
    lon, lat = np.degrees(lon_r), np.degrees(lat_r)

    vw, vh = 1440, 720
    vlon_r, vlat_r, _, _, _ = grid(vw, vh)
    vlon, vlat = np.degrees(vlon_r), np.degrees(vlat_r)
    u, v = _curl(201, 9.0, 0.085)
    u2, v2 = _curl(202, 24.0, 0.04)
    u += u2 + 0.17 * np.sin(np.radians(vlat) * 12.5) * np.exp(-((vlat / 52.0) ** 2))
    u += 0.2 * np.exp(-((vlat / 6.5) ** 2))
    v = v + v2
    spot = (-38.0, -21.5, 10.5, 6.2)
    _vortex(u, v, vlon, vlat, *spot, 0.34)
    ovals = [(25, -40.5, 3.6, 2.6), (64, -41, 3.0, 2.2), (118, -39.5, 3.2, 2.4), (-130, -41, 2.8, 2.0),
             (-96, 34, 2.6, 1.9), (140, 23, 2.4, 1.6)]
    for o in ovals:
        _vortex(u, v, vlon, vlat, *o, 0.16)
    rng = np.random.default_rng(203)
    for _ in range(90):
        clat = rng.uniform(-62, 62)
        size = rng.uniform(1.2, 3.4)
        _vortex(u, v, vlon, vlat, rng.uniform(-180, 180), clat, size * 1.6, size, rng.choice([-1, 1]) * 0.09)

    lon0, lat0 = _backtrace(lon, lat, u, v, 70)
    sx, sy, sz = _sphere(lon0, lat0)
    warp = fbm(sx, sy * 2.5, sz, seed=204, octaves=6, freq=5.0, gain=0.55)
    fine = fbm(sx, sy * 7.0, sz, seed=205, octaves=6, freq=9.0, gain=0.58)
    streak = fbm(sx, sy * 14.0, sz, seed=206, octaves=4, freq=4.0)
    lat_w = lat0 + warp * 5.0 + fine * 1.8

    bands = [
        (-90, (86, 84, 88)), (-68, (108, 100, 96)), (-58, (138, 124, 108)), (-52, (116, 100, 88)),
        (-46, (172, 156, 134)), (-41, (142, 118, 98)), (-36, (198, 180, 154)), (-31, (168, 138, 108)),
        (-27.5, (214, 196, 170)), (-23, (232, 220, 198)), (-19.5, (190, 152, 118)), (-16, (150, 104, 74)),
        (-12.5, (186, 146, 110)), (-10, (158, 110, 78)), (-7, (226, 208, 180)), (-3, (240, 230, 208)),
        (0, (214, 192, 162)), (2.5, (236, 224, 200)), (6.5, (230, 210, 180)), (8.5, (164, 112, 78)),
        (12, (138, 92, 66)), (15.5, (176, 124, 88)), (18.5, (222, 204, 176)), (22, (232, 218, 196)),
        (25, (168, 128, 98)), (28.5, (178, 146, 116)), (32, (214, 196, 170)), (36, (150, 122, 100)),
        (40, (188, 170, 146)), (45, (136, 114, 96)), (50, (164, 148, 128)), (58, (124, 110, 98)),
        (70, (104, 96, 92)), (90, (84, 82, 86)),
    ]
    colour = ramp(lat_w, bands)
    colour *= (1.0 + fine * 0.3 + streak * 0.2)[..., None]
    cream = smoothstep(0.1, 0.34, fbm(sx, sy * 4.0, sz, seed=207, octaves=6, freq=8.0, gain=0.6))
    colour = mix(colour, (244, 236, 218), cream * np.exp(-((lat_w / 24.0) ** 2)) * 0.55)
    rust = smoothstep(0.12, 0.34, fbm(sx, sy * 4.0, sz, seed=208, octaves=6, freq=7.0, gain=0.6))
    colour = mix(colour, (136, 82, 54), rust * np.exp(-(((np.abs(lat_w) - 12) / 8.0) ** 2)) * 0.6)

    polar = smoothstep(48, 66, np.abs(lat) + warp * 10)
    mottled = fbm(x, y, z, seed=209, octaves=6, freq=22.0, gain=0.62)
    colour = mix(colour, ramp(mottled, [(-0.2, (80, 80, 90)), (0.0, (112, 104, 100)), (0.2, (150, 136, 120))]),
                 polar * 0.75)

    # The Great Red Spot: a swirled oval inside a pale hollow.
    jitter = fbm(x, y, z, seed=210, octaves=5, freq=14.0)
    r, theta = _ellipse_r(lon, lat, *spot)
    r = r * (1 + jitter * 0.14)
    swirl = theta + (1.0 - np.clip(r, 0, 1)) * 4.2
    sr = np.clip(r, 0, 1.6)
    arms = fbm(sr * np.cos(swirl), sr * np.sin(swirl), sr * 3.0, seed=211, octaves=5, freq=2.6, gain=0.6)
    hollow = np.exp(-(((r - 1.22) / 0.2) ** 2))
    colour = mix(colour, (236, 222, 198), hollow * 0.78)
    core = ramp(r + arms * 0.35, [(0.0, (158, 70, 48)), (0.35, (188, 94, 62)), (0.7, (204, 118, 82)),
                                  (0.95, (176, 108, 80)), (1.2, (192, 150, 122))])
    core *= (1.0 + arms * 0.34)[..., None]
    colour = mix(colour, core, 1.0 - smoothstep(0.9, 1.08, r))

    for i, (clon, clat, rx, ry) in enumerate(ovals):
        r, _ = _ellipse_r(lon, lat, clon, clat, rx, ry)
        r = r * (1 + jitter * 0.2)
        colour = mix(colour, (116, 92, 76), np.exp(-(((r - 1.1) / 0.22) ** 2)) * 0.45)
        colour = mix(colour, (240, 234, 222), (1 - smoothstep(0.6, 1.05, r)) * (0.9 if i < 4 else 0.7))
    for clon in (-150, 12, 96):
        r, _ = _ellipse_r(lon + jitter * 6, lat, clon, 14.5, 7.0, 1.6)
        colour = mix(colour, (96, 62, 48), (1 - smoothstep(0.6, 1.15, r)) * 0.8)

    save_jpg(colour, "textures/jupiter/color.jpg", quality=89, small=(1024, 512))


def saturn():
    w, h = 2048, 1024
    lon_r, lat_r, x, y, z = grid(w, h)
    lon, lat = np.degrees(lon_r), np.degrees(lat_r)
    vlon_r, vlat_r, _, _, _ = grid(1440, 720)
    vlat = np.degrees(vlat_r)
    u, v = _curl(221, 11.0, 0.045)
    u += 0.12 * np.sin(np.radians(vlat) * 14.0) * np.exp(-((vlat / 55.0) ** 2))
    lon0, lat0 = _backtrace(lon, lat, u, v, 50)
    sx, sy, sz = _sphere(lon0, lat0)
    warp = fbm(sx, sy * 3.0, sz, seed=222, octaves=5, freq=5.0)
    fine = fbm(sx, sy * 11.0, sz, seed=223, octaves=5, freq=7.0, gain=0.55)
    lat_w = lat0 + warp * 2.6 + fine * 1.0
    bands = [
        (-90, (112, 112, 112)), (-72, (138, 126, 104)), (-60, (168, 148, 112)), (-50, (188, 166, 124)),
        (-42, (172, 148, 110)), (-34, (206, 182, 136)), (-27, (186, 160, 116)), (-20, (218, 194, 146)),
        (-13, (202, 176, 128)), (-7, (232, 212, 166)), (0, (240, 224, 182)), (8, (232, 212, 164)),
        (13, (196, 166, 118)), (19, (222, 198, 150)), (26, (184, 156, 112)), (33, (210, 188, 142)),
        (41, (174, 154, 114)), (50, (192, 174, 132)), (60, (160, 150, 122)), (68, (148, 146, 128)),
        (90, (104, 116, 128)),
    ]
    colour = ramp(lat_w, bands)
    colour *= (1.0 + fine * 0.13)[..., None]

    # north polar hexagon
    rho = 90.0 - lat
    sector = np.mod(np.radians(lon), np.pi / 3) - np.pi / 6
    edge = 13.0 * np.cos(np.pi / 6) / np.cos(sector)
    inside = 1 - smoothstep(edge - 0.5, edge + 0.5, rho + fine * 0.8)
    colour = mix(colour, (116, 128, 136), inside * 0.6)
    colour = mix(colour, (214, 196, 156), np.exp(-(((rho - edge - 0.8) / 0.7) ** 2)) * 0.55)
    colour = mix(colour, (78, 90, 104), 1 - smoothstep(1.2, 3.2, rho))
    save_jpg(colour, "textures/saturn/color.jpg", quality=89, small=(1024, 512))


def _ring_noise(radius_km, seed, scale):
    t = radius_km / scale
    zero = np.zeros_like(t)
    return fbm(t, zero + 0.37, zero + 1.91, seed=seed, octaves=5, freq=1.0, gain=0.62)


def saturn_ring():
    """Radial strip from 66,900 to 140,500 km: colour plus opacity."""
    width = 2048
    r = 66900 + (np.arange(width) + 0.5) / width * (140500 - 66900)
    colour = np.zeros((width, 3))
    alpha = np.zeros(width)

    def region(a, b, col, opacity, soft=120.0):
        m = smoothstep(a - soft, a + soft, r) * (1 - smoothstep(b - soft, b + soft, r))
        for c in range(3):
            colour[:, c] = colour[:, c] * (1 - m) + col[c] * m
        alpha[:] = alpha * (1 - m) + opacity * m

    colour[:] = (130, 112, 96)
    region(66900, 74510, (112, 100, 90), 0.05, 400)        # D ring
    region(74658, 83000, (116, 100, 86), 0.16)             # C ring
    region(83000, 92000, (132, 114, 96), 0.26)
    region(92000, 99000, (178, 152, 122), 0.66, 250)       # B ring
    region(99000, 104500, (214, 190, 154), 0.88, 300)
    region(104500, 110000, (232, 210, 174), 0.96, 300)
    region(110000, 117580, (210, 188, 154), 0.84, 200)
    region(117580, 122170, (124, 112, 100), 0.14, 100)     # Cassini Division
    region(119900, 120700, (148, 134, 118), 0.3)
    region(122170, 129000, (202, 184, 156), 0.72, 100)     # A ring
    region(129000, 136775, (188, 172, 150), 0.6)

    broad = _ring_noise(r, 231, 2600.0)
    fine = _ring_noise(r, 232, 420.0)
    micro = _ring_noise(r, 233, 110.0)
    alpha *= np.clip(1 + broad * 0.55 + fine * 0.75 + micro * 0.45, 0.15, 1.6)
    colour *= np.clip(1 + broad * 0.32 + fine * 0.34 + micro * 0.2, 0.55, 1.35)[:, None]

    for centre, half in [(117760, 130), (133580, 170), (136510, 45), (87500, 140), (77880, 90)]:
        alpha *= 1 - (1 - smoothstep(half * 0.7, half * 1.4, np.abs(r - centre))) * 0.96
    f_ring = np.exp(-(((r - 140150) / 130.0) ** 2))
    alpha = np.maximum(alpha, f_ring * 0.5)
    for c, value in enumerate((214, 200, 178)):
        colour[:, c] = colour[:, c] * (1 - f_ring) + value * f_ring
    alpha = np.clip(alpha, 0, 0.98)
    alpha *= smoothstep(66900, 68500, r)
    strip = np.dstack([colour[None, :, :], alpha[None, :] * 255])
    save_png(np.repeat(strip, 8, axis=0), "textures/saturn/ring.png")


def uranus_ring():
    """Narrow dark rings from 40,000 to 52,000 km (widths exaggerated to stay visible)."""
    width = 1024
    r = 40000 + (np.arange(width) + 0.5) / width * 12000
    alpha = np.zeros(width)
    for centre, half, opacity in [(41837, 40, 0.3), (42234, 40, 0.3), (42571, 40, 0.3), (44718, 70, 0.45),
                                  (45661, 70, 0.4), (47176, 45, 0.35), (47627, 45, 0.4), (48300, 55, 0.4),
                                  (50024, 40, 0.2), (51149, 130, 0.8)]:
        alpha = np.maximum(alpha, opacity * np.exp(-(((r - centre) / half) ** 2)))
    alpha = np.maximum(alpha, 0.02 * smoothstep(41000, 43000, r) * (1 - smoothstep(50000, 51600, r)))
    colour = np.tile(np.array([168.0, 180.0, 190.0]), (width, 1))
    strip = np.dstack([colour[None, :, :], alpha[None, :] * 255])
    save_png(np.repeat(strip, 8, axis=0), "textures/uranus/ring.png")


def uranus():
    w, h = 1024, 512
    lon_r, lat_r, x, y, z = grid(w, h)
    lat = np.degrees(lat_r)
    haze = fbm(x, y * 6.0, z, seed=241, octaves=5, freq=2.5)
    colour = ramp(lat + haze * 6, [
        (-90, (118, 176, 190)), (-55, (140, 198, 208)), (-30, (152, 208, 216)), (-8, (162, 216, 222)),
        (10, (150, 208, 218)), (30, (160, 214, 222)), (46, (180, 226, 232)), (60, (196, 232, 236)),
        (90, (206, 236, 238))])
    colour *= (1 + haze * 0.045)[..., None]
    colour = mix(colour, (236, 248, 250), np.exp(-(((lat - 44) / 3.0) ** 2)) * 0.22)
    save_jpg(colour, "textures/uranus/color.jpg", quality=92)


def neptune():
    w, h = 2048, 1024
    lon_r, lat_r, x, y, z = grid(w, h)
    lon, lat = np.degrees(lon_r), np.degrees(lat_r)
    u, v = _curl(251, 7.0, 0.07)
    vlon_r, vlat_r, _, _, _ = grid(1440, 720)
    vlon, vlat = np.degrees(vlon_r), np.degrees(vlat_r)
    u += 0.14 * np.cos(np.radians(vlat) * 5.0)
    dark_spot = (22.0, -20.0, 17.0, 8.5)
    _vortex(u, v, vlon, vlat, *dark_spot, 0.28)
    lon0, lat0 = _backtrace(lon, lat, u, v, 45)
    sx, sy, sz = _sphere(lon0, lat0)
    warp = fbm(sx, sy * 3.0, sz, seed=252, octaves=5, freq=4.0)
    fine = fbm(sx, sy * 9.0, sz, seed=253, octaves=6, freq=5.0, gain=0.58)
    colour = ramp(lat0 + warp * 7, [
        (-90, (44, 80, 160)), (-70, (60, 104, 190)), (-58, (34, 62, 150)), (-46, (58, 100, 190)),
        (-30, (68, 112, 204)), (-12, (56, 98, 194)), (0, (62, 108, 202)), (14, (78, 126, 214)),
        (30, (60, 104, 198)), (55, (50, 90, 182)), (90, (46, 80, 162))])
    colour *= (1 + fine * 0.2)[..., None]

    jitter = fbm(x, y, z, seed=254, octaves=5, freq=12.0)
    r, _ = _ellipse_r(lon, lat, *dark_spot)
    r = r * (1 + jitter * 0.22)
    colour = mix(colour, (22, 40, 108), (1 - smoothstep(0.55, 1.12, r)) * 0.92)

    cirrus = fbm(sx, sy * 16.0, sz, seed=255, octaves=6, freq=6.0, gain=0.6)
    wisps = smoothstep(0.02, 0.26, cirrus)
    for clat, spread, clon, length, strength in [(-30, 3.0, 24, 30, 0.95), (-42, 2.4, -60, 55, 0.75),
                                                 (27, 3.2, 100, 70, 0.6), (-52, 1.8, 150, 40, 0.55),
                                                 (-27, 1.6, -5, 14, 0.9)]:
        band = np.exp(-(((lat0 - clat) / spread) ** 2))
        span = np.exp(-((((lon0 - clon + 540) % 360 - 180) / length) ** 2))
        colour = mix(colour, (226, 238, 252), np.clip(band * span * (wisps * 1.2 + 0.18), 0, 1) * strength)
    save_jpg(colour, "textures/neptune/color.jpg", quality=92, small=(1024, 512))


def venus():
    w, h = 2048, 1024
    lon_r, lat_r, x, y, z = grid(w, h)
    lon, lat = np.degrees(lon_r), np.degrees(lat_r)
    vlon_r, vlat_r, _, _, _ = grid(1440, 720)
    vlat = np.degrees(vlat_r)
    u, v = _curl(261, 4.0, 0.22)
    u += 0.55 * np.cos(np.radians(vlat)) - 0.1
    v += -0.06 * np.sign(vlat) * np.exp(-(((np.abs(vlat) - 25) / 25.0) ** 2))
    lon0, lat0 = _backtrace(lon, lat, u, v, 60)
    sx, sy, sz = _sphere(lon0, lat0)
    warp = fbm(sx, sy * 2.0, sz, seed=262, octaves=6, freq=3.2)
    fine = fbm(sx, sy * 3.0, sz, seed=263, octaves=6, freq=9.0, gain=0.58)
    colour = ramp(warp * 1.3 + fine * 0.5, [
        (-0.34, (188, 148, 94)), (-0.1, (212, 178, 122)), (0.05, (228, 200, 146)),
        (0.22, (240, 219, 170)), (0.42, (248, 234, 198))])

    # the dark sideways "Y" seen in ultraviolet, kept faint
    arm = np.abs(lat + warp * 30) - np.clip((lon + warp * 40 + 20) * 0.24, 0, 34)
    fork = np.exp(-((arm / 9.0) ** 2)) * smoothstep(-110, -50, lon) * (1 - smoothstep(110, 165, lon))
    colour = mix(colour, (176, 136, 86), fork * 0.42)
    polar = smoothstep(52, 74, np.abs(lat) + fine * 14)
    colour = mix(colour, (244, 228, 188), polar * 0.65)
    save_jpg(colour, "textures/venus/clouds.jpg", quality=90, small=(1024, 512))


def _ecliptic_to_world(lon_deg, lat_deg):
    lo, la = np.radians(lon_deg), np.radians(lat_deg)
    ex, ey, ez = np.cos(la) * np.cos(lo), np.cos(la) * np.sin(lo), np.sin(la)
    return np.array([ex, ez, -ey])


def sky():
    """Faint Milky Way and nebulosity, oriented with the true galactic plane."""
    w, h = 2048, 1024
    _, _, x, y, z = grid(w, h)
    pole = _ecliptic_to_world(180.0, 29.8)
    centre = _ecliptic_to_world(266.84, -5.54)
    side = np.cross(pole, centre)
    d = np.stack([x, y, z], axis=-1)
    b = np.degrees(np.arcsin(np.clip(d @ pole, -1, 1)))
    l = np.degrees(np.arctan2(d @ side, d @ centre))

    clumps = fbm(x, y, z, seed=271, octaves=6, freq=5.0, gain=0.6)
    detail = fbm(x, y, z, seed=272, octaves=6, freq=19.0, gain=0.62)
    dust = ridged(x, y, z, seed=273, octaves=6, freq=6.0)
    width = 8.0 + 4.0 * np.exp(-((l / 40.0) ** 2))
    band = np.exp(-(((b + clumps * 9) / width) ** 2)) * (0.34 + 0.66 * np.exp(-((l / 62.0) ** 2)))
    bulge = np.exp(-((l / 17.0) ** 2 + (b / 9.0) ** 2))
    light = np.clip((band + bulge * 0.7) * (0.8 + clumps * 1.5 + detail * 0.9), 0, 1.5)
    lanes = smoothstep(0.5, 0.82, dust + detail * 0.4) * np.exp(-(((b + clumps * 6) / 4.5) ** 2))
    light *= 1 - lanes * 0.82

    tone = mix(solid(x.shape, (34, 40, 66)), (72, 60, 54), np.clip(bulge + np.exp(-((l / 40) ** 2)) * 0.4, 0, 1))
    img = solid(x.shape, (1.2, 1.8, 5.0)) + tone * light[..., None]

    violet = fbm(x, y, z, seed=274, octaves=6, freq=1.7, gain=0.58)
    indigo = fbm(x, y, z, seed=275, octaves=6, freq=2.3, gain=0.58)
    img += np.array([20.0, 9.0, 36.0]) * (smoothstep(0.08, 0.42, violet) * (0.6 + detail))[..., None].clip(0, 1.4)
    img += np.array([4.0, 11.0, 30.0]) * (smoothstep(0.12, 0.44, indigo) * (0.6 + detail))[..., None].clip(0, 1.4)

    rng = np.random.default_rng(276)
    grain = rng.random(x.shape)
    img += (np.where(grain > 0.9965, (grain - 0.9965) / 0.0035, 0) * np.clip(band * 1.6 + 0.12, 0, 1) * 62)[..., None]
    save_jpg(img, "backgrounds/sky.jpg", quality=90)


def build():
    venus()
    jupiter()
    saturn()
    saturn_ring()
    uranus()
    uranus_ring()
    neptune()
    sky()
