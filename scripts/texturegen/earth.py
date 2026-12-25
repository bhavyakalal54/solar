"""Earth: day surface, night lights, clouds, ocean mask and relief."""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt, gaussian_filter

from . import geography as geo
from .common import grid, mix, normal_map, save_jpg, smoothstep, solid, unit, resize
from .noise import fbm, ridged

W, H = 4096, 2048


def _outline_mask(width, height, land=None, water=None):
    img = Image.new("L", (width, height), 0)
    draw = ImageDraw.Draw(img)

    def paint(polygon, value):
        for shift in (-360.0, 0.0, 360.0):
            xy = [((lon + shift + 180.0) / 360.0 * width, (90.0 - lat) / 180.0 * height) for lon, lat in polygon]
            draw.polygon(xy, fill=value)

    for polygon in geo.LAND if land is None else land:
        paint(polygon, 255)
    for polygon in geo.WATER if water is None else water:
        paint(polygon, 0)
    return np.asarray(img, dtype=np.float32) / 255.0


def _land_masks(lon, lat, x, y, z):
    """Land and Greenland masks with fractal coastlines (domain-warped sampling)."""
    base = _outline_mask(W, H)
    greenland = _outline_mask(W, H, land=[geo.GREENLAND], water=[])
    wx = fbm(x, y, z, seed=11, octaves=6, freq=16.0) * np.radians(2.2)
    wy = fbm(x, y, z, seed=12, octaves=6, freq=16.0) * np.radians(2.2)
    coslat = np.clip(np.cos(lat), 0.15, 1.0)
    slon = lon + wx / coslat
    slat = np.clip(lat + wy, -np.pi / 2, np.pi / 2)
    col = ((slon + np.pi) / (2 * np.pi) * W).astype(np.int64) % W
    row = np.clip(((np.pi / 2 - slat) / np.pi * H).astype(np.int64), 0, H - 1)
    return base[row, col] > 0.5, greenland[row, col] > 0.5


def _segment_distance(lon_d, lat_d, a, b):
    """Distance in degrees from grid points to the segment a-b."""
    mid = np.radians((a[1] + b[1]) / 2.0)
    k = max(np.cos(mid), 0.2)
    dx = ((lon_d - a[0] + 540.0) % 360.0 - 180.0) * k
    dy = lat_d - a[1]
    bx = ((b[0] - a[0] + 540.0) % 360.0 - 180.0) * k
    by = b[1] - a[1]
    length2 = max(bx * bx + by * by, 1e-6)
    t = np.clip((dx * bx + dy * by) / length2, 0.0, 1.0)
    return np.hypot(dx - t * bx, dy - t * by)


def _relief(lon_d, lat_d, x, y, z):
    """Elevation in [0, ~1] from mountain ranges and plateaus."""
    h, w = lon_d.shape
    mountains = np.zeros((h, w), dtype=np.float32)
    wx = fbm(x, y, z, seed=21, octaves=4, freq=9.0) * 3.0
    wy = fbm(x, y, z, seed=22, octaves=4, freq=9.0) * 3.0
    lon_w = lon_d + wx
    lat_w = lat_d + wy
    for height, width, line in geo.RANGES:
        dist = np.full((h, w), 1e9, dtype=np.float32)
        lats = [p[1] for p in line]
        r0 = max(int((90 - (max(lats) + width * 4)) / 180 * h), 0)
        r1 = min(int((90 - (min(lats) - width * 4)) / 180 * h) + 1, h)
        for a, b in zip(line[:-1], line[1:]):
            d = _segment_distance(lon_w[r0:r1], lat_w[r0:r1], a, b)
            dist[r0:r1] = np.minimum(dist[r0:r1], d)
        mountains = np.maximum(mountains, height * np.exp(-((dist / width) ** 2)).astype(np.float32))
    plateaus = np.zeros((h, w), dtype=np.float32)
    for plon, plat, rx, ry, height in geo.PLATEAUS:
        dx = ((lon_w - plon + 540.0) % 360.0 - 180.0) / rx
        dy = (lat_w - plat) / ry
        r = np.sqrt(dx * dx + dy * dy)
        plateaus = np.maximum(plateaus, (height * (1.0 - smoothstep(0.6, 1.35, r))).astype(np.float32))
    crest = ridged(x, y, z, seed=23, octaves=6, freq=38.0)
    detail = fbm(x, y, z, seed=24, octaves=6, freq=24.0)
    elevation = mountains * (0.35 + 0.95 * crest) + plateaus * 0.55 + np.clip(detail, 0, 1) * 0.12
    return elevation, mountains, plateaus, crest


