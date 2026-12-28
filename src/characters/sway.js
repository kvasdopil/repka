// What hangs from a bone and arrives late: hair, a beard, torn cloth.
import * as THREE from "three";
import { Spring3 } from "../engine/spring.js";

const V3 = THREE.Vector3,
  UP = new V3(0, 1, 0);

// stiff, held: the spring; drag: how far a metre a second pulls it; hang: how much it falls when the bone tilts; wall, floor: how far back and down it may go
export const KINDS = {
  hair: { stiff: 7.75, held: 0.32, drag: 0.092, max: 0.4, hang: 0.34, floor: -0.12 },
  beard: { stiff: 6.4, held: 0.26, drag: 0.07, max: 0.3, hang: 0.34, wall: -0.03 },
  cloth: { stiff: 9, held: 0.3, drag: 0.026, max: 0.11, hang: 0.2 },
};

export class Sway {
  constructor(bone, kind) {
    const k = (this.k = KINDS[kind]);
    this.bone = bone;
    this.spring = new Spring3(k.stiff, k.held, k.max);
    this.vel = new V3();
    this.off = new V3();
  }

  /** Offset of the tips in the bone's own space. */
  update(dt) {
    const at = this.bone.getWorldPosition(new V3()),
      v = this.vel
        .copy(at)
        .sub((this.last ??= at.clone()))
        .divideScalar(Math.max(dt, 1e-3));
    this.last.copy(at);
    if (v.lengthSq() > 900) v.set(0, 0, 0); // he was put somewhere else, not thrown there
    const { drag, hang, wall = -9, floor = -9 } = this.k,
      inv = this.bone.getWorldQuaternion(new THREE.Quaternion()).invert(),
      fall = UP.clone().negate().applyQuaternion(inv).add(UP).multiplyScalar(hang);
    this.spring.step(v.clone().multiplyScalar(-drag), dt, this.off);
    this.off.applyQuaternion(inv).add(fall);
    this.off.z = Math.max(this.off.z, wall);
    this.off.y = Math.max(this.off.y, floor); // or it goes through the chest
    return this.off;
  }
}
