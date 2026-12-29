// Shared stagecraft: put Ded on a mark, raise hell level by level, let everything down again.
import * as THREE from "three";
import { rnd } from "../kit/random.js";
import { groundH } from "../world/terrain.js";

export class Stage {
  constructor(g, x, z, yaw = 0) {
    this.g = g;
    this.d = g.ded;
    this.r = g.ded.rig;
    this.x = x;
    this.z = z;
    this.yaw = yaw;
    this.y = groundH(x, z);
    this.pose = null;
    this.follow = 12;
    this.level = 0;
    this.side = 1;
    this.mark = new THREE.Vector3(x, this.y, z);
    this.junk = [];
  }

  enter() {
    const { g, d } = this,
      w = g.cast.w.ded;
    w.place(this.x, this.z, this.yaw);
    d.script = true;
    d.look3 = null;
    g.closeups = false;
    g.fx.at = this.mark;
    g.fx.clear(this.mark, 1.9);
    d.group.position.y = this.y;
    this.tick = (dt) => {
      if (this.pose) d.to(this.pose, this.follow, dt);
      this.each?.(dt);
      const s = d.strain;
      if (s > 0.35 && Math.random() < s * 0.5) {
        const p = d.at(Math.random() < 0.5 ? "chest" : "head");
        g.particles.steam({ x: p.x + rnd(-0.6, 0.6), y: p.y + rnd(0, 0.4), z: p.z }, 1);
      }
      if (d.fire > 0.9 && Math.random() < 0.3) {
        const p = d.headAt();
        g.particles.ember({ x: p.x, y: p.y, z: p.z }, 0.5, 1);
      }
    };
    g.tick.add(this.tick);
    return this;
  }

  /** Hell from 0 to 5: fire in the eyes, lava in the veins, red sky, louder music. */
  hell(n) {
    const { g, d } = this;
    if (n > this.level) {
      g.sound.fire();
      g.app.cinema.flash = 0.35;
      g.cam.shake(0.5);
    }
    this.level = n;
    if (g.cam.shot) g.cam.shot.roll = this.tilt();
    d.fire = [0, 0.45, 0.75, 1.0, 1.25, 1.5][n];
    g.fx.rage([0, 0.18, 0.38, 0.62, 0.88, 1.2][n]);
    if (n) g.sound.set("workout", n / 5);
    else g.sound.set("talk"); // there is always something to say about it
  }

  add(o) {
    this.g.app.scene.add(o);
    this.junk.push(o);
    return o;
  }
  /** A point in Ded's own space, in the world. */
  world(x, y, z) {
    return this.d.group.localToWorld(new THREE.Vector3(x, y, z));
  }
  /** Midpoint between the fists, plus the tilt of the line through them. */
  hands() {
    const r = this.r,
      a = this.world(...r.fist("L").toArray()),
      b = this.world(...r.fist("R").toArray());
    return { a, b, mid: a.clone().add(b).multiplyScalar(0.5), dir: a.clone().sub(b).normalize() };
  }
  fist(s) {
    return this.world(...this.r.fist(s).toArray());
  }

  /** The hotter it gets, the less level the horizon is, a little to the other side with every shot. */
  tilt() {
    return Math.max(0, this.level - 1) * 0.013 * this.side;
  }

  /** A shot in the space of the mark. The lens creeps in while it lasts. */
  shot(from, at, fov = 34, o = {}) {
    this.side = -this.side;
    const { x, y, z } = this,
      upright = this.g.cam.portrait(),
      tall = upright ? 1.75 : 1;
    this.g.cam.frame(
      [x + from[0] * tall, y + from[1], z + from[2] * tall],
      [x + at[0], y + at[1], z + at[2]],
      upright ? fov * 1.35 : fov, // or whoever stands next to him is out of the picture
      {
        cut: true,
        aperture: 0.45,
        roll: this.tilt(),
        from: { back: 1.12, turn: 0.1 * this.side },
        over: 6,
        ...o,
      },
    );
  }

  leave() {
    const { g, d } = this;
    this.hell(0);
    d.strain = 0;
    d.script = false;
    d.jaw = 0;
    g.closeups = true;
    g.tick.delete(this.tick);
    g.fx.at = null;
    g.fx.clear(null);
    g.ui.weight(null);
    for (const o of this.junk) g.app.scene.remove(o);
  }
}

/** Slow motion for a moment that deserves it. */
export async function slowmo(g, k, s) {
  g.app.timeScale = k;
  await g.wait(s * k);
  g.app.timeScale = 1;
}