def _regions(lon_d, lat_d, x, y, z, items, with_tint=False):
    wob = fbm(x, y, z, seed=31, octaves=5, freq=7.0)
    wob2 = fbm(x, y, z, seed=32, octaves=5, freq=7.0)
    lon_w = lon_d + wob * 11.0
    lat_w = lat_d + wob2 * 9.0
    total = np.zeros(lon_d.shape, dtype=np.float32)
    tint = np.zeros(lon_d.shape, dtype=np.float32)
    for item in items:
        clon, clat, rx, ry, strength = item[:5]
        dx = ((lon_w - clon + 540.0) % 360.0 - 180.0) / rx
        dy = (lat_w - clat) / ry
        value = strength * (1.0 - smoothstep(0.55, 1.45, np.sqrt(dx * dx + dy * dy)))
        if with_tint:
            tint = np.where(value > total, item[5], tint)
        total = np.maximum(total, value.astype(np.float32))
    return (total, tint) if with_tint else total


def _night_lights(land_small, rng):
    w, h = 2048, 1024
    buf = np.zeros((h, w), dtype=np.float32)

    def splat(lons, lats, values, require_land=True):
        col = ((lons + 180.0) / 360.0 * w).astype(np.int64) % w
        row = np.clip(((90.0 - lats) / 180.0 * h).astype(np.int64), 0, h - 1)
        keep = land_small[row, col] if require_land else np.ones_like(col, dtype=bool)
        np.add.at(buf, (row[keep], col[keep]), values[keep])

    towns = geo.cities()
    zone = Path("/usr/share/zoneinfo/zone.tab")
    if zone.exists():
        for line in zone.read_text().splitlines():
            if line.startswith("#"):
                continue
            coord = line.split("\t")[1]
            split = max(coord.rfind("+"), coord.rfind("-"))
            lat_s, lon_s = coord[:split], coord[split:]

            def dms(text, deg_digits):
                sign = -1 if text[0] == "-" else 1
                body = text[1:]
                return sign * (int(body[:deg_digits]) + int(body[deg_digits:deg_digits + 2]) / 60)

            towns.append((dms(lon_s, 3), dms(lat_s, 2), 0.35))

    for lon, lat, pop in towns:
        n = int(26 * pop ** 0.7) + 8
        sigma = 0.16 + 0.11 * np.sqrt(pop)
        spread = rng.exponential(sigma, n)
        angle = rng.random(n) * 2 * np.pi
        splat(lon + spread * np.cos(angle) / max(np.cos(np.radians(lat)), 0.3),
              lat + spread * np.sin(angle), (rng.random(n) ** 2 * 0.75 + 0.12).astype(np.float32))
        splat(np.array([lon]), np.array([lat]), np.array([0.9 + 0.12 * pop], dtype=np.float32), require_land=False)

    # Road and rail corridors between neighbouring large cities.
    big = [c for c in towns if c[2] >= 1.0]
    for i, a in enumerate(big):
        for b in big[i + 1:]:
            d = np.hypot((a[0] - b[0]) * np.cos(np.radians((a[1] + b[1]) / 2)), a[1] - b[1])
            if d < 7.0:
                n = int(d * 9)
                t = rng.random(n)
                splat(a[0] + (b[0] - a[0]) * t + rng.normal(0, 0.12, n),
                      a[1] + (b[1] - a[1]) * t + rng.normal(0, 0.12, n),
                      (rng.random(n) * 0.22 + 0.05).astype(np.float32))

    # Dense rural settlement belts.
    belts = [
        (-84, 38, 13, 8, 2600), (-118, 36, 4, 5, 350), (8, 49, 14, 8, 2800), (32, 52, 16, 7, 900),
        (80, 25, 10, 6, 2600), (77, 14, 5, 7, 900), (115, 33, 9, 9, 3000), (137, 35.5, 5, 3, 700),
        (127, 36.5, 2, 2.5, 250), (110, -7, 6, 1.5, 450), (31, 29, 1.2, 4, 500), (6, 8, 6, 4, 500),
        (-47, -22, 7, 6, 700), (-100, 21, 6, 4, 450), (71, 32, 4, 4, 500), (105, 14, 6, 9, 600),
    ]
    for clon, clat, rx, ry, count in belts:
        splat(clon + rng.normal(0, rx / 2, count), clat + rng.normal(0, ry / 2, count),
              (rng.random(count) ** 3 * 0.55 + 0.06).astype(np.float32))

    glow = gaussian_filter(buf, 1.3) * 1.35 + gaussian_filter(buf, 6.0) * 1.1
    intensity = np.clip(buf * 0.62 + glow, 0, None)
    intensity = 1.0 - np.exp(-intensity * 1.55)
    colour = solid((h, w), (255, 184, 98)) * intensity[..., None]
    hot = smoothstep(0.78, 1.0, intensity)
    colour = mix(colour, (255, 232, 196), hot * 0.85)
    return colour + np.array([1.0, 2.0, 5.0], dtype=np.float32)


