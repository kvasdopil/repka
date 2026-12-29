// The body language of the yard. Coordinates are in character units: a person is about 1.8 tall before scaling.
import * as THREE from "three";
import { clamp, ease, OFF, poseLerp } from "../engine/rig.js";

const V3 = THREE.Vector3;

const mix = (a, b, k) => a + (b - a) * k;
const mix3 = (a, b, k) => a.map((x, i) => mix(x, b[i], k));

// Nobody this wide gets his arms past his ears: the upper arm goes out to the side and stops a little above the
// shoulder, and from there only the forearm goes up. Hence these two heights of a bar, and never a straight arm.
const RAISE = 0.12; // radians above the line of the shoulders
/** How high a bar is when it lies on the collarbones, and when it is as far up as it gets. */
export const racked = (r) => r.rest.armL.y + 0.1;
export const overhead = (r) => {
  const { l1, l2 } = r.limb.armL;
  return r.rest.armL.y + r.lift + l1 * 0.1 + l2 + 0.1;
};
/** Where the right fist goes in pose `p` when it is raised alone: the more the trunk leans away, the higher. */
function raised(r, p) {
  const a = r.shoulder(p, "R"),
    out = a.clone().sub(r.shoulder(p, "L")).normalize(),
    up = Math.atan2(out.y, -out.x) + RAISE,
    { l1, l2 } = r.limb.armR;
  return [
    a.x + r.lift * 0.6 - Math.cos(up) * l1,
    a.y + r.lift * 1.3 + Math.sin(up) * l1 + l2 + 0.1,
    0.03,
  ];
}
// a fist held up shows its back to the side, and with nothing in it the wrist stays straight whichever way the forearm leans
const FIST_UP = { palms: 1, fist: 1 };

/** Both fists around a bar through [x, y, z]; `w` is the half width of the grip, `tilt` lifts the left side. */
export function onBar(r, p, [x, y, z], w, { dir = [0, 1, 0], tilt = 0, sides = "LR" } = {}) {
  if (sides.includes("L")) r.grip(p, "L", [x + w, y + tilt * w, z], [-1, -tilt, 0], dir);
  if (sides.includes("R")) r.grip(p, "R", [x - w, y - tilt * w, z], [1, tilt, 0], dir);
  return p;
}

/** An arm by the directions of its two halves, each [out, up, ahead] as the chest sees it: it leans and turns with the trunk. */
export function arm(r, p, s, upper, fore) {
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
  // the shoulder comes along with the hand: measured from where it was, the arm folds up and the elbow drops
  let from = r.shoulder(p, s);
  for (let i = 0; i < 4; i++) from = r.shoulder(p, s, from.add(hand));
  return r.over(p, {
    ["h" + s]: from.add(hand).toArray(),
    ["e" + s]: pole.normalize().toArray(),
  });
}

export const stand = (r) =>
  r.quad ? r.base() : r.base({ hip: [0, r.rest.hips.y - 0.02, 0], shrug: 0.15 });

/** Everyone's idle: too wide to put their arms down. */
export const lats = (r, k = 1) => {
  const p = stand(r);
  if (r.quad) return p;
  const a = r.rest.armL,
    { l1, l2 } = r.limb.armL,
    wide = r.spread * k;
  return r.over(p, {
    hB: [a.x + 0.42 * wide + 0.05, a.y - mix((l1 + l2) * 0.93, 0.44, r.spread), 0.1 * r.spread],
    eB: [1, 0.25 * r.spread, -0.35],
    chest: [-0.1 * k, 0, 0],
    shrug: 0.3 * k,
    palms: 1,
  });
};

export const doubleBiceps = (r, k = 1) => {
  const p = r.over(stand(r), {
      chest: [-0.16, 0, 0],
      head: [-0.05, 0.35, 0],
      shrug: 0.4,
      ...FIST_UP,
      fL: [r.rest.footL.x + 0.08, r.rest.footL.y, 0.1],
    }),
    upper = [1, 0.1, 0],
    fore = [-0.28, 1, 0.2]; // upright although the chest leans back, or the fists come before the face
  return poseLerp(lats(r), arm(r, arm(r, p, "L", upper, fore), "R", upper, fore), k);
};

