// Two hundred and eighty kilos that go where they are told: they look first, turn after it and step slowly.
import { clamp, damp, OFF, poseLerp } from "../engine/rig.js";
import { groundH } from "../world/terrain.js";
import { brake, coil } from "./sprint.js";
import { angle, Walker } from "./walker.js";

const TOP = 2.3, // metres a second at a walk: less than two steps a second, which is what legs this long do
  CHARGE = 5.4, // and at a run, after a double click
  PUSH = 8, // how fast he gains speed
  GRIP = 15, // how hard the heels can hold
  TURN = 3.5, // radians a second: about face in a second
  TWIST = 20, // how fast a turn gets going and dies down
  STOP = 9, // the braking he plans for
  SLIDE = 0.1; // how far past a spot on the grass he is carried
const mix = (a, b, t) => a + (b - a) * t;

export class Runner extends Walker {
  constructor(game, actor, o) {
    super(game, actor, o);
    this.reset();
  }

  reset() {
    Object.assign(this, { vx: 0, vz: 0, wind: 0, skid: 0, stuck: 0, furrow: 0, forced: false });
    Object.assign(this, { lean: 0, leanV: 0, tip: 0, tipV: 0, fast: 0, spin: 0, look: 0 });
  }
  place(x, z, heading) {
    this.reset();
    super.place(x, z, heading);
    this.settle = null;
  }

  go(x, z, o) {
    const p = this.a.group.position,
      arrived = super.go(x, z, o);
    this.stuck = 0;
    this.forced = false;
    this.settle = null;
    if (this.path.length && Math.hypot(this.vx, this.vz) < 0.8 && this.left(p) > 2) {
      this.wind = o?.run ? 0.12 : 0;
    }
    return arrived;
  }

  /** Metres to go along the route. */
  left(p) {
    let d = 0,
      x = p.x,
      z = p.z;
    for (const [px, pz] of this.path) {
      d += Math.hypot(px - x, pz - z);
      x = px;
      z = pz;
    }
    return d;
  }

  step() {
    if (this.skid > 0.5) return; // heels in the soil make furrows, not steps
    const { a, g } = this,
      side = this.ph % 1 < 0.5 ? "L" : "R",
      f = a.rig.wp["foot" + side].clone();
    a.group.localToWorld(f);
    f.y = groundH(f.x, f.z);
    g.fx.footfall(f, a.scale * (0.55 + this.fast * 0.6), a.heading, a.scale, side === "L" ? 1 : -1);
    a.heft.jolt(0.45 + this.fast * 0.55);
  }

  arrive() {
    this.path = [];
    if (this.face !== null) {
      this.settle = this.face;
      return;
    }
    this.done?.(true);
    this.done = null;
  }

  /** Turns him by what is left of `off`: so much flesh does not turn at once, nor stop at once. */
  swing(off, dt) {
    const want = clamp(off * 5.5, -TURN, TURN);
    this.spin += clamp(want - this.spin, -TWIST * dt, TWIST * dt);
    this.a.heading += this.spin * dt;
    this.look = off;
  }

