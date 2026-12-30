// Before the regionals there is a qualifier: the family comes out one by one, and the turnip answers.
import * as THREE from "three";
import { ease, poseLerp } from "../engine/rig.js";
import { mash, reps, timing } from "../exercises/minigames.js";
import { slowmo } from "../exercises/stage.js";
import { flail, leap } from "../game/leap.js";
import * as P from "../game/poses.js";
import { airborne, kicked } from "../game/toss.js";
import { SHAPE } from "../game/travel.js";
import { rnd, v } from "../kit/random.js";
import { barbell } from "../world/iron.js";
import { blinPlate } from "../world/props.js";
import { tall } from "./giant.js";
import { tower } from "./tower.js";

/** Where the family watches from. Whoever is on steps out to `MARK`. */
const WATCH = {
    ded: [6.0, 0.4],
    babka: [7.4, 2.8],
    vnuchka: [4.7, -1.8],
    zhuchka: [8.5, 1.0],
    koshka: [7.8, -1.6],
    myshka: [5.4, 3.2],
  },
  AWAY = -0.35, // half to the lens and half to the opponent
  /** How long the turnip's step is, in its own units: its legs are short. */
  AHEAD = 0.42;

/** Somebody does as told until the returned function lets him go. */
function direct(g, a, pose, k = 13) {
  const tick = (dt) => airborne(a) || a.to(pose(), k, dt);
  a.script = true;
  a.look3 = null;
  a.snap(pose());
  g.tick.add(tick);
  return () => {
    g.tick.delete(tick);
    a.script = false;
    a.strain = a.jaw = a.fire = 0;
  };
}

class Battle {
  constructor(g, it, people) {
    const upright = g.cam.portrait();
    Object.assign(this, { g, it, people, rp: it.rp });
    this.facing = 0.32;
    this.home = upright ? [-1.9, -0.4] : [-3.4, 0.2];
    this.mark = upright ? [1.0, 5.2] : [3.3, 6.3];
  }

  /** The turnip on its place, the family in a half circle, and whoever is `on` at the mark. */
  places(...on) {
    const { g, rp, people } = this,
      [x, z] = this.home;
    rp.group.rotation.set(0, this.facing, 0);
    rp.heading = this.facing;
    rp.group.position.set(x, g.h(x, z), z);
    rp.strain = rp.jaw = 0;
    rp.fire = 0.9;
    for (const a of people) {
      const w = g.cast.w[a.name],
        [px, pz] = WATCH[a.name];
      a.group.rotation.set(0, 0, 0);
      if (on.includes(a.name)) w.place(...this.mark, AWAY);
      else w.place(px, pz, -0.75);
      a.look3 = on.includes(a.name) ? null : v(x, 4.8, z);
    }
    g.fx.at = v(0, 0, 2);
  }

  duel(o) {
    const [x, z] = this.home;
    tall(this.g, [2.2, 1.0, 17.0], [-0.3, 4.2, 1], 46, {
      upright: [[1.2, 1.2, 17.6], [0.1, 3.6, 1], 56],
      key: 1.5,
      ...o,
    });
    this.g.cam.shot.focus = v(x + 3.4, 0, z + 1);
  }
  /** The turnip alone, from under its boots. */
  giant(o) {
    const [x, z] = this.home;
    tall(this.g, [x + 4.2, 0.7, z + 16.2], [x + 0.4, 5.3, z], 50, {
      upright: [[x + 2.4, 0.8, z + 19], [x + 0.2, 5.0, z], 58],
      key: 0.9,
      ...o,
    });
  }

  async line(who, text, shot) {
    const { g } = this;
    if (shot) shot();
    else if (who === "repka") this.giant();
    else g.cam.face(g.cast[who]);
    await g.ui.say(who, text);
    g.ui.hush();
  }