/** The crab: a bow over two fists that press on each other at the belt, everything between the neck and the elbows stands up. The face stays with the audience. */
export const crab = (r, lean = 1) => {
  const p = r.over(stand(r), {
      hip: [0, r.rest.hips.y - 0.09, -0.17 * lean],
      hipR: [0.42 * lean, 0, 0],
      spine: [0.34 * lean, 0, 0],
      chest: [0.24 * lean, 0, 0],
      neck: [-0.4 * lean, 0, 0],
      head: [-0.45 * lean, 0, 0],
      fL: [r.rest.footL.x + 0.12, r.rest.footL.y, 0.2],
      fR: [r.rest.footR.x - 0.1, r.rest.footR.y, -0.12],
      tL: [0, 0.35, 0],
      tR: [0, -0.5, 0],
      kL: [0.45, 0, 1],
      kR: [-0.6, 0, 1],
      shrug: 1,
      jaw: 0.8,
      fist: 1,
    }),
    s = r.shoulder(p, "L"); // the arms hang from where the bow has taken the shoulders
  return r.over(p, {
    hB: [s.x * 0.6, s.y - 0.24, s.z + 0.24], // closer, and thick forearms go through each other
    eB: [1, 0.3, 0.25],
  });
};

export const mostMuscular = (r, k = 1) => {
  const h = r.rest.hips.y,
    a = r.rest.armL;
  return poseLerp(
    lats(r),
    r.over(stand(r), {
      hip: [0, h - 0.1, -0.06],
      hipR: [0.22, 0, 0],
      spine: [0.2, 0, 0],
      chest: [0.12, 0, 0],
      neck: [-0.2, 0, 0],
      head: [-0.22, 0, 0],
      hB: [Math.max(0.14, a.x * 0.57), a.y - 0.42, 0.46], // the fists meet: wide shoulders bring them in flatter
      eB: [1, 0.2, 0.05],
      shrug: 1,
      jaw: 0.6,
      fist: 1,
    }),
    k,
  );
};

/** The same pose for the other side. */
export const mirrored = (p) => {
  const q = Float32Array.from(p),
    flip = (from, to, signs) => signs.forEach((s, i) => (q[OFF[to] + i] = p[OFF[from] + i] * s)),
    place = [-1, 1, 1],
    turn = [1, -1, -1];
  flip("hip", "hip", place);
  for (const f of ["hipR", "spine", "chest", "neck", "head"]) flip(f, f, turn);
  for (const f of "hegdfkt") {
    flip(f + "L", f + "R", f === "t" ? turn : place);
    flip(f + "R", f + "L", f === "t" ? turn : place);
  }
  [q[OFF.curl], q[OFF.curl + 1]] = [p[OFF.curl + 1], p[OFF.curl]];
  return q;
};

/** The archer: the left arm is the bow, straight and a little above the shoulder, the right fist draws the string to the jaw, the weight is on the right leg. */
export const archer = (r) => {
  const a = r.rest.armL,
    { l1, l2 } = r.limb.armL,
    aim = 0.36,
    arm = l1 + l2;
  return r.over(stand(r), {
    hip: [-0.11, r.rest.hips.y - 0.15, 0],
    hipR: [0, 0, -0.05],
    spine: [0, 0.05, 0.08],
    chest: [-0.12, 0.08, 0.1],
    neck: [0, 0.3, 0],
    head: [-0.12, 0.5, 0],
    hL: [a.x + Math.cos(aim) * arm, a.y + 0.06 + Math.sin(aim) * arm, 0.12],
    eL: [0, -1, -0.3],
    gL: [-Math.sin(aim), Math.cos(aim), 0], // both thumbs up
    dL: [Math.cos(aim), Math.sin(aim), 0],
    hR: [-a.x - 0.17, a.y + 0.02, 0.2], // beside the face, never in front of it
    eR: [-1, 0.25, -0.45],
    gR: [0, 1, 0.1],
    dR: [0.9, 0.1, 0.35],
    grip: 1,
    curl: [-1, 1, 0],
    fL: [r.rest.footL.x + 0.34, r.rest.footL.y, 0.16],
    fR: [r.rest.footR.x - 0.12, r.rest.footR.y, -0.06],
    tL: [0, 0.6, 0],
    tR: [0, -0.45, 0],
    kL: [0.6, 0, 1],
    kR: [-0.8, 0, 1],
    shrug: 0.2,
  });
};

