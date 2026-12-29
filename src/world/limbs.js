// Which way the wood runs. Bark is laid from three sides with its grain up, right for a post and wrong for an arch:
// on the top of a bend the furrows would stand across the bough. So every corner of a crooked trunk also learns
// where it would be if its limb were straight and upright, and the bark is laid there (materials/surface.js).
import * as THREE from "three";

const V3 = THREE.Vector3,
  p3 = (a) => new V3(...a);

/** A smooth line through `points`, `n` steps between two of them; the same as in tools/sculpt/scenery.py. */
function spline(points, n) {
  const P = points.map(p3),
    last = P.length - 1,
    before = P[0].clone().multiplyScalar(2).sub(P[1]),
    after = P[last]
      .clone()
      .multiplyScalar(2)
      .sub(P[last - 1]),
    all = [before, ...P, after],
    out = [];
  for (let i = 1; i <= last; i++)
    for (let k = 0; k < n; k++) {
      const t = k / n,
        at = (axis) => {
          const [a, b, c, d] = all.slice(i - 1, i + 3).map((p) => p[axis]);
          return (
            0.5 *
            (2 * b +
              (c - a) * t +
              (2 * a - 5 * b + 4 * c - d) * t * t +
              (3 * b - a - 3 * c + d) * t ** 3)
          );
        };
      out.push(new V3(at("x"), at("y"), at("z")));
    }
  return [...out, P[last]];
}

/** A limb along `line`, `r` thick at its start and `r2` at its end; its grain winds by `twist` radians a metre. */
function limb(line, r, r2 = r, twist = 0) {
  const n = line.length - 1,
    along = [0];
  for (let i = 1; i <= n; i++) along.push(along[i - 1] + line[i].distanceTo(line[i - 1]));
  const way = line.map((_, i) =>
      line[Math.min(n, i + 1)]
        .clone()
        .sub(line[Math.max(0, i - 1)])
        .normalize(),
    ),
    side = [];
  // each step turns the side as little as it can, so nothing winds unless it is told to
  let s = Math.abs(way[0].z) < 0.8 ? new V3(0, 0, 1) : new V3(1, 0, 0);
  way.forEach((w, i) => {
    s = s.clone().addScaledVector(w, -s.dot(w)).normalize();
    side.push(s.clone().applyAxisAngle(w, twist * along[i]));
  });
  return { line, along, way, side, r, r2 };
}

const fork = (x, d) => {
  const p = new V3(x, Math.abs(x) < 3 ? 4.4 : 2, 0),
    to = p3(d);
  return limb(
    [
      p,
      p.clone().addScaledVector(to, 0.55),
      p
        .clone()
        .add(to)
        .add(new V3(0.1, 0.25, 0.1)),
    ],
    0.24,
    0.04,
  );
};
const bough = (...line) => limb(line.map(p3), 0.42, 0.07);

/** The skeletons the two arches were sculpted on, trunk first, in the space of their models. */
export const LIMBS = {
  perekladina: () => [
    limb(
      spline(
        [
          [-3.6, -0.6, 0.3],
          [-3.1, 2.2, 0.1],
          [-2.4, 4.6, 0],
          [-1.2, 5.35, 0],
          [0, 5.45, 0],
          [1.3, 5.35, 0],
          [2.5, 4.7, 0],
          [3.2, 2.2, -0.1],
          [3.8, -0.6, -0.3],
        ],
        5,
      ),
      0.42,
      0.4,
    ),
    fork(-2.6, [-1.2, 1.5, 0.2]),
    fork(2.7, [1.1, 1.7, -0.3]),
    fork(-3.1, [-1.4, -0.2, 0.9]),
    fork(3.2, [1.3, 0.1, 0.8]),
    fork(-1.6, [-0.3, 1.4, -0.5]),
  ],
  // four strands wound round each other make the trunk; its boughs came from a seeded random walk
  roots: () => [
    limb(
      spline(
        [
          [-15, -1.5, 1],
          [-12, 3.4, 0.4],
          [-6, 7.6, 0],
          [1, 9, -0.6],
          [8, 7.4, -0.2],
          [12.5, 3.2, 0.6],
          [14.5, -1.5, 1],
        ],
        7,
      ),
      1.6,
      1.35,
      0.19,
    ),
    bough(
      [-12.59, 2.74, 0.48],
      [-12.38, 2.44, 1.35],
      [-12.77, 1.71, 1.82],
      [-13.29, 1.14, 2.38],
      [-13.49, 0.3, 2.78],
      [-14.05, -0.01, 3.48],
      [-14.19, -0.38, 4.34],
      [-14.04, -0.98, 5.06],
    ),
    bough(
      [-8.8, 6.03, 0.17],
      [-9.19, 6.8, -0.22],
      [-9.47, 7.61, -0.64],
      [-9.91, 8.03, -1.37],
      [-10.45, 8.33, -2.09],
      [-11.35, 8.62, -2.13],
      [-12.22, 8.65, -1.74],
    ),
    bough(
      [-3.07, 8.55, -0.3],
      [-2.88, 7.63, -0.43],
      [-2.84, 6.73, -0.73],
      [-2.58, 6.01, -1.29],
      [-1.7, 5.72, -1.47],
      [-0.84, 5.72, -1.05],
      [-0.07, 5.66, -0.51],
      [0.4, 4.87, -0.26],
    ),
    bough(
      [4.13, 8.66, -0.52],
      [3.6, 8.51, 0.26],
      [3.13, 8.33, 1.06],
      [3.17, 8.16, 1.99],
      [2.86, 7.69, 2.75],
      [2.83, 7.4, 3.66],
      [3.56, 7.19, 4.23],
    ),
    bough(
      [8.8, 6.94, -0.1],
      [8.72, 6.18, 0.46],
      [8.5, 5.43, 1.01],
      [8.56, 4.66, 1.55],
      [8.64, 3.78, 1.91],
      [8.1, 3.05, 2.17],
      [7.46, 2.36, 2.33],
      [6.7, 1.82, 2.51],
    ),
    bough(
      [12.01, 3.85, 0.5],
      [12.56, 4.15, 1.22],
      [12.45, 4.7, 1.99],
      [13.05, 5.26, 2.47],
      [13.8, 5.83, 2.59],
      [13.97, 6.77, 2.66],
      [14.82, 7.19, 2.57],
    ),
    bough(
      [-6.0, 7.6, 0.0],
      [-6.5, 7.33, -0.76],
      [-7.09, 6.72, -1.19],
      [-7.43, 6.08, -1.8],
      [-7.61, 5.55, -2.57],
      [-7.56, 4.87, -3.23],
    ),
    bough(
      [1.0, 9.0, -0.6],
      [0.46, 9.58, -0.07],
      [0.16, 10.08, 0.68],
      [-0.03, 10.15, 1.61],
      [0.3, 9.81, 2.43],
      [0.47, 9.02, 2.93],
    ),
  ],
};

