// "Grandma behind grandpa, grandpa behind the turnip": the chain, its poses and its failures.
import * as THREE from "three";
import { damp } from "../engine/rig.js";
import { mash } from "../exercises/minigames.js";
import { SLOT, SLOT_FACE, SLOT_Z } from "../game/cast.js";
import * as P from "../game/poses.js";
import { APART, ROPE, Stalks } from "./stalks.js";

const V3 = THREE.Vector3;

/** What the player reads while pulling, by whoever is the last in the chain, and the count at the top: six pulls are one set. */
const CRY = {
  ded: ["Тяни!", "Долби по пробелу или по экрану: чем чаще, тем злее тяга", "И раз!"],
  babka: ["Тяни вдвоём!", "Долби! Бабка держит деда, дед держит репку, ты держи темп", "И два!"],
  vnuchka: ["Тяни втроём!", "Долби! Внучка следит за техникой, расслабляться нельзя", "И три!"],
  zhuchka: ["Тяни вчетвером!", "Долби! Жучка вцепилась намертво, лямки ей не нужны", "И четыре!"],
  koshka: ["Тяни впятером!", "Долби! Кошка делает вид, что она не с вами", "И пять!"],
  myshka: ["Тяни вшестером!", "Долби! Решают последние сорок один килограмм", "И шесть!"],
};

export class Chain {
  constructor(g, names) {
    this.g = g;
    this.names = names;
    this.k = 0;
    this.lift = 0;
    this.jolt = {}; // what one of them adds of his own to the common pull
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
      this.hold();
    };
    g.tick.add(this.tick);
    g.closeups = false;
    this.stalks = g.stalks ??= new Stalks(g);
    this.stalks.show(true);
    this.hold();
    return this;
  }

  /** The stalks go where his fists are. */
  hold() {
    const { group, rig } = this.g.cast[this.names[0]],
      [low, high] = ["L", "R"].map((s) => group.localToWorld(rig.fist(s)));
    this.g.W.turnip.updateMatrixWorld(true);
    this.stalks.update(low, high, new V3(0, 0, 1).transformDirection(group.matrixWorld));
  }

  /** Ded lets go. */
  release() {
    this.g.tick.delete(this.tick);
    this.stalks.show(false);
  }

  /** Every hand is on the waist in front; Ded has the leaves. */
  pose(n, speed, dt) {
    const { g } = this,
      k = this.k + (this.jolt[n] ?? 0),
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
    } else {
      // on the line from the turnip to his shoulders; when he leans back, the arms go straight and the stalks taut
      const root = g.W.leaves.getWorldPosition(new V3()),
        { l1, l2 } = r.limb.armL;
      hold = a.at("armL").add(a.at("armR")).multiplyScalar(0.5).sub(root);
      hold.setLength(Math.max(ROPE - 0.35, hold.length() - (l1 + l2) * s * 0.9)).add(root);
    }
    const q = a.group.worldToLocal(hold),
      z = Math.max(0.3, Math.min(0.78, q.z));
    a.to(
      P.heave(r, k, {
        at: [front ? 0.17 * (front.scale / s) : 0, q.y, z],
        axis: front ? [0.15, 0.6, 0.6] : [0, 1, -0.45],
        apart: front ? 0 : APART / s,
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

  /**
   * The player pulls. Every tap is a jerk through the whole chain and brings the turnip up by a finger;
   * the longer the chain, the more of them it takes, so that the sixth pull is not the first one again.
   */
  async haul() {
    const { g, names } = this,
      at = g.W.turnip.position,
      up = 0.1 + names.length * 0.03,
      people = names.map((n) => g.cast[n]),
      [title, tip, count] = CRY[names.at(-1)];
    let was = 0,
      half = false;
    g.sound.creak();
    await g.tween(0.35, (u) => {
      this.k = 0.25 * u;
    });
    await mash(g, title, tip, {
      need: 9 + names.length * 2,
      tick: (x, push, dt) => {
        this.k = damp(this.k, 0.25 + x * 0.4 + push * 0.35, 14, dt);
        this.lift = up * x;
        for (const a of people) a.fire = x * x * 0.9;
        if (push > was) g.particles.dust(at, 3 + Math.round(x * 6), 0.5 + x * 0.4);
        was = push;
        if (x > 0.5 && !half) {
          half = true;
          g.sound.creak();
          g.fx.hop(at, 0.8);
        }
      },
    });
    // at the very top it gives up, and so do they
    g.ui.shout(count);
    await g.tween(0.25, (u) => {
      this.k += (1.05 - this.k) * u;
    });
    g.sound.creak();
    g.cam.shake(0.3);
    await g.wait(0.55);
    g.sound.thud(1);
    g.cam.shake(0.45 + names.length * 0.1);
    g.particles.dust(at, 18, 1.1);
    g.fx.hop(at, 1.2 + names.length * 0.12);
    for (const a of people) g.particles.dust(a.group.position, 5, 0.5);
    const from = this.k;
    await g.tween(0.4, (u) => {
      this.k = from * (1 - u);
      this.lift = up * (1 - u);
      for (const a of people) a.fire = 0.9 * (1 - u);
    });
  }

  leave() {
    const { g } = this;
    this.k = 0;
    this.turnip();
    this.release();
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

/** `low` steps back and lowers the eye line, so that the turnip stands above the gauge while the player pulls. */
export const chainShot = (g, n, { low = 0 } = {}) => {
  const right = SLOT[n],
    mid = (right - 3.8) / 2,
    w = right + 3.8,
    upright = g.cam.portrait(),
    tall = upright ? 1.9 : 1;
  g.cam.frame(
    [mid + 0.3, 1.35, SLOT_Z + (5.2 + w * 0.72) * tall + low * 2.4],
    [mid, 1.55 - low, SLOT_Z],
    upright ? 50 : 36,
    {
      cut: true,
      aperture: 0.4,
    },
  );
};

/** The refrain after every new pair of hands: the verse, the player's pull, and the verse again. */
export async function attempt(g, names, verse, after) {
  let c;
  await g.cut(() => {
    c = new Chain(g, names).enter();
    chainShot(g, names.at(-1), { low: g.cam.portrait() ? 0 : 0.6 });
    g.fx.at = g.W.turnip.position;
  });
  g.sound.set("pull");
  await g.ui.say("narrator", verse);
  g.ui.hush();
  await c.haul();
  await g.wait(0.15);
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
