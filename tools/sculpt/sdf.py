"""Signed-distance sculpting kit: muscles are ellipsoids, OpenVDB turns the field into a mesh."""
import json
import math
import numpy as np
import openvdb as vdb

F = np.float32
rng = np.random.default_rng(7)
_N = 32
_noise = rng.random((_N, _N, _N)).astype(F)


def noise(p):
    """Tileable value noise in 0..1, trilinear with smoothstep."""
    f = np.floor(p)
    u = p - f
    u = u * u * (3 - 2 * u)
    i = f.astype(np.int32) % _N
    j = (i + 1) % _N
    x0, y0, z0 = i[..., 0], i[..., 1], i[..., 2]
    x1, y1, z1 = j[..., 0], j[..., 1], j[..., 2]
    ux, uy, uz = u[..., 0], u[..., 1], u[..., 2]
    n = _noise
    a = n[x0, y0, z0] * (1 - ux) + n[x1, y0, z0] * ux
    b = n[x0, y1, z0] * (1 - ux) + n[x1, y1, z0] * ux
    c = n[x0, y0, z1] * (1 - ux) + n[x1, y0, z1] * ux
    d = n[x0, y1, z1] * (1 - ux) + n[x1, y1, z1] * ux
    return (a * (1 - uy) + b * uy) * (1 - uz) + (c * (1 - uy) + d * uy) * uz


def fbm(p, o=4):
    s, a, t = 0, 0.5, 0
    for _ in range(o):
        s = s + a * noise(p)
        t += a
        a *= 0.5
        p = p * 2.03 + 7.1
    return s / t


def V(*a):
    return np.array(a, dtype=np.float64)


def unit(v):
    return v / (np.linalg.norm(v) + 1e-12)


def frame(axis, n=None):
    """Rows: axis, side, normal."""
    x = unit(axis)
    if n is None:
        n = V(0, 0, 1) if abs(x[2]) < 0.9 else V(0, 1, 0)
    n = np.asarray(n, float)
    n = unit(n - x * np.dot(n, x))
    s = np.cross(n, x)
    return np.stack([x, s, n])


# ---- surface displacement styles: (points, t along axis) -> outward offset
def d_wrap(p, t):
    q = t * 9 + 1.1 * noise(p * 9)
    saw = q - np.floor(q)
    return 0.016 * (1 - saw) ** 1.5 + 0.010 * noise(p * np.array([30, 60, 30], F)) - 0.006


def d_cloth(p, t):
    return 0.030 * (np.abs(fbm(p * np.array([15, 5, 15], F), 3) - 0.5) * 2) ** 1.3 + 0.004 * noise(p * 60)


def d_fur(p, t):
    return 0.010 * (fbm(p * np.array([45, 20, 45], F), 2) - 0.5)


def d_mail(p, t):
    return 0.0045 * np.sin(p[..., 1] * 210) * np.sin((p[..., 0] + p[..., 2]) * 210)


def d_belly(p, t):
    return 0.006 * (noise(p * 12) - 0.5)


def d_turnip(p, t):
    ring = np.sin(p[..., 1] * 60 + 3 * noise(p * 5)) * 0.5 + 0.5
    return 0.004 * ring ** 6 * -1 + 0.018 * (fbm(p * 4, 3) - 0.5)


class Prim:
    __slots__ = ("kind", "a", "b", "r", "rb", "R", "k", "bones", "col", "rough", "pump", "sss", "disp", "op", "lo", "hi", "colb")


