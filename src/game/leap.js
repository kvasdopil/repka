// Somebody in the air. A body turns about its own middle, and only that middle follows the arc. The limbs know what is
// coming: they trail behind at first, draw in for the turns and go out again to meet the ground.
import * as THREE from "three";
import { ease } from "../engine/rig.js";
import { flat, stand } from "./poses.js";

const V3 = THREE.Vector3,
  Q = THREE.Quaternion,
  SIDE = new V3(1, 0, 0),
  UP = new V3(0, 1, 0);

/** Height at share `u` of a throw that passes `high` over the higher one of its two ends. */
function arc(from, to, high, u) {
  const d = to - from,
    peak = Math.max(0, d) + high,
    v = 2 * peak + 2 * Math.sqrt(peak * (peak - d));
  return from + v * u - (v - d) * u * u;
}

/** Drawn into a ball. */
export const tuck = (r) => {
  const { hips, handL, footL } = r.rest;
  return r.quad
    ? r.over(r.base(), {
        chest: [0.2, 0, 0],
        head: [0.25, 0, 0],
        hB: [handL.x, handL.y + 0.3, handL.z - 0.1],
        fB: [footL.x, footL.y + 0.26, footL.z + 0.2],
      })
    : r.over(stand(r), {
        hip: [0, hips.y, 0],
        hipR: [0.35, 0, 0],
        spine: [0.45, 0, 0],
        chest: [0.35, 0, 0],
        neck: [0.2, 0, 0],
        head: [0.25, 0, 0],
        fB: [footL.x + 0.02, hips.y - 0.38, 0.3],
        tB: [0.5, 0, 0],
        kB: [0.35, 0.7, 1],
        hB: [footL.x + 0.2, hips.y - 0.08, 0.56],
        eB: [1, 0.1, 0.1],
        shrug: 0.4,
        fist: 1,
      });
};

/** Thrown backwards by somebody else: the back goes first, arms and legs row after it. */
export const flail = (r, t) => {
  const { hips, armL, handL, footL } = r.rest,
    row = (k) => Math.sin(t * 15 + k);
  if (r.quad)
    return r.over(r.base(), {
      hipR: [-0.25, 0, 0.12 * row(0)],
      head: [-0.3, 0, 0],
      jaw: 0.9,
      hL: [handL.x, handL.y + 0.2 + 0.12 * row(0), handL.z + 0.16 * row(1.6)],
      hR: [-handL.x, handL.y + 0.2 - 0.12 * row(0), handL.z - 0.16 * row(1.6)],
      fL: [footL.x, footL.y + 0.12 - 0.1 * row(1), footL.z - 0.18 * row(2.6)],
      fR: [-footL.x, footL.y + 0.12 + 0.1 * row(1), footL.z + 0.18 * row(2.6)],
    });
  const { l1, l2 } = r.limb.armL,
    wide = armL.x + (l1 + l2) * 0.72,
    hand = (x, k) => [x * wide, armL.y + 0.12 + 0.3 * row(k), 0.12 + 0.32 * row(k + 1.6)],
    foot = (x, k) => [
      x * (footL.x + 0.12),
      hips.y - 0.62 + 0.14 * row(k),
      0.42 + 0.2 * row(k + 1.6),
    ];
  return r.over(stand(r), {
    hip: [0, hips.y, 0],
    hipR: [-0.35, 0, 0.1 * row(0)],
    spine: [0.15, 0, 0],
    chest: [0.05, 0.18 * row(1), 0],
    head: [0.2, 0, 0],
    jaw: 0.9,
    hL: hand(1, 0),
    hR: hand(-1, 2.4),
    eB: [0.4, -0.6, -0.8],
    fL: foot(1, 1),
    fR: foot(-1, 4.1),
    tB: [0.3, 0, 0],
    kB: [0.4, 0.5, 1],
    shrug: 0.5,
  });
};

/** Belly down, all fours ahead of the body, the eyes on the place. */
export const reach = (r) => {
  const { hips, footL } = r.rest;
  return r.over(stand(r), {
    hip: [0, hips.y, 0],
    hipR: [0.95, 0, 0],
    spine: [0.1, 0, 0],
    neck: [-0.35, 0, 0],
    head: [-0.5, 0, 0],
    hB: [0.44, hips.y - 0.42, 0.72],
    eB: [1, 0.1, -0.3],
    fB: [footL.x + 0.14, hips.y - 0.7, -0.3],
    tB: [0.7, 0, 0],
    kB: [0.5, 0, 1],
  });
};

