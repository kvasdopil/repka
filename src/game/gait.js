// How a heavy body gets about on two legs, from a step on the spot to a charge. A walk stays a walk at any speed: arms
// hang and swing, soles stay close to the ground. Only who was told to run runs.
import { clamp, ease, OFF } from "../engine/rig.js";

const S = Math.sin,
  C = Math.cos,
  TAU = Math.PI * 2;
const mix = (a, b, t) => a + (b - a) * t;
// a boot, from the ankle: the heel behind, the ball of the foot ahead
export const BOOT = [0.08, 0.17];

/**
 * One lap (a left step and a right one) at `u` body lengths a second: `len` how far it carries him, `duty` the share
 * of it a foot stands. `run` is 0 for a walk and 1 for a run.
 */
export function pace(rig, u, run = 0) {
  const { l1, l2 } = rig.limb.legL,
    leg = l1 + l2,
    [heel, ball] = rig.meta.boot ?? BOOT,
    easy = u / (0.62 + 0.42 * (1 - Math.exp(-u / 0.9)) + 0.035 * u),
    // the ground passes under a standing foot: as far as the leg goes, and in a walk the roll of the boot on top of it
    far = leg + (heel + ball) * 0.55,
    len = mix(Math.min(easy, far / 0.54), easy, run), // a walk has one foot down at any time, so its step has a limit
    reach = mix(Math.min(0.62 * len, far), Math.min(0.62 * len, 1.08 * leg), run),
    duty = len > 0.01 ? reach / len : 0.62;
  return { len, laps: len > 0.01 ? u / len : 0.62, reach, duty, run, leg };
}

/** Where the ankle is at `ph` of the lap and how the foot is tilted; phase 0 is the heel coming down. */
function step(ph, { len, reach, duty, run }, h, [heel, ball]) {
  ph -= Math.floor(ph);
  const big = Math.min(1, reach / 0.4), // a small step is a flat one
    front = reach * mix(0.46, 0.31, run),
    strike = -mix(0.2, 0.1, run) * big,
    push = mix(0.62, 0.95, run) * big;
  // a standing boot does not slide: it rolls over its heel, lies flat, and rolls over the ball
  const stand = (k) => {
    const a =
        k < 0.2
          ? strike * (1 - ease(k / 0.2))
          : push * clamp((k - mix(0.52, 0.42, run)) / mix(0.48, 0.58, run)) ** 1.7,
      from = a < 0 ? -heel : ball; // what it rolls over
    return {
      z: front - reach * k + from + h * S(a) - from * C(a),
      y: h * C(a) + from * S(a),
      a,
    };
  };
  if (ph < duty) return { ...stand(ph / duty), down: true };
  const w = (ph - duty) / (1 - duty),
    a = stand(1),
    b = stand(0),
    back = -len * (1 - duty) * mix(0.3, 0.85, run), // still going back as it leaves, going back again as it lands
    w2 = w * w,
    w3 = w2 * w;
  return {
    z:
      a.z * (2 * w3 - 3 * w2 + 1) +
      b.z * (3 * w2 - 2 * w3) +
      back * (w3 - 2 * w2 + w) * 0.8 +
      back * (w3 - w2),
    y:
      mix(a.y, b.y, ease(w)) +
      mix(0.03 * S(Math.PI * w ** 0.82), 0.2 * S(Math.PI * w ** 0.88) ** 1.6, run),
    a:
      a.a * (1 - ease(w * 1.3)) +
      b.a * ease(w * 1.6 - 0.6) +
      run * 0.6 * S(Math.PI * Math.min(1, w * 1.4)),
    down: false,
  };
}

/**
 * What a hand does in the pose somebody stands in: `free` is 0 when it is busy close to the body, the elbow bent;
 * `loose` is 1 when it hangs low enough to swing.
 */
function handAtRest(rig, base, side) {
  const { l1, l2 } = rig.limb["arm" + side],
    h = OFF["h" + side],
    [x, y, z] = rig.rest["arm" + side].toArray().map((v, c) => (v - base[h + c]) / (l1 + l2)),
    free = clamp((Math.hypot(x, y, z) - 0.62) / 0.13);
  return { free, loose: free * clamp((y - 0.45) / 0.2) };
}