/** One fist up, the other on the belt: the winner is known. For somebody narrow enough to get the fist over the shoulder; the elbow at the belt goes back and not out. */
export const victory = (r) => {
  const p = r.over(handsOnHips(r), {
      hip: [0.05, r.rest.hips.y - 0.03, 0],
      chest: [-0.1, 0, 0.12],
      spine: [0, 0, 0.05],
      head: [0.08, -0.3, 0], // to the audience, not to the fist
      fL: [r.rest.footL.x + 0.1, r.rest.footL.y, 0.12],
    }),
    a = r.shoulder(p, "R"),
    { l1, l2 } = r.limb.armR,
    arm = l1 + l2;
  return r.over(p, {
    hR: [a.x - 0.15 * arm, a.y + 0.87 * arm, 0.04],
    eR: [-1, -0.1, 0.2],
    gR: [0, 0, 0],
    dR: [0, 0, 0],
    palms: 1,
    hL: [r.rest.armL.x + 0.06, r.rest.armL.y - 0.33, 0.05],
    eL: [0.64, -0.6, -0.6],
  });
};

/** Arms folded by somebody who has fingers: the left forearm rests on the right one, its hand on the biceps; the right hand is tucked under the left elbow. */
export const armsFolded = (r) => {
  const a = r.rest.armL;
  return r.over(lats(r), {
    // no further than the arms reach: a hand sent past that straightens the arm and puts the elbow on the chest
    hL: [-0.015, a.y - 0.087, 0.356],
    hR: [-0.03, a.y - 0.242, 0.31],
    eL: [1, 0.07, -0.51],
    eR: [-0.29, -1, 1.1],
    gL: [-0.26, 0.79, -0.56],
    dL: [-0.96, -0.17, 0.2],
    gR: [0.61, 0.79, 0.02],
    dR: [0.79, -0.61, 0.03],
    grip: 1,
    palms: 0,
    fist: 0.3,
    shrug: 0,
  });
};

/** Fists on the belt, elbows out: the lady of the house is waiting for an explanation. */
export const handsOnHips = (r) => {
  const a = r.rest.armL;
  return r.over(lats(r), {
    hB: [a.x + 0.114, a.y - 0.31, 0.03],
    eB: [0.64, -0.81, 0.22],
    gB: [-0.34, 0.21, 0.92],
    dB: [-0.75, -0.65, -0.13],
    grip: 1,
    palms: 0,
    fist: 1,
    shrug: 0,
  });
};
export const scratch = (r) => {
  const h = r.rest.head;
  return r.over(lats(r), {
    hR: [-0.2, h.y + 0.16, 0.02],
    eR: [-1, 0.35, 0.1],
    head: [0.08, 0, 0.12],
  });
};
export const point = (r, dir = 0) => {
  const a = r.rest.armL;
  return r.over(lats(r), {
    hL: [a.x + 0.35 + dir * 0.2, a.y + 0.05, 0.55],
    eL: [0.6, -0.7, 0],
    chest: [0, 0.15, 0],
  });
};
export const bow = (r, k = 1) =>
  poseLerp(
    lats(r),
    r.over(lats(r), {
      hip: [0, r.rest.hips.y - 0.06, -0.16],
      hipR: [0.65, 0, 0],
      spine: [0.3, 0, 0],
      head: [-0.2, 0, 0],
    }),
    k,
  );

/** Bar on the ground (k = 0) to hips (k = 1). `y0` is where the bar rests. */
export function deadlift(r, k, { y0 = 0.4, w = 0.48, heave = 0 } = {}) {
  const h = r.rest.hips.y,
    u = 1 - k,
    by = mix(y0, h - 0.1, k),
    bz = mix(0.24, 0.2, k);
  const p = r.over(stand(r), {
    hip: [0, mix(h - 0.28, h - 0.03, k) + heave * 0.03, mix(-0.26, -0.02, k)],
    hipR: [0.85 * u - heave * 0.06, 0, 0],
    spine: [0.28 * u, 0, 0],
    chest: [0.12 * u - 0.05 * k, 0, 0],
    neck: [-0.35 * u, 0, 0],
    head: [-0.45 * u, 0, 0],
    fB: [r.rest.footL.x * 0.9, r.rest.footL.y, 0.02],
    kB: [0.55, 0, 1],
    eB: [1, 0.1, -0.5],
    shrug: 0.2 + heave * 0.4,
  });
  return onBar(r, p, [0, by, bz], w, { dir: [0, -1, 0.12] });
}

