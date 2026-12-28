// "Grandma behind grandpa, grandpa behind the turnip": the chain, its poses and its failures.
import * as THREE from "three";
import { damp } from "../engine/rig.js";
import { SHAPE } from "../game/travel.js";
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

/** Where the next in the chain holds each of them, in the rest stance: how far to the sides, how high and how far behind. */
const BELT = {
    ded: [0.17, 0.97, -0.2],
    babka: [0.15, 1.04, -0.23],
    vnuchka: [0, 1.0, -0.2],
    zhuchka: [0.12, 0.92, -0.68],
    koshka: [0.13, 0.95, -0.15],
  },
  /** Koshka stands over a dog and has to go down for its back. */
  LOW = { koshka: 0.3 };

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
      a.rig.tailAside = n === this.names.at(-1) ? 0 : 1;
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
    for (const n of this.names) this.g.cast[n].rig.tailAside = 0;
  }

  /** How hard the one at place `i` pulls: not much less than the one in front, whose back would be in his face. */
  pull(i) {
    const own = this.k + (this.jolt[this.names[i]] ?? 0);
    return i ? Math.max(own, this.pull(i - 1) - 0.15) : own;
  }

  /** Everybody holds the belt in front, and Zhuchka does it with her teeth; Ded has the leaves. */
  pose(n, speed, dt) {
    const { g } = this,
      a = g.cast[n],
      i = this.names.indexOf(n),
      k = this.pull(i),
      r = a.rig;
    a.group.updateMatrixWorld(true);
    if (r.quad) {
      a.to(P.heaveDog(r, k, this.belt(this.names[i - 1], a)[0]), speed, dt);
      return;
    }
    let hold;
    if (i) {
      const [L, R] = this.belt(this.names[i - 1], a).map((q) => q.toArray());
      hold = { L, R, axis: [-1, 0, 0], other: [1, 0, 0], low: LOW[n] };
    } else {
      // on the line from the turnip to his shoulders; when he leans back, the arms go straight and the stalks taut
      const root = g.W.leaves.getWorldPosition(new V3()),
        { l1, l2 } = r.limb.armL,
        at = a.at("armL").add(a.at("armR")).multiplyScalar(0.5).sub(root),
        axis = new V3(0, 1, -0.45);
      at.setLength(Math.max(ROPE - 0.35, at.length() - (l1 + l2) * a.scale * 0.9)).add(root);
      const { y, z } = a.group.worldToLocal(at),
        L = new V3(0, y, Math.max(0.3, Math.min(0.78, z))),
        R = L.clone().addScaledVector(axis.clone().normalize(), APART / a.scale);
      hold = { L: L.toArray(), R: R.toArray(), axis: axis.toArray() };
    }
    a.to(P.heave(r, k, hold), speed, dt);
    a.strain = k * 0.8;
    a.jaw = k * 0.7;
  }

  /** Where the left and the right hand of `a` go on the belt of `front`, wherever its hips are now. */
  belt(front, a) {
    const { group, rig } = this.g.cast[front],
      [x, y, z] = BELT[front];
    group.updateMatrixWorld(true);
    return [x, -x].map((side) =>
      a.group.worldToLocal(rig.b.hips.localToWorld(new V3(side, y, z).sub(rig.rest.hips))),
    );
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
    const lit = people.map((a) => a.fire); // whose eyes burn already does not calm down for it
    g.sound.creak();
    await g.tween(0.35, (u) => {
      this.k = Math.max(this.k, 0.25 * u);
    });
    await mash(g, title, tip, {
      need: 9 + names.length * 2,
      tick: (x, push, dt) => {
        this.k = damp(this.k, 0.25 + x * 0.4 + push * 0.35, 14, dt);
        this.lift = up * x;
        for (const [i, a] of people.entries()) a.fire = Math.max(lit[i], x * x * 0.9);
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
    g.ui.shout(count, "low");
    this.top();
    await g.tween(0.25, (u) => {
      this.k += (1.05 - this.k) * u;
    });
    g.sound.creak();
    g.cam.shake(0.3);
    await g.wait(0.55);
    g.sound.thud(1);
    this.wide();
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

  /** The whole chain, with room for the gauge. */
  wide(o) {
    const { g, names } = this;
    chainShot(g, names.at(-1), { low: g.cam.portrait() ? 0 : 0.6, ...o });
  }
  /** From the bed: the leaves are over the lens, and all of them hang on them. */
  top() {
    const { cam, W } = this.g,
      { x, z } = W.turnip.position,
      up = cam.portrait();
    cam.frame([x - 1.1, 0.5, z + (up ? 3.6 : 3.0)], [x + 1.6, 1.55, z], up ? 60 : 42, {
      cut: true,
      aperture: 0.6,
      roll: -0.07,
      from: { back: 1.35, zoom: 1.15 },
      over: 0.7,
      shape: SHAPE.whip,
    });
  }
  /** From the last one's shoulder down the whole line, to the bed. */
  along() {
    const { g, names } = this,
      right = SLOT[names.at(-1)],
      up = g.cam.portrait();
    g.cam.frame([right + 1.6, 2.5, SLOT_Z + (up ? 4.6 : 3.4)], [0.6, 1.5, SLOT_Z], up ? 62 : 44, {
      cut: true,
      aperture: 0.35,
      roll: 0.05,
      from: { back: 1.12 },
      over: 3,
    });
  }
  /** The refrain goes from the last one to the turnip, and the lens reads along. */
  verse() {
    const { g, names } = this,
      { cam } = g,
      up = cam.portrait(),
      first = g.cast[names[0]].headAt(),
      last = g.cast[names.at(-1)].headAt(),
      at = [first.x - 0.5, first.y - 0.55, first.z];
    // from ahead and above their eyes: they stand close, and from the side at the height of a belt it is all backs
    cam.frame([at[0] - 3.4, at[1] + 1.15, at[2] + (up ? 6.4 : 5)], at, up ? 50 : 36, {
      cut: true,
      aperture: 0.6,
      from: { look: [last.x - 0.9 - at[0], last.y - 0.1 - at[1], 0], up: 0.5, turn: -0.12 },
      over: 1.4 + names.length * 0.75,
      shape: SHAPE.glide,
    });
    Object.assign(cam.shot, { key: 0.9, shadow: 9 });
  }
  /** Up and away from the ones who could not do it. */
  away() {
    const { g, names } = this,
      right = SLOT[names.at(-1)],
      mid = (right - 3.8) / 2,
      up = g.cam.portrait(),
      far = (6.5 + (right + 3.8) * 0.85) * (up ? 1.7 : 1);
    g.cam.frame([mid + 2.4, 4.6, SLOT_Z + far], [mid, 1.0, SLOT_Z], up ? 50 : 36, {
      cut: true,
      aperture: 0.3,
      from: { back: 0.78, up: -3.3, turn: -0.25, look: [0, 0.5, 0] },
      over: 7,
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
export const chainShot = (g, n, { low = 0, ...o } = {}) => {
  const right = SLOT[n],
    mid = (right - 3.8) / 2,
    w = right + 3.8,
    upright = g.cam.portrait(),
    tall = upright ? 2.35 : 1;
  g.cam.frame(
    [mid + 0.3, 1.35, SLOT_Z + (5.2 + w * 0.72) * tall + low * 2.4],
    [mid, 1.55 - low, SLOT_Z],
    upright ? 50 : 36,
    {
      cut: true,
      aperture: 0.4,
      from: { back: 1.1 },
      over: 7,
      ...o,
    },
  );
};

/** Everybody takes hold, and the camera steps back for the player's pull. */
export async function takeHold(g, names) {
  let c;
  await g.cut(() => {
    c = new Chain(g, names).enter();
    c.verse();
    g.fx.at = g.W.turnip.position;
  });
  g.sound.set("pull");
  return c;
}

/** The refrain after every new pair of hands: the verse, the player's pull, and the verse again. */
export async function attempt(g, names, verse, after) {
  const c = await takeHold(g, names);
  await g.ui.say("narrator", verse);
  g.ui.hush();
  c.wide();
  await c.haul();
  await g.wait(0.15);
  c.away();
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
