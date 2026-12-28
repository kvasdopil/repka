// The chain from the tale, only upwards: the old man below, the mouse on top.
import * as THREE from "three";

import { damp, OFF } from "../engine/rig.js";
import { balance, mash, timing } from "../exercises/minigames.js";
import { slowmo } from "../exercises/stage.js";
import * as P from "../game/poses.js";
import { SHAPE } from "../game/travel.js";
import { rnd, v } from "../kit/random.js";
import { tall } from "./giant.js";

const ORDER = ["ded", "babka", "vnuchka", "zhuchka", "koshka", "myshka"],
  UP = v(0, 1, 0),
  AHEAD = v(0, 0, 1),
  /** The dog lies across, its nose to the left. */
  ACROSS = new THREE.Quaternion().setFromAxisAngle(UP, Math.PI / 2),
  SEAT = 0.42; // how high the cat sits over its own soles

const middle = (r, a, b, up) => {
  const p = r.wp[a].clone().add(r.wp[b]).multiplyScalar(0.5);
  p.y += up;
  return p;
};

/** Six storeys that lean, squat and flex. Whoever stands on somebody follows his shoulders. */
class Tower {
  constructor(g, x, z, heading) {
    Object.assign(this, { g, x, z });
    this.turn = new THREE.Quaternion().setFromAxisAngle(UP, heading);
    this.depth = 1; // how low the old man sits
    this.lean = 0;
    this.proud = 0; // everybody flexes at once
    this.pace = 14;
    for (const n of ORDER) {
      const a = g.cast[n];
      a.script = true;
      a.look3 = null;
      a.snap(this.pose(n));
      a.rig.apply(a.pose);
    }
    this.held = 1; // how firmly the old man has her by the ankles
    g.ded.last = (p) => this.clasp(p);
    this.tick = (dt) => this.update(dt);
    this.update(0.016);
    g.tick.add(this.tick);
  }

  pose(n) {
    const r = this.g.cast[n].rig,
      k = this.proud;
    if (n === "ded") return k > 0.5 ? P.doubleBiceps(r) : P.squat(r, this.depth, { w: 0.52 });
    if (n === "babka" || n === "vnuchka") {
      const p =
        k > 0.5 ? P.doubleBiceps(r) : n === "babka" ? P.lats(r) : P.press(r, 1, { w: 0.55 });
      return r.over(p, { fB: [n === "babka" ? 0.36 : 0.27, r.rest.footL.y, 0], tB: [0, 0.1, 0] });
    }
    if (n === "zhuchka") return r.over(r.base(), { head: [-0.4 * k, 0.5, 0], jaw: k });
    if (n === "koshka") {
      const p = r.over(P.sit(r, { y: SEAT }), { fist: 1, shrug: 0.4 });
      return r.grip(p, "R", [-0.5, SEAT + 1.05, 0.06], [1, 0, 0], [0, 1, 0]);
    }
    return k > 0.5 ? P.mostMuscular(r) : P.lats(r);
  }

  /** He trembles and comes late, so his hands go to where her ankles really are, in every frame. */
  clasp(p) {
    const { ded, babka } = this.g.cast,
      r = ded.rig,
      from = ded.group.matrix.clone().invert().multiply(babka.group.matrix),
      q = Float32Array.from(p);
    for (const [s, x] of [
      ["L", 1],
      ["R", -1],
    ]) {
      const [foot, knee] = ["foot", "shin"].map((n) =>
          babka.rig.wp[n + s].clone().applyMatrix4(from),
        ),
        shin = knee.sub(foot);
      // from the front, the thumb up along her shin
      r.grip(q, s, foot.addScaledVector(shin, 0.3).toArray(), shin.normalize().toArray(), [
        -x,
        0.3,
        0,
      ]);
      q.set([x, -0.35, 0.2], OFF["e" + s]);
    }
    q.set([0.7, 0.7], OFF.curl); // a boot is thicker than a bar
    for (const f of ["hL", "hR", "eL", "eR", "gL", "gR", "dL", "dR", "curl"])
      for (let i = OFF[f]; i < OFF[f] + (f === "curl" ? 2 : 3); i++)
        p[i] += (q[i] - p[i]) * this.held;
  }

