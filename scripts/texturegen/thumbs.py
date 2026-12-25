"""Lit globe renders used as selector thumbnails and panel previews."""
import numpy as np
from PIL import Image

from .common import ASSETS, mix, save_webp, smoothstep

SIZE = 384


def _load(rel):
    path = ASSETS / "textures" / rel
    return np.asarray(Image.open(path).convert("RGB"), dtype=np.float32)


def _sample(tex, lon, lat):
    h, w = tex.shape[:2]
    u = ((lon + np.pi) / (2 * np.pi) * w - 0.5) % w
    v = np.clip((np.pi / 2 - lat) / np.pi * h - 0.5, 0, h - 1.001)
    i0, j0 = np.floor(v).astype(int), np.floor(u).astype(int)
    fi, fj = (v - i0)[..., None], (u - j0)[..., None]
    j1, i1 = (j0 + 1) % w, np.minimum(i0 + 1, h - 1)
    top = tex[i0, j0] * (1 - fj) + tex[i0, j1] * fj
    bottom = tex[i1, j0] * (1 - fj) + tex[i1, j1] * fj
    return top * (1 - fi) + bottom * fi


def globe(texture, size=SIZE, radius=0.93, lon0=0.0, lat0=12.0, tilt=0.0, light=(-0.55, 0.42, 0.72),
          clouds=None, atmosphere=None, ambient=0.04, limb=0.25):
    """Orthographic render. Returns an (size, size, 4) float array."""
    ss = 2
    n = size * ss
    ys, xs = np.mgrid[0:n, 0:n]
    x = (xs + 0.5) / n * 2 - 1
    y = 1 - (ys + 0.5) / n * 2
    x, y = x / radius, y / radius
    r2 = x * x + y * y
    inside = r2 <= 1.0
    z = np.sqrt(np.clip(1 - r2, 0, 1))
    # tilt in the screen plane, then tip the pole towards the viewer
    ct, st = np.cos(np.radians(tilt)), np.sin(np.radians(tilt))
    xr, yr = x * ct + y * st, -x * st + y * ct
    cl, sl = np.cos(np.radians(lat0)), np.sin(np.radians(lat0))
    yw = yr * cl + z * sl
    zw = z * cl - yr * sl
    lat = np.arcsin(np.clip(yw, -1, 1))
    lon = np.radians(lon0) + np.arctan2(xr, zw)
    lon = (lon + np.pi) % (2 * np.pi) - np.pi
    colour = _sample(texture, lon, lat)
    if clouds is not None:
        cover = _sample(clouds, lon, lat)[..., 0] / 255.0
        colour = mix(colour, (244, 246, 250), cover * 0.9)
    lv = np.array(light) / np.linalg.norm(light)
    ndl = x * lv[0] + y * lv[1] + z * lv[2]
    shade = ambient + np.clip(ndl, 0, 1) ** 0.85 * 1.12
    shade *= (1 - limb) + limb * z
    colour = colour * shade[..., None]
    alpha = inside.astype(np.float32)
    if atmosphere is not None:
        rim = (1 - z) ** 2.2 * smoothstep(-0.25, 0.5, ndl)
        colour = mix(colour, atmosphere, np.clip(rim, 0, 1) * 0.85)
        d = np.sqrt(r2)
        halo = np.where(inside, 0.0, np.exp(-(d - 1) / 0.028))
        lit = smoothstep(-0.3, 0.5, (x * lv[0] + y * lv[1]) / np.maximum(d, 1e-3))
        halo = halo * lit * 0.8
        colour = np.where(inside[..., None], colour, np.array(atmosphere, dtype=np.float32))
        alpha = np.maximum(alpha, halo.astype(np.float32))
    colour = np.where(alpha[..., None] > 0, colour, 0)
    rgba = np.dstack([np.clip(colour, 0, 255), alpha * 255.0]).astype(np.uint8)
    out = Image.fromarray(rgba, "RGBA").resize((size, size), Image.LANCZOS)
    return np.asarray(out, dtype=np.float32)


