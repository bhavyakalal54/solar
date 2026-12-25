"""Shared helpers: sphere grids, colour ramps, craters, normal maps and saving."""
from pathlib import Path

import numpy as np
from numba import njit
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
ASSETS = ROOT / "public" / "assets"


def grid(width, height):
    """Equirectangular grid. Row 0 is the north pole, column 0 is longitude -180.

    The xyz mapping matches three.js SphereGeometry: longitude 0 faces +X and
    east longitudes run towards -Z.
    """
    lon = (np.arange(width) + 0.5) / width * 2.0 * np.pi - np.pi
    lat = np.pi / 2.0 - (np.arange(height) + 0.5) / height * np.pi
    lon2, lat2 = np.meshgrid(lon, lat)
    x = np.cos(lat2) * np.cos(lon2)
    y = np.sin(lat2)
    z = -np.cos(lat2) * np.sin(lon2)
    return lon2, lat2, x, y, z


def unit(lon_deg, lat_deg):
    lon = np.radians(lon_deg)
    lat = np.radians(lat_deg)
    return np.array([np.cos(lat) * np.cos(lon), np.sin(lat), -np.cos(lat) * np.sin(lon)])


def smoothstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def mix(a, b, t):
    """Blend two colour images / colours by a 2D mask."""
    t = np.asarray(t, dtype=np.float32)
    if t.ndim == 2:
        t = t[..., None]
    return a * (1.0 - t) + np.asarray(b, dtype=np.float32) * t


def ramp(values, stops):
    """Piecewise-linear colour ramp. stops = [(value, (r, g, b)), ...] ascending."""
    xs = np.array([s[0] for s in stops], dtype=np.float32)
    cols = np.array([s[1] for s in stops], dtype=np.float32)
    out = np.empty(values.shape + (3,), dtype=np.float32)
    for c in range(3):
        out[..., c] = np.interp(values, xs, cols[:, c])
    return out


def solid(shape, colour):
    out = np.empty(shape + (3,), dtype=np.float32)
    out[...] = np.asarray(colour, dtype=np.float32)
    return out


def to_u8(a):
    return np.clip(a + 0.5, 0, 255).astype(np.uint8)


def save_jpg(img, rel, quality=88, small=None):
    """Save an RGB (float 0-255) or greyscale array, optionally with a _sm copy."""
    path = ASSETS / rel
    path.parent.mkdir(parents=True, exist_ok=True)
    pil = Image.fromarray(to_u8(img))
    pil.save(path, quality=quality, optimize=True, progressive=True, subsampling=0 if quality >= 92 else 2)
    if small:
        sm = pil.resize(small, Image.LANCZOS)
        sm.save(path.with_name(path.stem + "_sm" + path.suffix), quality=quality, optimize=True, progressive=True)


def save_png(img, rel):
    path = ASSETS / rel
    path.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(to_u8(img)).save(path, optimize=True)


def resize(arr, width, height):
    """Lanczos resize for float arrays (2D or HxWxC)."""
    if arr.ndim == 2:
        return np.asarray(Image.fromarray(arr.astype(np.float32)).resize((width, height), Image.BILINEAR))
    return np.stack([resize(arr[..., c], width, height) for c in range(arr.shape[2])], axis=-1)


# ---------------------------------------------------------------- craters

@njit(fastmath=True)
def _stamp(height, albedo, centers, radii, depth, rim, bright, peak, n_craters):
    h, w = height.shape
    for k in range(n_craters):
        cx, cy, cz = centers[k, 0], centers[k, 1], centers[k, 2]
        rad = radii[k]
        ext = rad * 2.4
        lat_c = np.arcsin(max(-1.0, min(1.0, cy)))
        lon_c = np.arctan2(-cz, cx)
        r0 = int((np.pi / 2 - (lat_c + ext)) / np.pi * h) - 1
        r1 = int((np.pi / 2 - (lat_c - ext)) / np.pi * h) + 2
        r0 = max(r0, 0)
        r1 = min(r1, h)
        for row in range(r0, r1):
            lat = np.pi / 2 - (row + 0.5) / h * np.pi
            cl = np.cos(lat)
            sl = np.sin(lat)
            dlon = ext / max(cl, 0.02)
            if dlon >= np.pi:
                c0 = 0
                c1 = w
            else:
                c0 = int((lon_c - dlon + np.pi) / (2 * np.pi) * w) - 1
                c1 = int((lon_c + dlon + np.pi) / (2 * np.pi) * w) + 2
            for col in range(c0, c1):
                cc = col % w
                lon = (cc + 0.5) / w * 2 * np.pi - np.pi
                dot = cl * np.cos(lon) * cx + sl * cy - cl * np.sin(lon) * cz
                ang = np.arccos(max(-1.0, min(1.0, dot)))
                r = ang / rad
                if r > 2.4:
                    continue
                dh = rim[k] * np.exp(-((r - 1.0) / 0.2) ** 2)
                al = bright[k] * np.exp(-((r - 1.05) / 0.35) ** 2)
                if r < 1.0:
                    dh -= depth[k] * (1.0 - r * r)
                    dh += peak[k] * np.exp(-(r / 0.18) ** 2)
                    al += bright[k] * 0.35
                else:
                    dh += rim[k] * 0.3 * (1.0 / (r * r * r)) * max(0.0, (2.4 - r) / 1.4)
                height[row, cc] += dh
                albedo[row, cc] += al


