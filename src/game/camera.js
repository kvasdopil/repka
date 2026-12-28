// The camera operator: a long lens that follows, sits down for dialogue and shakes when something heavy lands.
import * as THREE from "three";
import { calm } from "../engine/calm.js";
import { clamp, damp } from "../engine/rig.js";
import { Spring } from "../engine/spring.js";
import { groundH } from "../world/terrain.js";

const V3 = THREE.Vector3;

export class CameraRig {
  constructor(app) {
    this.app = app;
    this.pos = new V3(0, 2, 12);
    this.at = new V3(0, 1.6, 0);
    this.fov = 34;
    this.goalPos = this.pos.clone();
    this.goalAt = this.at.clone();
    this.goalFov = 34;
    this.speed = 3;
    this.shot = null;
    this.trauma = 0;
    this.heel = new Spring(18, 0.8); // what a step does to the tripod: one soft dip that does not swing back
    this.side = 1;
    this.rumble = 0;
    this.aperture = 0.25;
    this.offset = 0;
    this.roll = 0;
    this.wide = 1;
    this.people = () => [];
    this.walls = () => false;
    this.lead = new V3();
  }

  /** Stop following and hold a shot. `cut` jumps there. */
  frame(pos, at, fov = 34, { speed = 2.5, cut = false, aperture = 0.5, follow } = {}) {
    this.shot = { pos: new V3(...pos), at: new V3(...at), fov, aperture, follow };
    this.speed = speed;
    if (cut) this.jump();
  }

  /** A close-up of someone, from a low angle, a little off their nose. `stay` never goes round to the other side. */
  face(actor, { side, stay, dist = 2.3, up = -0.1, cut = true, fov = 26, chest = 0.16 } = {}) {
    const s = actor.scale,
      head = actor.headAt(),
      g = actor.gaze();
    side ??= Math.cos(g + 0.5) > Math.cos(g - 0.5) ? 1 : -1; // stay on the sunny side of the yard
    const upright = this.portrait(),
      far = dist * s * (upright ? 0.74 : 1),
      at = [head.x, head.y - chest * s, head.z],
      spot = (a) => [head.x + Math.sin(a) * far, head.z + Math.cos(a) * far];
    const angle =
        [0.5, -0.5, 0.72, -0.72, 0.95, -0.95, 1.2, -1.2, 1.6, -1.6, 2.1, -2.1]
          .filter((k) => !stay || k > 0)
          .map((k) => g + k * side)
          .find((a) => this.clear(actor, head, ...spot(a))) ?? g + side * 0.5,
      [x, z] = spot(angle);
    this.frame(
      [x, Math.max(groundH(head.x, head.z) + 0.35, head.y + up * s), z],
      at,
      upright ? fov * 1.95 : fov,
      { cut, aperture: 1.1, speed: 1.2 },
    );
    Object.assign(this.shot, { key: 1.7, shadow: 6.5, focus: actor.group.position });
  }

  /** Nobody else's shoulders between the lens and the face, and the lens not inside a house. */
  clear(actor, head, x, z) {
    if (this.walls(x, z)) return false;
    const dx = x - head.x,
      dz = z - head.z,
      l2 = dx * dx + dz * dz;
    return this.people().every((o) => {
      if (o === actor || !o.group.visible) return true;
      const p = o.group.position,
        t = Math.min(1, ((p.x - head.x) * dx + (p.z - head.z) * dz) / l2);
      if (Math.hypot(p.x - x, p.z - z) < 1.05 * o.scale) return false; // the lens itself would be under somebody's skin
      if (t < 0) return true; // however close, he is on the far side of the face
      return Math.hypot(p.x - head.x - dx * t, p.z - head.z - dz * t) > 0.72 * o.scale;
    });
  }

  /** Two people in one frame, seen from the front of the yard. */
  pair(a, b, { cut = true, dist = 1, fov = 30, up = 0.5 } = {}) {
    const p = a.group.position,
      q = b.group.position,
      m = p.clone().add(q).multiplyScalar(0.5),
      gap = Math.max(p.distanceTo(q), 2.4),
      tall = Math.max(a.scale, b.scale);
    const d = (gap * 1.35 + tall * 2.5) * dist * (this.portrait() ? 1.7 : 1);
    this.frame([m.x + 0.4, m.y + tall * up + 0.35, m.z + d], [m.x, m.y + tall * 0.95, m.z], fov, {
      cut,
      aperture: 0.6,
      speed: 1.5,
    });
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
    // the focus is there already: a line of one word is over before a lens would find it
    const L = this.app.cinema.look;
    L.focus = this.pos.distanceTo(this.at);
    L.aperture = this.shot?.aperture ?? this.aperture;
  }

  solve() {
    const s = this.shot;
    if (s) {
      s.follow?.(s);
      this.goalPos.copy(s.pos);
      this.goalAt.copy(s.at);
      this.goalFov = s.fov;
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
    // held upright, a phone would show him and nothing else
    this.goalFov = (this.portrait() ? 48 : 33) + rush * 1.5;
  }

  update(dt, t) {
    this.solve();
    const k = 1 - Math.exp(-this.speed * dt);
    this.pos.lerp(this.goalPos, k);
    this.at.lerp(this.goalAt, k);
    this.fov = damp(this.fov, this.goalFov, this.speed, dt);
    this.trauma = Math.max(0, this.trauma - dt * 1.9);
    const s = this.trauma ** 2 * 0.16 + this.rumble * 0.012,
      dist = this.pos.distanceTo(this.at),
      c = this.app.camera;
    const n = (f, o) => Math.sin(t * f + o) * 0.6 + Math.sin(t * f * 1.73 + o * 2.1) * 0.4;
    c.position
      .copy(this.pos)
      .add(new V3(n(1.1, 0) * 0.012, n(0.9, 4) * 0.01, 0))
      .add(new V3(n(47, 1) * s, n(53, 2) * s * 1.2, n(41, 3) * s * 0.5));
    const dip = this.heel.step(0, dt);
    c.position.y += dip;
    c.up.set(Math.sin(this.roll + n(39, 7) * s * 0.1 + dip * this.side * 0.1), 1, 0);
    c.lookAt(this.at.clone().add(new V3(n(37, 5) * s * 0.6, n(43, 6) * s * 0.6 + dip * 1.8, 0)));
    c.fov = this.fov;
    c.updateProjectionMatrix();
    this.app.fill.intensity = damp(this.app.fill.intensity, 1.15 + (this.shot?.key ?? 0), 8, dt);
    const L = this.app.cinema.look;
    L.focus = damp(L.focus, dist, 6, dt);
    L.aperture = damp(L.aperture, this.shot?.aperture ?? this.aperture, 4, dt);
  }
}
