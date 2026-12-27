// "Grandma behind grandpa, grandpa behind the turnip": the chain, its poses and its failures.
import * as THREE from "three";
import { SLOT, SLOT_FACE, SLOT_Z } from "../game/cast.js";
import * as P from "../game/poses.js";

const V3 = THREE.Vector3;

export class Chain {
  constructor(g, names) {
    this.g = g;
    this.names = names;
    this.k = 0;
    this.lift = 0;
    this.rest = g.W.turnip.position.y;
    this.base = g.W.turnip.rotation.z;
  }

  enter() {
    const { g } = this;
    for (const n of this.names) {
      const a = g.cast[n];
      g.cast.w[n].place(SLOT[n], SLOT_Z, SLOT_FACE);
      a.script = true;
      a.look3 = null;
      a.busy = true;
      this.pose(n, 0, 0);
    }
    this.tick = (dt) => {
      this.names.forEach((n, i) => this.pose(n, 9 - i * 0.6, dt));
      this.turnip();
    };
    g.tick.add(this.tick);
    g.closeups = false;
    return this;
  }

  /** Every hand is on the waist in front; Ded has the leaves. */
  pose(n, speed, dt) {
    const { g, k } = this,
      a = g.cast[n],
      i = this.names.indexOf(n),
      r = a.rig;
    a.group.updateMatrixWorld(true);
    if (r.quad) {
      a.to(P.heaveDog(r, k), speed, dt);
      return;
    }
    const s = a.scale,
      front = i ? g.cast[this.names[i - 1]] : null;
    let hold;
    if (front) {
      const h = front.at("hips"),
        reach = 0.24 * front.scale;
      hold = new V3(
        h.x + reach,
        Math.min(h.y + 0.06, r.rest.armL.y * s * 0.86 + a.group.position.y),
        h.z,
      );
    } else hold = new V3(g.W.turnip.position.x + 0.1, g.W.turnip.position.y + 0.86, SLOT_Z);
    const q = a.group.worldToLocal(hold),
      z = Math.max(0.3, Math.min(0.78, q.z));
    a.to(
      P.heave(r, k, {
        at: [front ? 0.17 * (front.scale / s) : 0.1, q.y, z],
        axis: front ? [0.15, 0.6, 0.6] : [0, 1, 0.25],
      }),
      speed,
      dt,
    );
    a.strain = k * 0.8;
    a.jaw = k * 0.7;
  }

  turnip() {
    const t = this.g.W.turnip;
    t.position.y = this.rest + this.lift + this.k * 0.03;
    t.rotation.z = this.base - this.k * 0.16;
    t.rotation.x = Math.sin(this.g.t * 31) * 0.012 * this.k;
  }

  /** One pull: everybody leans, the ground complains. */
  async heave(power = 1, hold = 0.35) {
    const { g } = this,
      at = g.W.turnip.position;
    g.sound.creak();
    g.sound.growl(56, 0.7, 0.5, 0.7);
    await g.tween(0.35, (u) => {
      this.k = u;
    });
    g.cam.shake(0.45 * power);
    g.sound.thud(1);
    g.particles.dust(at, 14, 0.9 * power);
    g.fx.hop(at, 1.3 * power);
    for (const n of this.names) g.particles.dust(g.cast[n].group.position, 5, 0.5);
    await g.wait(hold);
    await g.tween(0.4, (u) => {
      this.k = 1 - u;
    });
  }

  leave() {
    const { g } = this;
    this.k = 0;
    this.turnip();
    g.tick.delete(this.tick);
    g.closeups = true;
    for (const n of this.names) {
      const a = g.cast[n],
        w = g.cast.w[n];
      a.script = false;
      a.busy = false;
      a.strain = 0;
      a.jaw = 0;
      w.idle = a.rig.quad ? a.rig.base() : P.lats(a.rig);
      w.place(SLOT[n], SLOT_Z, SLOT_FACE);
    }
  }
}

export const chainShot = (g, n, cut = true) => {
  const right = SLOT[n],
    mid = (right - 3.8) / 2,
    w = right + 3.8,
    upright = g.cam.portrait(),
    tall = upright ? 1.9 : 1;
  g.cam.frame(
    [mid + 0.3, 1.35, SLOT_Z + (5.2 + w * 0.72) * tall],
    [mid, 1.55, SLOT_Z],
    upright ? 50 : 36,
    {
      cut,
      aperture: 0.4,
    },
  );
};

/** The refrain after every new pair of hands. */
export async function attempt(g, names, verse, after) {
  let c;
  await g.cut(() => {
    c = new Chain(g, names).enter();
    chainShot(g, names.at(-1));
    g.fx.at = g.W.turnip.position;
  });
  g.sound.set("pull");
  await g.ui.say("narrator", verse);
  g.ui.hush();
  for (let i = 0; i < 2; i++) {
    g.ui.shout(i ? "И два!" : "И раз!");
    await c.heave(0.6 + names.length * 0.1);
    await g.wait(0.15);
  }
  await g.ui.say("narrator", after);
  g.ui.hush();
  g.sound.set("calm");
  await g.cut(() => {
    c.leave();
    g.fx.at = null;
    g.cast.w.ded.place(-1.2, 3.4, -0.3);
    g.nav.bake();
  });
}
