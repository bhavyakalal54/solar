"""Solid bodies: the Moon, Mercury, Mars and the smaller moons.

Named features are placed at their approximate real coordinates (degrees,
east positive); the fine detail is procedural.
"""
import numpy as np
from scipy.ndimage import gaussian_filter

from .common import (craters, grid, mix, normal_map, ramp, rays, resize, save_jpg, smoothstep,
                     solid, unit)
from .noise import fbm, ridged, worley


def _lonlat(width, height):
    lon, lat, x, y, z = grid(width, height)
    return np.degrees(lon), np.degrees(lat), x, y, z


def _blob(lon, lat, clon, clat, rx, ry, wobble_x=0.0, wobble_y=0.0, soft=(0.75, 1.2)):
    """Soft, noise-edged ellipse mask in lon/lat degrees."""
    k = max(np.cos(np.radians(clat)), 0.25)
    dx = ((lon + wobble_x - clon + 540.0) % 360.0 - 180.0) * k / rx
    dy = (lat + wobble_y - clat) / ry
    return 1.0 - smoothstep(soft[0], soft[1], np.sqrt(dx * dx + dy * dy))


def _angular(x, y, z, lon, lat):
    c = unit(lon, lat)
    return np.degrees(np.arccos(np.clip(x * c[0] + y * c[1] + z * c[2], -1, 1)))


def moon():
    rng = np.random.default_rng(21)
    w, h = 2048, 1024
    lon, lat, x, y, z = _lonlat(w, h)
    wx = fbm(x, y, z, seed=61, octaves=6, freq=4.0) * 22
    wy = fbm(x, y, z, seed=62, octaves=6, freq=4.0) * 22
    broad = fbm(x, y, z, seed=63, octaves=6, freq=5.0)
    fine = fbm(x, y, z, seed=64, octaves=6, freq=40.0, gain=0.6)

    maria = [  # lon, lat, rx, ry, depth of shade
        (-57, 18, 20, 30, 0.9), (-47, 2, 16, 14, 0.85), (-16, 34, 19, 16, 1.0), (18, 27, 12, 11, 1.0),
        (31, 9, 15, 12, 1.0), (59, 17, 9, 7, 1.0), (52, -7, 10, 13, 0.85), (35, -15, 7, 7, 0.85),
        (-16, -21, 14, 11, 0.8), (-39, -24, 8, 8, 0.95), (-23, -10, 8, 6, 0.8), (-31, 8, 9, 6, 0.75),
        (4, 13, 6, 5, 0.8), (0, 56, 34, 5.5, 0.75), (-2, 1, 8, 5, 0.6), (147, 27, 6, 5, 0.75),
        (-93, -19, 7, 7, 0.7), (164, -34, 7, 6, 0.6), (-170, -53, 16, 12, 0.35),
    ]
    mare = np.zeros_like(lon)
    for clon, clat, rx, ry, shade in maria:
        mare = np.maximum(mare, shade * _blob(lon, lat, clon, clat, rx, ry, wx, wy, (0.7, 1.15)))

    old = np.zeros((h, w))
    old_alb = np.zeros((h, w))
    craters(old, old_alb, rng, 14000, 0.0035, 0.09, depth_scale=0.23, bright=4.0, fresh=0.02)
    young = np.zeros((h, w))
    young_alb = np.zeros((h, w))
    craters(young, young_alb, rng, 3200, 0.003, 0.028, depth_scale=0.2, bright=9.0, fresh=0.07)
    rays(young_alb, rng, [
        (-11.2, -43.3, 1.5, 55, 46), (-20.1, 9.7, 1.6, 22, 34), (-38.0, 8.1, 0.6, 12, 34),
        (-47.4, 23.7, 0.7, 10, 40), (46.8, 16.1, 0.5, 9, 30), (61.0, -8.9, 2.0, 16, 20),
        (126, 30, 0.9, 20, 26), (-103, 6, 1.0, 24, 24),
    ])
    for clon, clat, radius, value in [(-11.2, -43.3, 2.6, 60), (-20.1, 9.7, 2.0, 46), (-38, 8.1, 0.9, 55),
                                      (-47.4, 23.7, 1.1, 70), (61, -8.9, 2.2, 30)]:
        d = _angular(x, y, z, clon, clat) + fine * 1.2
        young_alb += value * np.exp(-((d / radius) ** 2))

    height = old * (1 - mare * 0.78) + young + broad * 0.012 + fine * 0.0022 - mare * 0.008
    tone = 156 + broad * 44 + fine * 36 + old_alb * (1 - mare * 0.7) * 0.9 + young_alb
    tone = tone * (1 - mare * 0.44) + mare * fbm(x, y, z, seed=65, octaves=5, freq=12.0) * 26
    tone = np.clip(tone, 30, 245)
    colour = np.stack([tone * 1.01, tone * 0.995, tone * 0.965], axis=-1)
    colour = mix(colour, colour * np.array([0.93, 0.97, 1.07]), mare * smoothstep(-0.1, 0.25, broad))
    save_jpg(colour, "textures/moons/moon.jpg", quality=88, small=(512, 256))
    save_jpg(normal_map(resize(height, 1024, 512), strength=0.9), "textures/moons/moon_normal.jpg", quality=90)


