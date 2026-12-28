"""Pictures: which pixels a triangle covers, reading between pixels, carrying small forms from one place to another."""
import bpy, numpy as np


def pixels(tri, w, h, edge, gap):
    """`tri` in shares of the picture; a rim of `edge` of its size comes along. Returns rows, columns and where they are in the triangle."""
    a = tri * (w, h); lo = np.floor(a.min(0)).astype(int) - gap; hi = np.ceil(a.max(0)).astype(int) + gap + 1; X, Y = np.meshgrid(np.arange(lo[0], hi[0]), np.arange(lo[1], hi[1]))
    q = np.stack([X, Y], -1) + .5 - a[0]; e, f = a[1] - a[0], a[2] - a[0]; k = e[0] * f[1] - e[1] * f[0]
    if abs(k) < 1e-9: return None
    u = (q[..., 0] * f[1] - q[..., 1] * f[0]) / k; v = (e[0] * q[..., 1] - e[1] * q[..., 0]) / k; m = (u > -edge) & (v > -edge) & (u + v < 1 + edge)
    return np.clip(Y[m], 0, h - 1), np.clip(X[m], 0, w - 1), u[m, None], v[m, None]


def load(path):
    im = bpy.data.images.load(path); w, h = im.size; px = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(px); return px.reshape(h, w, 4)[..., :3]


def store(px, path):
    h, w = px.shape[:2]; o = bpy.data.images.new("o", w, h); o.pixels.foreach_set(np.concatenate([px, np.ones((h, w, 1), np.float32)], -1).astype(np.float32).ravel())
    o.file_format = "JPEG"; o.filepath_raw = path; o.save(filepath=path, quality=97)


def sample(px, X, Y):
    """Catmull-Rom between pixels; X and Y in pixels, rows from the bottom."""
    h, w = px.shape[:2]; X = X - .5; Y = Y - .5; i, j = np.floor(X).astype(int), np.floor(Y).astype(int); out = 0
    def four(t): return -.5 * t + t * t - .5 * t ** 3, 1 - 2.5 * t * t + 1.5 * t ** 3, .5 * t + 2 * t * t - 1.5 * t ** 3, -.5 * t * t + .5 * t ** 3
    A, B = four(X - i), four(Y - j)
    for n in range(4):
        for m in range(4): out = out + px[np.clip(j + n - 1, 0, h - 1), np.clip(i + m - 1, 0, w - 1)] * (A[m] * B[n])[:, None]
    return out


def spin(bump, corners, old, new):
    """Small forms of a triangle that moves on the picture turn together with it. `corners` are in space, `old` and `new` in pixels."""
    e3, k3 = corners[1] - corners[0], corners[2] - corners[0]; f = np.cross(e3, k3); f = f / np.linalg.norm(f)
    def way(m): e, k = m[1] - m[0], m[2] - m[0]; T = e3 * k[1] - k3 * e[1]; return T / np.linalg.norm(T) * np.sign(e[0] * k[1] - e[1] * k[0])
    T, G = way(old), way(new); s = np.arctan2(np.dot(np.cross(G, T), f), np.dot(G, T)); m = bump * 2 - 1
    return np.stack([m[:, 0] * np.cos(s) - m[:, 1] * np.sin(s), m[:, 0] * np.sin(s) + m[:, 1] * np.cos(s), m[:, 2]], 1) * .5 + .5


def blur(a, r):
    """A wide soft blur, on every eighth pixel."""
    if a.ndim == 2: return blur(a[..., None], r)[..., 0]
    q = a[4::8, 4::8]; r = r / 8; t = np.arange(-int(3 * r), int(3 * r) + 1); k = np.exp(-t * t / (2 * r * r)); k /= k.sum()
    for axis in (0, 1): q = np.apply_along_axis(lambda line: np.convolve(np.pad(line, len(t) // 2, "edge"), k, "valid"), axis, q)
    Y, X = np.mgrid[:a.shape[0], :a.shape[1]]; return sample(q, (X.ravel() + .5) / 8, (Y.ravel() + .5) / 8).reshape(a.shape)
