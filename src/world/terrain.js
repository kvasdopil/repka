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
export const path = (x, z) =>
  Math.max(
    1 -
      sstep(
        0.5,
        1.5,
        Math.abs(z + 2.9 + Math.sin(x * 0.4) * 0.7 + (fbm2(x, z, 2) - 0.4)) +
          sstep(13, 18, Math.abs(x)) * 2,
      ),
    0,
  ) * 0.75;
export function groundH(x, z) {
  const s = soil(x, z);
  return (
    (fbm2(x * 0.16, z * 0.16, 3) - 0.45) * 0.55 * sstep(2, 9, Math.hypot(x - 1, z - 1)) +
    s * (0.1 + 0.05 * Math.sin(z * 4.2 + fbm2(x, z, 2) * 2) + 0.05 * (n2(x * 3, z * 3) - 0.5)) +
    sstep(-12, -26, z) * 3.2 +
    sstep(20, 34, Math.abs(x)) * 3
  );
}