  /** One small step of physics: what he wants, what his mass allows. */
  move(dt) {
    const { a, g } = this,
      p = a.group.position,
      v = Math.hypot(this.vx, this.vz);
    let wx = 0,
      wz = 0,
      hold = GRIP;
    if (this.wind > 0) {
      this.wind -= dt;
      if (this.wind <= 0) {
        g.particles.dust(p, 16, 0.9);
        g.sound.thud(0.9);
        g.sound.whoosh(0.5);
        g.cam.shake(0.3);
      }
    } else if (this.path.length) {
      // a corner may be cut once nothing stands between him and the one after it
      while (this.path.length > 1) {
        const [[ax, az], [bx, bz]] = this.path,
          d = Math.hypot(ax - p.x, az - p.z);
        if (d > 0.1 && (d > 0.4 + v * 0.1 || !g.nav.clear(p.x, p.z, bx, bz))) break;
        this.path.shift();
        this.forced = false;
      }
      const [x, z] = this.path[0],
        dir = Math.atan2(x - p.x, z - p.z),
        carried = this.face === null ? SLIDE : 0,
        left = this.left(p);
      const off = Math.abs(angle(dir - a.heading));
      if (left < 0.09 + v * dt) {
        if (!carried) {
          p.x = x;
          p.z = z;
          this.vx = this.vz = 0;
        }
        this.arrive();
      } else {
        const want =
          Math.min(this.runs ? CHARGE : TOP, Math.sqrt(2 * STOP * (left + carried))) *
          clamp(1.3 - off * 0.75, 0.1, 1);
        wx = Math.sin(dir) * want;
        wz = Math.cos(dir) * want;
        if (want > v) hold = PUSH;
        this.swing(angle(dir - a.heading), dt);
      }
      // wedged between a well and a grandmother: walk the route on rails
      // (somebody who is still turning round is slow as well, and not stuck)
      this.stuck = v < 0.3 && off < 0.8 ? this.stuck + dt : 0;
      if (this.stuck > 0.35) this.forced = true;
    } else if (v > 0.05) hold = STOP;

    const dx = wx - this.vx,
      dz = wz - this.vz,
      d = Math.hypot(dx, dz),
      m = Math.min(1, (hold * dt) / (d || 1));
    this.vx += dx * m;
    this.vz += dz * m;
    this.slide(dt);

    // the torso hangs on a spring behind the hips
    const s = Math.sin(a.heading),
      c = Math.cos(a.heading),
      ax = (dx * m) / dt,
      az = (dz * m) / dt,
      along = ax * s + az * c,
      across = ax * c - az * s;
    // he leans into a start; a stop is taken with the legs, bowing at every one looks drunk
    this.leanV += ((clamp(along * 0.008, -0.02, 0.1) - this.lean) * 90 - this.leanV * 17) * dt;
    this.lean += this.leanV * dt;
    this.tipV += ((clamp(-across * 0.012, -0.12, 0.12) - this.tip) * 90 - this.tipV * 12) * dt;
    this.tip += this.tipV * dt;
    const braking = this.runs && along < -5.5 && v > 1.6; // only a charge ends in a skid
    if (braking && this.skid < 0.05 && v > 2.4) g.sound.skid(clamp(v / 6));
    this.skid = damp(this.skid, braking ? 0.7 : 0, braking ? 16 : 10, dt);
    this.fast = damp(this.fast, clamp((v - 1.2) / 3), 9, dt);
    this.v = Math.hypot(this.vx, this.vz);
    this.run = damp(this.run, this.runs ? clamp((this.v - 2.2) / 1.6) : 0, 9, dt);
    if (this.v > 0.8 && this.skid > 0.4) this.plough(dt);
    if (this.runs && this.top > 3 && this.v < 0.4) {
      // all of him has finally arrived
      g.sound.thud(1);
      g.cam.shake(0.35);
      g.particles.dust(p, 12, 0.8);
      g.fx.hop(p, 1.6);
      a.heft.jolt(0.7);
      this.top = 0;
    }
    this.top = this.v < 0.4 ? 0 : Math.max((this.top ?? 0) - dt * 2, this.v);
  }

