"""3D gradient and cellular noise, compiled with numba.

All textures sample noise at points on the unit sphere, so equirectangular maps
have no seam at the antimeridian and no pinching at the poles.
"""
import numpy as np
from numba import njit, prange


def make_perm(seed):
    rng = np.random.default_rng(seed)
    p = np.arange(256, dtype=np.int64)
    rng.shuffle(p)
    return np.concatenate([p, p])


@njit(inline="always", fastmath=True)
def _fade(t):
    return t * t * t * (t * (t * 6.0 - 15.0) + 10.0)


@njit(inline="always", fastmath=True)
def _grad(h, x, y, z):
    h &= 15
    u = x if h < 8 else y
    if h < 4:
        v = y
    elif h == 12 or h == 14:
        v = x
    else:
        v = z
    return (u if (h & 1) == 0 else -u) + (v if (h & 2) == 0 else -v)


@njit(fastmath=True)
def perlin(x, y, z, p):
    fx = np.floor(x)
    fy = np.floor(y)
    fz = np.floor(z)
    xi = int(fx) & 255
    yi = int(fy) & 255
    zi = int(fz) & 255
    x -= fx
    y -= fy
    z -= fz
    u = _fade(x)
    v = _fade(y)
    w = _fade(z)
    a = p[xi] + yi
    aa = p[a] + zi
    ab = p[a + 1] + zi
    b = p[xi + 1] + yi
    ba = p[b] + zi
    bb = p[b + 1] + zi
    x1 = x - 1.0
    y1 = y - 1.0
    z1 = z - 1.0
    g000 = _grad(p[aa], x, y, z)
    g100 = _grad(p[ba], x1, y, z)
    g010 = _grad(p[ab], x, y1, z)
    g110 = _grad(p[bb], x1, y1, z)
    g001 = _grad(p[aa + 1], x, y, z1)
    g101 = _grad(p[ba + 1], x1, y, z1)
    g011 = _grad(p[ab + 1], x, y1, z1)
    g111 = _grad(p[bb + 1], x1, y1, z1)
    l00 = g000 + u * (g100 - g000)
    l10 = g010 + u * (g110 - g010)
    l01 = g001 + u * (g101 - g001)
    l11 = g011 + u * (g111 - g011)
    m0 = l00 + v * (l10 - l00)
    m1 = l01 + v * (l11 - l01)
    return m0 + w * (m1 - m0)


@njit(parallel=True, fastmath=True)
def _fbm_flat(x, y, z, p, octaves, freq, lac, gain):
    n = x.size
    out = np.empty(n, dtype=np.float32)
    for i in prange(n):
        amp = 1.0
        f = freq
        total = 0.0
        norm = 0.0
        for o in range(octaves):
            off = 17.31 * o
            total += amp * perlin(x[i] * f + off, y[i] * f + off * 1.7, z[i] * f + off * 2.3, p)
            norm += amp
            amp *= gain
            f *= lac
        out[i] = total / norm
    return out


@njit(parallel=True, fastmath=True)
def _ridged_flat(x, y, z, p, octaves, freq, lac, gain):
    n = x.size
    out = np.empty(n, dtype=np.float32)
    for i in prange(n):
        amp = 1.0
        f = freq
        total = 0.0
        norm = 0.0
        for o in range(octaves):
            off = 9.17 * o
            s = 1.0 - abs(perlin(x[i] * f + off, y[i] * f - off, z[i] * f + off * 0.5, p))
            total += amp * s * s
            norm += amp
            amp *= gain
            f *= lac
        out[i] = total / norm
    return out


def fbm(x, y, z, seed=1, octaves=6, freq=2.0, lac=2.03, gain=0.5):
    """Fractal noise, roughly in [-0.7, 0.7]."""
    shape = x.shape
    out = _fbm_flat(x.ravel(), y.ravel(), z.ravel(), make_perm(seed), octaves, float(freq), lac, gain)
    return out.reshape(shape)


def ridged(x, y, z, seed=1, octaves=6, freq=2.0, lac=2.07, gain=0.55):
    """Ridged multifractal in [0, 1]; bright thin ridges."""
    shape = x.shape
    out = _ridged_flat(x.ravel(), y.ravel(), z.ravel(), make_perm(seed), octaves, float(freq), lac, gain)
    return out.reshape(shape)


@njit(fastmath=True)
def _hash3(ix, iy, iz, p):
    return p[(p[(p[ix & 255] + iy) & 511] + iz) & 511]


@njit(parallel=True, fastmath=True)
def _worley_flat(x, y, z, p, freq, jitter_table):
    n = x.size
    f1 = np.empty(n, dtype=np.float32)
    f2 = np.empty(n, dtype=np.float32)
    ids = np.empty(n, dtype=np.float32)
    for i in prange(n):
        px = x[i] * freq
        py = y[i] * freq
        pz = z[i] * freq
        cx = int(np.floor(px))
        cy = int(np.floor(py))
        cz = int(np.floor(pz))
        best = 1e9
        second = 1e9
        bid = 0
        for dx in range(-1, 2):
            for dy in range(-1, 2):
                for dz in range(-1, 2):
                    gx = cx + dx
                    gy = cy + dy
                    gz = cz + dz
                    h = _hash3(gx, gy, gz, p)
                    qx = gx + jitter_table[h, 0]
                    qy = gy + jitter_table[h, 1]
                    qz = gz + jitter_table[h, 2]
                    d = (qx - px) ** 2 + (qy - py) ** 2 + (qz - pz) ** 2
                    if d < best:
                        second = best
                        best = d
                        bid = h
                    elif d < second:
                        second = d
        f1[i] = np.sqrt(best)
        f2[i] = np.sqrt(second)
        ids[i] = bid / 255.0
    return f1, f2, ids


def worley(x, y, z, seed=1, freq=8.0):
    """Cellular noise: (nearest distance, second distance, cell id in [0,1])."""
    shape = x.shape
    rng = np.random.default_rng(seed + 101)
    jitter = rng.random((512, 3))
    f1, f2, ids = _worley_flat(x.ravel(), y.ravel(), z.ravel(), make_perm(seed), float(freq), jitter)
    return f1.reshape(shape), f2.reshape(shape), ids.reshape(shape)