def _clouds(rng):
    w, h = 2048, 1024
    _, lat, x, y, z = grid(w, h)
    p = np.stack([x, y, z], axis=-1)

    # Wind the sample coordinates around storm centres to form spirals.
    storms = []
    for i in range(18):
        south = i % 2
        clat = (rng.uniform(32, 60)) * (-1 if south else 1)
        clon = rng.uniform(-180, 180)
        radius = np.radians(rng.uniform(8, 17))
        storms.append((unit(clon, clat), radius, (2.1 if south else -2.1) * rng.uniform(0.6, 1.2)))
    spiral = np.zeros((h, w), dtype=np.float32)
    for centre, radius, twist in storms:
        cos_d = np.clip(p @ centre, -1, 1)
        d = np.arccos(cos_d)
        angle = twist * np.exp(-((d / radius) ** 2))
        ca, sa = np.cos(angle)[..., None], np.sin(angle)[..., None]
        cross = np.cross(np.broadcast_to(centre, p.shape), p)
        dot = cos_d[..., None]
        p = p * ca + cross * sa + centre * dot * (1 - ca)
        spiral = np.maximum(spiral, (0.2 * np.exp(-((d / (radius * 0.75)) ** 2))).astype(np.float32))

    px, py, pz = p[..., 0], p[..., 1], p[..., 2]
    qx = fbm(px, py, pz, seed=41, octaves=5, freq=3.2)
    qy = fbm(px, py, pz, seed=42, octaves=5, freq=3.2)
    qz = fbm(px, py, pz, seed=43, octaves=5, freq=3.2)
    wx, wy, wz = px + qx * 0.42, py * 1.9 + qy * 0.42, pz + qz * 0.42
    big = fbm(wx, wy, wz, seed=44, octaves=7, freq=3.6, gain=0.56)
    wisps = fbm(wx, wy * 1.6, wz, seed=45, octaves=6, freq=11.0, gain=0.6)
    puffs = fbm(px, py, pz, seed=46, octaves=5, freq=42.0, gain=0.55)

    deg = np.degrees(lat)
    coverage = (
        0.16 * np.exp(-(((deg - 6) / 7.0) ** 2))
        + 0.17 * np.exp(-(((np.abs(deg) - 50) / 13.0) ** 2))
        + 0.08 * smoothstep(62, 80, np.abs(deg))
        - 0.17 * np.exp(-(((np.abs(deg) - 23) / 9.0) ** 2))
    )
    qx2, qy2, qz2 = x + qx * 0.12, y + qy * 0.12, z + qz * 0.12
    billow = fbm(qx2, qy2, qz2, seed=47, octaves=6, freq=14.0, gain=0.62)
    density = big * 1.05 + wisps * 0.34 + billow * 0.5 + puffs * 0.3 + coverage + spiral * (0.4 + billow)
    cover = smoothstep(0.02, 0.56, density)
    cover = np.clip(cover * (0.82 + puffs * 0.9), 0, 1)
    return cover * 255.0


