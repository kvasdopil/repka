// Squats with a yoke, then a log, then the house. The house gets thrown.
import * as THREE from "three";
import { clamp, ease } from "../engine/rig.js";
import * as P from "../game/poses.js";
import { SHAPE } from "../game/travel.js";
import { MAT } from "../kit/mats.js";
import { cyl, mesh, roughCylinder } from "../kit/shapes.js";
import { v } from "../kit/random.js";
import { bucket } from "../world/iron.js";
import { balance, mash, reps, timing } from "./minigames.js";
import { slowmo, Stage } from "./stage.js";

function yoke() {
  const g = new THREE.Group();
  g.add(cyl(v(-1.9, 0, 0), v(1.9, 0, 0), 0.055, MAT.log));
  for (const s of [1, -1]) {
    g.add(cyl(v(s * 1.8, 0, 0), v(s * 1.8, -0.75, 0), 0.012, MAT.iron));
    const b = bucket(0.17);
    b.position.set(s * 1.8, -1.08, 0);
    g.add(b);
  }
  return g;
}
const THICK = 0.42; // radius of the log
function log() {
  const g = new THREE.Group(),
    m = mesh(
      roughCylinder(16, 6, 0.06).scale(THICK, 5.6, THICK), // in metres, as the bark is
      MAT.bark,
      [0, 0, 0],
      1,
      [0, 0, Math.PI / 2],
    );
  g.add(m);
  for (const s of [1, -1])
    g.add(
      mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.03, 26), MAT.end, [s * 2.8, 0, 0], 1, [
        0,
        0,
        Math.PI / 2,
      ]),
    );
  return g;
}

/** Nobody puts a house back quite where it stood. */
export function askew({ W: { izba } }, yaw = izba.rotation.y) {
  izba.rotation.set(0, yaw + 0.1, 0.015);
}

