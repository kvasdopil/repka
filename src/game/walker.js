// Moves an actor along a route, plants its feet and makes the ground regret it.
import { clamp, damp } from "../engine/rig.js";
import { groundH } from "../world/terrain.js";
import { biped, cycleLength, quadruped } from "./gait.js";

export const angle = (a) => {
  a = (a + Math.PI) % (Math.PI * 2);
  return (a < 0 ? a + Math.PI * 2 : a) - Math.PI;
};

export class Walker {
  constructor(game, actor, { speed = 1.75, stride = actor.rig.quad ? 0.2 : 0.3, weight = 1 } = {}) {
    Object.assign(this, { g: game, a: actor, speed, stride, weight });
    this.path = [];
    this.v = 0;
    this.ph = 0;
    this.run = 0;
    this.runs = false;
    this.face = null;
    this.idle = actor.base;
    this.turn = 0;
  }

  get moving() {
    return this.path.length > 0;
  }
  stop() {
    this.path = [];
    this.done?.(false);
    this.done = null;
  }

  /** Resolves true on arrival, false when another order comes first. */
  go(x, z, { run = false, face = null, direct = false } = {}) {
    this.done?.(false);
    this.done = null;
    const p = this.a.group.position;
    this.path = direct ? [[x, z]] : this.g.nav.route(p.x, p.z, x, z);
    this.runs = run;
    this.face = face;
    if (!this.path.length) {
      if (face !== null) this.path = [[p.x, p.z]];
      else return Promise.resolve(true);
    }
    return new Promise((r) => {
      this.done = r;
    });
  }

  place(x, z, heading = this.a.heading) {
    this.path = [];
    this.v = 0;
    this.a.heading = heading;
    this.a.group.position.set(x, groundH(x, z), z);
    this.a.group.rotation.y = heading;
    this.a.pose.set(this.idle);
  }

  step() {
    // a foot lands
    const a = this.a,
      side = this.ph % 1 < 0.5 ? "L" : "R",
      f = a.rig.wp["foot" + side].clone();
    f.y = 0;
    f.z += 0.05;
    a.group.localToWorld(f);
    f.y = groundH(f.x, f.z);
    const k = this.weight * a.scale * (0.55 + this.run * 0.35);
    this.g.fx.footfall(f, k, a.heading, a.scale);
  }

  update(dt) {
    const a = this.a,
      p = a.group.position,
      s = a.scale;
    let want = 0;
    if (this.path.length) {
      const [x, z] = this.path[0],
        dx = x - p.x,
        dz = z - p.z,
        d = Math.hypot(dx, dz),
        last = this.path.length === 1;
      if (d < (last ? 0.06 : 0.35)) {
        this.path.shift();
        if (!this.path.length && this.face !== null) this.settle = this.face;
        if (!this.path.length && this.face === null) {
          this.done?.(true);
          this.done = null;
        }
      } else {
        const to = Math.atan2(dx, dz),
          off = angle(to - a.heading);
        a.heading +=
          clamp(off, -1, 1) *
          Math.min(1, dt * (3.2 + this.run * 1.5)) *
          (Math.abs(off) > 1 ? 1.2 : 1);
        want =
          this.speed *
          (this.runs ? 1.9 : 1) *
          clamp(1.35 - Math.abs(off), 0.12, 1) *
          (last ? clamp(d / (0.5 * s), 0.25, 1) : 1);
      }
    } else if (this.settle !== undefined && this.settle !== null) {
      const off = angle(this.settle - a.heading);
      a.heading += off * Math.min(1, dt * 6);
      this.turn = Math.abs(off);
      if (this.turn < 0.03) {
        a.heading = this.settle;
        this.settle = null;
        this.turn = 0;
        this.done?.(true);
        this.done = null;
      }
    }
    this.v = damp(this.v, want, want > this.v ? 4 : 8, dt);
    this.run = damp(this.run, this.runs && want > 0 ? 1 : 0, 3, dt);
    if (this.path.length) {
      const [x, z] = this.path[0],
        m = Math.min(this.v * dt, Math.hypot(x - p.x, z - p.z)),
        h = Math.atan2(x - p.x, z - p.z);
      p.x += Math.sin(h) * m;
      p.z += Math.cos(h) * m;
    }
    p.y = damp(p.y, groundH(p.x, p.z), 12, dt);
    a.group.rotation.y = a.heading;
    const st = this.stride * (1 + this.run * 0.35),
      rate = this.v / (s * cycleLength(st)) + this.turn * 0.9;
    const walking = this.v > 0.06 || this.turn > 0.05;
    if (walking) {
      const before = Math.floor(this.ph * 2);
      this.ph += rate * dt;
      if (Math.floor(this.ph * 2) !== before) this.step();
      const q = clamp(this.v / (this.speed * 0.6), 0.15, 1),
        f = a.rig.quad ? quadruped : biped;
      a.to(f(a.rig, this.idle, this.ph, { stride: st * q, run: this.run }), 14, dt);
    } else if (this.free !== false) a.to(this.idlePose?.(dt) ?? this.idle, 6, dt);
  }
}