/** A jump of somebody on four paws, onto something: hind legs behind, then all of them under the belly, then the front ones first. */
export const vault = (r, u) => {
  const { handL, footL } = r.rest;
  if (u < 0.42)
    return r.over(r.base(), {
      hipR: [-0.42, 0, 0],
      head: [-0.15, 0, 0],
      hB: [handL.x, handL.y + 0.5, handL.z + 0.12],
      fB: [footL.x, footL.y + 0.02, footL.z - 0.42],
    });
  if (u < 0.66) return tuck(r);
  return r.over(r.base(), {
    hipR: [0.16, 0, 0],
    head: [-0.2, 0, 0],
    hB: [handL.x, handL.y - 0.04, handL.z + 0.14],
    fB: [footL.x, footL.y + 0.2, footL.z + 0.14],
  });
};

/** Bent legs under the same body: before a jump and after one. */
export const coil = (r, deep = 0.2) =>
  r.over(r.base(), {
    hip: [0, r.rest.hips.y - deep, r.quad ? -0.08 : 0],
    chest: [0.12, 0, 0],
    head: [-0.2, 0, 0],
  });

/** `f(dt)` is the pose for `s` seconds, taken up at speed `quick`. */
export const during = (g, a, f, s, quick) =>
  g.clock.loop((dt, t) => {
    a.to(f(t), quick, dt);
    return t >= s;
  });

/** The weight arrives: the body gives way into `deep` and comes back to `pose`. */
export async function settle(g, a, deep, pose) {
  await during(g, a, () => deep, 0.13, 24);
  await during(g, a, () => pose, 0.9, 6);
}

/**
 * Carries `a` to the point `to` (or to what that function says, when the place moves) in `time` seconds.
 * `pose(u, t)` is what the body does on the way, its last value is the landing. `spin` counts turns, forwards above zero.
 * `act` takes the pose instead when somebody else drives the body.
 */
export async function leap(
  g,
  a,
  { to, time, high, pose, yaw = a.group.rotation.y, spin = 0, quick = 11, act },
) {
  const o = a.group,
    place = typeof to === "function" ? to : () => to,
    hip = (p) => a.rig.get(p, "hip", new V3()).multiplyScalar(a.scale),
    rest = hip(pose(1, time)),
    yaw0 = o.rotation.y,
    face = new Q(),
    turn = new Q();
  o.updateMatrixWorld(true);
  const from = o.localToWorld(a.rig.get(a.pose, "hip", new V3()));
  await g.clock.loop((dt, t) => {
    const u = Math.min(1, t / time),
      p = pose(u, t);
    if (act) act(p);
    else a.to(p, quick, dt);
    face.setFromAxisAngle(UP, yaw0 + (yaw - yaw0) * ease(u));
    turn.setFromAxisAngle(SIDE, spin * Math.PI * 2 * ease((u - 0.08) / 0.78));
    const end = rest.clone().applyQuaternion(face).add(place()),
      mid = from.clone().lerp(end, u);
    mid.y = arc(from.y, end.y, high, u);
    o.quaternion.copy(face).multiply(turn);
    o.position.copy(mid).sub(
      hip(a.pose)
        .lerp(rest, ease((u - 0.7) / 0.3))
        .applyQuaternion(o.quaternion),
    );
    return u >= 1;
  });
  o.rotation.set(0, yaw, 0);
  o.position.copy(place());
}

/** Thrown away: lands on the back with the boots to where it came from, or on its paws, and bounces once. `hit` is called at the first touch. */
export async function thrown(g, a, { to, time, high, yaw, spin = 0, act, hit }) {
  const r = a.rig,
    down = r.quad ? r.base() : flat(r),
    whirl = Math.abs(spin) >= 1,
    back = whirl ? {} : { hipR: [-0.95, 0, 0] }; // without turns he is halfway to his back at once
  await leap(g, a, {
    to,
    time,
    high,
    yaw,
    spin,
    act,
    pose: (u, t) =>
      u > 0.72 ? down : whirl && u > 0.24 && u < 0.6 ? tuck(r) : r.over(flail(r, t), back),
  });
  hit?.();
  if (r.quad) return settle(g, a, coil(r), down);
  await leap(g, a, {
    to,
    time: 0.36,
    high: 0.2 * a.scale,
    act,
    pose: (u) =>
      u > 0.5 ? down : r.over(down, { hipR: [-1.25, 0, 0], head: [0.6, 0, 0], jaw: 0.6 }),
  });
}