export async function squat(g) {
  const st = new Stage(g, -8.9, 0.6, 0.18).enter(),
    { d, r } = st,
    ui = g.ui,
    S = d.scale,
    girl = g.cast.vnuchka,
    izba = g.W.izba,
    home = { p: izba.position.clone(), r: izba.rotation.y };
  g.cast.w.vnuchka.place(-5.4, 1.0, -1.0);
  girl.look3 = d.headAt();
  izba.traverse((o) => {
    o.frustumCulled = false;
  });
  let load = st.add(yoke()),
    high = 0.06,
    depth = 0,
    one = 0,
    toes = 0,
    wob = 0;
  // whatever it is, it lies on the shoulders and leans with them
  const carry = () => {
    const c = d.at("chest"),
      sh = st.world(0, 0, 0);
    void sh;
    const n = d.at("neck");
    load.position.set(c.x, n.y + high, (c.z + n.z) / 2 - 0.04 * S);
    load.rotation.set(0, st.yaw, wob * 0.12);
  };
  st.each = carry;
  // on the neck a log this thick would go through the skull, so it lies on the upper back
  const behind = r.rest.chest.clone().add(v(0, 0.69, -0.394)),
    onBack = () => {
      load.position.copy(r.b.chest.localToWorld(behind.clone().sub(r.rest.chest)));
      load.rotation.set(0, st.yaw, 0);
    };
  const hold = (w = 0.78, o = {}) => {
    st.pose = P.squat(r, depth, { one, toes, w, ...o });
  };
  const holdLog = () => hold(0.85, { thick: THICK / S, behind });
  hold();
  d.snap(st.pose);

  // 1. warm-up: a yoke with two buckets of water, made for somebody's grandmother
  st.shot([0.4, 1.4, 7.2], [0, 1.45, 0], 36);
  ui.weight("16 кг");
  ui.shout("Разминка");
  st.hell(1);
  await reps(g, "Присед", "Зажми и держи, чтобы встать. Отпусти — сядешь", {
    count: 2,
    up: 1.3,
    down: 2.2,
    tick: (k) => {
      depth = 1 - ease(k);
      d.strain = 0.15;
      hold();
    },
  });

  // 2. a tree
  await g.cut(() => {
    st.g.app.scene.remove(load);
    load = st.add(log());
    st.each = onBack;
    depth = 1;
    holdLog();
    d.snap(st.pose);
    g.fx.impact(st.world(0, 0, 0), 0.7, 1.2);
  });
  st.hell(2);
  ui.weight("2 400 кг");
  ui.shout("Бревно!");
  st.shot([-1.6, 0.8, 7.4], [0, 1.6, 0], 38);
  await reps(g, "Бревно", "Колени наружу. Зажми — вверх, отпусти — вниз", {
    count: 3,
    up: 0.85,
    down: 1.7,
    tick: (k, on) => {
      depth = 1 - ease(k);
      d.strain = 0.55 + on * 0.25;
      d.jaw = 0.2 + on * 0.5;
      holdLog();
    },
    onRep: () => g.sound.creak(),
  });

  // 3. the house
  await g.cut(() => {
    st.g.app.scene.remove(load);
    load = izba;
    high = 0.39;
    st.each = carry;
    hold(0.85);
  });
  g.closeups = true;
  await g.ui.say(
    "vnuchka",
    "Дед, это несерьёзно. Возьми нормальный вес. Вон дом стоит, прохлаждается.",
  );
  ui.hush();
  g.closeups = false;
  const lift = { k: 0 },
    H = 1.5; // the house rises from its place onto the shoulders
  const tilt = () => {
    const n = d.at("neck");
    izba.position.set(n.x, n.y + high, n.z - 0.1 * S);
    izba.rotation.set(0, 0.18 + wob * 0.04, wob * 0.1);
  };
  void H;
  void lift;
  st.each = tilt;
  depth = 1;
  toes = 0;
  hold(1.0);
  st.hell(3);
  st.shot([-2.6, 0.55, 10.2], [0, 2.7, 0], 44);
  ui.weight("47 тонн");
  ui.shout("Изба!");
  g.fx.impact(st.world(0, 0, 0), 1.2, 2.2);
  g.sound.crack(1);
  await g.wait(0.9);
  await mash(g, "Вставай с домом!", "Долби! Внутри, между прочим, печь", {
    need: 24,
    decay: 0.13,
    tick: (k, push) => {
      depth = 1 - k * 0.98;
      d.strain = 0.75 + push * 0.25;
      d.jaw = 0.4 + push * 0.6;
      wob = Math.sin(g.t * 6) * 0.25 * (1 - k);
      hold(1.0);
      if (Math.random() < 0.1) {
        const p = izba.position;
        g.particles.dust(
          { x: p.x + (Math.random() - 0.5) * 5, y: p.y + 0.1, z: p.z + 1.6 },
          2,
          0.5,
        );
      }
    },
  });
  depth = 0;
  hold(1.0);
  ui.shout("Новоселье!");
  g.fx.impact(st.world(0, 0, 0), 0.9, 1.8);
  g.cam.move({ turn: 0.4, back: 0.92 }, 1.6);
  await g.wait(0.9);

  // 4. pistol, on tiptoe
  st.hell(4);
  st.shot([2.4, 0.6, 9.6], [0, 2.6, 0], 44);
  await g.tween(0.8, (k) => {
    one = k;
    toes = k;
    hold(1.0);
  });
  await balance(g, "Пистолетик на цыпочках", "Не расплещи избу: зажимай левую или правую сторону", {
    time: 5,
    zone: 0.34,
    wild: 1.08,
    tick: (x, k, slip) => {
      wob = x;
      depth = 0.1 + 0.75 * Math.sin(Math.min(1, k * 1.15) * Math.PI);
      d.strain = 0.9 + slip * 0.1;
      d.jaw = 0.4 + slip * 0.6;
      hold(1.0);
    },
  });
  await g.tween(0.5, (k) => {
    one = 1 - k;
    toes = 1 - k;
    depth = 0.1 * (1 - k);
    wob *= 0.9;
    hold(1.0);
  });

  // 5. up she goes
  st.hell(5);
  st.shot([0.8, 0.9, 13.5], [0, 4.4, 0], 50, {
    from: { back: 0.72, turn: -0.35, look: [0, -1.6, 0] },
    over: 3.4,
    shape: SHAPE.glide,
  });
  ui.shout("Подкинь!");
  await g.tween(0.45, (k) => {
    depth = k * 0.9;
    hold(1.0);
  });
  await g.tween(0.14, (k) => {
    depth = 0.9 - k * 0.9;
    toes = k;
    hold(1.0);
  });
  g.sound.whoosh(1);
  const p0 = izba.position.clone();
  st.each = null;
  st.pose = P.press(r, 1, { w: 0.6 });
  void slowmo(g, 0.45, 2.2);
  let air = 0;
  await Promise.all([
    g.tween(
      1.9,
      (k, u) => {
        air = u;
        izba.position.y = p0.y + Math.sin(u * Math.PI) * 4.6;
        izba.rotation.y = 0.18 + u * Math.PI * 2;
        if (u > 0.4 && Math.random() < 0.5)
          g.particles.dust(
            { x: p0.x + (Math.random() - 0.5) * 4, y: izba.position.y, z: p0.z },
            1,
            0.5,
          );
      },
      (u) => u,
    ),
    timing(g, "Лови!", "Дом сейчас вернётся", { hits: 1, speed: 3.4, width: 1.1 }),
  ]);
  void air;
  st.each = tilt;
  depth = 0.95;
  toes = 0;
  wob = 0;
  hold(1.0);
  d.snap(st.pose);
  st.shot([-2.2, 0.5, 8.6], [0, 1.9, 0], 42, { from: { back: 1.3, zoom: 1.15 }, over: 1.4 });
  g.fx.impact(st.world(0, 0, 0), 1.5, 3.0);
  g.sound.crack(1);
  ui.shout("Поймал!");
  await g.wait(1.2);
  await g.tween(0.8, (k) => {
    depth = 0.95 * (1 - k);
    hold(1.0);
  });
  await g.wait(0.4);

  await g.cut(async () => {
    izba.position.copy(home.p);
    askew(g, home.r);
    st.each = null;
    st.pose = P.doubleBiceps(r);
    d.snap(st.pose);
    st.hell(2);
    st.shot([0.5, 1.0, 7.8], [0, 1.95, 0], 37);
    g.fx.impact(izba.position.clone().setY(st.y), 0.8, 3);
  });
  ui.shout("Мааасса!");
  await g.wait(0.8);
  await g.grow(1600);
  await g.cut(() => {
    st.leave();
    d.snap(P.lats(r));
    girl.look3 = null;
    g.cast.w.ded.place(-7.6, 0.8, 0.9);
    g.cast.w.vnuchka.place(-5.4, 1.0, -0.9);
  });
  void clamp;
}