const c = new V3(),
  rel = new V3(),
  t = new V3(),
  s = new V3(),
  b = new V3();

/** Puts `at` against `one` limb: how far outside of its bark it is, and where on it (`k` steps along the line). */
function measure({ line, way, along, r, r2 }, at) {
  const last = line.length - 1;
  let far = Infinity,
    where = 0;
  let d0 = rel.subVectors(at, line[0]).dot(way[0]);
  for (let i = 0; i < last; i++) {
    const d1 = rel.subVectors(at, line[i + 1]).dot(way[i + 1]);
    // between the two cuts across the limb at this step; past its ends the nearest one counts
    if ((d0 >= 0 || i === 0) && (d1 <= 0 || i === last - 1)) {
      const f = THREE.MathUtils.clamp(d0 / (d0 - d1 || 1), 0, 1),
        l = THREE.MathUtils.lerp(along[i], along[i + 1], f) / along[last],
        d = c.lerpVectors(line[i], line[i + 1], f).distanceTo(at) - THREE.MathUtils.lerp(r, r2, l);
      if (d < far) {
        far = d;
        where = i + f;
      }
    }
    d0 = d1;
  }
  return [far, where];
}

/** The place and the normal a corner would have if its limb stood straight. */
function unbend({ line, way, side, along }, k, at, normal, phase) {
  const i = Math.min(line.length - 2, Math.floor(k)),
    f = k - i;
  c.lerpVectors(line[i], line[i + 1], f);
  t.lerpVectors(way[i], way[i + 1], f).normalize();
  s.lerpVectors(side[i], side[i + 1], f);
  s.addScaledVector(t, -s.dot(t)).normalize();
  b.crossVectors(s, t);
  rel.subVectors(at, c);
  return [
    [
      rel.dot(b) + phase,
      THREE.MathUtils.lerp(along[i], along[i + 1], f) + rel.dot(t),
      rel.dot(s) + phase,
    ],
    [normal.dot(b), normal.dot(t), normal.dot(s)],
  ];
}

/**
 * The same mesh with two more attributes, `limb` and `limbNormal`, for the surface shader.
 * A triangle belongs to one limb as a whole: corners on a crotch are doubled, or the bark would smear across it.
 */
export function straighten(g, limbs) {
  const { position, normal } = g.attributes,
    n = position.count,
    index = g.index.array,
    near = new Float32Array(n * limbs.length),
    step = new Float32Array(n * limbs.length),
    at = new V3(),
    up = new V3();
  for (let i = 0; i < n; i++) {
    at.fromBufferAttribute(position, i);
    limbs.forEach((l, k) => {
      [near[i * limbs.length + k], step[i * limbs.length + k]] = measure(l, at);
    });
  }
  const place = [],
    out = [],
    straight = [],
    across = [],
    corners = [],
    seen = new Map();
  for (let i = 0; i < index.length; i += 3) {
    let best = 0,
      least = Infinity;
    for (let k = 0; k < limbs.length; k++) {
      const d =
        near[index[i] * limbs.length + k] +
        near[index[i + 1] * limbs.length + k] +
        near[index[i + 2] * limbs.length + k];
      if (d < least) [least, best] = [d, k];
    }
    for (let j = i; j < i + 3; j++) {
      const key = index[j] * limbs.length + best;
      let to = seen.get(key);
      if (to === undefined) {
        seen.set(key, (to = place.length / 3));
        at.fromBufferAttribute(position, index[j]);
        up.fromBufferAttribute(normal, index[j]);
        const [q, m] = unbend(limbs[best], step[key], at, up, best * 1.7);
        place.push(at.x, at.y, at.z);
        out.push(up.x, up.y, up.z);
        straight.push(...q);
        across.push(...m);
      }
      corners.push(to);
    }
  }
  const made = new THREE.BufferGeometry();
  for (const [name, list] of Object.entries({
    position: place,
    normal: out,
    limb: straight,
    limbNormal: across,
  }))
    made.setAttribute(name, new THREE.Float32BufferAttribute(list, 3));
  made.setIndex(corners);
  made.computeBoundingSphere();
  return made;
}