def random_dirs(rng, n):
    v = rng.normal(size=(n, 3))
    return v / np.linalg.norm(v, axis=1, keepdims=True)


def craters(height, albedo, rng, count, r_min, r_max, depth_scale=1.0, bright=6.0, fresh=0.06):
    """Scatter craters with a power-law size distribution (many small, few large).

    Radii are angular (radians). Crater depth grows with radius.
    """
    u = rng.random(count)
    radii = (r_min ** -1.8 + u * (r_max ** -1.8 - r_min ** -1.8)) ** (-1 / 1.8)
    order = np.argsort(-radii)
    radii = radii[order]
    centers = random_dirs(rng, count)
    age = rng.random(count)
    young = (age < fresh).astype(np.float64)
    depth = depth_scale * radii ** 0.8 * (0.35 + 0.65 * (1 - age * 0.6))
    rim = depth * 0.38
    br = bright * (0.15 + young * 1.8) * (0.5 + rng.random(count))
    peak = np.where(radii > (r_min + r_max) * 0.18, depth * 0.45, 0.0)
    _stamp(height, albedo, centers, radii, depth, rim, br, peak, count)


@njit(fastmath=True)
def _rays(albedo, centers, radii, lengths, strength, tables):
    h, w = albedo.shape
    nbins = tables.shape[1]
    for k in range(centers.shape[0]):
        cx, cy, cz = centers[k, 0], centers[k, 1], centers[k, 2]
        lat_c = np.arcsin(cy)
        lon_c = np.arctan2(-cz, cx)
        # local east / north axes at the crater
        ex, ey, ez = -np.sin(lon_c), 0.0, -np.cos(lon_c)
        nx = -np.sin(lat_c) * np.cos(lon_c)
        ny = np.cos(lat_c)
        nz = np.sin(lat_c) * np.sin(lon_c)
        ext = lengths[k]
        for row in range(h):
            lat = np.pi / 2 - (row + 0.5) / h * np.pi
            if abs(lat - lat_c) > ext:
                continue
            cl = np.cos(lat)
            sl = np.sin(lat)
            for col in range(w):
                lon = (col + 0.5) / w * 2 * np.pi - np.pi
                px, py, pz = cl * np.cos(lon), sl, -cl * np.sin(lon)
                dot = px * cx + py * cy + pz * cz
                if dot < np.cos(ext):
                    continue
                ang = np.arccos(max(-1.0, min(1.0, dot)))
                if ang < radii[k]:
                    continue
                e = px * ex + py * ey + pz * ez
                n = px * nx + py * ny + pz * nz
                az = (np.arctan2(n, e) + np.pi) / (2 * np.pi) * nbins
                i0 = int(az) % nbins
                i1 = (i0 + 1) % nbins
                f = az - int(az)
                val = tables[k, i0] * (1 - f) + tables[k, i1] * f
                fall = (1.0 - ang / ext) ** 1.4 * min(1.0, (ang - radii[k]) / radii[k] + 0.4)
                albedo[row, col] += strength[k] * val * fall


def rays(albedo, rng, specs):
    """specs: list of (lon_deg, lat_deg, crater_radius_deg, ray_length_deg, strength)."""
    nbins = 180
    centers = np.array([unit(s[0], s[1]) for s in specs])
    radii = np.radians([s[2] for s in specs])
    lengths = np.radians([s[3] for s in specs])
    strength = np.array([s[4] for s in specs], dtype=np.float64)
    tables = np.zeros((len(specs), nbins))
    for i in range(len(specs)):
        for _ in range(26):
            c = rng.random() * nbins
            width = 0.6 + rng.random() * 2.2
            d = np.minimum(np.abs(np.arange(nbins) - c), nbins - np.abs(np.arange(nbins) - c))
            tables[i] += np.exp(-(d / width) ** 2) * (0.25 + rng.random() * 0.75)
        tables[i] = np.clip(tables[i], 0, 1.2)
    _rays(albedo, centers, radii, lengths, strength, tables)


# ---------------------------------------------------------------- normal maps

def normal_map(height, strength=1.0):
    """Tangent-space normal map (+X east, +Y north) from a height field."""
    h, w = height.shape
    dlat = np.pi / h
    dlon = 2 * np.pi / w
    lat = np.pi / 2 - (np.arange(h) + 0.5) / h * np.pi
    coslat = np.clip(np.cos(lat), 0.12, 1.0)[:, None]
    dx = (np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)) / (2 * dlon * coslat)
    up = np.vstack([height[:1], height[:-1]])
    down = np.vstack([height[1:], height[-1:]])
    dy = (up - down) / (2 * dlat)
    nx = -dx * strength
    ny = -dy * strength
    nz = np.ones_like(height)
    length = np.sqrt(nx * nx + ny * ny + nz * nz)
    out = np.stack([nx / length, ny / length, nz / length], axis=-1)
    return (out * 0.5 + 0.5) * 255.0


def save_webp(img, rel, quality=88):
    """Save an RGBA float (0-255) array as WebP, which keeps UI thumbnails small."""
    path = ASSETS / rel
    path.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(to_u8(img), "RGBA").save(path, "WEBP", quality=quality, method=6)