  /** Like at noon in a western: eyes, eyes, and the distance between them. */
  async round(text, who) {
    const { g, rp } = this;
    this.eyes(rp, { side: 1 });
    g.sound.boom(0.8);
    await g.wait(0.75);
    this.eyes(g.cast[who], { side: -1 });
    g.sound.boom(0.8);
    await g.wait(0.75);
    this.duel({ from: { back: 0.72, up: -0.4 }, over: 2, shape: SHAPE.settle });
    g.ui.shout(text);
    await g.wait(1.9);
  }
  eyes(a, o) {
    this.g.cam.face(a, {
      dist: a === this.rp ? 1.5 : 2.3,
      fov: a === this.rp ? 20 : 16,
      chest: 0.02,
      up: 0,
      from: { zoom: 1.35 },
      over: 0.9,
      ...o,
    });
  }
  /** Whoever is at the mark, from the knees up. */
  hero(o) {
    const [mx, mz] = this.mark;
    tall(this.g, [mx - 1.3, 0.8, mz + 5.6], [mx, 2.05, mz], 38, {
      upright: [[mx - 1.2, 0.9, mz + 7.2], [mx, 1.9, mz], 52],
      key: 1.6,
      aperture: 0.6,
      ...o,
    });
    this.g.cam.shot.focus = v(mx, 0, mz);
  }

  /** The ones who watch, all of them in the air. */
  crowd() {
    const x = 6.4;
    // far enough for the dog, who is up on somebody's head when she flies
    tall(this.g, [x - 1.6, 0.7, 13.6], [x, 2.5, 0.6], 46, {
      upright: [[x - 1.6, 0.8, 15], [x, 1.9, 0.6], 56],
      key: 1.3,
      roll: 0.07,
      from: { back: 1.15 },
      over: 1.2,
    });
    this.g.cam.shot.focus = v(x, 0, 1);
  }

  /** Everybody who stands on the ground leaves it for a moment; `load` names who has something over her head. */
  quake(k, { except = [], load } = {}) {
    const { g, rp, people } = this;
    g.fx.impact(rp.group.position.clone(), 1.2 + k * 0.4, 3.6);
    g.sound.boom(1.4);
    g.cam.shake(0.6 * k);
    for (const a of people)
      if (a.name === load) void kicked(g, a, 0.45 * k, { load: true });
      else if (!except.includes(a.name)) void kicked(g, a, rnd(0.6, 0.9) * k);
  }
  score(text) {
    this.g.ui.weight(text);
    this.g.sound.clank(1, 0.8);
  }

  /** Grandma presses pancakes, the turnip curls her hut. */
  async press() {
    const { g, it, rp } = this,
      { ui, cast } = g,
      a = cast.babka,
      r = a.rig,
      bar = barbell([], 3.5, 0.042),
      dir = new THREE.Vector3(),
      house = g.W.izba,
      stood = [house.position.clone(), house.rotation.clone()];
    for (const s of [1, -1])
      for (const [i, R] of [0.72, 0.6].entries()) {
        const m = blinPlate(R, 0.07);
        m.position.x = s * (1.3 + i * 0.15);
        bar.add(m);
      }
    let up = 0,
      one = 0;
    await g.cut(() => {
      this.places("babka");
      it.act(() => P.lats(rp.rig), 5);
      g.app.scene.add(bar);
      this.duel();
    });
    const free = direct(g, a, () => (one ? P.oneHand(r, one) : P.press(r, up))),
      hold = () => {
        const [L, R] = ["L", "R"].map((s) => a.group.localToWorld(r.fist(s)));
        dir
          .set(1, one * 0.05, 0)
          .applyQuaternion(a.group.quaternion)
          .normalize();
        bar.position.copy(R).lerp(L, 0.5 * (1 - one));
        bar.quaternion.setFromUnitVectors(v(1, 0, 0), dir);
      };
    g.tick.add(hold);
    await this.round("Раунд первый!", "babka");
    await this.line("babka", "Я первая. И быстро: у меня в избе тесто подходит.");
    this.duel();
    g.fx.rage(0.5);
    g.sound.set("workout", 0.7);
    await timing(g, "Жим бабкин, стоя", "Жми в раскалённой дуге. Тесто ждать не будет", {
      hits: 3,
      speed: 2.7,
      width: 0.8,
      tick: (n, kick) => {
        up = Math.min(1, kick * 1.5);
        a.strain = 0.3 + n * 0.3 + kick * 0.3;
        a.jaw = kick * 0.6;
        a.fire = n;
      },
      onHit: (n) => g.fx.impact(a.group.position.clone(), 0.4 + n * 0.15, 1.2),
    });
    up = 1;
    this.hero({ from: { turn: -0.5, back: 1.15 }, over: 2.2 });
    ui.shout("А теперь одной!", "low");
    await g.tween(0.7, (k) => {
      one = k;
    });
    await g.wait(1.0);

    // whatever is at hand
    let bent = 0;
    const carry = () => {
      const f = rp.group.localToWorld(rp.rig.fist("R"));
      house.position.set(f.x, f.y + 0.48, f.z);
      house.rotation.set(0, this.facing + 0.1, (1 - bent) * 0.05);
    };
    house.traverse((o) => {
      o.frustumCulled = false;
    });
    await g.cut(() => {
      ui.hush();
      it.act(() => P.curl(rp.rig, bent), 12);
      g.tick.add(carry);
      const [x, z] = this.home;
      tall(g, [x + 2.4, 0.8, z + 17.5], [x - 0.9, 5.0, z], 50, {
        upright: [[x + 0.2, 1.0, z + 24], [x - 2.6, 5.8, z], 62],
        key: 0.9,
        from: { turn: 0.4, back: 0.85 },
        over: 5,
      });
    });
    ui.weight("47 тонн");
    ui.shout("Гантелька!", "low");
    for (let i = 0; i < 3; i++) {
      await g.tween(0.5, (k) => {
        bent = k;
        rp.strain = 0.3 + k * 0.3;
        if (Math.random() < 0.4)
          g.particles.dust(
            { x: house.position.x + rnd(-2, 2), y: house.position.y, z: house.position.z + 1.8 },
            2,
            0.8,
          );
      });
      g.sound.creak();
      g.cam.shake(0.3);
      if (i < 2)
        await g.tween(0.55, (k) => {
          bent = 1 - k;
        });
    }
    ui.weight(null);
    await this.line("babka", "Ровнее держи. Тесто осядет.");
    await g.cut(() => {
      g.tick.delete(carry);
      g.tick.delete(hold);
      free();
      g.app.scene.remove(bar);
      house.position.copy(stood[0]);
      house.rotation.copy(stood[1]);
    });
  }