/** From the collarbones (k = 0) to above the crown (k = 1). */
export function press(r, k, { w = 0.5, tilt = 0, dip = 0 } = {}) {
  const h = r.rest.hips.y;
  const p = r.over(stand(r), {
    hip: [0, h - 0.04 - dip * 0.2, 0],
    hipR: [-0.04 * k, 0, 0],
    chest: [-0.14 + 0.06 * k, 0, 0],
    head: [-0.18 + 0.1 * k, 0, 0],
    fL: [r.rest.footL.x + 0.06, r.rest.footL.y, 0.05],
    fR: [r.rest.footR.x - 0.06, r.rest.footR.y, 0.02],
    kB: [0.6, 0, 1],
    eB: mix3([0.5, -0.8, 0.25], [1, -0.5, 0.1], k),
    shrug: 0.4 + k * 0.2,
  });
  return onBar(r, p, [0, mix(racked(r), overhead(r), k), before(k)], w, { tilt });
}
/** How far in front of him the bar of a press is: it has to get past the face. */
const before = (k) => mix(0.26, 0.05, k);

/** The same road for a bar that only goes up and down, over z = 0: he stands behind it and leans under it. */
export function pulldown(r, k, o) {
  const p = press(r, k, o);
  for (const f of ["hip", "hL", "hR"]) p[OFF[f] + 2] -= before(k);
  for (const f of ["fL", "fR"]) p[OFF[f] + 2] -= before(0);
  return p;
}

/** The same pose lower in the knees, with whatever the hands hold. */
export function sink(p, by) {
  for (const f of ["hip", "hL", "hR"]) p[OFF[f] + 1] -= by;
  return p;
}

/** One arm up, the trunk leaning away from under the weight; the other hand shows off. */
export function oneHand(r, k = 1, { tilt = 0, dip = 0 } = {}) {
  const from = press(r, 1, { dip }),
    h = r.rest.hips.y;
  const p = r.over(stand(r), {
    hip: [-0.05, h - 0.05 - dip * 0.2, 0],
    hipR: [0, 0, -0.05],
    spine: [0, 0, -0.07],
    chest: [-0.08, 0, -0.08],
    head: [-0.16, -0.12, 0.1],
    fL: [r.rest.footL.x + 0.1, r.rest.footL.y, 0.05],
    fR: [r.rest.footR.x - 0.1, r.rest.footR.y, 0],
    kB: [0.6, 0, 1],
    hL: [0.62, h + 0.12, 0.1],
    eL: [1, 0.1, -0.5],
    eR: [-1, -0.5, 0.1],
    shrug: 0.4,
    fist: 1,
    palms: 1,
  });
  r.grip(p, "R", raised(r, p), [1, tilt, 0], [0, 1, 0]);
  return poseLerp(from, p, k);
}

/** The right arm bends with something wide in its fist, out to the side, where there is room for it. */
export function curl(r, k) {
  const a = r.rest.armR,
    { l1, l2 } = r.limb.armR,
    bend = mix(-0.75, 0.7, k),
    p = r.over(lats(r), {
      hipR: [0, 0, -0.06],
      chest: [-0.1, 0, -0.05 - 0.05 * k],
      eR: [-0.25, -1, -0.1],
      shrug: 0.5,
      fist: 1,
    });
  return r.grip(
    p,
    "R",
    [a.x - 0.24 - Math.cos(bend) * l2, a.y - l1 * 0.9 + Math.sin(bend) * l2, 0.16],
    [1, 0, 0],
    [0, 1, 0],
  );
}

/** How far out the ankle gets when the leg is straight sideways. */
export const splitReach = (r) => r.rest.thighL.x + r.limb.legL.l1 + r.limb.legL.l2;

