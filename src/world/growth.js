// What grows round the arches and in the grass: roots that hold them in the ground, fly agarics and small flowers.
import * as THREE from "three";
import * as T from "three/tsl";
import { MAT } from "../kit/mats.js";
import { reseed, rnd } from "../kit/random.js";
import { LitMaterial } from "../materials/lit.js";
import { FEET, foot, groundH, path, soil } from "./terrain.js";

const LONG = 16, // rings of a root
  ROUND = 7; // and corners of a ring

/** Collects corners and triangles of many small things into one mesh. */
class Heap {
  constructor() {
    this.at = [];
    this.colour = [];
    this.limb = [];
    this.limbNormal = [];
    this.index = [];
  }
  /** Rings of `n` corners each, joined one to the next; `ring(i, a)` says where a corner is. */
  loft(rings, n, ring, colour) {
    const first = this.at.length / 3;
    for (let i = 0; i < rings; i++)
      for (let k = 0; k < n; k++) {
        this.at.push(...ring(i, (k / n) * Math.PI * 2));
        this.colour.push(...(colour?.(i, k) ?? [1, 1, 1]));
      }
    for (let i = 1; i < rings; i++)
      for (let k = 0; k < n; k++) {
        const a = first + (i - 1) * n + k,
          b = first + (i - 1) * n + ((k + 1) % n);
        this.index.push(a, b, a + n, b, b + n, a + n);
      }
  }
  /** Where the corners of the next loft would be on a straight post, `y` for each ring and `r` its radius. */
  straight(rings, n, post) {
    for (let i = 0; i < rings; i++)
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2,
          [y, r, aside] = post(i);
        this.limb.push(Math.cos(a) * r + aside, y, Math.sin(a) * r + aside);
        this.limbNormal.push(Math.cos(a), 0, Math.sin(a));
      }
  }
  mesh(material) {
    const g = new THREE.BufferGeometry();
    for (const name of ["limb", "limbNormal"])
      if (this[name].length) g.setAttribute(name, new THREE.Float32BufferAttribute(this[name], 3));
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.at, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.colour, 3));
    g.setIndex(this.index);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, material);
    m.castShadow = m.receiveShadow = true;
    return m;
  }
}

/** One root from the leg at `x`, `z`: over the ground for a while, down into it at the end, thinner all the way. */
function root(heap, x, z, from, way, long, thick) {
  let a = way,
    px = x + Math.sin(way) * from * 0.3,
    pz = z + Math.cos(way) * from * 0.3;
  const bend = rnd(-0.09, 0.09),
    spine = [];
  for (let i = 0; i < LONG; i++) {
    const t = i / (LONG - 1),
      // the first ring is closed: a root that leaves the trunk early must not show a hole
      r = i ? thick * ((1 - t) ** 0.75 * 0.94 + 0.06) : 0.01,
      hump = Math.sin(t * 9 + way * 5) * 0.16 * (1 - t);
    spine.push([
      px,
      groundH(px, pz) + r * (0.3 + hump) + (1 - t) ** 5 * from * 0.55 - t ** 4 * 0.1,
      pz,
      r,
      a,
    ]);
    a += bend + rnd(-0.2, 0.2);
    px += (Math.sin(a) * long) / LONG;
    pz += (Math.cos(a) * long) / LONG;
  }
  const aside = rnd(0, 9);
  heap.straight(LONG, ROUND, (i) => [(i * long) / LONG, spine[i][3], aside]);
  heap.loft(LONG, ROUND, (i, k) => {
    const [sx, sy, sz, r, to] = spine[i],
      own = r * (1 + 0.16 * Math.sin(k * 3 + i * 0.7));
    return [
      sx + Math.cos(to) * Math.cos(k) * own,
      sy + Math.sin(k) * own * 0.85,
      sz - Math.sin(to) * Math.cos(k) * own,
    ];
  });
  return spine;
}

const RED = [0.42, 0.018, 0.012],
  CREAM = [0.42, 0.37, 0.28],
  GILLS = [0.3, 0.25, 0.18];

