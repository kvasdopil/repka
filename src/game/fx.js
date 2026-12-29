// What weight and rage look like: dents, dust, hopping crockery, embers, a red sky and a trembling frame.
import * as THREE from "three";
import { DAYLIGHT } from "../engine/app.js";
import { calm } from "../engine/calm.js";
import { clamp, damp } from "../engine/rig.js";
import { rnd } from "../kit/random.js";
import { G } from "../materials/globals.js";
import { keyLight } from "../materials/keylight.js";
import { groundH } from "../world/terrain.js";

const HELL = [9.0, 2.3, 0.6];

export class Fx {
  constructor(game) {
    this.g = game;
    this.hell = 0;
    this.goal = 0;
    this.loose = [];
    this.fog = game.app.cinema.look.fogCol.clone();
    this.red = new THREE.Color(0.16, 0.035, 0.018);
    this.sun = 1;
  }

  /** Small objects near a footfall jump. */
  addLoose(mesh, k = 1) {
    this.loose.push({
      m: mesh,
      y: mesh.position.y,
      v: 0,
      k,
      w: 0,
      rx: mesh.rotation.x,
      rz: mesh.rotation.z,
    });
    return mesh;
  }

  hop(p, k) {
    for (const o of this.loose) {
      const w = o.m.getWorldPosition(new THREE.Vector3()),
        d = Math.hypot(w.x - p.x, w.z - p.z),
        f = k * Math.exp(-d * 0.3);
      if (f > 0.12 && o.v === 0) {
        o.v = Math.min(3.2, f * 2.1 * o.k);
        o.w = rnd(-1, 1) * f;
      }
    }
  }

  footfall(p, k, yaw, s, side = 1) {
    const { sound, particles, decals, cam } = this.g,
      d = cam.pos.distanceTo(p),
      near = clamp(1.6 - d / 14);
    decals.put(p, 0.17 * s, 0, 0.25 * s, yaw);
    particles.dust(p, Math.round(4 + k * 6), 0.5 * k);
    sound.thud(clamp(k * 0.62 * near, 0.05, 1));
    cam.thump(k * near, side);
    this.hop(p, k);
  }

  /** Something enormous hits the ground. */
  impact(p, k = 1, r = 1.4) {
    const { sound, particles, decals, cam } = this.g;
    decals.put(p, r * 1.6, 1 + Math.floor(rnd(0, 5)), r * 1.6, rnd(0, 6));
    particles.dust(p, Math.round(26 * k), 1.5 * k);
    particles.sparks({ x: p.x, y: p.y + 0.1, z: p.z }, Math.round(24 * k), k);
    sound.boom(k);
    cam.shake(0.9 * k);
    this.hop(p, 2.4 * k);
    this.g.app.cinema.flash = Math.max(this.g.app.cinema.flash, 0.16 * k);
  }

  /** Lay the grass flat in a circle, so a low camera sees the show. */
  clear(p, r) {
    this.clearing = p ? [p.x, p.y, p.z, r] : null;
  }

  /** Aim for a level of hell, 0 to 1.3. */
  rage(x) {
    this.goal = x;
  }

  update(dt) {
    const { app, cam, particles, cast } = this.g,
      C = app.cinema;
    this.hell = damp(this.hell, this.goal, 1.8, dt);
    const h = Math.min(1, this.hell);
    C.rage = this.hell * 0.75;
    if (calm.matches) C.flash = Math.min(C.flash, 0.15);
    C.flash = Math.max(0, C.flash - dt * 1.8);
    cam.rumble = this.hell;
    app.setSun(DAYLIGHT.map((x, i) => (x + (HELL[i] - x) * h * 0.85) * this.sun));
    keyLight(h, this.sun);
    C.look.fogCol
      .copy(this.fog)
      .lerp(this.red, h * 0.9)
      .multiplyScalar(this.sun);
    C.look.bloom = 0.5 + h * 0.25;
    if (this.hell > 0.05) {
      const n = this.hell * 60 * dt;
      if (Math.random() < n) particles.ember(this.at ?? cam.at, 3.2, 1 + Math.floor(n));
      if (Math.random() < this.hell * 5 * dt) this.hop(this.at ?? cam.at, 0.7);
    }
    for (const o of this.loose)
      if (o.v !== 0) {
        o.m.position.y += o.v * dt;
        o.v -= 14 * dt;
        o.m.rotation.z += o.w * dt * 3;
        if (o.m.position.y <= o.y) {
          o.m.position.y = o.y;
          o.v = o.v < -1.1 ? -o.v * 0.35 : 0;
          o.w *= 0.4;
          if (o.v === 0) {
            o.m.rotation.z = o.rz;
            o.m.rotation.x = o.rx;
          }
        }
      }
    let i = 0;
    for (const a of cast?.list ?? [])
      if (i < 6 && a.group.visible)
        G.push[i++].set(
          a.group.position.x,
          groundH(a.group.position.x, a.group.position.z),
          a.group.position.z,
          0.42 * a.scale,
        );
    for (; i < 6; i++) G.push[i].y = -99;
    if (this.clearing) G.push[5].set(...this.clearing);
  }
}
