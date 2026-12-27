// Game time. Everything scripted runs on it, so slow motion, pauses and automated runs all behave.
import { ease } from "../engine/rig.js";

export class Clock {
  constructor() {
    this.jobs = new Set();
  }

  /** Runs `f(dt, elapsed)` every frame until it returns true; resolves then. */
  loop(f) {
    return new Promise((done) => {
      this.jobs.add({ f, t: 0, done });
    });
  }

  wait(s) {
    return this.loop((_, t) => t >= s);
  }
  until(test) {
    return this.loop(() => test());
  }

  /** Calls `f(k)` with k going 0 → 1 over `s` seconds. */
  tween(s, f, shape = ease) {
    return this.loop((_, t) => {
      const k = Math.min(1, t / s);
      f(shape(k), k);
      return k >= 1;
    });
  }

  update(dt) {
    for (const j of this.jobs) {
      j.t += dt;
      if (j.f(dt, j.t)) {
        this.jobs.delete(j);
        j.done();
      }
    }
  }
}
