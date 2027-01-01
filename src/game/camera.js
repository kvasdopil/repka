// The camera operator: a long lens that follows, sits down for dialogue and shakes when something heavy lands.
import * as THREE from "three";
import { calm } from "../engine/calm.js";
import { clamp, damp } from "../engine/rig.js";
import { Spring } from "../engine/spring.js";
import { groundH } from "../world/terrain.js";
import { sunward } from "./sunward.js";
import { travel } from "./travel.js";

const V3 = THREE.Vector3,
  LEAN = 0.07; // of the way to whoever strains, when he gives everything

export class CameraRig {
  constructor(app) {
    this.app = app;
    this.pos = new V3(0, 2, 12);
    this.at = new V3(0, 1.6, 0);
    this.fov = 34;
    this.goalRoll = 0;
    this.goalPos = this.pos.clone();
    this.goalAt = this.at.clone();
    this.goalFov = 34;
    this.speed = 3;
    this.shot = null;
    this.trauma = 0;
    this.heel = new Spring(18, 0.8); // what a step does to the tripod: one soft dip that does not swing back
    this.kick = new Spring(16, 0.42); // a blow makes the lens blink closer
    this.side = 1;
    this.rumble = 0;
    this.effort = 0; // how far a mini-game is: the lens leans in with whoever strains
    this.lean = 0;
    this.age = 0; // seconds since the shot began
    this.aperture = 0.25;
    this.blur = true; // a slow machine does without, in every shot
    this.offset = 0;
    this.roll = 0;
    this.wide = 1;
    this.people = () => [];
    this.walls = () => false;
    this.sight = null; // src/game/sight.js
    this.lead = new V3();
  }

  /**
   * Stop following and hold a shot. `cut` jumps there. With `from` the lens travels into it for `over` seconds
   * (src/game/travel.js); `roll` tilts the horizon, `hand` is how much of a man with a camera there is in it.
   */
  frame(
    pos,
    at,
    fov = 34,
    { speed, cut = false, aperture = 0.5, follow, from, over, shape, roll, hand = 0.3 } = {},
  ) {
    this.shot = {
      pos: new V3(...pos),
      at: new V3(...at),
      fov,
      aperture,
      follow,
      from,
      over,
      shape,
      roll,
      hand,
    };
    this.age = 0;
    this.speed = speed ?? (from ? 14 : 2.5);
    if (cut) this.jump();
  }

  /** A close-up of someone, from a low angle, a little off their nose. `stay` never goes round to the other side. */
  face(
    actor,
    {
      side,
      stay,
      dist = 2.3,
      up = -0.1,
      cut = true,
      fov = 26,
      chest = 0.16,
      speed = 1.2,
      ...o
    } = {},
  ) {
    const s = actor.scale,
      head = actor.headAt(),
      g = actor.gaze();
    side ??= Math.cos(g + 0.5) > Math.cos(g - 0.5) ? 1 : -1; // stay on the sunny side of the yard
    const upright = this.portrait(),
      far = dist * s * (upright ? 0.74 : 1) * (actor.look.face ?? 1),
      at = [head.x, head.y - chest * s, head.z],
      { turn: swing = 0, back = 1 } = o.from ?? {},
      spot = (k, near, a = 0) => {
        const [x, z] = [Math.sin, Math.cos].map((f) => f(g + k * side + a) * far * near);
        return [head.x + x, head.z + z];
      },
      sees = ([x, z]) => this.clear(actor, head, x, z, { y: high(x, z) }),
      high = (x, z) => Math.max(groundH(x, z) + 0.35, head.y + up * s),
      // a face from closer by is still a face, the back of a head is not
      front = [0.5, -0.5, 0.72, -0.72, 0.95, -0.95, 1.2, -1.2],
      tries = [1, 0.66].flatMap((near) => front.map((k) => [k, near]));
    for (const k of [1.6, -1.6, 2.1, -2.1]) tries.push([k, 1]);
    const [turn, near] = tries.find(([k, n]) => {
        if (stay && k < 0) return false;
        return sees(spot(k, n)) && (!o.from || sees(spot(k, n * back, swing))); // and where the move begins
      }) ?? [0.5, 1],
      [x, z] = spot(turn, near);
    this.frame([x, high(x, z), z], at, (upright ? fov * 1.95 : fov) / near ** 0.9, {
      cut,
      aperture: 1.1,
      speed: o.from ? 14 : speed,
      ...o,
    });
    Object.assign(this.shot, { key: 1.7, shadow: 6.5, focus: actor.group.position });
  }

  /** Nobody else's shoulders and nothing solid between the lens and the face; `but` may be there. */
  clear(actor, head, x, z, { y = head.y, but } = {}) {
    if (this.walls(x, z) || this.sight?.free(head, new V3(x, y, z)) === false) return false;
    const dx = x - head.x,
      dz = z - head.z,
      l2 = dx * dx + dz * dz;
    return this.people().every((o) => {
      if (o === actor || o === but || !o.group.visible) return true;
      const p = o.group.position,
        t = Math.min(1, ((p.x - head.x) * dx + (p.z - head.z) * dz) / l2);
      if (Math.hypot(p.x - x, p.z - z) < 1.05 * o.scale) return false; // the lens itself would be under somebody's skin
      if (t < 0) return true; // however close, he is on the far side of the face
      return Math.hypot(p.x - head.x - dx * t, p.z - head.z - dz * t) > 0.72 * o.scale;
    });
  }

