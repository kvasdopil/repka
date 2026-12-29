// Push-ups with the household on the back, then with one finger, then it is the planet that moves.
import * as THREE from "three";
import { ease } from "../engine/rig.js";
import { coil, during, leap, settle, vault } from "../game/leap.js";
import * as P from "../game/poses.js";
import { kettlebell } from "../world/iron.js";
import { balance, mash, reps, timing } from "./minigames.js";
import { Stage } from "./stage.js";
import { planet } from "./planet.js";

/** How far towards his hips the dog stands, or her hind paws miss the roof. A share of the way from chest to hips. */
const AFT = 0.15;

export async function pushups(g) {
  const st = new Stage(g, 12.2, 1.0, -0.95).enter(),
    { d, r } = st,
    ui = g.ui,
    S = d.scale,
    dog = g.cast.zhuchka,
    kennel = g.W.props.kennel,
    home = { p: kennel.position.clone(), r: kennel.rotation.clone() };
  g.cast.w.zhuchka.place(9.0, 2.6, 1.8);
  let k0 = 1,
    o = {};
  const hold = () => {
    st.pose = P.pushup(r, k0, o);
  };
  hold();
  d.snap(st.pose);
  const back = (up = 0, along = 0) => {
    const c = d.at("chest"),
      h = d.at("hips"),
      p = c.clone().lerp(h, 0.35 + along);
    p.y += 0.3 * S + up;
    return p;
  };

  // 1. the ordinary kind
  st.shot([-3.2, 0.75, 5.0], [0, 0.95, 0], 38);
  st.hell(1);
  ui.weight("Свой вес");
  ui.shout("Упор лёжа!");
  await reps(g, "Отжимания", "Зажми — вверх, отпусти — вниз. Бородой до земли", {
    count: 3,
    up: 1.4,
    down: 2.4,
    tick: (k) => {
      k0 = ease(k);
      d.strain = 0.2;
      hold();
    },
    showCount: true,
  });

  // 2. passengers
  const stack = [];
  const toss = (obj, up, along) => {
    const from = obj.position.clone();
    return g.tween(0.6, (k) => {
      obj.position.lerpVectors(from, back(up, along), k);
      obj.position.y += Math.sin(k * Math.PI) * 1.4;
    });
  };
  const jump = async (_, up, along) => {
    const { rig } = dog;
    await during(g, dog, () => coil(rig), 0.3, 13);
    await leap(g, dog, {
      to: () => back(up, along),
      time: 0.8,
      high: 0.45,
      quick: 15,
      pose: (u) => (u < 1 ? vault(rig, u) : rig.base()),
    });
    void settle(g, dog, coil(rig), rig.base());
  };
  const board = async (obj, up, label, tag, come = toss, along = 0) => {
    g.sound.whoosh(0.8);
    await come(obj, up, along);
    stack.push({ obj, up, along });
    g.fx.impact(st.world(0, 0, 0.3), 0.6, 1.3);
    g.sound.clank(0.8, 0.8);
    ui.weight(label);
    ui.shout(tag);
    k0 = Math.max(0, k0 - 0.25);
    hold();
    await g.wait(0.55);
  };
  st.each = () => {
    for (const s of stack) {
      const p = back(s.up, s.along);
      s.obj.position.copy(p);
      s.obj.rotation.set(
        s.obj === dog.group ? 0 : 0.02 * Math.sin(g.t * 9),
        s.yaw ?? s.obj.rotation.y,
        0.03 * Math.sin(g.t * 7 + s.up),
      );
    }
  };
  st.shot([-4.6, 1.1, 10.4], [0, 2.45, 0], 40);
  st.hell(2);
  kennel.rotation.set(0, st.yaw, 0); // its door over his head, where the lens sees it
  await board(kennel, 0.02, "+ будка", "Будка!");
  dog.script = true;
  dog.to(dog.rig.base(), 0);
  await board(dog.group, 0.98, "+ будка + Жучка", "Гав!", jump, AFT);
  const bells = [0, 1].map((i) => {
    const b = kettlebell(0.26 + i * 0.05, i ? "gold" : "iron");
    b.position.set(st.x + 3, st.y, st.z + 2);
    return st.add(b);
  });
  await board(bells[1], 2.71, "+ гиря на Жучку", "И гирю!", toss, AFT);
  await reps(g, "С пассажирами", "Плавно! На спине живые люди. Точнее, собака", {
    count: 3,
    up: 0.8,
    down: 1.6,
    tick: (k, on) => {
      k0 = ease(k);
      d.strain = 0.6 + on * 0.25;
      d.jaw = 0.25 + on * 0.5;
      dog.jaw = 0.4 + 0.4 * Math.abs(Math.sin(g.t * 5));
      hold();
    },
    onRep: () => g.sound.playClip("wood", 0.53, 0.86),
  });

  // 3. clap
  st.hell(3);
  ui.shout("С хлопком!");
  let air = 0;
  o = {};
  await timing(g, "С хлопком!", "Жми в дуге — толчок. Земля сама отойдёт", {
    hits: 3,
    speed: 2.9,
    tick: (n, kick) => {
      air = kick * 0.45;
      k0 = 0.35 + kick * 0.65;
      o = { air, wide: 1 - kick * 1.4 };
      d.strain = 0.75 + kick * 0.25;
      hold();
    },
    onHit: () => {
      g.fx.impact(st.world(0, 0, 0.4), 0.9, 1.8);
      g.sound.clap();
    },
  });

  // 4. everyone off, one finger on
  await g.cut(() => {
    stack.length = 0;
    kennel.position.copy(home.p);
    kennel.rotation.copy(home.r);
    dog.script = false;
    g.cast.w.zhuchka.place(9.0, 2.6, 1.8);
    for (const b of bells) b.visible = false;
    o = { hands: 0.5 };
    k0 = 1;
    hold();
    d.snap(st.pose);
    st.shot([-2.7, 1.0, 5.2], [0, 1.0, 0], 38);
  });
  st.hell(4);
  d.finger = "pinkyR";
  ui.weight("Один палец");
  ui.shout("Мизинец!");
  await balance(g, "На мизинце", "Держи центр: левая или правая сторона экрана", {
    time: 5,
    zone: 0.34,
    wild: 1.06,
    tick: (x, k, slip) => {
      k0 = 0.35 + 0.6 * Math.abs(Math.cos(k * Math.PI * 3));
      o = { hands: 0.5 };
      d.strain = 0.9 + slip * 0.1;
      d.jaw = 0.35 + slip * 0.6;
      hold();
      st.pose[5] += x * 0.12;
    },
  });

  d.finger = null;

  // 5. "He is not pushing himself up. He is pushing the Earth down."
  g.closeups = true;
  await g.ui.say("zhuchka", "Гав. Гав-гав. (Перевод: ты не отжимаешься. Ты отжимаешь планету.)");
  ui.hush();
  g.closeups = false;
  await planet(g, st, { mash, reps });
  g.fx.impact(st.world(0, 0, 0), 1.3, 3);
  ui.shout("Подвинул!");
  st.shot([-1.0, 1.0, 6.4], [0, 1.6, 0], 36);
  st.hell(3);
  st.pose = P.mostMuscular(r);
  await g.wait(1.0);
  await g.grow(1700);
  await g.cut(() => {
    st.leave();
    d.snap(P.lats(r));
    g.cast.w.ded.place(11.6, 1.4, -1.2);
    g.cast.w.zhuchka.place(9.2, 2.2, 1.7);
  });
  void THREE;
}
