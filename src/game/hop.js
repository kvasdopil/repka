// A jump by the clock, for whoever dances: the beat says when the feet leave the ground and when they are back, and every
// moment is worked out from that alone. What makes it a jump and not a lift: the hips have their speed before the feet go,
// the heel leaves the ground before the toes do, and the knees take what comes down.
// Heights are in the jumper's own sizes, times in whatever the caller counts in, seconds or beats.
import { BOOT } from "./gait.js";
import { ease, OFF } from "../engine/rig.js";

const SIDES = ["L", "R"],
  PI = Math.PI,
  mix = (a, b, k) => a + (b - a) * k;

/** How fast the hips are when the feet go and when they are back, after a flight of `air` that gets `high`. */
export const speed = (high, air) => (4 * high) / air;

/** How high he is at share `q` of the flight. */
export const flight = (q, high) => 4 * high * q * (1 - q);

/** How far the hips get above a stand before the toes have to leave the ground. */
export const tiptoe = (r) => {
  if (r.quad) return 0.12;
  const y = r.rest.footL.y;
  return 0.7 * (Math.hypot(y, (r.meta.boot ?? BOOT)[1]) - y);
};

/** The hips at share `s` of a push from `low` to `top`; `v` is how fast they are at its end, by the length of the push. */
export const push = (s, low, top, v) =>
  low + (top - low) * s * s * (3 - 2 * s) + v * s * s * (s - 1);

/** The hips `t` after a landing: they come from `top` as fast as `v`, sink about `deep` and rise again. */
export const give = (t, top, v, deep) => {
  const k = v / (Math.E * deep);
  return (top + (top * k - v) * t) * Math.exp(-k * t);
};

/** The same for whoever is off again after `long`. */
export const bounce = (t, long, top, v, deep) =>
  top - deep * (1 - Math.exp((-v * t) / deep)) * (1 - Math.exp((-v * (long - t)) / deep));

/** Where the feet of pose `p` stand and how far they are turned out: [across, ahead, turn]. */
export const soles = (p) =>
  SIDES.map((s) => [p[OFF["f" + s]], p[OFF["f" + s] + 2], p[OFF["t" + s] + 1]]);

/** The ankle over a sole at `x`, `z`: flat for as long as the leg is long enough, and then he goes up on the ball of the foot. */
function ankle(r, p, s, [x, z]) {
  const { l1, l2 } = r.limb["leg" + s],
    hip = r.follow(p, ["thigh" + s]),
    h = r.rest["foot" + s].y,
    ball = (r.meta.boot ?? BOOT)[1],
    long = (l1 + l2) * 0.985,
    at = (a) => [
      x,
      h * Math.cos(a) + ball * Math.sin(a),
      z + ball * (1 - Math.cos(a)) + h * Math.sin(a),
    ],
    far = (a) => {
      const [u, v, w] = at(a);
      return Math.hypot(u - hip.x, v - hip.y, w - hip.z) > long;
    };
  if (!far(0)) return [...at(0), 0];
  let low = 0,
    high = 1.05;
  for (let i = 0; i < 9; i++) {
    const a = (low + high) / 2;
    if (far(a)) low = a;
    else high = a;
  }
  return [...at(high), high];
}

/** Both feet of `p` on the ground at `spots`, wherever its hips are. */
export function grounded(r, p, spots) {
  for (const [i, s] of SIDES.entries()) {
    const [x, y, z, tilt] = ankle(r, p, s, spots[i]);
    p.set([x, y, z], OFF["f" + s]);
    p.set([tilt, spots[i][2], 0], OFF["t" + s]);
  }
  return p;
}

/**
 * The feet of `p` at share `q` of the flight between two places. They come up by `lift` under him, `back` behind him and
 * `wide` to the sides. `lead` is the foot that goes first and has its knee up, 0 for the left one, when he jumps to that side.
 */
export function aloft(r, p, q, from, to, { lift = 0.16, back = 0, wide = 0, lead } = {}) {
  const up = Math.sin(PI * q);
  for (const [i, s] of SIDES.entries()) {
    const a = ankle(r, p, s, from[i]),
      b = ankle(r, p, s, to[i]),
      first = lead === i,
      k = lead === undefined ? ease(q) : ease(q * 1.35 - (first ? 0 : 0.35)),
      [x, y, z, tilt] = a.map((v, c) => mix(v, b[c], k));
    p.set(
      [
        x + (i ? -1 : 1) * wide * up,
        y + (lift + (first ? 0.1 : 0)) * up,
        z + (first ? 0.12 : -back) * up,
      ],
      OFF["f" + s],
    );
    p.set([tilt + (first ? -0.25 : 0.2) * up, mix(from[i][2], to[i][2], k), 0], OFF["t" + s]);
  }
  return p;
}

/** How far a beast is tipped as its hind legs push off, and as it comes down on the front ones, in radians. */
export const REAR = -0.32,
  DIVE = 0.2;

/** All paws of a beast at rest: the front ones and the hind ones, [across, ahead, turn]. */
export const paws = (r) => ({
  h: [1, -1].map((x) => [x * r.rest.handL.x, r.rest.handL.z, 0]),
  f: [1, -1].map((x) => [x * r.rest.footL.x, r.rest.footL.z, 0]),
});

/**
 * One pair of paws of pose `p`, `pair` is "h" for the front ones: on the ground at `from`, or at share `w` of the way to
 * `to`. The hind ones stretch out behind as they leave, the front ones reach ahead as they come down.
 */
export function pawed(r, p, pair, from, to = from, w = 0) {
  const up = Math.sin(PI * w),
    front = pair === "h",
    y = r.rest[front ? "handL" : "footL"].y,
    far = front ? 0.16 * Math.sin(PI * w ** 1.6) : -0.2 * Math.sin(PI * w ** 0.6),
    k = ease(w);
  for (const [i, s] of SIDES.entries()) {
    p.set(
      [
        mix(from[i][0], to[i][0], k),
        y + (front ? 0.24 : 0.17) * up,
        mix(from[i][1], to[i][1], k) + far,
      ],
      OFF[pair + s],
    );
    p[OFF[(front ? "g" : "t") + s]] = (front ? 0.7 : 0.5) * up;
  }
  return p;
}