class Sculpt:
    def __init__(self, name, voxel=0.01, band=0.14):
        self.name, self.voxel, self.band = name, voxel, band
        self.p, self.veins = [], []
        self.st = dict(k=0.02, bones="hips", col=(0.6, 0.3, 0.2), rough=0.5, pump=0.0, sss=1.0, disp=None, op="add", colb=None)

    def set(self, **kw):
        self.st.update(kw)
        return self

    def _add(self, kind, a, b, r, rb, R, m, kw):
        for side in ((1, -1) if m else (1,)):
            q = Prim()
            o = {**self.st, **kw}
            q.kind = kind
            f = V(side, 1, 1)
            q.a, q.b = np.asarray(a, float) * f, np.asarray(b, float) * f
            q.r, q.rb = r, rb
            q.R = None if R is None else np.stack([row * f for row in R])
            for key in ("k", "col", "rough", "pump", "sss", "disp", "op", "colb"):
                setattr(q, key, o[key])
            q.bones = [self._bones(x, side) for x in (o["bones"] if isinstance(o["bones"], list) else [o["bones"]])]
            ext = float(np.max(r) if np.ndim(r) else max(r, rb)) + 0.05
            if kind == "ell":
                q.lo, q.hi = q.a - ext, q.a + ext
            else:
                q.lo, q.hi = np.minimum(q.a, q.b) - ext, np.maximum(q.a, q.b) + ext
            self.p.append(q)

    @staticmethod
    def _bones(x, side):
        d = {x: 1.0} if isinstance(x, str) else dict(x)
        if side < 0:
            d = {(b[:-1] + "R" if b.endswith("L") else b): w for b, w in d.items()}
        return d

    def E(self, a, b, w, h, n=None, off=0.0, fat=1.08, m=False, **kw):
        """Muscle belly from a to b: half-width w, half-height h along outward normal n."""
        a, b = np.asarray(a, float), np.asarray(b, float)
        R = frame(b - a, n)
        c = (a + b) / 2 + R[2] * h * off
        L = np.linalg.norm(b - a) / 2 * fat
        self._add("ell", c, b, np.array([L, w, h]), None, R, m, kw)

    def S(self, c, r, R=None, m=False, **kw):
        r = np.array([r, r, r], float) if np.ndim(r) == 0 else np.array(r, float)
        self._add("ell", c, c, r, None, np.eye(3) if R is None else R, m, kw)

    def C(self, a, b, ra, rb=None, m=False, **kw):
        self._add("cap", a, b, ra, ra if rb is None else rb, None, m, kw)

    def vein(self, start, d, length, r=0.0065, wander=0.5, m=True):
        self.veins.append((V(*start), V(*d), length, r, wander, m))

    # ---- evaluation
    def dist(self, q, p):
        if q.kind == "ell":
            l = (p - q.a.astype(F)) @ q.R.T.astype(F)
            r = q.r.astype(F)
            k0 = np.sqrt(np.sum((l / r) ** 2, -1)) + 1e-6
            k1 = np.sqrt(np.sum((l / (r * r)) ** 2, -1)) + 1e-6
            d = k0 * (k0 - 1) / k1
            t = np.clip(l[..., 0] / (2 * r[0]) + 0.5, 0, 1)
        else:
            ba = (q.b - q.a).astype(F)
            pa = p - q.a.astype(F)
            t = np.clip((pa @ ba) / (float(ba @ ba) + 1e-9), 0, 1)
            d = np.linalg.norm(pa - t[..., None] * ba, axis=-1) - (q.r + (q.rb - q.r) * t)
        if q.disp is not None:
            d = d - q.disp(p, t).astype(F)
        if q.kind == "ell" and q.pump >= 1.0 and q.r[1] > 0.040 and q.op == "add":
            # fibre bundles: grooves running along the belly, fading at both tendons
            n = max(2, round(float(q.r[1]) / 0.024))
            s = l[..., 1] / float(q.r[1])
            g = np.abs(np.sin((s + 0.12 * np.sin(t * 5)) * math.pi * n * 0.5))
            fade = np.clip(1 - np.abs(t - 0.5) * 2, 0, 1) ** 0.5
            d = d - (0.075 * float(min(q.r[2], 0.09)) * (g - 0.62) * fade).astype(F)
        return d.astype(F), t

    def field(self):
        add = [q for q in self.p if q.op == "add"]
        lo = np.min([q.lo for q in add], 0) - 0.03
        hi = np.max([q.hi for q in add], 0) + 0.03
        vx = self.voxel
        dim = np.ceil((hi - lo) / vx).astype(int) + 1
        self.lo, self.dim = lo, dim
        g = np.full(dim, self.band, F)
        ax = [np.arange(n, dtype=F) * vx + F(l) for n, l in zip(dim, lo)]
        for q in self.p:
            pad = 0.10 if q.op == "add" else 0.02
            i0 = np.clip(np.floor((q.lo - pad - lo) / vx).astype(int), 0, dim)
            i1 = np.clip(np.ceil((q.hi + pad - lo) / vx).astype(int), 0, dim)
            if np.any(i1 <= i0):
                continue
            sl = tuple(slice(a, b) for a, b in zip(i0, i1))
            P = np.stack(np.meshgrid(*[ax[i][sl[i]] for i in range(3)], indexing="ij"), -1)
            d, _ = self.dist(q, P)
            G = g[sl]
            k = q.k
            if q.op == "add":
                h = np.maximum(k - np.abs(G - d), 0) / k
                g[sl] = np.minimum(G, d) - h * h * k * 0.25
            else:
                d = -d
                h = np.maximum(k - np.abs(G - d), 0) / k
                g[sl] = np.maximum(G, d) + h * h * k * 0.25
        self.g = g
        return g

    def sample(self, p):
        q = (np.asarray(p) - self.lo) / self.voxel
        q = np.clip(q, 0, self.dim - 1.001)
        i = np.floor(q).astype(int)
        u = q - i
        x, y, z = i[..., 0], i[..., 1], i[..., 2]
        g = self.g
        r = 0
        for a in (0, 1):
            for b in (0, 1):
                for c in (0, 1):
                    w = (u[..., 0] if a else 1 - u[..., 0]) * (u[..., 1] if b else 1 - u[..., 1]) * (u[..., 2] if c else 1 - u[..., 2])
                    r = r + w * g[x + a, y + b, z + c]
        return r

    def grad(self, p, e=None):
        e = e or self.voxel * 0.9
        p = np.asarray(p)
        out = np.stack([self.sample(p + o) - self.sample(p - o) for o in np.eye(3) * e], -1)
        return out / (np.linalg.norm(out, axis=-1, keepdims=True) + 1e-9)

    def grow_veins(self):
        segs = []
        r2 = np.random.default_rng(3)
        for start, d, length, r, wander, m in self.veins:
            for side in ((1, -1) if m else (1,)):
                f = V(side, 1, 1)
                p, dr = start * f, unit(d * f)
                step = 0.016
                turn = 0.0
                for i in range(int(length / step)):
                    n = self.grad(p)
                    p = p - n * self.sample(p)
                    dr = unit(dr - n * np.dot(dr, n))
                    turn = turn * 0.75 + r2.normal(0, wander)
                    dr = unit(dr + np.cross(n, dr) * turn * 0.35)
                    q = p + dr * step
                    fade = 1 - (i * step / length) ** 2 * 0.6
                    segs.append((p.copy(), q.copy(), r * fade))
                    p = q
        self.segs = segs
        vx = self.voxel
        for a, b, r in segs:
            lo, hi = np.minimum(a, b) - r - 0.03, np.maximum(a, b) + r + 0.03
            i0 = np.clip(np.floor((lo - self.lo) / vx).astype(int), 0, self.dim)
            i1 = np.clip(np.ceil((hi - self.lo) / vx).astype(int), 0, self.dim)
            sl = tuple(slice(x, y) for x, y in zip(i0, i1))
            P = np.stack(np.meshgrid(*[np.arange(x, y) * vx + l for x, y, l in zip(i0, i1, self.lo)], indexing="ij"), -1)
            if P.size == 0:
                continue
            ba = b - a
            pa = P - a
            t = np.clip(pa @ ba / (ba @ ba + 1e-9), 0, 1)
            d = np.linalg.norm(pa - t[..., None] * ba, axis=-1) - r
            G = self.g[sl]
            k = 0.012
            h = np.maximum(k - np.abs(G - d), 0) / k
            self.g[sl] = np.minimum(G, d) - h * h * k * 0.25

    def mesh(self, adapt=0.02):
        self.field()
        if self.veins:
            self.grow_veins()
        grid = vdb.FloatGrid(self.band)
        grid.copyFromArray(self.g / self.voxel)
        p, t, q = grid.convertToPolygons(isovalue=0.0, adaptivity=adapt)
        p = p * self.voxel + self.lo
        for _ in range(2):
            p = p - self.grad(p) * self.sample(p)[:, None] * 0.7
        n = self.grad(p)
        tri = [t] if len(t) else []
        if len(q):
            tri += [q[:, [0, 1, 2]], q[:, [0, 2, 3]]]
        f = np.concatenate(tri).astype(np.int64)
        fn = np.cross(p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]])
        if np.sum(np.einsum("ij,ij->i", fn, n[f[:, 0]])) < 0:
            f = f[:, ::-1]
        # drop floating crumbs
        lab = np.arange(len(p))
        while True:
            m = np.minimum.reduce([lab[f[:, 0]], lab[f[:, 1]], lab[f[:, 2]]])
            new = lab.copy()
            for c in range(3):
                np.minimum.at(new, f[:, c], m)
            new = new[new]
            if np.array_equal(new, lab):
                break
            lab = new
        ids, cnt = np.unique(lab, return_counts=True)
        good = np.isin(lab, ids[cnt > 60])
        re = np.cumsum(good) - 1
        f = re[f[good[f[:, 0]]]]
        p, n = p[good], n[good]
        self.P, self.N, self.I = p.astype(F), n.astype(F), f
        return self

    def paint(self, bone_ids, wsig=0.035, csig=0.007, blotch=0.12):
        p = self.P
        add = [q for q in self.p if q.op == "add"]
        D = np.empty((len(add), len(p)), F)
        T = np.empty_like(D)
        for i, q in enumerate(add):
            D[i], T[i] = self.dist(q, p)
        dm = D.min(0)
        cw = np.exp(-np.minimum((D - dm) / csig, 40))
        cs = cw.sum(0)
        col = np.zeros((len(p), 3), F)
        aux = np.zeros((len(p), 3), F)
        for i, q in enumerate(add):
            c0 = np.array(q.col, F)
            c = c0[None] if q.colb is None else c0 * (1 - T[i][:, None]) + np.array(q.colb, F) * T[i][:, None]
            col += (cw[i] / cs)[:, None] * c
            aux += (cw[i] / cs)[:, None] * np.array([q.pump, q.rough, q.sss], F)
        ww = np.exp(-np.minimum((D - dm) / wsig, 40))
        W = np.zeros((len(p), len(bone_ids)), F)
        for i, q in enumerate(add):
            s = T[i] * T[i] * (3 - 2 * T[i])
            if len(q.bones) == 1:
                for b, w in q.bones[0].items():
                    W[:, bone_ids[b]] += ww[i] * w
            else:
                for b, w in q.bones[0].items():
                    W[:, bone_ids[b]] += ww[i] * w * (1 - s)
                for b, w in q.bones[1].items():
                    W[:, bone_ids[b]] += ww[i] * w * s
        ix = np.argsort(-W, 1)[:, :4]
        wt = np.take_along_axis(W, ix, 1)
        wt = wt / wt.sum(1, keepdims=True)
        # occlusion straight from the field
        occ = 0
        for i, h in enumerate((0.012, 0.025, 0.05, 0.09)):
            occ = occ + np.clip(h - self.sample(p + self.N * h), 0, None) / h * (0.42, 0.3, 0.22, 0.16)[i]
        ao = np.clip(1 - 1.15 * occ, 0.05, 1)
        skin = aux[:, 2:3]
        b = (fbm(p * 7, 4) - 0.5)[:, None] * 2
        b2 = (fbm(p * 26 + 3, 3) - 0.5)[:, None] * 2
        col = col * (1 + blotch * 1.6 * b + blotch * b2)
        col[:, 0:1] += skin * 0.05 * b * blotch / 0.12
        col[:, 2:3] -= skin * 0.03 * b * blotch / 0.12
        if getattr(self, "segs", None):
            A = np.array([(s[0] + s[1]) / 2 for s in self.segs])
            vd = np.full(len(p), 9.0)
            for i in range(0, len(A), 64):
                vd = np.minimum(vd, np.min(np.linalg.norm(p[:, None] - A[None, i : i + 64], axis=-1), 1))
            m = np.exp(-((vd / 0.011) ** 2))[:, None]
            col = col * (1 - m * 0.35) + col * np.array([0.72, 0.8, 1.2]) * m * 0.35
            self.vm = m[:, 0]
        else:
            self.vm = np.zeros(len(p), F)
        self.col = np.clip(col, 0, 1)
        self.ao, self.aux, self.ix, self.wt = ao, np.clip(aux, 0, 1), ix, wt
        return self