def mercury():
    rng = np.random.default_rng(31)
    w, h = 2048, 1024
    lon, lat, x, y, z = _lonlat(w, h)
    broad = fbm(x, y, z, seed=71, octaves=6, freq=3.0)
    mid = fbm(x, y, z, seed=72, octaves=6, freq=9.0, gain=0.55)
    fine = fbm(x, y, z, seed=73, octaves=6, freq=48.0, gain=0.62)
    wx = fbm(x, y, z, seed=74, octaves=5, freq=5.0) * 18

    caloris = _blob(lon, lat, 162.7, 31.5, 22, 20, wx, wx * 0.6, (0.75, 1.1))
    plains = np.maximum(caloris, smoothstep(0.08, 0.26, fbm(x, y, z, seed=75, octaves=5, freq=2.4)) * 0.7)

    height = np.zeros((h, w))
    albedo = np.zeros((h, w))
    craters(height, albedo, rng, 17000, 0.0035, 0.1, depth_scale=0.22, bright=4.5, fresh=0.035)
    rays(albedo, rng, [
        (-31.5, -11.3, 0.9, 26, 36), (16.9, 57.7, 1.3, 75, 30), (12.5, -34, 1.2, 55, 28),
        (-63, 20, 0.8, 18, 30), (105, -38, 0.7, 14, 28),
    ])
    d = _angular(x, y, z, 162.7, 31.5) + wx * 0.25
    height += 0.01 * np.exp(-(((d - 21) / 1.8) ** 2)) - 0.006 * (1 - smoothstep(14, 21, d))
    height = height * (1 - plains * 0.55) + broad * 0.01 + fine * 0.0025

    tone = 132 + broad * 62 + mid * 40 + fine * 34 + albedo * 1.05 + plains * 16
    tone = np.clip(tone, 34, 240)
    colour = np.stack([tone * 1.035, tone * 0.985, tone * 0.918], axis=-1)
    colour = mix(colour, colour * np.array([1.07, 0.99, 0.9]), plains)
    colour = mix(colour, colour * np.array([0.9, 0.95, 1.05]), smoothstep(0.05, 0.3, -mid))
    save_jpg(colour, "textures/mercury/color.jpg", quality=88, small=(1024, 512))
    save_jpg(normal_map(resize(height, 1024, 512), strength=0.95), "textures/mercury/normal.jpg", quality=90)


