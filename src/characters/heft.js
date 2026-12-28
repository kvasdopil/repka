// What two hundred and eighty kilos do between poses: change legs, catch breath, shudder at every step, fight the iron.
// It is added on top of the pose. Feet and fists that hold something never move because of it.
import * as THREE from "three";
import { clamp, damp, OFF } from "../engine/rig.js";
import { Spring, Spring3 } from "../engine/spring.js";

const V3 = THREE.Vector3,
  GRIP = OFF.ex + 1,
  SHRUG = OFF.ex + 2;

/** Smooth and never quite the same. */
const drift = (t, o) =>
  Math.sin(t + o) * 0.55 + Math.sin(t * 1.63 + o * 2.3) * 0.3 + Math.sin(t * 2.71 + o * 4.1) * 0.15;

export class Heft {
  constructor(actor) {
    this.a = actor;
    this.o = actor.phase;
    this.still = 1; // nothing to do but stand
    this.puff = 0; // out of breath
    this.word = 0; // talking with his hands
    this.side = 1;
    this.trunk = new Spring(15, 0.4); // a blow from below, first in the trunk
    this.skull = new Spring(11, 0.35); // then in the head
    this.flesh = new Spring3(23, 0.16, 0.026);
    this.arms = new Spring3(8.5, 0.42, 0.13);
    this.jig = new V3();
    this.pull = new V3();
    this.vel = new V3();
    this.was = new V3();
  }

  /** A foot lands, or something heavy does: 1 is his own step at a run. */
  jolt(k) {
    this.trunk.v = Math.min(this.trunk.v + k * 9, 16);
  }

  /** Adds itself to pose `p` and gives back the breath, -1 to 1 and deeper when he is tired. */
  apply(p, dt, t) {
    const { a, o } = this,
      s = a.strain,
      from = ["L", "R"].map((x) => a.rig.shoulder(p, x)),
      free = 1 - p[GRIP],
      idle = a.script ? 0 : clamp(1 - Math.hypot(this.vel.x, this.vel.z) / 0.5);
    this.still = damp(this.still, idle, idle > this.still ? 1.6 : 9, dt);
    this.puff = damp(this.puff, s > 0.4 ? 1 : 0, s > 0.4 ? 0.5 : 0.16, dt);
    this.air = (this.air ?? o) + dt * (1.45 + s * 3.2 + this.puff * 2.1);
    const breath = Math.sin(this.air) * (1 + this.puff * 1.1);

    // he stands on one leg, thinks, and moves over to the other
    const w = Math.tanh(drift(t * 0.6, o) * 2.6) * this.still;
    p[OFF.hip] += w * 0.075;
    p[OFF.hip + 1] -= Math.abs(w) * 0.02;
    p[OFF.hipR + 1] += w * 0.09;
    p[OFF.hipR + 2] += w * 0.085;
    p[OFF.spine + 2] -= w * 0.12;
    p[OFF.chest + 1] -= w * 0.12;
    p[OFF.chest + 2] -= w * 0.02;
    p[OFF.head + 1] += drift(t * 0.5, o + 5) * 0.16 * this.still * (a.look3 ? 0.2 : 1);
    p[OFF.head + 2] += w * 0.04;

    // short of breath: the shoulders do the work
    p[OFF.chest] -= breath * 0.02 * this.puff;
    p[SHRUG] += breath * 0.2 * this.puff;
    p[OFF.head] += breath * 0.03 * this.puff;

    // the blow runs up the spine
    const hit = this.trunk.step(0, dt),
      nod = this.skull.step(hit * 1.5, dt);
    p[OFF.hip + 1] -= hit * 0.05;
    p[OFF.spine] += hit * 0.07;
    p[OFF.chest] += hit * 0.1;
    p[SHRUG] -= hit * 0.35;
    p[OFF.head] += nod * 0.13;

    // under the bar nothing stays where it is told
    const f = clamp((s - 0.3) / 0.6) * p[GRIP];
    if (f > 0) {
      p[OFF.hip] += f * 0.016 * drift(t * 4.6, o);
      p[OFF.hipR + 2] += f * 0.02 * drift(t * 3.9, o + 1);
      p[OFF.chest + 1] += f * 0.03 * drift(t * 3.4, o + 2);
      p[OFF.chest + 2] += f * 0.026 * drift(t * 4.2, o + 3);
      p[OFF.head + 1] += f * 0.11 * drift(t * 2.9, o + 4);
      p[OFF.head + 2] += f * 0.08 * drift(t * 3.7, o + 6);
      p[SHRUG] += f * 0.14 * drift(t * 5.5, o + 7);
    }

    // straining, the hands close by themselves
    for (const i of [OFF.curl, OFF.curl + 1]) p[i] += (1 - p[i]) * clamp((s - 0.4) / 0.4);
    this.speak(p, dt, t, free);

    // free hands go where the shoulders went, and a little later than the rest of him
    for (const [i, x] of ["L", "R"].entries()) {
      const d = a.rig.shoulder(p, x).sub(from[i]).multiplyScalar(0.9).add(this.pull);
      p[OFF["h" + x]] += d.x * free;
      p[OFF["h" + x] + 1] += d.y * free;
      p[OFF["h" + x] + 2] += d.z * free;
    }
    return breath;
  }

  /** A word gets a nod, a sentence gets a fist. */
  speak(p, dt, t, free) {
    const { a } = this,
      on = a.talking && !a.script ? 1 : 0;
    if (on && !this.on) this.side = -this.side;
    this.on = on;
    this.word = damp(this.word, on, on ? 5 : 3, dt);
    const k = this.word;
    if (k < 0.01) return;
    const beat = Math.sin(t * 5.1) * Math.sin(t * 1.7 + 1),
      x = this.side,
      h = OFF[x > 0 ? "hL" : "hR"];
    p[OFF.head] += k * (0.07 * beat + 0.05 * a.jaw);
    p[OFF.head + 2] += k * 0.06 * drift(t * 1.3, 2);
    p[OFF.chest + 1] -= k * x * (0.1 + 0.05 * beat);
    p[OFF.chest] += k * 0.04 * beat;
    // the fist comes up in front of the chest and hammers the words in
    const arm = a.rig.rest.armL,
      to = [
        x * (arm.x * 0.95 + 0.06 * drift(t * 1.6, 0)),
        arm.y - 0.26 + 0.12 * beat,
        0.56 + 0.08 * beat,
      ];
    for (const [i, g] of to.entries()) p[h + i] += (g - p[h + i]) * k * free;
    const f = OFF.curl + (x > 0 ? 0 : 1);
    p[f] += (1 - p[f]) * k;
  }

  /** After the bones are in place: what the flesh and the arms make of the last movement. */
  settle(dt) {
    const { a } = this,
      at = a.at("chest"),
      v = at.clone().sub(this.was).divideScalar(Math.max(dt, 1e-3));
    if (!this.was.lengthSq() || v.lengthSq() > 900) {
      v.copy(this.vel);
      this.flesh.rest();
      this.arms.rest();
    }
    const push = v
      .clone()
      .sub(this.vel)
      .divideScalar(Math.max(dt, 1 / 60))
      .clampLength(0, 60)
      .applyAxisAngle(new V3(0, 1, 0), -a.group.rotation.y)
      .negate();
    this.was.copy(at);
    this.vel.copy(v);
    this.flesh.step(push.clone().multiplyScalar(0.0011), dt, this.jig);
    this.arms.step(push.multiplyScalar(0.006), dt, this.pull);
    return this.jig;
  }
}
