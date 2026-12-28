// Pull-ups under a tree with a cat on it. In the end the tree does the moving.
import * as THREE from "three";
import { ease, OFF } from "../engine/rig.js";
import { during, flail, leap, reach, settle, tuck } from "../game/leap.js";
import * as P from "../game/poses.js";
import { SHAPE } from "../game/travel.js";
import { SPOT } from "../world/terrain.js";
import { balance, mash, reps, timing } from "./minigames.js";
import { slowmo, Stage } from "./stage.js";

export async function pullups(g) {
  const st = new Stage(g, SPOT.bar.x, SPOT.bar.z, 0).enter(),
    { d, r } = st,
    ui = g.ui,
    cat = g.cast.koshka,
    tree = g.W.bar,
    rig = g.W.props.pull,
    y0 = g.W.props.pullY,
    base = { t: tree.position.y, r: rig.position.y };
  const top =
    new THREE.Raycaster(
      new THREE.Vector3(st.x, 20, st.z),
      new THREE.Vector3(0, -1, 0),
    ).intersectObject(tree)[0]?.point.y ?? st.y + 5.6;
  let k0 = 0,
    down = 0,
    sides = "LR",
    sway = 0;
  const bar = () => (y0 - down) / d.scale,
    hold = () => {
      st.pose = P.hang(r, k0, { bar: bar(), sides, sway, tuck: 0.9 });
    };
  g.cast.w.koshka.place(5.0, -6.0, -0.7);
  cat.look3 = d.headAt();
  hold();
  d.snap(st.pose);
  // the tree squats; everything on it comes along
  const seat = { on: false };
  st.each = () => {
    const s = 1 - down / (top - st.y);
    tree.scale.y = s;
    tree.position.y = base.t;
    rig.position.y = base.r - down;
    if (seat.on) {
      cat.group.position.set(st.x, top - down - 0.4 * cat.scale + 0.14 * cat.scale, st.z + 0.05);
    }
  };

  st.shot([-2.0, 0.8, 7.6], [0, 3.0, 0], 42);
  st.hell(1);
  ui.weight("Свой вес");
  ui.shout("Повис!");
  await g.wait(0.6);
  await reps(g, "Подтягивания", "Зажми — к перекладине, отпусти — вниз. Без раскачки!", {
    count: 3,
    up: 1.2,
    down: 2.2,
    tick: (k) => {
      k0 = ease(k);
      d.strain = 0.3;
      hold();
    },
    showCount: true,
  });

  // the cat gets on
  await g.cut(() => {
    cat.script = true;
    seat.on = true;
    cat.pose.set(P.sit(cat.rig, { y: 0.4 }));
    cat.group.rotation.y = 0;
    cat.look3 = null;
    down = 0.25;
    hold();
    st.shot([2.6, 0.7, 9.8], [0, 3.7, 0], 44);
  });
  const nap = () => {
    cat.to(cat.rig.over(P.sit(cat.rig, { y: 0.4 }), { head: [0.12, 0.2, 0.15] }), 5, 0.016);
  };
  g.tick.add(nap);
  st.hell(2);
  g.fx.impact(st.world(0, 0, 0), 0.7, 1.4);
  g.sound.creak();
  ui.weight("+ Кошка, 310 кг мышц");
  g.closeups = true;
  await g.ui.say("koshka", "Я тут посижу. Не отвлекайся.");
  ui.hush();
  g.closeups = false;
  st.shot([2.6, 0.7, 9.8], [0, 3.7, 0], 44);
  await reps(g, "С кошкой", "Она ничего не делает. Просто существует. С весом", {
    count: 3,
    up: 0.8,
    down: 1.7,
    tick: (k, on) => {
      k0 = ease(k);
      down = 0.25 + on * 0.06;
      d.strain = 0.55 + on * 0.3;
      d.jaw = 0.2 + on * 0.5;
      hold();
    },
    onRep: () => g.sound.creak(),
  });

  // one arm
  st.hell(3);
  ui.shout("Одной рукой!");
  sides = "R";
  st.shot([-2.2, 0.7, 7.6], [0, 3.2, 0], 42);
  await g.tween(0.6, () => hold());
  await balance(g, "На одной руке", "Гаси раскачку: левая или правая сторона экрана", {
    tick: (x, k, slip) => {
      k0 = 0.5 + 0.45 * Math.sin(k * Math.PI * 4 - 1.5);
      sway = x * 0.22;
      d.strain = 0.8 + slip * 0.2;
      d.jaw = 0.4 + slip * 0.6;
      hold();
      st.pose[5] = x * 0.22;
    },
  });

  // no arms
  st.hell(4);
  ui.shout("Бородой!!!");
  st.shot([1.8, 1.4, 6.4], [0, 3.2, 0], 40);
  sway = 0;
  let lift = 0.5;
  const beard = () => {
    const t = bar() - 0.13 - lift * 0.2;
    st.pose = P.byBeard(r, t);
    d.beardAt = st.world(0, bar() + 0.03, -0.03);
  };
  beard();
  await timing(g, "Бородой", "Жми в раскалённой дуге. Руки не нужны — руки отдыхают", {
    hits: 4,
    speed: 3.0,
    width: 0.72,
    tick: (n, kick) => {
      lift = 0.8 - kick * 0.8;
      d.strain = 0.85 + kick * 0.15;
      d.jaw = 0.2 + kick * 0.7;
      beard();
    },
    onHit: () => g.sound.whoosh(0.9),
  });
  d.beardAt = null;

  // not up to the tree: the tree down to him
  st.hell(5);
  sides = "LR";
  k0 = 0;
  st.shot([3.2, 0.9, 10.6], [0, 3.1, 0], 46);
  ui.weight("+ дерево, 400 лет");
  ui.shout("Дерево — к себе!");
  hold();
  await g.wait(0.5);
  const d0 = down,
    low = y0 - P.racked(r) * d.scale;
  await mash(g, "Тяни дерево вниз!", "Долби! Настоящий мужик не тянется к дереву", {
    need: 26,
    decay: 0.12,
    tick: (k, push) => {
      down = d0 + (low - d0) * k;
      const b = bar(),
        chest = P.racked(r),
        reach = P.overhead(r);
      if (b > reach) {
        k0 = 0;
        hold();
      } else
        st.pose = P.pulldown(r, Math.max(0, Math.min(1, (b - chest) / (reach - chest))), {
          w: 0.5,
          dip: push * 0.3,
        });
      d.strain = 1;
      d.jaw = 0.4 + push * 0.6;
      if (Math.random() < 0.05) g.sound.creak();
      if (Math.random() < 0.2)
        g.particles.dust(st.world((Math.random() - 0.5) * 2.6, 0.05, 0), 3, 0.8);
    },
  });
  g.fx.impact(st.world(0, 0, 0), 1.2, 2.6);
  g.sound.crack(1);
  ui.shout("Поклонилось!");
  await g.wait(0.9);

  // and he lets go
  g.closeups = true;
  await g.ui.say("koshka", "Дед. Только не отпус…");
  ui.hush();
  g.closeups = false;
  st.shot([2.0, 1.2, 14], [0, 4.6, 0], 52, {
    from: { turn: -0.5, back: 0.75, up: -0.5 },
    over: 3.2,
    shape: SHAPE.glide,
  });
  st.pose = P.lats(r);
  g.sound.whoosh(1);
  g.sound.boom(1);
  void slowmo(g, 0.5, 1.6);
  g.tick.delete(nap);
  const s0 = down,
    c = cat.rig;
  void g.tween(
    1.5,
    (_, u) => {
      down = u < 1 ? s0 * Math.exp(-u * 9) * Math.cos(u * 26) : 0;
    },
    (u) => u,
  );
  // the branch presses her flat before it lets go of her
  await during(
    g,
    cat,
    () => c.over(P.sit(c, { y: 0.3 }), { head: [0.5, 0, 0], shrug: 1 }),
    0.09,
    26,
  );
  seat.on = false;
  const land = new THREE.Vector3(st.x + 3.4, 0, st.z + 4.2);
  land.y = g.h(land.x, land.z);
  await leap(g, cat, {
    to: land,
    yaw: -0.7, // the arm behind her is seen against the sky, not against the shed
    time: 1.5,
    high: 1.4,
    spin: 2,
    pose: (u, t) => (u < 0.2 ? flail(c, t) : u < 0.6 ? tuck(c) : u < 0.9 ? reach(c) : P.pounce(c)),
  });
  const soft = P.pounce(c);
  soft[OFF.hip + 1] -= 0.12;
  soft[OFF.chest] += 0.25;
  void settle(g, cat, soft, P.pounce(c));
  g.fx.impact(land, 1.3, 2.4);
  ui.shout("На четыре лапы!");
  const upright = g.cam.portrait(); // too narrow for Ded beside her
  g.cam.frame(
    [land.x - 0.3, land.y + 0.65, land.z + 6],
    [land.x + (upright ? 0.15 : -0.9), land.y + 1.7, land.z],
    upright ? 58 : 42,
    { cut: true, from: { back: 1.7, turn: 0.4, zoom: 1.1 }, over: 1.6 },
  );
  await g.wait(2.6); // the shout covers her for the first half
  await g.grow(1800);
  await g.cut(() => {
    st.leave();
    cat.script = false;
    cat.group.rotation.set(0, 0, 0);
    tree.scale.y = 1;
    rig.position.y = base.r;
    d.snap(P.lats(r));
    g.cast.w.ded.place(2.0, -5.4, 0.7);
    g.cast.w.koshka.place(4.9, -4.8, -0.8);
  });
}