def mars():
    rng = np.random.default_rng(41)
    w, h = 2048, 1024
    lon, lat, x, y, z = _lonlat(w, h)
    wx = fbm(x, y, z, seed=81, octaves=6, freq=4.5) * 30
    wy = fbm(x, y, z, seed=82, octaves=6, freq=4.5) * 24
    broad = fbm(x, y, z, seed=83, octaves=6, freq=3.5)
    mid = fbm(x, y, z, seed=84, octaves=6, freq=11.0, gain=0.58)
    fine = fbm(x, y, z, seed=85, octaves=6, freq=52.0, gain=0.62)

    dark_features = [  # lon, lat, rx, ry, strength
        (69, 9, 8, 15, 1.0), (72, -3, 12, 7, 0.9),                     # Syrtis Major
        (-28, 46, 18, 15, 0.85), (-22, 30, 9, 9, 0.55),                # Acidalium
        (0, -7, 14, 5, 0.9), (25, -9, 24, 5, 0.85),                    # Meridiani, Sabaeus
        (-38, -27, 34, 12, 0.75), (-27, -6, 9, 12, 0.7),               # Erythraeum, Margaritifer
        (-86, -27, 8, 6, 0.85),                                        # Solis Lacus
        (-152, -32, 28, 9, 0.8), (142, -22, 30, 10, 0.85),             # Sirenum, Cimmerium
        (102, -20, 22, 11, 0.8), (112, 43, 20, 11, 0.5),               # Tyrrhenum, Utopia
        (60, -58, 30, 7, 0.45), (-70, -55, 40, 9, 0.45), (0, -45, 26, 8, 0.45),
        (-120, 62, 60, 8, 0.45), (100, 63, 70, 8, 0.5),
    ]
    dark = np.zeros_like(lon)
    for clon, clat, rx, ry, strength in dark_features:
        dark = np.maximum(dark, strength * _blob(lon, lat, clon, clat, rx * 1.3, ry * 1.3, wx * 0.7, wy * 0.7,
                                                 (0.45, 1.3)))
    dark = np.maximum(dark, 0.55 * smoothstep(0.04, 0.3, broad + mid * 0.5) * (1 - smoothstep(35, 60, np.abs(lat + 12))))
    dark = np.clip(dark * (1.0 + mid * 1.2 + fine * 0.8), 0, 1)

    colour = ramp(broad + mid * 0.45, [(-0.3, (164, 90, 54)), (0.0, (188, 108, 64)), (0.3, (205, 132, 82))])
    for clon, clat, rx, ry, strength in [(25, 22, 34, 20, 0.8), (-165, 25, 32, 20, 0.6), (-105, 5, 30, 26, 0.45)]:
        bright = strength * _blob(lon, lat, clon, clat, rx, ry, wx, wy, (0.45, 1.3))
        colour = mix(colour, (214, 138, 84), bright)
    colour = mix(colour, ramp(mid, [(-0.2, (80, 52, 44)), (0.2, (122, 78, 58))]), dark * 0.93)

    height = np.zeros((h, w))
    albedo = np.zeros((h, w))
    craters(height, albedo, rng, 7000, 0.0035, 0.08, depth_scale=0.13, bright=2.6, fresh=0.04)

    # named craters: Schiaparelli, Huygens, Gale, Jezero, Lowell
    for clon, clat, radius in [(17, -2.7, 3.9), (55.6, -14, 4.0), (137.4, -5.4, 1.4), (77.6, 18.4, 0.8), (-81, -52, 1.8)]:
        d = _angular(x, y, z, clon, clat)
        height += 0.006 * np.exp(-(((d - radius) / (radius * 0.16)) ** 2)) - 0.007 * (1 - smoothstep(radius * 0.7, radius, d))

    # impact basins
    for clon, clat, rx, ry, depth, tint in [(70, -42, 20, 15, 0.03, 1.0), (-43, -50, 9, 8, 0.018, 0.7),
                                            (87, 13, 8, 7, 0.01, 0.35)]:
        basin = _blob(lon, lat, clon, clat, rx, ry, wx * 0.25, wy * 0.25, (0.6, 1.1))
        height = height * (1 - basin * 0.75) - basin * depth
        colour = mix(colour, (212, 150, 102), basin * tint * 0.85)

    # Tharsis rise, the great shield volcanoes and Elysium
    height += 0.022 * _blob(lon, lat, -108, 0, 38, 34, wx * 0.2, wy * 0.2, (0.2, 1.3))
    volcanoes = [(-133.8, 18.6, 5.6, 0.05), (-104.5, 11.8, 3.6, 0.034), (-112.8, 0.8, 3.4, 0.03),
                 (-120.5, -8.4, 3.8, 0.034), (-110, 40, 8.0, 0.018), (147.2, 25, 3.6, 0.028)]
    for clon, clat, radius, peak in volcanoes:
        d = _angular(x, y, z, clon, clat) + fine * 0.6
        cone = peak * np.clip(1 - (d / radius) ** 2, 0, 1) ** 0.8
        caldera = peak * 0.32 * (1 - smoothstep(radius * 0.09, radius * 0.17, d))
        scarp = peak * 0.12 * np.exp(-(((d - radius * 0.93) / (radius * 0.06)) ** 2))
        height += cone - caldera + scarp
        colour = mix(colour, (158, 92, 62), np.clip(1 - d / radius, 0, 1) * 0.55)
        colour = mix(colour, (96, 56, 42), (1 - smoothstep(radius * 0.09, radius * 0.17, d)) * 0.7)
        colour = mix(colour, (214, 146, 98), np.exp(-(((d - radius * 1.15) / (radius * 0.2)) ** 2)) * 0.45)

    # Valles Marineris and its side canyons
    canyons = [
        ([(-104, -6), (-93, -7.5), (-85, -8), (-76, -9.5), (-68, -11.5), (-60, -13.5), (-52, -13), (-44, -9), (-36, -3)], 1.7),
        ([(-92, -6), (-84, -4.5), (-74, -5.5), (-66, -8)], 1.0),
        ([(-80, -12), (-70, -14.5), (-62, -15.5)], 0.9),
        ([(-44, -9), (-38, -12), (-32, -6)], 1.3),
        ([(-36, -3), (-34, 8), (-40, 18)], 1.1),
    ]
    jag = fbm(x, y, z, seed=86, octaves=6, freq=34.0, gain=0.6)
    for line, width in canyons:
        dist = np.full(lon.shape, 1e9)
        for (ax, ay), (bx, by) in zip(line[:-1], line[1:]):
            px, py = lon + jag * 5.0 - ax, lat + jag * 3.0 - ay
            vx, vy = bx - ax, by - ay
            t = np.clip((px * vx + py * vy) / (vx * vx + vy * vy), 0, 1)
            dist = np.minimum(dist, np.hypot(px - t * vx, py - t * vy))
        trench = np.exp(-((dist / (width * 0.82 * (1.0 + jag * 3.2 + mid).clip(0.2, 2.1))) ** 4))
        rim = np.exp(-((dist / (width * 1.9)) ** 2)) * (1 - trench)
        height -= trench * 0.018 + rim * jag.clip(0, 1) * 0.01
        colour = mix(colour, (108, 60, 42), trench * (0.55 + fine * 0.8).clip(0.25, 0.8))
        colour = mix(colour, (218, 146, 96), rim * 0.22)

    height += broad * 0.012 + mid * 0.005 + fine * 0.0022
    height += 0.006 * ridged(x, y, z, seed=87, octaves=5, freq=14.0) * smoothstep(-0.05, 0.25, broad)
    colour = colour * (1 + fine * 0.3 + albedo * 0.006)[..., None]

    # polar caps with spiral troughs
    az = np.radians(lon)
    north_edge = 77 + mid * 9 + fine * 5
    north = smoothstep(north_edge, north_edge + 3, lat)
    spiral = 0.5 + 0.5 * np.sin(az * 2 + (90 - lat) * 0.75 + jag * 5)
    north *= 1 - 0.4 * smoothstep(0.8, 1.0, spiral) * smoothstep(79, 84, lat)
    south_d = _angular(x, y, z, -45, -86)
    south = 1 - smoothstep(7.0, 9.5, south_d + mid * 8 + fine * 4)
    cap = np.maximum(north, south)
    colour = mix(colour, (238, 232, 224), np.clip(cap, 0, 1))
    height += cap * 0.008
    frost = smoothstep(58, 80, np.abs(lat) + mid * 18)
    colour = mix(colour, (206, 176, 156), frost * (1 - cap) * 0.35)

    save_jpg(colour, "textures/mars/color.jpg", quality=89, small=(1024, 512))
    save_jpg(normal_map(resize(gaussian_filter(height, 0.7), 1024, 512), strength=0.85),
             "textures/mars/normal.jpg", quality=90)


