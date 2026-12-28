// What a charge begins and ends with. The run in between is src/game/gait.js.

/** Heels in the soil, everything else still travelling. */
export const brake = (r) => {
  const a = r.rest.armL,
    f = r.rest.footL;
  return r.over(r.base(), {
    hip: [0, r.rest.hips.y - 0.17, -0.1],
    hipR: [-0.06, 0.12, 0],
    spine: [0.02, 0, 0],
    chest: [-0.02, -0.1, 0],
    head: [0.02, 0, 0],
    fL: [f.x + 0.06, f.y + 0.02, 0.46],
    tL: [-0.34, 0.15, 0],
    fR: [-f.x - 0.1, f.y, 0.12],
    tR: [-0.12, -0.3, 0],
    hL: [a.x + 0.42, a.y - 0.16, 0.34],
    hR: [-a.x - 0.46, a.y - 0.02, 0.2],
    eL: [1, -0.4, -0.5],
    eR: [-1, -0.4, -0.5],
    shrug: 0.7,
    fist: -0.7, // hands open for balance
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
    fist: 1,
    palms: 1,
    jaw: 0.4,
  });
};