def write(path, name, parts, skeleton, extra):
    """One binary per character: interleaving is skipped, each attribute is its own run."""
    blob = bytearray()
    meta = {"name": name, "bones": skeleton, "parts": [], **extra}

    def put(a):
        while len(blob) % 4:
            blob.append(0)
        o = len(blob)
        blob.extend(a.tobytes())
        return o

    for tag, s in parts:
        lo, hi = s.P.min(0), s.P.max(0)
        q = np.round((s.P - lo) / (hi - lo) * 65535).astype(np.uint16)
        q = np.concatenate([q, np.zeros((len(q), 1), np.uint16)], 1)
        n = np.concatenate([np.round(s.N * 32767), np.zeros((len(q), 1))], 1).astype(np.int16)
        c = np.round(np.concatenate([s.col, s.ao[:, None]], 1) * 255).astype(np.uint8)
        x = np.round(np.concatenate([s.aux, s.vm[:, None]], 1) * 255).astype(np.uint8)
        w = np.floor(s.wt * 255).astype(np.int32)
        w[:, 0] += 255 - w.sum(1)
        big = len(q) > 65535
        uv = getattr(s, "uv", None)  # only a painted body has them
        meta["parts"].append({
            "tag": tag, "n": len(q), "tri": len(s.I), "lo": lo.tolist(), "hi": hi.tolist(), "big": big,
            "pos": put(q), "nor": put(n), "col": put(c), "aux": put(x),
            "si": put(s.ix.astype(np.uint8)), "sw": put(w.astype(np.uint8)),
            **({} if uv is None else {"uv": put(np.round(uv.clip(0, 1) * 65535).astype(np.uint16))}),
            "idx": put(s.I.astype(np.uint32 if big else np.uint16)),
        })
    head = json.dumps(meta, ensure_ascii=False).encode()
    while len(head) % 4:
        head += b" "
    with open(path, "wb") as f:
        f.write(len(head).to_bytes(4, "little") + head + bytes(blob))
    print(f"SCULPT {name}: " + ", ".join(f"{t} v={len(s.P)} t={len(s.I)}" for t, s in parts), flush=True)