def _small_body(name, seed, stops, crater_count=900, depth=0.2, bright=6.0, extra=None, size=(512, 256)):
    rng = np.random.default_rng(seed)
    w, h = size
    lon, lat, x, y, z = _lonlat(w, h)
    broad = fbm(x, y, z, seed=seed, octaves=6, freq=2.8)
    mid = fbm(x, y, z, seed=seed + 1, octaves=6, freq=9.0, gain=0.58)
    colour = ramp(broad + mid * 0.6, stops)
    if crater_count:
        height = np.zeros((h, w))
        albedo = np.zeros((h, w))
        craters(height, albedo, rng, crater_count, 0.012, 0.16, depth_scale=depth, bright=bright)
        # bake a little relief into the colour; small moons skip normal maps
        shade = np.clip((np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)) * 9.0, -0.35, 0.35)
        colour = colour * (1 + shade)[..., None] + albedo[..., None]
    if extra:
        colour = extra(colour, lon, lat, x, y, z, broad, mid, rng)
    save_jpg(np.clip(colour, 0, 255), f"textures/moons/{name}.jpg", quality=88)


def small_moons():
    def io(c, lon, lat, x, y, z, broad, mid, rng):
        f1, _, ids = worley(x + mid * 0.2, y + mid * 0.2, z, seed=91, freq=4.5)
        c = mix(c, (236, 236, 214), smoothstep(0.1, 0.3, broad) * 0.8)
        c = mix(c, (176, 112, 46), smoothstep(0.55, 0.9, np.abs(lat) / 90 + mid) * 0.8)
        c = mix(c, (214, 88, 34), np.exp(-(((f1 - 0.3) / 0.08) ** 2)) * (ids > 0.6))
        c = mix(c, (52, 34, 24), (1 - smoothstep(0.08, 0.16, f1)) * (ids > 0.45))
        pele = _angular(x, y, z, -104, -19) + mid * 8
        return mix(c, (190, 62, 28), np.exp(-(((pele - 17) / 3.5) ** 2)) * 0.85)

    def europa(c, lon, lat, x, y, z, broad, mid, rng):
        for i in range(34):
            axis = rng.normal(size=3)
            axis /= np.linalg.norm(axis)
            d = np.abs(np.degrees(np.arcsin(np.clip(x * axis[0] + y * axis[1] + z * axis[2], -1, 1))) + mid * 9)
            start = rng.uniform(-180, 180)
            span = smoothstep(0, 25, rng.uniform(50, 190) - np.abs((lon - start + 540) % 360 - 180))
            width = rng.uniform(0.35, 1.5)
            c = mix(c, (146, 90, 62), np.exp(-((d / width) ** 2)) * span * rng.uniform(0.35, 0.85))
        chaos = smoothstep(0.06, 0.22, fbm(x, y, z, seed=95, octaves=6, freq=5.0))
        return mix(c, (166, 122, 92), chaos * 0.6)

    def ganymede(c, lon, lat, x, y, z, broad, mid, rng):
        region = smoothstep(-0.04, 0.08, fbm(x, y, z, seed=96, octaves=5, freq=2.6))
        grooves = ridged(x, y * 3.0, z, seed=97, octaves=5, freq=7.0)
        c = mix(c, (92, 82, 70), region * 0.75)
        c = mix(c, (186, 180, 166), (1 - region) * smoothstep(0.55, 0.85, grooves) * 0.8)
        c = mix(c, (226, 230, 232), smoothstep(52, 74, np.abs(lat) + mid * 30) * 0.7)
        alb = np.zeros(lon.shape)
        rays(alb, rng, [(-120, 30, 3.0, 26, 60), (40, -25, 2.5, 20, 55), (130, 10, 2.0, 16, 50)])
        return c + alb[..., None]

    def titan(c, lon, lat, x, y, z, broad, mid, rng):
        dunes = smoothstep(0.0, 0.2, mid + broad * 0.5) * (1 - smoothstep(22, 42, np.abs(lat)))
        c = mix(c, (150, 104, 46), dunes * 0.55)
        return mix(c, (168, 118, 62), smoothstep(55, 78, lat) * 0.6)

    def enceladus(c, lon, lat, x, y, z, broad, mid, rng):
        cracks = ridged(x, y, z, seed=98, octaves=5, freq=5.0)
        c = mix(c, (176, 198, 214), smoothstep(0.72, 0.92, cracks) * 0.55)
        stripes = np.exp(-(((np.sin(np.radians(lon) * 2 + mid * 3) * (90 + lat)) % 7 - 3.5) / 1.1) ** 2)
        return mix(c, (110, 160, 190), stripes * (1 - smoothstep(-66, -56, lat)) * 0.7)

    def iapetus(c, lon, lat, x, y, z, broad, mid, rng):
        leading = smoothstep(-0.25, 0.3, -z + mid * 0.9 + broad) * (1 - smoothstep(45, 70, np.abs(lat) + mid * 30))
        return mix(c, c * np.array([0.3, 0.22, 0.16]), leading)

    def triton(c, lon, lat, x, y, z, broad, mid, rng):
        f1, f2, ids = worley(x + mid * 0.08, y + mid * 0.08, z, seed=99, freq=13.0)
        cantaloupe = 1 - smoothstep(0.02, 0.2, f2 - f1)
        north = smoothstep(-8, 14, lat + mid * 30)
        c = mix(c, (150, 150, 140), north * cantaloupe * 0.7)
        c = mix(c, (226, 190, 176), (1 - north) * 0.55)
        for _ in range(26):
            slon, slat = rng.uniform(-180, 180), rng.uniform(-62, -22)
            dx = (lon - slon + 540) % 360 - 180
            streak = np.exp(-(((lat - slat - dx * 0.25) / 1.3) ** 2)) * smoothstep(0, 4, dx) * (1 - smoothstep(10, 22, dx))
            c = mix(c, (108, 90, 82), streak * 0.65)
        return c

    _small_body("io", 111, [(-0.3, (206, 150, 58)), (0.0, (228, 196, 92)), (0.3, (240, 224, 156))], 0, extra=io)
    _small_body("europa", 113, [(-0.3, (188, 172, 148)), (0.0, (216, 208, 190)), (0.3, (236, 232, 220))], 120,
                depth=0.05, extra=europa)
    _small_body("ganymede", 115, [(-0.3, (112, 102, 90)), (0.0, (146, 138, 124)), (0.3, (176, 170, 158))], 900,
                depth=0.12, bright=11.0, extra=ganymede)
    _small_body("callisto", 117, [(-0.3, (62, 54, 46)), (0.0, (88, 78, 66)), (0.3, (116, 106, 94))], 2600,
                depth=0.14, bright=20.0)
    _small_body("titan", 119, [(-0.3, (186, 134, 62)), (0.0, (208, 156, 76)), (0.3, (224, 176, 96))], 0, extra=titan)
    _small_body("enceladus", 121, [(-0.3, (214, 220, 224)), (0.0, (234, 238, 240)), (0.3, (248, 250, 252))], 450,
                depth=0.1, bright=4.0, extra=enceladus)
    _small_body("rhea", 123, [(-0.3, (128, 124, 118)), (0.0, (162, 158, 152)), (0.3, (192, 188, 182))], 1900,
                depth=0.16, bright=12.0)
    _small_body("iapetus", 125, [(-0.3, (158, 150, 136)), (0.0, (196, 188, 174)), (0.3, (220, 214, 202))], 1200,
                depth=0.15, bright=7.0, extra=iapetus)
    _small_body("titania", 127, [(-0.3, (108, 100, 94)), (0.0, (140, 132, 124)), (0.3, (166, 158, 150))], 1300,
                depth=0.16, bright=10.0)
    _small_body("oberon", 129, [(-0.3, (90, 78, 72)), (0.0, (120, 108, 100)), (0.3, (146, 134, 126))], 1500,
                depth=0.17, bright=11.0)
    _small_body("triton", 131, [(-0.3, (170, 150, 138)), (0.0, (196, 176, 164)), (0.3, (218, 204, 194))], 160,
                depth=0.05, extra=triton)
    _small_body("phobos", 133, [(-0.3, (84, 72, 64)), (0.0, (112, 98, 86)), (0.3, (138, 122, 108))], 420,
                depth=0.3, bright=3.0, size=(256, 128))
    _small_body("deimos", 135, [(-0.3, (108, 94, 80)), (0.0, (138, 122, 104)), (0.3, (162, 146, 126))], 260,
                depth=0.18, bright=3.0, size=(256, 128))


def build():
    moon()
    mercury()
    mars()
    small_moons()
