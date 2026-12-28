// What Ded pulls by: his arms do not reach the turnip, so while he holds its young leaves, their stalks are as long as a rope.
import * as THREE from "three";
import { GOLDEN, Greenery, ROUND, turnipLeaves } from "../characters/leaves.js";

const V3 = THREE.Vector3,
  UP = new V3(0, 1, 0),
  STALKS = 7,
  THICK = 0.026, // of one stalk
  LEAF = 1.0,
  CUT = 0.2, // the share of a leaf that the long stalk stands in for
  // rings of a stalk from the turnip to the lower fist, then to the upper one, then to where the leaves spread
  REACH = 20,
  GRIP = 4,
  BEND = 6,
  RINGS = REACH + GRIP + BEND,
  SPREAD = 0.2; // metres of that last part

/** From the turnip to the lower fist when the stalks are taut, and from fist to fist, in metres of the yard. */
export const ROPE = 1.85,
  APART = 0.27;

/** How far a stalk is from the middle of the bunch: loose on the way, tight in the fists. */
const loose = (j) => {
  if (j >= REACH) return 0.034 + 0.02 * Math.max(0, (j - REACH - GRIP) / BEND);
  const u = j / REACH;
  return 0.034 + 0.036 * (1 - u) + 0.022 * Math.sin(u * Math.PI);
};

export class Stalks {
  constructor(g) {
    this.g = g;
    const green = new Greenery(),
      ring = [], // of every point
      high = (j) => (j / RINGS) * (ROPE + APART + SPREAD);
    // built straight along y
    for (let i = 0; i < STALKS; i++) {
      const turn = i * GOLDEN,
        age = i / (STALKS - 1),
        out = new V3(Math.sin(turn), 0, Math.cos(turn)).multiplyScalar(i ? 1 : 0), // one goes through the middle
        at = (j) => out.clone().multiplyScalar(loose(j)).setY(high(j)),
        rings = Array.from({ length: RINGS + 1 }, (_, j) => ({
          p: at(j),
          side: new V3(1, 0, 0),
          up: new V3(0, 0, 1),
          r: THICK * (1.15 - 0.25 * (j / RINGS)),
          // the stalk in the picture is short: up it and down again
          v: 0.03 + 0.15 * Math.abs((((j / RINGS) * 9 + i * 0.37) % 2) - 1),
        }));
      green.tube(rings, i);
      for (const j of rings.keys()) for (let q = 0; q <= ROUND; q++) ring.push(j);
      green.leaf(at(RINGS), {
        i,
        turn,
        L: LEAF * (0.88 + 0.2 * Math.abs(Math.sin(i * 5.3))),
        lean: 0.2 + age * 0.75,
        droop: 0.5 + age * 0.9,
        from: CUT,
      });
      while (ring.length < green.pos.length / 3) ring.push(RINGS);
    }
    const m = (this.mesh = green.mesh()),
      { position, normal } = m.geometry.attributes;
    m.frustumCulled = false;
    this.ring = ring;
    this.pos = Float32Array.from(position.array);
    for (const [i, j] of ring.entries()) this.pos[i * 3 + 1] -= high(j);
    this.normal = Float32Array.from(normal.array);
    this.frames = Array.from({ length: RINGS + 1 }, () => ({
      p: new V3(),
      x: new V3(),
      y: new V3(),
      z: new V3(),
    }));
    // the old leaves that hang outside are nobody's to hold
    this.old = turnipLeaves(0.8, 8);
    this.old.position.copy(g.W.leaves.position);
    g.W.turnip.add(this.old);
    g.app.scene.add(m);
  }

  show(on) {
    this.mesh.visible = this.old.visible = on;
    this.g.W.leaves.visible = !on;
  }

  /** Leads the stalks out of the turnip and through both fists, `low` and `high`; the leaves lean away from him. */
  update(low, high, away) {
    const { frames } = this,
      root = this.g.W.leaves.getWorldPosition(new V3()),
      grip = high.clone().sub(low),
      hold = grip.clone().normalize(),
      far = low.distanceTo(root),
      // a slack stalk leaves the turnip upright, a taut one goes straight to the hands
      slack = Math.min(1, Math.max(0, (ROPE - far) / 0.4)),
      a = low
        .clone()
        .sub(root)
        .normalize()
        .lerp(UP, 0.25 + 0.5 * slack)
        .normalize()
        .multiplyScalar(far * 0.36)
        .add(root),
      b = low.clone().addScaledVector(hold, -far * 0.3),
      way = new THREE.CubicBezierCurve3(root, a, b, low),
      tip = UP.clone().addScaledVector(away, 0.45).normalize();
    for (const [j, f] of frames.entries()) {
      if (j <= REACH) {
        way.getPoint(j / REACH, f.p);
        way.getTangent(j / REACH, f.y);
      } else if (j <= REACH + GRIP) {
        f.p.copy(low).addScaledVector(grip, (j - REACH) / GRIP);
        f.y.copy(hold);
      } else {
        f.y
          .copy(hold)
          .lerp(tip, (j - REACH - GRIP) / BEND)
          .normalize();
        f.p.copy(frames[j - 1].p).addScaledVector(f.y, SPREAD / BEND);
      }
      f.z.set(0, 0, 1).addScaledVector(f.y, -f.y.z).normalize();
      f.x.crossVectors(f.y, f.z);
    }
    const { position, normal } = this.mesh.geometry.attributes;
    for (const [i, j] of this.ring.entries()) {
      const { p, x, y, z } = frames[j],
        [a, b, c] = this.pos.subarray(i * 3, i * 3 + 3),
        [n, o, q] = this.normal.subarray(i * 3, i * 3 + 3);
      position.setXYZ(
        i,
        p.x + x.x * a + y.x * b + z.x * c,
        p.y + x.y * a + y.y * b + z.y * c,
        p.z + x.z * a + y.z * b + z.z * c,
      );
      normal.setXYZ(
        i,
        x.x * n + y.x * o + z.x * q,
        x.y * n + y.y * o + z.y * q,
        x.z * n + y.z * o + z.z * q,
      );
    }
    position.needsUpdate = normal.needsUpdate = true;
  }
}