/** A fly agaric as high as `s`: a stalk with a skirt, a cap and its white warts. */
function agaric(heap, x, z, s) {
  const y = groundH(x, z) - 0.02,
    lean = [rnd(-0.18, 0.18), rnd(-0.18, 0.18)],
    wide = s * rnd(0.36, 0.52),
    flat = rnd(0.45, 0.8),
    // how high and how far out each ring is, and its colour
    rings = [
      [0, 0.12, CREAM],
      [0.12, 0.095, CREAM],
      [0.5, 0.062, CREAM],
      [0.56, 0.13, CREAM],
      [0.6, 0.058, CREAM],
      [0.78, 0.055, GILLS],
      [0.76, 0.9 * (wide / s), GILLS],
      [0.77, wide / s, RED],
      [0.77 + 0.16 * flat, 0.86 * (wide / s), RED],
      [0.77 + 0.29 * flat, 0.52 * (wide / s), RED],
      [0.77 + 0.34 * flat, 0.02, RED],
    ];
  const at = (h, out, a) => [
    x + (lean[0] * h * h + Math.cos(a) * out) * s,
    y + h * s,
    z + (lean[1] * h * h + Math.sin(a) * out) * s,
  ];
  heap.loft(
    rings.length,
    9,
    (i, a) => at(rings[i][0], rings[i][1], -a),
    (i) => rings[i][2],
  );
  for (let i = 0; i < 9; i++) {
    const a = rnd(0, 6.28),
      t = rnd(0, 0.85),
      out = (wide / s) * Math.sqrt(t),
      h = 0.77 + 0.34 * flat * (1 - t) ** 0.72,
      r = s * rnd(0.03, 0.055),
      c = at(h, out, a);
    heap.loft(
      3,
      5,
      (k, b) => {
        const o = [1, 0.75, 0.05][k] * r;
        return [c[0] + Math.cos(-b) * o, c[1] + [-0.4, 0.35, 0.6][k] * r, c[2] + Math.sin(-b) * o];
      },
      () => CREAM,
    );
  }
}

/** A flower on a stalk: a daisy, a buttercup or a cornflower. */
function flower(heap, x, z, kind) {
  const y = groundH(x, z),
    s = rnd(0.2, 0.38),
    lean = [rnd(-0.07, 0.07), rnd(-0.07, 0.07)],
    [petal, heart, wide] = [
      [[0.46, 0.45, 0.4], [0.7, 0.36, 0.02], 0.046],
      [[0.6, 0.36, 0.015], [0.5, 0.26, 0.01], 0.03],
      [[0.09, 0.14, 0.62], [0.05, 0.04, 0.3], 0.036],
    ][kind],
    green = [0.05, 0.13, 0.016],
    rings = [
      [0, 0.006, green],
      [0.96, 0.005, green],
      [0.97, wide, petal],
      [1, wide * 0.92, petal],
      [1.005, wide * 0.4, petal],
      [1.03, wide * 0.34, heart],
      [1.05, 0.002, heart],
    ];
  heap.loft(
    rings.length,
    10,
    (i, a) => {
      const [h, r] = rings[i],
        o = i === 2 || i === 3 ? r * (Math.round((a / Math.PI) * 5) % 2 ? 1 : 0.6) : r;
      return [
        x + lean[0] * h * h + Math.cos(-a) * o,
        y + h * s,
        z + lean[1] * h * h + Math.sin(-a) * o,
      ];
    },
    (i) => rings[i][2],
  );
}

export function growth(scene) {
  reseed(77);
  const wood = new Heap(),
    soft = new Heap();
  FEET.forEach(([x, z, r]) => {
    const n = r > 1 ? 9 : 7,
      turn = rnd(0, 6.28);
    for (let i = 0; i < n; i++) {
      const way = turn + ((i + rnd(-0.28, 0.28)) / n) * 6.28,
        long = r * rnd(1.7, 3.6),
        spine = root(wood, x, z, r, way, long, r * rnd(0.2, 0.34));
      // some of them fork
      if (rnd() < 0.6) {
        const [px, , pz, thick, to] = spine[5 + Math.floor(rnd(0, 4))];
        root(
          wood,
          px,
          pz,
          0,
          to + (rnd() < 0.5 ? -1 : 1) * rnd(0.5, 0.9),
          long * 0.45,
          thick * 0.75,
        );
      }
    }
    for (let i = r > 1 ? 17 : 12; i > 0; i--) {
      const a = rnd(0, 6.28),
        d = r * rnd(1.15, 2.7),
        px = x + Math.sin(a) * d,
        pz = z + Math.cos(a) * d;
      if (path(px, pz) < 0.2) agaric(soft, px, pz, rnd() < 0.3 ? rnd(0.3, 0.46) : rnd(0.12, 0.26));
    }
  });
  // flowers stand in patches, never in the bed or on the way
  for (let i = 0; i < 46; i++) {
    const x = rnd(-19, 20),
      z = rnd(-13, 8.4),
      kind = Math.floor(rnd(0, 3));
    for (let k = 0; k < 9; k++) {
      const px = x + rnd(-1.1, 1.1),
        pz = z + rnd(-1.1, 1.1);
      if (soil(px, pz) + path(px, pz) < 0.08 && foot(px, pz) < 0.4) flower(soft, px, pz, kind);
    }
  }
  scene.add(
    wood.mesh(MAT.bark),
    soft.mesh(
      new LitMaterial({
        roughness: 0.5,
        side: THREE.DoubleSide,
        paint: () => T.diffuseColor.rgb.assign(T.attribute("color", "vec3")),
      }),
    ),
  );
}