/** Where a busy hand goes: along with what it lies on, the hips at the belt and the chest higher up. */
function busyHand(rig, p, base, side) {
  const h = OFF["h" + side],
    low = rig.rest.hips.y,
    high = clamp((base[h + 1] - low) / (rig.rest["arm" + side].y - low)),
    turn = (q, c) => q[OFF.hipR + c] + high * (q[OFF.spine + c] + q[OFF.chest + c]),
    [a, b, c] = [0, 1, 2].map((c) => turn(p, c) - turn(base, c));
  let [x, y, z] = [0, 1, 2].map((c) => base[h + c] - base[OFF.hip + c]);
  [x, y] = [x * C(c) - y * S(c), x * S(c) + y * C(c)];
  [x, z] = [x * C(b) + z * S(b), z * C(b) - x * S(b)];
  [y, z] = [y * C(a) - z * S(a), y * S(a) + z * C(a)];
  return [x, y, z].map((v, i) => p[OFF.hip + i] + v);
}

/** Where a hand goes that hangs from its shoulder and swings: `w` 1 in front, -1 behind. */
function hangingHand(rig, p, side, w) {
  const a = rig.rest["arm" + side],
    { l1, l2 } = rig.limb["arm" + side],
    yaw = p[OFF.hipR + 1] + p[OFF.spine + 1] + p[OFF.chest + 1],
    swing = 0.04 + mix(0.36, 0.4, (1 + w) / 2) * w,
    long = (l1 + l2) * (0.965 - 0.015 * w), // the elbow gives a little in front
    out = 0.3; // his own back keeps the arms from his sides
  return [
    a.x + Math.sign(a.x) * long * S(out),
    a.y - 0.03 - long * C(out) * C(swing),
    a.z - a.x * S(yaw) + long * C(out) * S(swing),
  ];
}

// what a recorded walk decides: how the body rolls and how the arms hang. Feet and height are the business of the step
const BODY = ["hipR", "spine", "chest", "neck", "head"].map((f) => OFF[f]),
  ARMS = ["hL", "hR", "eL", "eR"].map((f) => OFF[f]);

/** `walk` is a recorded lap (src/engine/moves.js), if there is one for this body. */
export function biped(rig, base, ph, u, runs = 0, walk = null) {
  const p = Float32Array.from(base),
    R = rig.rest,
    g = pace(rig, u, runs),
    { run, duty, leg } = g,
    big = Math.min(1, g.reach / 0.4),
    boot = rig.meta.boot ?? BOOT,
    feet = [ph, ph + 0.5].map((k) => step(k, g, R.footL.y, boot)),
    lead = C(TAU * ph), // 1 with the left foot in front, -1 with the right one
    over = C(TAU * (ph - duty / 2)); // 1 with all of him on the left leg, -1 on the right one
  const wide = mix(0.8, 0.6, run),
    hang = R.hips.y - R.thighL.y;

  // hips ride as high as a straight leg lets them; that alone makes them rise and sink
  let top = R.hips.y - 0.004;
  for (const f of feet)
    if (f.down) {
      const side = R.footL.x * wide - R.thighL.x,
        y = f.y + hang + Math.sqrt(Math.max(0.01, (leg * 0.988) ** 2 - f.z ** 2 - side ** 2)),
        d = clamp(0.5 + (top - y) / 0.05); // rounds the corner between the two legs
      top = mix(top, y, d) - 0.0125 * d * (1 - d) * 2;
    }
  // the knee gives as the weight comes down; at a run he sinks into the step and flies out of it
  const sink = Math.exp(-(((((ph * 2) % 1) - 0.2) / 0.13) ** 2)) * 0.022 * big,
    fly = R.hips.y - 0.018 - leg * 0.06 * C(2 * TAU * (ph - duty / 2));
  p[OFF.hip] += over * mix(0.05, 0.03, run);
  p[OFF.hip + 1] = mix(top - sink, Math.min(fly, top + 0.03), run);
  p[OFF.hip + 2] += mix(0.015, 0.05, run);

  // the hip goes forward with its leg and drops on the side that has no ground; the shoulders answer both
  const k = mix(0.35, 1, big),
    charge = 0.09 * clamp(u - 2.5); // the faster, the lower the head
  p.set(
    [mix(0.05, 0.19, run) + charge, -mix(0.13, 0.2, run) * lead * k, 0.06 * over * k],
    OFF.hipR,
  );
  p[OFF.spine] += mix(0.03, 0.1, run);
  p[OFF.spine + 1] = mix(0.12, 0.16, run) * lead * k;
  p[OFF.spine + 2] = -0.055 * over * k;
  p[OFF.chest] += mix(0.01, 0.05, run);
  p[OFF.chest + 1] = mix(0.18, 0.28, run) * lead * k;
  p[OFF.chest + 2] = -0.02 * over * k;
  p[OFF.neck] -= 0.08 * run;
  p[OFF.neck + 1] = -mix(0.09, 0.13, run) * lead * k;
  p[OFF.head] -= mix(0.03, 0.22, run) + charge;
  p[OFF.head + 1] = -mix(0.08, 0.11, run) * lead * k;
  p[OFF.ex] = Math.max(p[OFF.ex], run * (0.38 - 0.2 * C(2 * TAU * ph)));
  p[OFF.ex + 2] = mix(p[OFF.ex + 2], 0.5, run);
  p.fill(mix(0.35, 1, run), OFF.curl, OFF.curl + 2);

  for (const [i, side] of ["L", "R"].entries()) {
    const x = i ? -1 : 1,
      f = feet[i],
      arm = R["arm" + side],
      w = -x * C(TAU * (ph - 0.05)), // the arm goes with the other leg, and a little late: 1 in front, -1 behind
      n = (1 + w) / 2;
    p.set([x * R.footL.x * wide, f.y, f.z + 0.01], OFF["f" + side]);
    p.set([f.a, x * mix(0.18, 0.1, run), 0], OFF["t" + side]);
    p.set([x * mix(0.35, 0.22, run), 0, 1], OFF["k" + side]);
    // walking they hang and swing from the shoulder like two buckets, running the elbows are bent and the fists punch
    const h = OFF["h" + side],
      e = OFF["e" + side],
      { free, loose } = handAtRest(rig, base, side),
      busy = busyHand(rig, p, base, side),
      swung = hangingHand(rig, p, side, w * k),
      punch = [
        x * (Math.abs(arm.x) + mix(0.25, 0.08, n)),
        arm.y - mix(0.48, 0.3, n),
        mix(-0.3, 0.46, n),
      ];
    for (let c = 0; c < 3; c++) p[h + c] = mix(mix(busy[c], swung[c], loose), punch[c], run);
    for (const [c, v] of [x * mix(0.45, 0.5, run), -0.3, -1].entries())
      p[e + c] = mix(base[e + c], v, Math.max(free, run));
  }
  if (walk && run < 1) {
    const q = walk.at(ph - Math.floor(ph)),
      three = (o) => [o, o + 1, o + 2];
    for (const c of [OFF.hip, ...BODY.flatMap(three)]) p[c] = mix(mix(base[c], q[c], k), p[c], run);
    for (const c of ARMS.flatMap(three)) p[c] = mix(p[c], q[c], k * (1 - run));
  }
  return p;
}

