import { Vector3 } from "three";

let seed = 77;
/** Repeatable random numbers, so the yard is the same yard every time. */
export const rnd = (a = 0, b = 1) => {
  seed = (seed * 16807) % 2147483647;
  return a + (seed / 2147483647) * (b - a);
};
export const reseed = (n) => {
  seed = n;
};
export const v = (x, y, z) => new Vector3(x, y, z);