  /** Walls take the speed that points at them. */
  slide(dt) {
    const p = this.a.group.position,
      { nav } = this.g,
      open = (x, z) => nav.free(...nav.cell(x, z));
    if (this.forced && this.path.length) {
      const [x, z] = this.path[0],
        d = Math.hypot(x - p.x, z - p.z) || 1,
        k = Math.min(1, (2 * dt) / d);
      p.x += (x - p.x) * k;
      p.z += (z - p.z) * k;
      return;
    }
    const x = p.x + this.vx * dt,
      z = p.z + this.vz * dt;
    if (open(x, z) || !open(p.x, p.z)) {
      p.x = x;
      p.z = z;
      return;
    }
    const lostX = !open(x, p.z),
      lostZ = !open(p.x, z),
      hit = Math.hypot(lostX ? this.vx : 0, lostZ ? this.vz : 0);
    if (lostX) this.vx = 0;
    else p.x = x;
    if (lostZ) this.vz = 0;
    else if (lostX) p.z = z;
    if (hit > 2.2) {
      this.g.sound.boom(0.35);
      this.g.cam.shake(0.5);
      this.g.fx.hop(p, 2);
      this.leanV += 2.4;
      this.a.heft.jolt(1.2);
    }
  }

  /** Two furrows and a wall of dirt. */
  plough(dt) {
    const { a, g } = this;
    this.furrow += this.v * dt;
    if (this.furrow < 0.14) return;
    this.furrow = 0;
    for (const side of "LR") {
      const f = a.rig.wp["foot" + side].clone();
      a.group.localToWorld(f);
      f.y = groundH(f.x, f.z);
      g.decals.put(f, 0.13 * a.scale, 0, 0.24 * a.scale, Math.atan2(this.vx, this.vz));
      g.particles.dust(f, 3, 0.6 + this.v * 0.1);
    }
  }

  /** One small step of a turn on the spot, once he has arrived. */
  square(dt) {
    const { a } = this;
    this.turn = 0;
    if (this.path.length) return;
    if ((this.settle ?? null) === null || this.v >= 0.4) {
      this.spin = this.look = 0;
      return;
    }
    const off = angle(this.settle - a.heading);
    this.swing(off, dt);
    this.turn = Math.abs(off);
    if (this.turn < 0.03) {
      a.heading = this.settle;
      this.settle = null;
      this.turn = 0;
      this.done?.(true);
      this.done = null;
    }
  }

  update(dt) {
    const a = this.a,
      p = a.group.position,
      r = a.rig;
    // in steps this small whatever the frame is: in one of 0.4 s he would swing past the mark for ever, and nobody would arrive
    for (let n = Math.ceil(dt / 0.02), i = 0; i < n; i++) {
      this.move(dt / n);
      this.square(dt / n);
    }
    this.gaze = damp(this.gaze ?? 0, clamp(this.look, -0.9, 0.9), 7, dt);
    p.y = damp(p.y, groundH(p.x, p.z), 14, dt);
    a.group.rotation.y = a.heading;
    this.g.cam.lead.set(this.vx, 0, this.vz);

    const shaken = Math.abs(this.lean) + Math.abs(this.tip) > 0.012 || this.skid > 0.03,
      walking = this.v > 0.08 || this.turn > 0.05;
    let pose = null;
    if (this.wind > 0) pose = coil(r);
    else if (walking) {
      pose = this.stepping(dt * (1 - this.skid * 0.9));
    } else if (shaken) pose = Float32Array.from(this.idle);
    if (!pose) {
      this.stand(this.idlePose?.(dt) ?? this.idle, this.pace ?? 4.2, dt);
      return;
    }
    if (this.skid > 0.02) pose = poseLerp(pose, brake(r), this.skid);
    pose[OFF.hipR] += this.lean;
    pose[OFF.hipR + 2] += this.tip;
    pose[OFF.spine] += this.lean * 0.6;
    pose[OFF.spine + 2] += this.tip * 0.5;
    pose[OFF.head] -= this.lean * 0.9;
    // the eyes go first, the chest follows them, the feet come last
    pose[OFF.head + 1] += this.gaze * 0.6;
    pose[OFF.neck + 1] += this.gaze * 0.25;
    pose[OFF.chest + 1] += this.gaze * 0.3;
    pose[OFF.hip + 2] += this.lean * 0.12;
    // arms this heavy come after the legs, not with them
    if (walking) a.to(pose, mix(10, 20, this.run), dt, 60 * this.sure);
    else this.stand(pose, 7, dt);
  }
}