/** The splits between two benches whose tops are at `by`, arm still up. The legs end as one level line. */
export function split(r, k, { by = 0.25, tilt = 0 } = {}) {
  const leg = r.limb.legL.l1 + r.limb.legL.l2,
    t = r.rest.thighL,
    a = r.rest.armL,
    foot = by + 0.1,
    sit = r.rest.hips.y - t.y, // how far the joints of the thighs hang below the hips
    hip = mix(r.rest.hips.y - 0.05, foot + sit, k),
    drop = r.rest.hips.y - hip;
  // a little further than he reaches: a leg that is only almost straight throws up its knee when the hips tremble
  const fx = t.x + Math.sqrt(Math.max(0.01, leg * leg - (hip - sit - foot) ** 2)) * 1.05;
  const p = r.over(stand(r), {
    hip: [0, hip, 0],
    hipR: [0.02, 0, 0],
    spine: [0, 0, -0.1 * k],
    chest: [-0.12, 0, -0.1],
    head: [-0.28, -0.1, 0.14],
    fB: [mix(r.rest.footL.x + 0.1, fx, k), mix(r.rest.footL.y, foot, k), 0.02],
    tB: [mix(0, -1.3, k), mix(0.2, 1.45, k), 0],
    kB: [mix(0.2, 0, k), k, mix(1, 0.2, k)], // knees look where the toes do
    shrug: 0.4,
    palms: 1,
  });
  p.set([mix(0.62, 0.52, k), Math.max(0.12, a.y - drop - 0.62), 0.3], OFF.hL);
  p.set([1, 0.2, -0.3], OFF.eL);
  p.set([-1, -0.5, 0.1], OFF.eR);
  return r.grip(p, "R", raised(r, p), [1, tilt, 0], [0, 1, 0]);
}

/** Down on the haunches with the elbows on the knees: how one waits by the front door. `k` 0 to 1 is how low the head goes. */
export const haunches = (r, k = 0) => {
  const { hips: h, footL: f } = r.rest;
  if (r.quad)
    return r.over(r.base(), {
      hip: [0, h.y * (0.68 - 0.04 * k), -0.08],
      head: [0.1 + 0.2 * k, 0, 0],
    });
  return r.over(stand(r), {
    hip: [0, h.y * (0.45 - 0.05 * k), -0.16],
    hipR: [0.2, 0, 0],
    spine: [0.24 + 0.06 * k, 0, 0],
    chest: [0.14, 0, 0],
    neck: [-0.16, 0, 0],
    head: [-0.22 + 0.24 * k, 0, 0],
    hB: [0.1, h.y * 0.62, 0.62],
    eB: [1, -0.2, 0.1],
    fB: [f.x + 0.14, f.y, 0.06],
    tB: [0, 0.5, 0],
    kB: [0.85, 0, 1],
    shrug: 0.4,
    fist: 0.6,
  });
};

/**
 * Something on the shoulders. depth 0 standing, 1 below parallel. What is too thick to lie on the neck lies behind the
 * head: `thick` is its radius and `behind` its middle, a point of the rest stance that moves with the chest.
 */
export function squat(r, depth, { one = 0, toes = 0, w = 0.78, thick = 0, behind } = {}) {
  const h = r.rest.hips.y,
    a = r.rest.armL,
    hy = mix(h - 0.03, h - 0.4, depth) + toes * 0.07,
    y = a.y - (h - hy) + 0.05;
  const lean = 0.42 * depth,
    sh = [Math.sin(lean) * 0.6 - 0.24 * depth];
  const p = r.over(stand(r), {
    hip: [one * -0.12, hy, -0.24 * depth],
    hipR: [lean, 0, 0],
    spine: [0.1, 0, 0],
    chest: [-0.02, 0, 0],
    neck: [0.12, 0, 0],
    head: [-0.3 - 0.15 * depth, 0, 0],
    fB: [r.rest.footL.x + 0.06, r.rest.footL.y + toes * 0.13, 0.02],
    tB: [toes * 0.7, 0.35, 0],
    kB: [0.75, 0, 1],
    shrug: 0.8,
  });
  let bar = [0, y + 0.06, sh[0] - 0.02];
  if (thick) {
    // no fist closes around it: the hands hold it from below, on the side of the face
    const c = r.follow(p, ["spine", "chest"], behind);
    bar = [0, c.y - thick * 0.75, c.z + thick * 0.75];
  }
  onBar(r, p, bar, w, { dir: [0, 0.9, -0.4] });
  p.set([0.8, -0.6, -0.3], OFF.eL);
  p.set([-0.8, -0.6, -0.3], OFF.eR);
  if (one > 0) {
    // pistol: the free leg goes forward
    const f = OFF.fL,
      e = [0.16, mix(0.35, 0.42, depth), 0.62];
    for (let i = 0; i < 3; i++) p[f + i] = mix(p[f + i], e[i], one);
    p[OFF.tL] = mix(p[OFF.tL], -0.5, one);
    p[OFF.fR] = mix(p[OFF.fR], -0.12, one);
  }
  return p;
}

