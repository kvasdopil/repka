// A warm-up for somebody with very big shoulders. The upper arm never gets far above the line of the shoulders, so
// nobody here reaches for the sky: the trunk does the stretching, and only the forearm goes over the head.
import * as THREE from "three";
import { ease, poseLerp } from "../engine/rig.js";
import { lats, stand } from "./poses.js";

const V3 = THREE.Vector3;

/** Up between a and b, down between c and d: how much of a movement there is at the moment u. */
const swell = (u, a, b, c, d) => ease((u - a) / (b - a)) * (1 - ease((u - c) / (d - c)));

/** An arm by the directions of its two halves, each [out, up, ahead] as the chest sees it: it leans and turns with the trunk. */
function arm(r, p, s, upper, fore) {
  const { l1, l2 } = r.limb["arm" + s],
    x = s === "L" ? 1 : -1,
    chain = ["spine", "chest"],
    at = r.follow(p, chain),
    axis = (...v) => r.follow(p, chain, new V3(...v).add(r.rest.chest)).sub(at),
    [X, Y, Z] = [axis(x, 0, 0), axis(0, 1, 0), axis(0, 0, 1)],
    along = ([a, b, c], l) =>
      new V3().addScaledVector(X, a).addScaledVector(Y, b).addScaledVector(Z, c).setLength(l),
    elbow = along(upper, l1),
    hand = along(fore, l2).add(elbow),
    pole = elbow.clone().addScaledVector(hand, -elbow.dot(hand) / hand.lengthSq());
  return r.over(p, {
    ["h" + s]: hand.add(r.shoulder(p, s)).toArray(),
    ["e" + s]: pole.normalize().toArray(),
  });
}

/** Feet apart: only the left one steps, and the hips go to the middle. */
const STEP = 0.16;
const wide = (r) => ({
  fL: [r.rest.footL.x + STEP, r.rest.footL.y, 0.04],
  tL: [0, 0.3, 0],
  kB: [0.45, 0, 1],
});

/** Over to the side `x` (1 is the left) by k. The arm on the other side goes over the head, the near one slides down the leg. */
function aside(r, x, k) {
  const [near, far] = x > 0 ? "LR" : "RL",
    p = r.over(stand(r), {
      ...wide(r),
      hip: [STEP / 2 - x * 0.08 * k, r.rest.hips.y - 0.05, 0],
      hipR: [0, 0, -x * 0.1 * k],
      spine: [0, 0, -x * 0.26 * k],
      chest: [-0.04, -x * 0.06 * k, -x * 0.28 * k],
      neck: [0, 0, -x * 0.1 * k],
      head: [0, x * 0.1 * k, -x * 0.12 * k],
      shrug: 0.25,
      palms: 1,
      fist: 0.25,
    }),
    q = arm(r, p, far, [1, -0.75 + 0.6 * k, 0.12], [0.35 - 0.95 * k, -0.6 + 1.4 * k, 0.2]),
    a = r.shoulder(q, near),
    { l1, l2 } = r.limb["arm" + near];
  return r.over(q, {
    ["h" + near]: [a.x + x * 0.12, a.y - (l1 + l2) * 0.86, 0.08],
    ["e" + near]: [x, 0.1, -0.4],
  });
}

/** Down, three springs at the bottom, up; the same on the other side. */
const SPRINGS = 3;
const bends = (r, u) => {
  const x = u < 0.5 ? 1 : -1,
    v = (u * 2) % 1,
    spring = swell(v, 0.25, 0.35, 0.7, 0.8) * Math.sin(((v - 0.25) / 0.55) * Math.PI * 2 * SPRINGS);
  return aside(r, x, swell(v, 0, 0.3, 0.75, 1) * (0.82 + 0.18 * spring));
};

/** The good one, with a yawn: elbows out, fists by the ears, the chest to the sky, up on the toes and a slow turn both ways. */
const yawn = (r, u) => {
  const k = swell(u, 0, 0.35, 0.72, 1),
    top = swell(u, 0.25, 0.5, 0.68, 0.85),
    turn = Math.sin(u * Math.PI * 2) * k,
    p = r.over(stand(r), {
      hip: [0, r.rest.hips.y - 0.02 + 0.05 * top, 0.03 * k],
      hipR: [-0.05 * k, 0, 0],
      spine: [-0.1 * k, turn * 0.1, turn * 0.06],
      chest: [-0.2 * k, turn * 0.16, turn * 0.08],
      neck: [-0.08 * k, 0, 0],
      head: [-0.3 * k, turn * -0.1, turn * 0.12],
      fB: [r.rest.footL.x, r.rest.footL.y + 0.06 * top, 0],
      tB: [0.35 * top, 0.18, 0],
      jaw: top,
      shrug: 0.3 + 0.5 * k,
      fist: k,
    }),
    lift = [1, -0.7 + 0.64 * k, -0.05 * k],
    fold = [0.3 - 0.95 * k, -0.7 + 1.55 * k, 0.12];
  return poseLerp(lats(r), arm(r, arm(r, p, "L", lift, fold), "R", lift, fold), ease(k * 3));
};

/** Elbows at the height of the chest, fists before it, and round to one side and the other. The face stays where it was. */
const TURNS = 2;
const twists = (r, u) => {
  const k = swell(u, 0, 0.12, 0.88, 1),
    s = Math.sin(u * Math.PI * 2 * TURNS),
    turn = Math.sign(s) * Math.abs(s) ** 0.6 * k,
    p = r.over(stand(r), {
      ...wide(r),
      hip: [STEP / 2, r.rest.hips.y - 0.07, 0],
      hipR: [0, turn * 0.14, 0],
      spine: [0.02, turn * 0.3, 0],
      chest: [-0.04, turn * 0.36, 0],
      neck: [0, turn * -0.25, 0],
      head: [0, turn * -0.35, 0],
      shrug: 0.4,
      fist: k,
    }),
    out = [1, -0.7 + 0.68 * k, 0.3 * k],
    fold = [0.3 - 1.05 * k, -0.7 + 0.72 * k, 0.1 + 0.55 * k];
  return arm(r, arm(r, p, "L", out, fold), "R", out, fold);
};

// `calm`: the chest does not dance meanwhile, and a talk ends it
const calm = (sec, pose) =>
  Object.assign(
    [
      [sec, 12, pose],
      [0.8, 4, lats],
    ],
    { calm: true },
  );
export const BENDS = calm(8, bends),
  YAWN = calm(6, yawn),
  TWISTS = calm(6, twists);