  /** Which point of somebody rests on the storey below, and which one carries the next; both in his own units. */
  foot(n) {
    const { rest } = this.g.cast[n].rig;
    if (n === "zhuchka") return v(0, 0.5, (rest.handL.z + rest.footL.z) / 2);
    return v(0, n === "koshka" ? SEAT - 0.13 : 0, 0);
  }
  head(n) {
    const r = this.g.cast[n].rig;
    if (n === "zhuchka") return middle(r, "chest", "hips", 0.22);
    if (n === "koshka") return r.fist("R").add(v(0, 0.08, 0));
    return middle(r, "armL", "armR", n === "vnuchka" ? 0.4 : 0.1); // the dog lies on the crown of her head
  }

  update(dt) {
    const { g, x, z } = this,
      at = v(x, g.h(x, z), z),
      lean = new THREE.Quaternion();
    this.held = damp(this.held, this.proud > 0.5 ? 0 : 1, 14, dt);
    ORDER.forEach((n, i) => {
      const a = g.cast[n],
        o = a.group;
      a.to(this.pose(n), this.pace, dt);
      o.quaternion.copy(this.turn).multiply(lean.setFromAxisAngle(AHEAD, -this.lean * 0.055 * i));
      if (n === "zhuchka") o.quaternion.multiply(ACROSS);
      o.position.copy(at).sub(this.foot(n).multiplyScalar(a.scale).applyQuaternion(o.quaternion));
      o.updateMatrix();
      at.copy(this.head(n)).applyMatrix4(o.matrix);
    });
  }

  leave() {
    this.g.ded.last = null;
    this.g.tick.delete(this.tick);
  }
}