/** k = 1 arms locked, 0 beard on the ground. `hands`: 2, 1, or 0.5 for a single finger. */
export function pushup(r, k, { hands = 2, air = 0, wide = 1 } = {}) {
  const a = r.rest.armL,
    arm = r.limb.armL.l1 + r.limb.armL.l2,
    torso = a.y - r.rest.hips.y,
    leg = r.limb.legL.l1 + r.limb.legL.l2;
  const sh = mix(0.34, arm * 0.97 + 0.1, k) + air,
    pitch = 1.6 - Math.asin(clamp((sh - 0.3) / (torso + leg), -1, 1)),
    hz = -0.25;
  const hy = sh - Math.cos(pitch) * torso,
    one = hands < 2 ? 1 : 0;
  const p = r.over(stand(r), {
    hip: [one * 0.05, hy, hz],
    hipR: [pitch, 0, one * 0.1],
    spine: [-0.04, 0, 0],
    chest: [-0.05, one * 0.12, 0],
    neck: [-0.45, 0, 0],
    head: [-0.5, 0, 0],
    fB: [0.13 + one * 0.16, 0.16 + air, hz - Math.sin(pitch) * leg * 0.985],
    tB: [1.05, 0, 0],
    kB: [0.2, -1, 0],
    shrug: 0.3,
  });
  const z = hz + Math.sin(pitch) * torso,
    x = a.x * (1 + 0.18 * wide);
  const palm = hands < 1 && r.meta.tips ? 0.13 : 0.05; // a finger needs room under the fist
  r.grip(p, "R", [one ? -0.22 : -x, palm + air, z], [0.9, 0, 0.45], [0, -1, 0]);
  p.set([-1, 0.1, -0.5], OFF.eR);
  if (one) {
    p.set([0.3, sh + 0.16, hz - 0.12], OFF.hL);
    p.set([0.9, 0.5, 0], OFF.eL);
  } else {
    r.grip(p, "L", [x, 0.05 + air, z], [-0.9, 0, 0.45], [0, -1, 0]);
    p.set([1, 0.1, -0.5], OFF.eL);
  }
  return p;
}

/** Hanging from a bar at height `bar`, elbows never straight; k = 1 brings the chin over it. The face goes up behind the bar. */
export function hang(r, k, { bar, w = 0.5, sides = "LR", tuck = 0.5, sway = 0 } = {}) {
  const a = r.rest.armL,
    drop = mix(overhead(r) - a.y, 0.06, k),
    dy = bar - drop - a.y,
    h = r.rest.hips.y,
    one = sides.length < 2,
    back = 0.1 + 0.09 * ease(k / 0.2), // early: he comes late, and the crown is soon as high as the bar
    swing = sway * (bar - h - dy); // he swings round the bar: where the bar is, the face stays
  const p = r.over(stand(r), {
    hip: [one ? 0.22 : 0, h + dy, -0.1 - 0.1 * k - back - swing],
    hipR: [0.1 + sway, 0, one ? -0.08 : 0],
    chest: [-0.18 * k, 0, 0],
    head: [-0.3 * k, 0, 0],
    fB: [r.rest.footL.x * 0.6, r.rest.footL.y + dy + 0.1 * tuck, -0.18 * tuck - back - sway * 0.6],
    tB: [0.7, 0, 0],
    kB: [0.3, 0, 1],
    // out to the side while he hangs and down once his shoulders come up to the bar: from there "out" is up and ahead
    eB: mix3([1, -0.5, 0.1], [0.3, -1, -0.1], k),
    shrug: 1 - k * 0.6,
    palms: 1,
  });
  // the forearms come forward as he rises, and the fists turn round the bar with them
  return onBar(r, p, [0, bar, 0], one ? 0.24 : w, { sides, dir: [0, 1, 0.5 * k] });
}

/** The arms are busy being folded; the beard does the work. `top` is the height of the crown. */
export const byBeard = (r, top) => {
  const dy = top - 1.86,
    q = armsFolded(r),
    h = r.rest.hips.y;
  for (const f of [OFF.hL, OFF.hR]) q[f + 1] += dy;
  return r.over(q, {
    hip: [0, h + dy, 0],
    neck: [-0.15, 0, 0],
    head: [-0.35, 0, 0],
    fB: [0.1, r.rest.footL.y + dy - 0.02, -0.04],
    tB: [0.7, 0, 0],
    shrug: 0,
  });
};

