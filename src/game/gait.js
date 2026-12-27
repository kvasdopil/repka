// Walking like a wardrobe: long stance, feet that slam, shoulders that lag behind the hips.
import { OFF } from "../engine/rig.js";

const S = Math.sin,
  TAU = Math.PI * 2;
const DUTY = 0.64;
const leg = (ph) => {
  ph = ((ph % 1) + 1) % 1;
  if (ph < DUTY)
    return { z: 1 - (2 * ph) / DUTY, y: 0, roll: ph > DUTY * 0.8 ? (ph / DUTY - 0.8) * 2.2 : 0 };
  const u = (ph - DUTY) / (1 - DUTY),
    e = u * u * (3 - 2 * u);
  return {
    z: -1 + 2 * e,
    y: S(u * Math.PI) ** 0.8,
    roll: 0.45 * (1 - u) - 0.35 * S(u * Math.PI) * u,
  };
};

/** How far the body travels in one full cycle, in character units. */
export const cycleLength = (stride) => (2 * stride) / DUTY;

export function biped(rig, base, ph, { stride = 0.3, lift = 0.1, run = 0, fat = 1 } = {}) {
  const p = Float32Array.from(base),
    l = leg(ph),
    r = leg(ph + 0.5),
    hy = rig.rest.hips.y;
  const land = Math.exp(-(((ph * 2) % 1) * 9)),
    sway = S(TAU * (ph + 0.07));
  p[OFF.hip] += sway * 0.05 * fat;
  p[OFF.hip + 1] = hy - 0.055 - land * 0.045 + S(TAU * 2 * (ph - 0.08)) * 0.018 - run * 0.04;
  p[OFF.hip + 2] += 0.02 + run * 0.05;
  p[OFF.hipR] = 0.05 + run * 0.12;
  p[OFF.hipR + 1] = S(TAU * ph + 1.3) * -0.16;
  p[OFF.hipR + 2] = -sway * 0.06 * fat;
  p[OFF.spine] += 0.05 + run * 0.08;
  p[OFF.spine + 1] = S(TAU * ph + 1.0) * 0.14;
  p[OFF.chest] += land * 0.05;
  p[OFF.chest + 1] = S(TAU * ph + 0.8) * 0.18;
  p[OFF.chest + 2] = sway * 0.05;
  p[OFF.neck + 1] = S(TAU * ph + 0.9) * -0.13;
  p[OFF.head] += land * 0.06 - 0.04;
  for (const [s, g, x] of [
    ["L", l, 1],
    ["R", r, -1],
  ]) {
    const f = OFF["f" + s];
    p[f] = rig.rest["foot" + s].x * 0.85 + x * 0.02;
    p[f + 1] = rig.rest["foot" + s].y + g.y * lift * (1 + run);
    p[f + 2] = rig.rest["foot" + s].z + g.z * stride;
    p[OFF["t" + s]] = g.roll;
    p[OFF["t" + s] + 1] = x * 0.22;
    const a = S(TAU * (ph + (x > 0 ? 0.5 : 0)) + 1.35),
      h = OFF["h" + s]; // arms hang wide: there is no room for them
    p[h] += -x * 0.03;
    p[h + 1] += 0.02 + Math.abs(a) * 0.03 + run * 0.1;
    p[h + 2] += a * (0.16 + run * 0.1) + 0.04;
  }
  return p;
}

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
    const h = leg(ph + o),
      f = leg(ph + o + 0.5);
    p[OFF["h" + s] + 1] += h.y * lift;
    p[OFF["h" + s] + 2] += h.z * stride;
    p[OFF["g" + s]] = h.roll * 0.8;
    p[OFF["f" + s] + 1] += f.y * lift;
    p[OFF["f" + s] + 2] += f.z * stride;
    p[OFF["t" + s]] = f.roll;
  }
  return p;
}