// ---- four legs
const DUTY = 0.64;
const paw = (ph) => {
  ph = ((ph % 1) + 1) % 1;
  if (ph < DUTY)
    return { z: 1 - (2 * ph) / DUTY, y: 0, roll: ph > DUTY * 0.8 ? (ph / DUTY - 0.8) * 2.2 : 0 };
  const u = (ph - DUTY) / (1 - DUTY);
  return {
    z: -1 + 2 * ease(u),
    y: S(u * Math.PI) ** 0.8,
    roll: 0.45 * (1 - u) - 0.35 * S(u * Math.PI) * u,
  };
};

/** How far a beast travels in one full cycle, in character units. */
export const cycleLength = (stride) => (2 * stride) / DUTY;

export function quadruped(rig, base, ph, { stride = 0.2, lift = 0.09 } = {}) {
  const p = Float32Array.from(base),
    land = Math.exp(-(((ph * 2) % 1) * 8));
  p[OFF.hip + 1] -= 0.02 + land * 0.025;
  p[OFF.hipR + 1] = S(TAU * ph) * 0.07;
  p[OFF.chest + 1] = -S(TAU * ph) * 0.09;
  p[OFF.chest] += land * 0.03;
  p[OFF.head] += land * 0.05 + S(TAU * 2 * ph) * 0.03;
  for (const [s, o] of [
    ["L", 0],
    ["R", 0.5],
  ]) {
    const h = paw(ph + o),
      f = paw(ph + o + 0.5);
    p[OFF["h" + s] + 1] += h.y * lift;
    p[OFF["h" + s] + 2] += h.z * stride;
    p[OFF["g" + s]] = h.roll * 0.8;
    p[OFF["f" + s] + 1] += f.y * lift;
    p[OFF["f" + s] + 2] += f.z * stride;
    p[OFF["t" + s]] = f.roll;
  }
  return p;
}