  /** The student squats with a dog, the turnip just squats. */
  async squat() {
    const { g, it, rp } = this,
      { ui, cast } = g,
      a = cast.vnuchka,
      dog = cast.zhuchka,
      r = a.rig;
    let deep = 0;
    this.places("vnuchka", "zhuchka");
    it.act(() => P.lats(rp.rig), 5);
    rp.strain = 0;
    const free = direct(g, a, () => P.sink(P.press(r, 1, { w: 0.55 }), deep * 0.42)),
      loose = direct(g, dog, () =>
        poseLerp(
          dog.rig.over(dog.rig.base(), { head: [0, 0.5, 0], jaw: a.strain }),
          flail(dog.rig, g.t),
          0.8 * (airborne(a)?.up ?? 0), // she rides through it on top, and all her paws run
        ),
      ),
      across = new THREE.Quaternion().setFromAxisAngle(v(0, 1, 0), Math.PI / 2),
      carry = () => {
        const neck = r.wp.armL.clone().add(r.wp.armR).multiplyScalar(0.5),
          { handL, footL } = dog.rig.rest,
          o = dog.group;
        neck.y += 0.4; // on the crown of her head, and her fists see that it stays there
        o.quaternion.copy(a.group.quaternion).multiply(across);
        o.position.copy(a.group.localToWorld(neck)).sub(
          v(0, 0.5, (handL.z + footL.z) / 2)
            .multiplyScalar(dog.scale)
            .applyQuaternion(o.quaternion),
        );
      };
    g.tick.add(carry);
    const both = () => {
      const [mx, mz] = this.mark;
      tall(g, [mx - 1.3, 1.1, mz + 5.6], [mx, 2.05, mz], 34, {
        upright: [[mx - 1.2, 1.1, mz + 7.2], [mx, 1.8, mz], 48],
        key: 1.7,
        aperture: 0.7,
      });
      g.cam.shot.focus = a.group.position;
    };
    this.score("1 : 1");
    await this.round("Раунд второй!", "vnuchka");
    ui.weight(null);
    await this.line("vnuchka", "Теперь ноги. Жучка, на ручки. Будешь отягощением.", both);
    await this.line("zhuchka", "Гав. (Перевод: всю жизнь мечтала быть блином.)", both);
    this.duel();
    g.fx.rage(0.7);
    g.sound.set("workout", 0.85);
    await reps(g, "Присед с собакой", "Зажми — вверх, отпусти — вниз. Отягощение виляет хвостом", {
      count: 3,
      up: 1.0,
      down: 1.9,
      tick: (k, on) => {
        deep = 1 - ease(k);
        a.strain = 0.4 + on * 0.4;
        a.jaw = on * 0.5;
        a.fire = 0.9;
      },
      onRep: () => g.sound.whoosh(0.6),
    });
    await g.tween(0.4, (k) => {
      deep *= 1 - k;
    });

    let low = 0;
    it.act(() => P.squat(rp.rig, low, { w: 0.9 }), 16);
    this.giant({ from: { back: 0.8 }, over: 1.4 });
    await g.tween(0.9, (k) => {
      low = -0.1 * k;
      rp.strain = k * 0.5;
    });
    await g.tween(
      0.28,
      (k) => {
        low = -0.1 + 1.1 * k;
      },
      (u) => u * u,
    );
    ui.shout("До земли!", "low");
    void slowmo(g, 0.5, 0.9);
    this.quake(1.5, { except: ["zhuchka"], load: "vnuchka" });
    await g.wait(0.25);
    this.crowd();
    await g.wait(1.15); // until they are down and their knees have taken it
    this.duel();
    await g.tween(0.9, (k) => {
      low = 1 - k;
    });
    rp.strain = 0;
    await this.line("krot", "Снизу стучат. А снизу живу я.");
    this.score("2 : 2");
    await g.cut(() => {
      g.tick.delete(carry);
      free();
      loose();
    });
  }

