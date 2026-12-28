// Fingers. Every one of them has a number: -1 straight, 0 the way the sculptor left it, 1 closed around the bar.
import * as THREE from "three";
import { damp } from "./rig.js";

const V3 = THREE.Vector3,
  Q = THREE.Quaternion;
const FINGERS = ["thumb", "index", "middle", "ring", "pinky"];
// how far each joint has turned from the line of the forearm towards the palm, in degrees, and how far the finger leans to the thumb
const FIST = {
    index: [[64, 160, 232], 0.02],
    middle: [[70, 166, 238], 0],
    ring: [[74, 170, 242], -0.02],
    pinky: [[78, 174, 246], -0.04],
  },
  FLAT = {
    index: [[2, 6, 10], 0.16],
    middle: [[0, 4, 8], 0.03],
    ring: [[2, 6, 10], -0.1],
    pinky: [[6, 12, 16], -0.28],
  },
  // claws would go through the palm: thumb and index meet at their tips, the others only bend
  CLAWS = {
    index: [[19, 60, 90], 0.01],
    middle: [[42, 98, 150], 0],
    ring: [[50, 106, 158], -0.02],
    pinky: [[58, 112, 164], -0.04],
  },
  // the thumb lies across the closed fingers; [along the forearm, to the back of the hand, to the thumb's side]
  THUMB = {
    fist: [
      [0.72, -0.42, 0.55],
      [0.66, -0.72, -0.2],
      [0.2, -0.6, -0.78],
    ],
    claws: [
      [0.8, -0.19, 0.57],
      [0.66, -0.64, 0.4],
      [0.7, -0.7, -0.16],
    ],
    flat: [
      [0.62, -0.25, 0.74],
      [0.78, -0.1, 0.62],
      [0.86, -0.05, 0.5],
    ],
  };

const m4 = new THREE.Matrix4();
/** Turns `a` into `b` and keeps `side` where it was, so that a finger does not roll. */
function swing(a, b, side) {
  const frame = (d) => {
    const y = side.clone().addScaledVector(d, -side.dot(d)).normalize();
    return new Q().setFromRotationMatrix(m4.makeBasis(d, y, new V3().crossVectors(d, y)));
  };
  return frame(b).multiply(frame(a).invert());
}

export class Hands {
  static has = (rig) => !!rig.b.index0L;

  constructor(rig) {
    this.sides = ["L", "R"].map((s) => this.side(rig, s));
  }

  side(rig, s) {
    const R = rig.rest,
      along = rig.limb["arm" + s].lo.clone().normalize(),
      thumbwards = new V3(0, 0, 1),
      back = thumbwards.clone().cross(along);
    if (back.y < 0) back.negate();
    const dir = (x, y, z) =>
      new V3()
        .addScaledVector(along, x)
        .addScaledVector(back, y)
        .addScaledVector(thumbwards, z)
        .normalize();
    const curl = (deg, lean) => {
      const a = (deg * Math.PI) / 180;
      return dir(Math.cos(a), -Math.sin(a), lean);
    };
    return FINGERS.map((f) => {
      const names = [0, 1, 2].map((i) => f + i + s),
        ends = [...names.map((n) => R[n]), new V3(...rig.meta.tips[f + s])],
        rest = names.map((_, i) => ends[i + 1].clone().sub(ends[i]).normalize());
      const local = (to) => {
        const world = rest.map((d, i) => swing(d, to[i], f === "thumb" ? back : thumbwards));
        return world.map((q, i) => (i ? world[i - 1].clone().invert().multiply(q) : q));
      };
      const [fist, flat] =
        f === "thumb"
          ? [rig.meta.hold ? THUMB.claws : THUMB.fist, THUMB.flat].map((t) =>
              local(t.map((d) => dir(...d))),
            )
          : [(rig.meta.hold ? CLAWS : FIST)[f], FLAT[f]].map(([a, lean]) =>
              local(a.map((x) => curl(x, lean))),
            );
      return { bones: names.map((n) => rig.b[n]), fist, flat, now: 0 };
    });
  }

  /** How far the left and the right hand are closed. `out` names a finger that stays straight, such as "pinkyR". */
  update(left, right, out, dt) {
    for (const [i, closed] of [left, right].entries())
      for (const [j, f] of this.sides[i].entries()) {
        f.now = damp(f.now, out === FINGERS[j] + "LR"[i] ? -1 : closed, 12 - j, dt); // not all at once
        const to = f.now < 0 ? f.flat : f.fist;
        for (const [n, b] of f.bones.entries())
          b.quaternion.identity().slerp(to[n], Math.abs(f.now));
      }
  }
}