  /**
   * The shot that is on moves on for `over` seconds: `turn` radians round what it looks at, to `back` times the
   * distance, `up` metres higher. The operator is never in slow motion, so in one of those this goes round a statue.
   */
  move({ turn = 0, back = 1, up = 0 }, over = 2, shape) {
    const s = this.shot;
    if (!s || calm.matches) return;
    this.solve();
    const at = this.goalAt.clone(),
      d = this.goalPos.clone().sub(at),
      a = Math.atan2(d.x, d.z) + turn,
      r = Math.hypot(d.x, d.z) * back,
      [x, z] = [at.x + Math.sin(a) * r, at.z + Math.cos(a) * r];
    s.pos.set(x, Math.max(this.goalPos.y + up, groundH(x, z) + 0.35), z);
    s.at.copy(at);
    Object.assign(s, { fov: this.goalFov, over, shape });
    s.from = { turn: -turn, back: 1 / back, up: this.goalPos.y - s.pos.y };
    this.age = 0;
    this.speed = 14;
  }

  release(speed = 2.2) {
    this.shot = null;
    this.speed = speed;
  }
  portrait() {
    return this.app.camera.aspect < 0.9;
  }
  shake(k) {
    this.trauma = Math.min(1.4, this.trauma + k) * (calm.matches ? 0.35 : 1);
    if (k > 0.1) this.punch(k * 0.6);
  }
  /** The lens jumps closer and swings back. */
  punch(k) {
    if (!calm.matches) this.kick.v = Math.min(3.4, this.kick.v + k * 2.2);
  }
  /** Somebody heavy puts a foot down; `side` is 1 for the left one. */
  thump(k, side) {
    this.heel.v = Math.max(-3, this.heel.v - k * 0.2 * (calm.matches ? 0.35 : 1));
    this.side = side;
  }
  jump() {
    this.solve();
    this.pos.copy(this.goalPos);
    this.at.copy(this.goalAt);
    this.fov = this.goalFov;
    this.roll = this.goalRoll;
    // the focus is there already: a line of one word is over before a lens would find it
    const L = this.app.cinema.look;
    L.focus = this.pos.distanceTo(this.at);
    L.aperture = this.opening;
  }

  get opening() {
    return this.blur ? (this.shot?.aperture ?? this.aperture) : 0;
  }

  solve(dt = 0) {
    const s = this.shot;
    this.goalRoll = 0;
    if (s) {
      s.follow?.(s, dt);
      [this.goalFov, this.goalRoll] = travel(s, this.age, this.goalPos, this.goalAt);
      return;
    }
    const t = this.target;
    if (!t) return;
    const p = t.group.position,
      tall = this.portrait() ? 1.55 : 1,
      rush = Math.min(1, this.lead.length() / 6),
      back = (8.6 + this.offset + rush * 0.5) * tall * this.wide;
    const x = clamp(p.x + this.lead.x * 0.2, -17, 17.5); // look where he is being carried
    this.goalAt.set(x * 0.94 + p.x * 0.06, 1.75 + groundH(p.x, p.z) * 0.6, p.z * 0.75 - 1.2);
    this.goalPos.set(x * 0.9, 2.25 + this.offset * 0.1, Math.max(p.z * 0.6 + back, 6.4));
    sunward(p, this.portrait(), this.goalPos, this.goalAt);
    // held upright, a phone would show him and nothing else
    this.goalFov = (this.portrait() ? 48 : 33) + rush * 1.5;
  }

  update(dt, t) {
    const real = dt / Math.max(0.1, this.app.timeScale);
    this.age += real;
    this.solve(dt);
    const k = 1 - Math.exp(-this.speed * real);
    this.pos.lerp(this.goalPos, k);
    this.at.lerp(this.goalAt, k);
    this.fov = damp(this.fov, this.goalFov, this.speed, real);
    this.roll = damp(this.roll, this.goalRoll, Math.min(5, this.speed), real);
    this.lean = damp(this.lean, this.effort, 5, dt);
    this.trauma = Math.max(0, this.trauma - dt * 1.9);
    const s = this.trauma ** 2 * 0.16 + this.rumble * 0.012,
      dist = this.pos.distanceTo(this.at),
      c = this.app.camera;
    const n = (f, o) => Math.sin(t * f + o) * 0.6 + Math.sin(t * f * 1.73 + o * 2.1) * 0.4;
    const hand = 0.012 + (this.shot?.hand ?? 0) * 0.03 * (calm.matches ? 0 : 1);
    c.position
      .copy(this.pos)
      .lerp(this.at, this.lean * LEAN)
      .add(new V3(n(1.1, 0) * hand, n(0.9, 4) * hand * 0.8, 0))
      .add(new V3(n(47, 1) * s, n(53, 2) * s * 1.2, n(41, 3) * s * 0.5));
    const dip = this.heel.step(0, dt);
    c.position.y += dip;
    c.up.set(Math.sin(this.roll + n(39, 7) * s * 0.1 + dip * this.side * 0.1), 1, 0);
    c.lookAt(this.at.clone().add(new V3(n(37, 5) * s * 0.6, n(43, 6) * s * 0.6 + dip * 1.8, 0)));
    c.fov = this.fov * (1 - this.kick.step(0, dt));
    c.updateProjectionMatrix();
    this.app.fill.intensity = damp(this.app.fill.intensity, 1.15 + (this.shot?.key ?? 0), 8, dt);
    const L = this.app.cinema.look;
    L.focus = damp(L.focus, dist, 6, dt);
    L.aperture = this.blur ? damp(L.aperture, this.opening, 4, dt) : 0;
  }
}