def saturn(body, ring, size=SIZE):
    """Saturn with its rings, the near side of the ring drawn over the planet."""
    radius = 0.43
    base = globe(body, size=size, radius=radius, lat0=22.0, tilt=-14.0, limb=0.35)
    ss = 2
    n = size * ss
    ys, xs = np.mgrid[0:n, 0:n]
    x = ((xs + 0.5) / n * 2 - 1) / radius
    y = (1 - (ys + 0.5) / n * 2) / radius
    ct, st = np.cos(np.radians(-14.0)), np.sin(np.radians(-14.0))
    xr, yr = x * ct + y * st, -x * st + y * ct
    k = np.sin(np.radians(22.0))
    rr = np.sqrt(xr ** 2 + (yr / k) ** 2)
    inner, outer = 66900 / 60268, 140500 / 60268
    t = (rr - inner) / (outer - inner)
    idx = np.clip((t * (ring.shape[1] - 1)).astype(int), 0, ring.shape[1] - 1)
    colour = ring[0, idx, :3]
    alpha = ring[0, idx, 3] / 255.0 * ((t >= 0) & (t <= 1))
    behind = (yr > 0) & (xr ** 2 + yr ** 2 < 1.0)
    alpha = np.where(behind, 0.0, alpha)
    overlay = np.dstack([np.clip(colour * 1.02, 0, 255), alpha * 255]).astype(np.uint8)
    overlay = Image.fromarray(overlay, "RGBA").resize((size, size), Image.LANCZOS)
    out = Image.fromarray(base.astype(np.uint8), "RGBA")
    out.alpha_composite(overlay)
    return np.asarray(out, dtype=np.float32)


def sun(size=SIZE):
    from .noise import fbm

    n = size * 2
    ys, xs = np.mgrid[0:n, 0:n]
    x = ((xs + 0.5) / n * 2 - 1) / 0.72
    y = (1 - (ys + 0.5) / n * 2) / 0.72
    r = np.sqrt(x * x + y * y)
    z = np.sqrt(np.clip(1 - r * r, 0, 1))
    grain = fbm(x, y, z, seed=9, octaves=5, freq=11.0, gain=0.62)
    cells = fbm(x, y, z, seed=10, octaves=4, freq=3.0)
    heat = np.clip(0.55 + grain * 1.1 + cells * 0.7, 0, 1)
    colour = np.stack([np.full_like(r, 255.0), 118 + heat * 122, 18 + heat ** 2 * 140], axis=-1)
    colour *= (0.55 + 0.45 * z ** 0.55)[..., None]
    inside = r <= 1.0
    glow = np.exp(-np.clip(r - 1, 0, None) / 0.11)
    colour = np.where(inside[..., None], colour, np.array([255.0, 138.0, 40.0]))
    alpha = np.where(inside, 1.0, glow * 0.85 * smoothstep(1.38, 1.1, r))
    rgba = np.dstack([np.clip(colour, 0, 255), alpha * 255]).astype(np.uint8)
    out = Image.fromarray(rgba, "RGBA").resize((size, size), Image.LANCZOS)
    return np.asarray(out, dtype=np.float32)


def build():
    save_webp(sun(), "icons/sun.webp")
    save_webp(globe(_load("mercury/color.jpg"), lon0=-30), "icons/mercury.webp")
    save_webp(globe(_load("venus/clouds.jpg"), atmosphere=(245, 214, 150), limb=0.4), "icons/venus.webp")
    save_webp(globe(_load("earth/day.jpg"), lon0=18, lat0=16, clouds=_load("earth/clouds_sm.jpg") * 0.85,
                   atmosphere=(105, 165, 255)), "icons/earth.webp")
    save_webp(globe(_load("mars/color.jpg"), lon0=-70, lat0=8, atmosphere=(214, 140, 104)), "icons/mars.webp")
    save_webp(globe(_load("jupiter/color.jpg"), lon0=-55, lat0=3, tilt=-3, limb=0.45), "icons/jupiter.webp")
    ring = np.asarray(Image.open(ASSETS / "textures/saturn/ring.png").convert("RGBA"), dtype=np.float32)
    save_webp(saturn(_load("saturn/color.jpg"), ring), "icons/saturn.webp")
    save_webp(globe(_load("uranus/color.jpg"), lat0=38, tilt=68, limb=0.45, atmosphere=(160, 224, 232)),
             "icons/uranus.webp")
    save_webp(globe(_load("neptune/color.jpg"), lon0=20, lat0=-8, tilt=14, limb=0.42, atmosphere=(92, 140, 255)),
             "icons/neptune.webp")