/** The last round of battle `b`. Resolves with the tower, which still stands. */
export async function tower(b) {
  const { g, it, rp, people } = b,
    { ui, cam } = g,
    { ded, myshka } = g.cast,
    R = rp.rig,
    upright = cam.portrait(),
    // the other way round than before: the family against the light of the sky, the turnip has a light of its own
    [x, z] = upright ? [-1.3, 4.0] : [-2.9, 4.2],
    foot = v(x, g.h(x, z), z),
    /** From the old man's face, `k` = 0, back to where all of them fit in. */
    shot = (k, o) =>
      tall(
        g,
        [-0.6 - (1 - k) * 0.9, 0.7, 12.0 + 9.2 * k],
        [-2.3 + 2.4 * k, 2.6 + 3.0 * k, 2],
        44 + 2 * k,
        {
          upright: [[-0.4, 0.8, 13.5 + 13.5 * k], [-1.0 + 1.1 * k, 3.4 + 2.2 * k, 2], 50 + 5 * k],
          key: 1.6,
          from: null, // this one is driven by hand
          ...o,
        },
      ),
    all = (f) => {
      for (const a of people) f(a);
    };
  /** Up the ladder of them, as the words go. */
  const climb = () => {
    const h = myshka.headAt(),
      low = ded.headAt(),
      far = upright ? 9.5 : 6.8;
    tall(g, [h.x - 1.4, h.y + 0.5, h.z + far], [h.x, h.y - 0.5, h.z], 44, {
      upright: [[h.x - 1.0, h.y + 0.5, h.z + far], [h.x, h.y - 0.6, h.z], 52],
      key: 1.8,
      aperture: 0.5,
      from: { look: [low.x - h.x, low.y - h.y - 0.3, 0], up: -0.8, back: 0.85, turn: 0.5 },
      over: 6.5,
      shape: SHAPE.glide,
    });
  };
  let up = 0,
    t;
  await b.line("repka", "Хорошо. По одному умеете. А вместе?", () => b.duel());
  await b.line("ded", "Как тянули, так и встанем. Только вверх.");
  b.home = upright ? [2.0, -1.2] : [3.4, -0.4];
  b.facing = -0.34;
  await g.cut(() => {
    b.places();
    t = new Tower(g, x, z, 0.25);
    it.act(
      () => R.over(P.lats(R), { hipR: [-0.12 * up, 0, 0], chest: [-0.1 - 0.22 * up, -0.12, 0] }),
      5,
    );
    climb();
  });
  await ui.say(
    "narrator",
    "Бабка на дедке, внучка на бабке, Жучка на внучке, кошка на Жучке, мышка на кошке. Встают-встают — встать не могут.",
  );
  ui.hush();
  g.fx.rage(0.7);
  g.sound.set("workout", 1);
  shot(0);
  let far = 0;
  await mash(g, "Вставай, дед!", "Долби! На тебе вся семья", {
    need: 26,
    decay: 0.13,
    tick: (k, push, dt) => {
      up = k;
      t.depth = 1 - k;
      t.lean = Math.sin(g.t * 5) * 0.35 * (1 - k * 0.6);
      ded.strain = 0.7 + push * 0.3;
      ded.jaw = 0.3 + push * 0.6;
      ded.fire = 0.4 + k;
      far += (k - far) * Math.min(1, dt * 3);
      shot(far);
    },
  });
  shot(1, { cut: false });
  cam.speed = 3;
  up = 1;
  t.depth = 0;
  ui.shout("Встал!");
  g.fx.impact(foot, 1.2, 2.4);
  await g.wait(1.5);
  g.fx.rage(0.85);
  await balance(g, "Держи семью!", "Левая или правая сторона экрана. Наверху мышь, не урони", {
    time: 5,
    zone: 0.36,
    wild: 1.0,
    tick: (s, k, slip) => {
      t.lean = s * 1.3;
      cam.shot.roll = s * 0.07; // the world leans with them
      ded.strain = 0.8 + slip * 0.2;
      ded.jaw = 0.3 + slip * 0.7;
    },
  });
  await g.tween(0.4, (k) => {
    t.lean *= 1 - k;
    cam.shot.roll *= 1 - k;
  });
  await timing(g, "Все разом!", "Жми в раскалённой дуге: позирует вся семья", {
    hits: 1,
    speed: 2.9,
    width: 0.75,
  });
  t.proud = 1;
  all((a) => {
    a.fire = 1.5;
    a.strain = 0.5;
    a.pecT = 1.4;
  });
  ded.jaw = 0.8;
  g.fx.rage(1.2);
  g.app.cinema.flash = 0.8;
  g.sound.boom(1.5);
  g.sound.fire();
  g.sound.whoosh(1);
  g.fx.impact(foot, 1.8, 4);
  ui.shout("Мааасса!");
  void slowmo(g, 0.4, 2.0);
  cam.move({ turn: 0.42, back: 0.86 }, 4.6);
  it.act(
    () => R.over(P.lats(R, 0.2), { hipR: [-0.3, 0, 0], chest: [-0.34, -0.12, 0], jaw: 0.7 }),
    9,
  );
  const { tuft } = rp;
  await g.tween(
    1.9,
    (_, u) => {
      tuft.rotation.x = -0.7 * Math.sin(Math.min(1, u * 1.6) * Math.PI);
      if (Math.random() < 0.6)
        g.particles.dust({ x: x + u * 6 + rnd(-1, 1), y: 0.5 + rnd(0, 4), z: z - u }, 2, 1.4);
    },
    (u) => u,
  );
  tuft.rotation.x = 0;
  g.app.timeScale = 1;
  await g.wait(0.8);
  all((a) => {
    a.strain = 0.15;
    a.jaw = 0;
    a.fire = 0.8;
  });
  g.fx.rage(0.5);
  g.sound.set("workout", 0.6);
  await b.line(
    "repka",
    "Тридцать лет на всех смотрела снизу вверх. Но чтобы вот так — впервые.",
    () => {
      // over the shoulder of the mouse, who is higher than anybody has been today
      const { x: mx, y: my, z: mz } = myshka.group.position,
        [hx, hz] = b.home;
      tall(g, [mx - 2.4, my + 2.2, mz + 5.2], [hx - 2, 6.6, hz], 46, {
        upright: [[mx + 0.6, my + 3, mz + 9], [hx - 1.95, 7.2, hz], 60],
        key: 1.6,
        from: { back: 1.3, up: 1.6 },
        over: 4,
      });
    },
  );
  await b.line("myshka", "Дует.");
  await b.line("krot", "Ничья. Потолок чините вместе.");
  await b.line("repka", "Беру всех. Слезайте, снимемся на афишу.", () =>
    shot(1, { from: { back: 0.8, turn: -0.2 } }),
  );
  return t;
}