/**
 * The right arm of a wrestler over a stump. `h` is the middle of the fist in character space, `rise` how steeply the hand
 * stands (its thumb is always on his own side, its palm looks to the left), `tilt` how far it has gone over to the left.
 * `stoop` is how far a small one is pulled down after it. Somebody huge has to go down on a knee and lay himself on the stump, or his hand never comes down to the other one.
 */
export function wrestle(r, h, { huge = true, rise = 0.7, tilt = 0, closed = 1, stoop = 0 } = {}) {
  const s = Math.sin(rise),
    c = Math.cos(rise),
    side = Math.sin(tilt),
    up = Math.cos(tilt);
  const p = huge
    ? r.over(kneel(r), {
        hip: [0.14 * side, 0.4, -0.14 + 0.06 * Math.abs(side)],
        hipR: [0.5, 0.3 * side, 0], // the whole back goes after the hand
        spine: [0.3, 0.1 * side, -0.08 * side],
        chest: [0.22, 0.2 + 0.2 * side, -0.08 * side],
        neck: [-0.4, 0, 0],
        head: [-0.5, 0, 0],
        fL: [r.rest.footL.x + 0.2, r.rest.footL.y, 0.3],
        kL: [0.9, 0.2, 1],
        hL: [0.3, 0.42, 0.62],
        eL: [1, 0.3, -0.2],
        eR: [-0.45, -1, -0.1],
        shrug: 0.6,
      })
    : r.over(stand(r), {
        fL: [r.rest.footL.x + 0.05, r.rest.footL.y, 0.22],
        fR: [r.rest.footR.x, r.rest.footR.y, -0.16],
        hip: [0, r.rest.hips.y - stoop * 0.5, 0.04],
        hipR: [0.22 + stoop, 0.2 * side, -0.1 * side],
        spine: [0.12, 0, -0.14 * side],
        chest: [0.05, 0.2, 0],
        head: [-0.15, 0, 0],
        hL: [0.56, 0.62, 0.42],
        eL: [1, 0.1, -0.3],
        eR: [-0.5, -1, 0],
        shrug: 0.5,
      });
  r.grip(p, "R", h, [c * side, c * up, -s], [s * side, s * up, c]);
  p[OFF.curl + 1] = closed;
  return p;
}
export const flat = (r) =>
  r.over(stand(r), {
    hip: [0, 0.24, 0],
    hipR: [-1.5, 0, 0],
    head: [0.3, 0.3, 0],
    hB: [0.95, 0.14, -0.55],
    eB: [1, 0, 0],
    fB: [0.35, 0.16, 0.62],
    tB: [-1.2, 0.3, 0],
    kB: [0.5, 1, 0],
  });

/**
 * Heels in, hips back, a fist on each of the two points in front. `axis` is what the left one closes round, and the right one
 * too unless it has its own. `low` is how much deeper the knees go for something that is held far down.
 */
export function heave(r, k, { L, R, axis, other = axis, low = 0 }) {
  const h = r.rest.hips.y - low;
  const p = r.over(stand(r), {
    hip: [0, h - 0.13 - 0.07 * k, -0.1 - 0.2 * k],
    hipR: [0.1 - 0.42 * k, 0, 0],
    spine: [0.1 - 0.05 * k, 0, 0],
    chest: [0.04 - 0.1 * k, 0, 0],
    neck: [0, 0, 0],
    head: [-0.05 - 0.32 * k, 0, 0],
    fL: [r.rest.footL.x + 0.04, r.rest.footL.y, 0.26 + 0.08 * k],
    fR: [r.rest.footR.x - 0.04, r.rest.footR.y, 0.02 + 0.12 * k],
    tB: [-0.12 * k, 0.25, 0],
    kB: [0.7, 0.1, 1],
    eB: [1, -0.55, -0.1],
    shrug: 0.5,
  });
  r.grip(p, "L", L, axis, [-0.35, 0.1, 1]);
  return r.grip(p, "R", R, other, [0.35, 0.1, 1]);
}