  /** The turnip does not see the third one, and steps forward. */
  async boot() {
    const { g, it, rp } = this,
      { ui, cast } = g,
      a = cast.myshka,
      r = a.rig,
      R = rp.rig,
      /** The height of the mouse's fists in the turnip's units: that far the boot gets, and no further. */
      stop = (P.overhead(r) * a.scale) / rp.scale;
    let up = 0,
      out = 0,
      bend = 0,
      won = false;
    /** Its left leg `out` in front of it, the boot `up` over the ground. */
    const step = () =>
      R.over(P.lats(R), {
        hip: [-0.16 * out, R.rest.hips.y - 0.03 - 0.05 * out, 0.04 * out],
        hipR: [-0.12 * out - up * 0.25, 0, -0.06 * out],
        chest: [-0.06, 0, 0.08 * out],
        fL: [R.rest.footL.x + 0.06, R.rest.footL.y + up, AHEAD * out],
        tL: [-0.1 * Math.min(1, up * 4), 0.1, 0],
        kL: [0.4, 0.2, 1],
      });
    this.places();
    it.act(step, 14);
    const under = rp.group.localToWorld(v(R.rest.footL.x + 0.06, 0, AHEAD + 0.07));
    cast.w.myshka.place(under.x, under.z, 0.1);
    a.look3 = null;
    const free = direct(g, a, () => (won ? P.lats(r) : P.sink(P.press(r, 1, { w: 0.62 }), bend)));
    this.giant();
    ui.shout("Раунд третий!");
    await g.wait(1.9);
    ui.weight(null);
    await this.line("repka", "Кто третий? Не вижу.");
    // what it does not see: a mouse, from as high as its eyes are
    const eye = rp.headAt();
    a.look3 = eye;
    tall(g, [under.x + 1.0, 6.4, under.z + 4.4], [under.x, 0.6, under.z], 26, {
      upright: [[under.x + 0.8, 7.4, under.z + 5.2], [under.x, 0.7, under.z], 44],
      key: 1.5,
      from: { zoom: 2.2, back: 1.1 },
      over: 1.5,
      shape: SHAPE.glide,
    });
    g.cam.shot.focus = under;
    await g.wait(1.9);
    a.look3 = null;
    this.giant({ from: { back: 0.85, look: [0, -1.2, 0] }, over: 1.1 });
    await g.tween(0.9, (k) => {
      out = k;
      up = Math.sin(k * Math.PI * 0.62) * 0.42;
    });
    const from = up;
    await g.tween(
      0.2,
      (k) => {
        up = from + (stop - from) * k;
      },
      (u) => u * u,
    );
    g.sound.clank(1, 0.5);
    g.sound.boom(1);
    g.fx.impact(under.clone(), 1.0, 1.8);
    const near = (o) =>
      tall(g, [under.x + 1.2, 0.5, under.z + 5.0], [under.x - 0.1, 1.2, under.z], 34, {
        upright: [[under.x + 1.0, 0.6, under.z + 6.6], [under.x, 1.5, under.z], 50],
        key: 1.3,
        ...o,
      });
    near({ from: { back: 1.7, zoom: 1.1 }, over: 0.8, shape: SHAPE.whip });
    g.cam.shot.focus = under;
    await g.wait(1.0);
    await this.line("myshka", "Под ноги смотри.", near);
    near({ from: null });
    g.cam.shot.pos.z += 0.8;
    g.cam.shot.at.y -= g.cam.portrait() ? 0.5 : 0.65; // so that the gauge covers the ground and not the mouse
    g.cam.jump();
    g.fx.rage(0.95);
    g.sound.set("workout", 1);
    ui.weight("Репка 30 тонн : 41 кг Мышка");
    await mash(g, "Жим с Репкой", "Долби! Сорок один килограмм держит весь урожай", {
      need: 20,
      decay: 0.12,
      tick: (k, push) => {
        bend = 0.3 * (1 - k) - push * 0.03;
        up = stop - (bend * a.scale) / rp.scale;
        a.strain = 0.5 + push * 0.5;
        a.jaw = 0.3 + push * 0.6;
        a.fire = 0.6 + k;
        rp.strain = k;
        if (Math.random() < 0.3) g.particles.dust(under, 1, 0.5);
      },
    });
    ui.weight(null);

    // and up it goes
    this.duel({ from: { turn: 0.55, back: 0.72 }, over: 2.6 });
    void slowmo(g, 0.55, 1.6);
    g.sound.whoosh(1);
    ui.shout("Полетела!", "low");
    const p0 = rp.group.position.clone();
    const { x: sole, y: low } = R.rest.footL,
      down = P.sit(R, { y: 0.2 });
    bend = 0;
    await leap(g, rp, {
      to: p0.clone().setZ(p0.z - 1.6),
      time: 1.1,
      high: 1.5,
      act: (p) => it.act(() => p, 12),
      pose: (u, t) =>
        u > 0.66
          ? R.over(down, { fB: [sole + 0.16, low + 0.3 * (1 - u), 0.6], jaw: 0.8 }) // legs first
          : R.over(flail(R, t), {
              fB: u < 0.22 ? [sole, low, 0.1] : [sole + 0.1, low + 0.36, 0.36],
            }),
    });
    g.app.timeScale = 1;
    // thirty tons sit down: the back goes on, and so do the leaves
    let nod = 0;
    it.act(() => R.over(down, { spine: [0.34 * nod, 0, 0], head: [0.4 * nod, 0, 0] }), 16);
    void g.tween(1.1, (_, u) => {
      nod = Math.exp(-u * 4) * Math.sin(u * 11) * (1 - u) * 1.8;
      rp.tuft.rotation.x = 0.4 * nod;
    });
    rp.fire = 0.2;
    rp.strain = 0;
    this.quake(2.2, { except: ["myshka"] });
    g.app.cinema.flash = 0.5;
    g.fx.rage(0.4);
    ui.shout("Бам!", "low");
    await g.wait(1.5);
    this.score("3 : 2");
    won = true;
    await this.line("repka", "…Чем вы её кормите?", () => this.duel());
    a.strain = 0;
    a.jaw = 0;
    a.fire = 0;
    await this.line("myshka", "Сыром.");
    await this.line("koshka", "Я её однажды ловила. С тех пор на сухом корме.");
    ui.weight(null);
    free();
  }
}

/** Resolves with the function that takes the tower down, for the next cut. */
export async function battle(g, it, people) {
  const b = new Battle(g, it, people);
  await g.cut(() => {
    it.bed.tidy();
    b.places();
    b.giant();
  });
  await b.line(
    "repka",
    "Только кого попало я на сцену не вожу. Отбор — здесь. Выходите по одному.",
  );
  await b.line("krot", "Сужу я. Я одинаково обижен на обе стороны.");
  await b.press();
  await b.squat();
  await b.boot();
  const t = await tower(b);
  return () => t.leave();
}
