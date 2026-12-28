// Tileable noise packed in one texture, plus the shader functions that read it.
import * as THREE from "three";
import { cross, dot, Fn, fract, mix, sin, texture, vec2 } from "three/tsl";

/** The same grain on every visit. */
function seeded(seed) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/** One value per texel; the callback gets the position in cells and the cell itself. */
function fill(size, cells, f) {
  const out = new Float32Array(size * size);
  for (let i = 0; i < out.length; i++) {
    const fx = ((i % size) / size) * cells,
      fy = (Math.floor(i / size) / size) * cells;
    out[i] = f(fx, fy, Math.floor(fx), Math.floor(fy));
  }
  return out;
}

function tileNoise(size, cells, seed) {
  const rnd = seeded(seed);
  const g = Array.from({ length: cells * cells }, rnd);
  return fill(size, cells, (fx, fy, ix, iy) => {
    let ux = fx - ix,
      uy = fy - iy;
    ux = ux * ux * (3 - 2 * ux);
    uy = uy * uy * (3 - 2 * uy);
    const a = g[iy * cells + ix],
      b = g[iy * cells + ((ix + 1) % cells)],
      c = g[((iy + 1) % cells) * cells + ix],
      d = g[((iy + 1) % cells) * cells + ((ix + 1) % cells)];
    return (a * (1 - ux) + b * ux) * (1 - uy) + (c * (1 - ux) + d * ux) * uy;
  });
}

function tileCells(size, cells, seed) {
  const rnd = seeded(seed);
  const pts = Array.from({ length: cells * cells }, () => [rnd(), rnd()]);
  return fill(size, cells, (fx, fy, ix, iy) => {
    let d1 = 9,
      d2 = 9;
    for (let j = -1; j <= 1; j++)
      for (let i = -1; i <= 1; i++) {
        const p = pts[((iy + j + cells) % cells) * cells + ((ix + i + cells) % cells)];
        const d = Math.hypot(ix + i + p[0] - fx, iy + j + p[1] - fy);
        if (d < d1) {
          d2 = d1;
          d1 = d;
        } else if (d < d2) d2 = d;
      }
    return Math.min(1, (d2 - d1) * 1.6);
  });
}

let noiseTex;
export function noiseTexture() {
  if (noiseTex) return noiseTex;
  const S = 512,
    data = new Uint8Array(S * S * 4);
  const layers = (list) => {
    const out = new Float32Array(S * S);
    for (const [c, a, seed] of list) {
      const n = tileNoise(S, c, seed);
      for (let i = 0; i < out.length; i++) out[i] += n[i] * a;
    }
    return out;
  };
  const r = layers([
    [4, 0.5, 11],
    [8, 0.27, 23],
    [16, 0.13, 31],
    [32, 0.07, 47],
    [64, 0.03, 53],
  ]);
  {
    // domain warp hides the lattice
    const wx = tileNoise(S, 5, 131),
      wy = tileNoise(S, 5, 137),
      src = r.slice(),
      wx2 = tileNoise(S, 17, 139),
      wy2 = tileNoise(S, 17, 149);
    for (let y = 0; y < S; y++)
      for (let x = 0; x < S; x++) {
        const i = y * S + x,
          X = (x + Math.round((wx[i] - 0.5) * 230 + (wx2[i] - 0.5) * 50) + S * 2) % S,
          Y = (y + Math.round((wy[i] - 0.5) * 230 + (wy2[i] - 0.5) * 50) + S * 2) % S;
        r[i] = src[Y * S + X];
      }
  }
  const g = tileCells(S, 34, 71),
    g2 = tileCells(S, 13, 97);
  const b = layers([
    [64, 0.4, 61],
    [128, 0.35, 67],
    [256, 0.25, 73],
  ]);
  const a = tileCells(S, 7, 101);
  for (let i = 0; i < S * S; i++) {
    data[i * 4] = r[i] * 255;
    data[i * 4 + 1] = (g[i] * 0.7 + g2[i] * 0.3) * 255;
    data[i * 4 + 2] = b[i] * 255;
    data[i * 4 + 3] = a[i] * 255;
  }
  noiseTex = new THREE.DataTexture(data, S, S, THREE.RGBAFormat);
  noiseTex.wrapS = noiseTex.wrapT = THREE.RepeatWrapping;
  noiseTex.generateMipmaps = true;
  noiseTex.anisotropy = 4;
  noiseTex.minFilter = THREE.LinearMipmapLinearFilter;
  noiseTex.magFilter = THREE.LinearFilter;
  noiseTex.needsUpdate = true;
  return noiseTex;
}

/** Soft spots, cells, fine grain and wide cells in r, g, b and a. */
export const noise = (at) => texture(noiseTexture(), at);

/** The weights of three flat pictures on a surface that looks along `n`. */
export const planes = Fn(([n, sharp]) => {
  const w = n.abs().pow(sharp).toConst();
  return w.div(w.x.add(w.y).add(w.z));
});

/** The noise laid on a surface from three sides. */
export const tri = Fn(([p, n]) => {
  const w = planes(n, 4).toConst();
  return noise(p.zy).mul(w.x).add(noise(p.xz).mul(w.y)).add(noise(p.xy).mul(w.z));
});

/** Normal `n` at the view position `p`, tilted by the height `h` as it changes across the screen. */
export const bumpN = Fn(([n, p, h, k]) => {
  const sx = p.dFdx().toConst(),
    r1 = cross(p.dFdy(), n).toConst(),
    r2 = cross(n, sx),
    det = dot(sx, r1).toConst(),
    g = det.sign().mul(h.dFdx().mul(r1).add(h.dFdy().mul(r2)));
  return det
    .abs()
    .lessThan(1e-14)
    .select(n, det.abs().mul(n).sub(g.mul(k)).add(n.mul(1e-12)).normalize());
});

/** A random number per point of the plane. */
export const hash2 = Fn(([p]) => fract(sin(dot(p, vec2(127.1, 311.7))).mul(43758.5453)));

/** Smooth noise that needs no texture. */
export const value2 = Fn(([p]) => {
  const i = p.floor().toConst(),
    q = p.fract().toConst(),
    f = q
      .mul(q)
      .mul(vec2(3).sub(q.mul(2)))
      .toConst(),
    at = (x, y) => hash2(i.add(vec2(x, y)));
  return mix(mix(at(0, 0), at(1, 0), f.x), mix(at(0, 1), at(1, 1), f.x), f.y);
});
