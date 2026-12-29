// Where things stand, what is soil, how high the ground is.
import { v } from "../kit/random.js";

export const SPOT = {
  turnip: v(-3.6, 0, 1.0),
  izba: v(-11.5, 0, -7.5),
  barn: v(11.5, 0, -9),
  bench: v(8.6, 0, -4.6),
  kennel: v(16.2, 0, -3.6),
  bar: v(2.2, 0, -9.0),
  stump: v(-14.2, 0, 1.6),
  well: v(-4.6, 0, -8.8),
  sword: v(17.6, 0, 2.2),
  press: v(-7.2, 0, -2.9),
  fire: v(6.0, 0, 3.6),
  tape: v(-14.15, 0, -5.05), // round the corner of the hut, inside what nobody walks through
};

export const hash = (x, z) => {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const n2 = (x, z) => {
  const i = Math.floor(x),
    j = Math.floor(z);
  let u = x - i,
    w = z - j;
  u = u * u * (3 - 2 * u);
  w = w * w * (3 - 2 * w);
  return (
    (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - w) +
    (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * w
  );
};
export const fbm2 = (x, z, o = 4) => {
  let s = 0,
    a = 0.5;
  for (let i = 0; i < o; i++) {
    s += a * n2(x, z);
    x = x * 2.03 + 5.3;
    z = z * 2.01 + 1.7;
    a *= 0.5;
  }
  return s;
};
export const sstep = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** 1 inside the ploughed bed, 0 on grass. */
export const soil = (x, z) =>
  1 -
  sstep(
    0.78,
    1.08,
    Math.hypot((x - 1.5) / 10.2, (z - 1.7) / 3.5) + (fbm2(x * 0.5, z * 0.5, 3) - 0.45) * 0.5,
  );
/** Where the legs of the two arches go into the ground: x, z and how thick they are there. */
export const FEET = [
  [-1.5, -9, 0.75],
  [6, -9, 0.75],
  [-9.8, -18, 1.9],
  [18.4, -16.6, 1.9],
];
/** Water on the trodden earth: x, z and how far it reaches. */
export const PUDDLES = [
  [1.2, -4.6, 0.75],
  [3.3, -11.6, 1.0],
  [12.4, -2.9, 0.8],
];
/** What feet have trodden besides the way along the bed: points and half the width. The first one goes under the small arch, on through the big one and over the hill. */
const TRACKS = [
  [0.75, [2.2, -2.9], [2.3, -9], [3.9, -13.5], [5.6, -18.5], [2.6, -25], [-3, -34]],
  [0.55, [-12.3, -5.2], [-10.8, -2.9]],
  [0.7, [10.4, -6.6], [9.2, -2.9]],
  [0.35, [-4.5, -7.6], [-3.2, -2.9]],
];
const fromTrack = (x, z) => {
  let best = 9;
  for (const [wide, ...at] of TRACKS)
    for (let i = 1; i < at.length; i++) {
      const [ax, az] = at[i - 1],
        dx = at[i][0] - ax,
        dz = at[i][1] - az,
        k = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
      best = Math.min(best, Math.hypot(x - ax - dx * k, z - az - dz * k) - wide);
    }
  return best;
};
/** 0.75 where nothing grows any more, 0 where nobody walks. */
export const path = (x, z) => {
  if (z > 0) return 0;
  const torn = fbm2(x, z, 2) - 0.4,
    along =
      Math.abs(z + 2.9 + Math.sin(x * 0.4) * 0.7 + torn) - 0.5 + sstep(13, 18, Math.abs(x)) * 2;
  return (1 - sstep(0, 1, Math.min(along, fromTrack(x, z) + torn * 1.4))) * 0.75;
};
/** From -1 in a furrow of the bed to 1 on its crest. */
export const furrow = (x, z) => Math.sin(z * 4.2 + fbm2(x, z, 2) * 2);
/** 1 at the leg of an arch, 0 a few steps away. */
export const foot = (x, z) => {
  let k = 0;
  for (const [fx, fz, r] of FEET)
    k = Math.max(k, Math.exp(-(((x - fx) ** 2 + (z - fz) ** 2) / (r * r * 3.4))));
  return k;
};
export function groundH(x, z) {
  const s = soil(x, z);
  return (
    (fbm2(x * 0.16, z * 0.16, 3) - 0.45) * 0.55 * sstep(2, 9, Math.hypot(x - 1, z - 1)) +
    s * (0.1 + 0.05 * furrow(x, z) + 0.05 * (n2(x * 3, z * 3) - 0.5)) +
    s * (1 - s) * 0.22 + // sods thrown up along the edge
    foot(x, z) * 0.24 -
    path(x, z) * 0.05 +
    sstep(-12, -26, z) * 3.2 +
    sstep(20, 34, Math.abs(x)) * 3
  );
}
