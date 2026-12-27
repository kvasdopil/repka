// Running like a runaway cart: knees up, a real moment in the air, elbows pumping, heels dug in to stop.
import { ease, OFF } from "../engine/rig.js";

const S = Math.sin,
  C = Math.cos,
  TAU = Math.PI * 2;
const DUTY = 0.34; // under a half: between two steps nobody is touching the ground
const STRIDE = 0.42;

/** How far the body travels in one full running cycle, in character units. */
export const sprintLength = (2 * STRIDE) / DUTY;

function leg(ph) {
  ph = ((ph % 1) + 1) % 1;
  if (ph < DUTY) {
    const u = ph / DUTY;
    return {
      z: 1 - 2 * u,
      y: 0,
      roll: u > 0.5 ? (u - 0.5) * 1.9 : u < 0.2 ? (u - 0.2) * 1.4 : 0,
    };
  }
  const u = (ph - DUTY) / (1 - DUTY);
  return {
    z: -1 + 2 * ease(u) - 0.45 * S(Math.PI * u) * (1 - u),
    y: S(Math.PI * u ** 0.85) ** 0.9,
    roll: 0.95 * (1 - u) ** 1.3 - 0.3 * u,
  };
}

export function sprint(rig, base, ph) {
  const p = Float32Array.from(base),
    hy = rig.rest.hips.y,
    arm = rig.rest.armL,
    swing = C(TAU * ph),
    bounce = -C(2 * TAU * (ph - DUTY / 2));
  p.set([S(TAU * (ph + 0.08)) * 0.045, hy - 0.075 + bounce * 0.06, 0.05], OFF.hip);
  p.set([0.26, -0.2 * swing, -S(TAU * (ph + 0.08)) * 0.08], OFF.hipR);
  p.set([0.12 - bounce * 0.03, 0.14 * swing, 0], OFF.spine);
  p.set([0.05 - bounce * 0.05, 0.3 * swing, 0], OFF.chest);
  p.set([-0.12, -0.14 * swing, 0], OFF.neck);
  p.set([-0.26 + bounce * 0.05, -0.1 * swing, 0], OFF.head);
  p[OFF.ex] = 0.35 + 0.25 * bounce;
  p[OFF.ex + 2] = 0.55;
  for (const [side, x, l] of [
    ["L", 1, leg(ph)],
    ["R", -1, leg(ph + 0.5)],
  ]) {
    const foot = rig.rest["foot" + side],
      k = (1 - x * swing) / 2; // 0 behind the back, 1 in front of the chest
    p.set([foot.x * 0.8, foot.y + l.y * 0.4, foot.z + l.z * STRIDE], OFF["f" + side]);
    p.set([l.roll, x * 0.12, 0], OFF["t" + side]);
    p.set(
      [x * (arm.x + 0.3 - 0.2 * k), arm.y - 0.52 + 0.36 * k, -0.26 + 0.74 * k],
      OFF["h" + side],
    );
    p.set([x * 0.8, -0.45, -0.8], OFF["e" + side]);
  }
  return p;
}

/** Heels in the soil, everything else still travelling. */
export const brake = (r) => {
  const a = r.rest.armL,
    f = r.rest.footL;
  return r.over(r.base(), {
    hip: [0, r.rest.hips.y - 0.19, -0.14],
    hipR: [-0.06, 0.12, 0],
    spine: [0.16, 0, 0],
    chest: [0.1, -0.1, 0],
    head: [-0.1, 0, 0],
    fL: [f.x + 0.06, f.y + 0.02, 0.46],
    tL: [-0.34, 0.15, 0],
    fR: [-f.x - 0.1, f.y, 0.12],
    tR: [-0.12, -0.3, 0],
    hL: [a.x + 0.42, a.y - 0.16, 0.34],
    hR: [-a.x - 0.46, a.y - 0.02, 0.2],
    eL: [1, -0.4, -0.5],
    eR: [-1, -0.4, -0.5],
    shrug: 0.7,
    jaw: 0.55,
  });
};

/** The blink before take-off. */
export const coil = (r) => {
  const a = r.rest.armL,
    f = r.rest.footL;
  return r.over(r.base(), {
    hip: [0, r.rest.hips.y - 0.17, 0.02],
    hipR: [0.42, -0.15, 0],
    spine: [0.18, 0, 0],
    chest: [0.05, 0.25, 0],
    head: [-0.5, 0, 0],
    fL: [f.x, f.y, 0.24],
    fR: [-f.x, f.y, -0.26],
    tR: [0.45, 0, 0],
    hL: [a.x + 0.3, a.y - 0.5, -0.28],
    hR: [-a.x - 0.05, a.y - 0.35, 0.4],
    eL: [0.8, -0.3, -0.8],
    eR: [-0.8, -0.5, -0.6],
    shrug: 0.6,
    jaw: 0.4,
  });
};