def build():
    rng = np.random.default_rng(3)
    lon, lat, x, y, z = grid(W, H)
    lon_d, lat_d = np.degrees(lon), np.degrees(lat)
    land, greenland = _land_masks(lon, lat, x, y, z)

    half = (W // 2, H // 2)
    lon_h, lat_h, xh, yh, zh = grid(*half)
    lon_hd, lat_hd = np.degrees(lon_h), np.degrees(lat_h)
    elevation_h, _, plateaus_h, crest_h = _relief(lon_hd, lat_hd, xh, yh, zh)
    arid_h, tint_h = _regions(lon_hd, lat_hd, xh, yh, zh, geo.DESERTS, with_tint=True)
    forest_h = _regions(lon_hd, lat_hd, xh, yh, zh, geo.FORESTS)
    elevation = resize(elevation_h, W, H)
    plateaus = resize(plateaus_h, W, H)
    crest = resize(crest_h, W, H)
    arid = resize(arid_h, W, H)
    tint = resize(tint_h.astype(np.float32), W, H)
    forest = resize(forest_h, W, H)

    patch = fbm(x, y, z, seed=51, octaves=7, freq=22.0, gain=0.58)
    broad = fbm(x, y, z, seed=52, octaves=5, freq=6.0)
    grain = fbm(x, y, z, seed=53, octaves=4, freq=190.0, gain=0.6)

    # --- land colour -------------------------------------------------------
    abs_lat = np.abs(lat_d) + broad * 9.0
    veg = solid(lon.shape, (60, 82, 36))
    veg = mix(veg, (104, 104, 58), smoothstep(8, 16, abs_lat) * (1 - smoothstep(30, 40, abs_lat)))
    veg = mix(veg, (76, 90, 48), smoothstep(30, 40, abs_lat))
    veg = mix(veg, (44, 62, 38), smoothstep(49, 55, abs_lat))
    veg = mix(veg, (108, 101, 80), smoothstep(62, 69, abs_lat))
    veg = mix(veg, (138, 122, 76), smoothstep(0.05, 0.32, patch) * (1 - smoothstep(45, 60, abs_lat)))
    veg = mix(veg, (42, 62, 30), smoothstep(0.02, 0.30, -patch))
    veg = mix(veg, (24, 48, 20), forest * smoothstep(-0.45, 0.15, broad + patch * 0.6) * 0.95)

    sand = solid(lon.shape, (204, 170, 116))
    sand = mix(sand, (168, 106, 66), smoothstep(0.4, 0.9, tint) * (1 - smoothstep(1.2, 1.6, tint)))
    sand = mix(sand, (156, 137, 108), smoothstep(1.3, 1.8, tint))
    sand = mix(sand, (226, 198, 148), smoothstep(0.08, 0.35, patch))
    sand = mix(sand, (132, 100, 70), smoothstep(0.06, 0.36, -patch) * 0.8)
    sand = mix(sand, (170, 128, 86), smoothstep(-0.02, 0.28, broad) * (1 - smoothstep(0.4, 0.9, tint)) * 0.75)
    colour = mix(veg, sand, smoothstep(0.12, 0.8, arid + patch * 0.32))

    colour = mix(colour, (132, 112, 88), smoothstep(0.25, 0.75, plateaus + patch * 0.3) * 0.55)
    rock = mix(solid(lon.shape, (104, 90, 72)), (142, 126, 106), smoothstep(-0.2, 0.3, patch))
    colour = mix(colour, rock, smoothstep(0.34, 0.78, elevation) * 0.85)
    snowline = np.interp(np.abs(lat_d), [0, 20, 35, 50, 65, 90], [1.45, 1.22, 1.12, 0.94, 0.62, 0.3])
    snow = smoothstep(snowline - 0.08, snowline + 0.22, elevation * (0.55 + 0.9 * crest) + patch * 0.32)
    colour = mix(colour, (226, 231, 238), snow * 0.92)

    # The Nile valley and delta.
    nile = [(31.2, 30.2), (30.9, 28), (32.6, 25.7), (32.9, 23), (30.6, 19.5), (33.9, 17.7), (32.5, 15.6)]
    nd = np.full(lon.shape, 1e9, dtype=np.float32)
    for a, b in zip(nile[:-1], nile[1:]):
        nd = np.minimum(nd, _segment_distance(lon_d + patch * 1.2, lat_d + broad * 0.6, a, b))
    delta = np.hypot(lon_d - 31.1, (lat_d - 30.9) * 1.6)
    colour = mix(colour, (50, 74, 34), np.maximum(np.exp(-((nd / 0.32) ** 2)), 1 - smoothstep(0.7, 1.5, delta)) * 0.85)

    ice = np.zeros(lon.shape, dtype=np.float32)
    ice = np.where(greenland, smoothstep(61, 66, lat_d + patch * 12), ice)
    ice = np.maximum(ice, smoothstep(72, 79, lat_d + patch * 14))
    ice = np.maximum(ice, smoothstep(61, 65, -lat_d))
    colour = mix(colour, (228, 234, 242), ice)
    colour = mix(colour, (196, 210, 226), ice * smoothstep(0.05, 0.35, patch) * 0.55)
    colour *= (1.0 + grain * 0.34)[..., None]

    # --- ocean colour ------------------------------------------------------
    small_land = land[::2, ::2]
    dist = distance_transform_edt(~small_land).astype(np.float32)
    dist = resize(dist, W, H) * (360.0 / half[0])
    ocean = solid(lon.shape, (7, 26, 58))
    ocean = mix(ocean, (11, 40, 78), smoothstep(-0.25, 0.3, broad))
    ocean = mix(ocean, (5, 19, 46), smoothstep(0.05, 0.38, patch) * 0.3)
    shelf = np.exp(-dist / 1.15) * (0.55 + 0.45 * smoothstep(-0.2, 0.2, patch))
    ocean = mix(ocean, (22, 74, 108), np.clip(shelf, 0, 1) * 0.85)
    shallows = np.exp(-dist / 0.3) * (1 - smoothstep(24, 34, np.abs(lat_d)))
    ocean = mix(ocean, (40, 118, 128), np.clip(shallows, 0, 1) * smoothstep(-0.1, 0.25, broad) * 0.8)
    ocean *= (1.0 + grain * 0.10)[..., None]

    seaice = smoothstep(77, 83, lat_d + patch * 16 + grain * 8)
    seaice = np.maximum(seaice, smoothstep(63.5, 69, -lat_d + patch * 14 + grain * 8) * 0.92)
    ocean = mix(ocean, (206, 219, 232), seaice)

    day = np.where(land[..., None], colour, ocean)
    save_jpg(day, "textures/earth/day.jpg", quality=88, small=(1024, 512))

    # --- ocean mask and relief --------------------------------------------
    water = (~land).astype(np.float32) * (1.0 - seaice.astype(np.float32) * 0.8)
    water_small = resize(gaussian_filter(water, 0.8), 1024, 512)
    save_jpg(water_small * 255.0, "textures/earth/specular.jpg", quality=86)

    relief = np.where(land, elevation + grain * 0.05 + patch * 0.06, 0.0).astype(np.float32)
    relief_small = resize(gaussian_filter(relief, 1.0), 2048, 1024)
    save_jpg(normal_map(relief_small, strength=0.016), "textures/earth/normal.jpg", quality=90, small=(1024, 512))

    night = _night_lights(resize(land.astype(np.float32), 2048, 1024) > 0.35, rng)
    save_jpg(night, "textures/earth/night.jpg", quality=88, small=(1024, 512))

    save_jpg(_clouds(rng), "textures/earth/clouds.jpg", quality=86, small=(1024, 512))
