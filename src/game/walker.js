// Moves an actor along a route, plants its feet and makes the ground regret it.
import { clamp, damp, OFF } from "../engine/rig.js";
import { groundH } from "../world/terrain.js";
import { biped, cycleLength, pace, quadruped } from "./gait.js";

export const angle = (a) => {
  a = (a + Math.PI) % (Math.PI * 2);
  return (a < 0 ? a + Math.PI * 2 : a) - Math.PI;
};

export class Walker {
  constructor(game, actor, { speed = 1.75, stride = 0.2, weight = 1 } = {}) {
    Object.assign(this, { g: game, a: actor, speed, stride, weight });
    // `stride` is for beasts; on two legs the speed decides
    this.path = [];
    this.v = 0;
    this.ph = 0;
    this.run = 0;
    this.runs = false;
    this.face = null;
    this.idle = actor.base;
    this.turn = 0; // how far he still has to turn on the spot
    this.gait = 0; // the speed his legs are at, body lengths a second
    this.sure = 0; // how long he has been walking: 0 just setting off, 1 in step
    this.faced = actor.heading; // which way he looked a frame ago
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
    this.settle = null; // a new order: forget which way the last one ended
    if (!this.path.length) {
      if (face !== null) this.path = [[p.x, p.z]];
      else return Promise.resolve(true);
    }
    return new Promise((r) => {
      this.done = r;
    });
  }

  /** Turn on the spot to whoever is watching, unless he has somewhere to go or to look. */
  faceLens() {
    if (this.path.length || (this.settle ?? null) !== null) return;
    const p = this.a.group.position,
      c = this.g.cam.pos,
      to = Math.atan2(c.x - p.x, c.z - p.z);
    if (Math.abs(angle(to - this.a.heading)) > 0.2) this.settle = to; // less than that is not worth a step
  }

  place(x, z, heading = this.a.heading) {
    this.path = [];
    this.v = this.gait = this.sure = 0;
    this.settle = null;
    this.a.heading = this.faced = heading;
    this.a.group.position.set(x, groundH(x, z), z);
    this.a.group.rotation.y = heading;
    this.a.snap(this.idle);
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
    this.turn = 0;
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
    if (this.v > 0.06 || this.turn > 0.05) {
      if (a.rig.quad) {
        const st = this.stride * (1 + this.run * 0.35),
          q = clamp(this.v / (this.speed * 0.6), 0.15, 1);
        this.advance(this.v / (s * cycleLength(st)) + this.turn * 0.9, dt);
        a.to(quadruped(a.rig, this.idle, this.ph, { stride: st * q }), 14, dt);
      } else a.to(this.stepping(dt), 14, dt, 60 * this.sure);
    } else this.stand(this.idlePose?.(dt) ?? this.idle, 6, dt);
  }

  advance(rate, dt) {
    const before = Math.floor(this.ph * 2);
    this.ph += rate * dt;
    if (Math.floor(this.ph * 2) !== before) this.step();
  }

  /** The next pose of somebody on two legs who is on the move, or turning on the spot. */
  stepping(dt) {
    const { a } = this,
      u = this.v / a.scale;
    // the first thing a foot does is leave the ground, and it is the other foot each time
    if (!this.sure) {
      this.ph = Math.floor(this.ph) + (this.ph % 1 < 0.5 ? 0.62 : 1.12);
      this.held = [true, true];
    }
    this.sure = Math.min(1, this.sure + dt * 6);
    this.gait = damp(this.gait, u, 10, dt);
    const { len, laps, duty } = pace(a.rig, this.gait, this.run);
    this.advance(Math.min(u / Math.max(len, 0.25), laps * 1.6) + Math.min(this.turn, 1) * 0.9, dt);
    const p = biped(a.rig, this.idle, this.ph, this.gait, this.run, a.moves?.walk),
      now = a.pose;
    const by = clamp(angle(a.heading - this.faced), -0.3, 0.3);
    this.faced = a.heading;
    for (const [i, f] of [OFF.fL, OFF.fR].entries()) {
      const down = (this.ph + i / 2) % 1 < duty;
      this.held[i] &&= down;
      if (down) this.pivot(i, by, p);
      if (down) p[f] = now[f];
      // the foot he pushes off with stays where it stood until it is picked up
      if (this.held[i]) p[f + 2] = now[f + 2] = Math.max(now[f + 2] - u * dt, -0.45);
      // while his legs change pace a foot may have some way to go: it steps there, it is never dragged
      p[f + 1] += 0.6 * Math.max(0, Math.abs(p[f + 2] - now[f + 2]) - 0.05);
    }
    return p;
  }

  /** The body turns over a sole that stands: it stays put while the ankle lets it, then it is picked up or dragged. */
  pivot(i, by, goal) {
    const now = this.a.pose,
      f = i ? OFF.fR : OFF.fL,
      t = (i ? OFF.tR : OFF.tL) + 1,
      yaw = clamp(now[t] - by, goal[t] - 0.7, goal[t] + 0.7),
      turned = now[t] - yaw,
      [x, z] = [now[f], now[f + 2]],
      side = i ? -1 : 1;
    now[t] = goal[t] = yaw;
    now[f] = side * Math.max(0.03, side * (x * Math.cos(turned) - z * Math.sin(turned)));
    now[f + 2] = x * Math.sin(turned) + z * Math.cos(turned);
  }

  /** Back to standing: a foot that has to move is picked up, not dragged. */
  stand(pose, k, dt) {
    this.faced = this.a.heading;
    this.sure = this.gait = 0;
    if (this.free === false) return;
    const now = this.a.pose,
      goal = Float32Array.from(pose);
    if (!this.a.rig.quad)
      for (const f of [OFF.fL, OFF.fR])
        goal[f + 1] +=
          0.45 * Math.max(0, Math.hypot(now[f] - goal[f], now[f + 2] - goal[f + 2]) - 0.02);
    this.a.to(goal, k, dt);
  }
}
