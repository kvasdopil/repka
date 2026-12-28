/**
 * One step of a damped spring, exact, so that no frame is long enough to blow it up.
 * `w` is how stiff (radians a second), `z` how well it is held back: under 1 it swings past the mark.
 * Returns [a, b, c, d]: with `e` the distance from rest and `v` its speed, e' = a*e + b*v and v' = c*e + d*v.
 */
export function swing(w, z, dt) {
  const q = w * Math.sqrt(1 - z * z),
    f = Math.exp(-z * w * dt),
    c = f * Math.cos(q * dt),
    s = (f * Math.sin(q * dt)) / q;
  return [c + z * w * s, s, -w * w * s, c - z * w * s];
}

/** A number on a spring. */
export class Spring {
  constructor(w, z) {
    Object.assign(this, { w, z, x: 0, v: 0 });
  }
  step(goal, dt) {
    const [a, b, c, d] = swing(this.w, this.z, dt),
      e = this.x - goal,
      v = this.v;
    this.x = goal + a * e + b * v;
    this.v = c * e + d * v;
    return this.x;
  }
}

/** A point on a spring; `max` is as far as it gets from rest. */
export class Spring3 {
  constructor(w, z, max = Infinity) {
    this.max = max;
    this.axis = [new Spring(w, z), new Spring(w, z), new Spring(w, z)];
  }
  /** `goal` is a vector, the result goes to `out`. */
  step(goal, dt, out) {
    const [x, y, z] = this.axis;
    return out
      .set(x.step(goal.x, dt), y.step(goal.y, dt), z.step(goal.z, dt))
      .clampLength(0, this.max);
  }
  rest() {
    for (const s of this.axis) s.x = s.v = 0;
  }
}