/** The same on four legs, with the teeth in `bite`: the neck finds how high that is, the body how far. */
export const heaveDog = (r, k, bite) => {
  const p = r.over(r.base(), {
      hip: [0, r.rest.hips.y - 0.16 - 0.05 * k, -0.52 - 0.12 * k],
      hipR: [-0.12 * k, 0, 0],
      chest: [0.1, 0, 0],
      neck: [-0.25 * k, 0, 0],
      head: [-0.3 * k, 0, 0],
      jaw: 0.3,
    }),
    teeth = r.rest.jaw.clone();
  teeth.y -= 0.03;
  teeth.z += 0.19;
  const at = () => r.follow(p, ["spine", "chest", "neck", "head"], teeth),
    far = teeth.z - r.rest.neck.z;
  p[OFF.neck] += clamp((at().y - bite.y) / far, -0.5, 0.5);
  p[OFF.hip + 2] += clamp(bite.z - at().z, -0.25, 0.25);
  return p;
};

export const sit = (r, { y = 0.42 } = {}) =>
  r.over(stand(r), {
    hip: [0, y, 0],
    hipR: [-0.08, 0, 0],
    fB: [r.rest.footL.x + 0.16, r.rest.footL.y, 0.48],
    tB: [0, 0.35, 0],
    kB: [0.6, 1, 0.6],
    hB: [0.46, y + 0.16, 0.36],
    eB: [1, 0.2, -0.3],
  });
export const kneel = (r) =>
  r.over(stand(r), {
    hip: [0, 0.46, -0.1],
    fL: [r.rest.footL.x + 0.08, r.rest.footL.y, 0.3],
    fR: [r.rest.footR.x, 0.12, -0.42],
    tR: [0.9, 0, 0],
    kB: [0.5, 0.2, 1],
  });
/** The landing of a hero: a knee and the right fist in the ground, the left arm flung out behind, the eyes up. */
export const pounce = (r) => {
  const p = r.over(kneel(r), {
      hip: [0, 0.41, -0.12],
      hipR: [0.5, 0, 0],
      spine: [0.28, 0.16, 0],
      chest: [0.18, 0.26, 0.2],
      neck: [-0.35, -0.16, -0.1],
      head: [-0.55, -0.26, -0.1],
      fL: [r.rest.footL.x + 0.2, r.rest.footL.y, 0.34],
      fR: [r.rest.footR.x - 0.06, 0.14, -0.6],
      tR: [1.2, 0, 0],
      kL: [0.8, 0.2, 1],
      kR: [-0.5, -0.5, 1],
      eR: [-1, 0.35, -0.2],
      eL: [0.3, 1, -0.2],
      palms: 0,
      shrug: 0.2,
    }),
    back = [0.62, 0.34, -0.7], // where the free arm points; about as long as one, so it is nearly straight
    { l1, l2 } = r.limb.armL,
    a = r.shoulder(p, "L").toArray();
  r.grip(p, "R", [-0.16, 0.07, 0.48], [0.8, 0, 0.6], [0, -1, 0]);
  return r.over(p, {
    hL: a.map((x, i) => x + back[i] * (l1 + l2) * 0.95),
    gL: [-0.3, -1, -0.2],
    dL: back,
    fist: 1,
  });
};
/**
 * Out of a hole, fists on its edges. `deep` is how far the ground is above the soles;
 * `L` and `R` are how high each fist is over that edge, and below it while it is still coming.
 */
export const climb = (r, deep, { L = 0, R = 0 } = {}) => {
  const a = r.rest.armL,
    p = r.over(stand(r), {
      hipR: [0.12, 0, 0],
      chest: [-0.06, 0, 0],
      kB: [0.9, 0, 1],
      eB: [1, 0.7, -0.3],
      shrug: 0.9,
      fist: 1,
    });
  const x = a.x + r.limb.armL.l1 * 1.25;
  r.grip(p, "L", [x, deep + 0.09 + L, 0.24], [-0.9, 0, 0.45], [0, -1, 0]);
  return r.grip(p, "R", [-x, deep + 0.09 + R, 0.24], [0.9, 0, 0.45], [0, -1, 0]);
};
/** Fists up on both sides, roaring at the sky. */
export const roar = (r) => {
  const a = r.rest.armL;
  return r.over(stand(r), {
    hB: [a.x + 0.31, a.y + r.lift + r.limb.armL.l2 - 0.02, -0.06],
    eB: [1, -1, 0],
    chest: [-0.28, 0, 0],
    neck: [-0.2, 0, 0],
    head: [-0.42, 0, 0],
    jaw: 1,
    shrug: 0.4,
    ...FIST_UP,
    fB: [r.rest.footL.x + 0.12, r.rest.footL.y, 0.02],
  });
};
