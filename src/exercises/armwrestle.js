// Ded against forty kilos of mouse. Without cheese this cannot be won.
import * as THREE from "three";
import { ease } from "../engine/rig.js";
import * as P from "../game/poses.js";
import { SPOT } from "../world/terrain.js";
import { mash } from "./minigames.js";
import { slowmo, Stage } from "./stage.js";

const VIEW = [[-0.9, 1.75, 5.6], [-0.75, 0.95, 0], 40];

/** Resolves true when the mouse goes down. `cheese` is whether Ded has the argument ready. */
export async function armwrestle(g, cheese) {
  const S = SPOT.stump,
    st = new Stage(g, S.x + 1.42, S.z, -Math.PI / 2).enter(),
    { d, r } = st,
    ui = g.ui,
    m = g.cast.myshka,
    top = st.y + 0.64,
    stump = g.W.props.stump;
  g.cast.w.myshka.place(S.x - 0.52, S.z - 0.02, Math.PI / 2);
  m.script = true;
  let w = 0;
  const H = new THREE.Vector3(); // the knot of two fists, swinging over the stump
  const hold = (k) => {
    const a = w * 1.35;
    H.set(S.x + 0.02, top + 0.12 + Math.cos(a) * 0.4, S.z + Math.sin(a) * 0.46);
    const lean = w;
    d.group.updateMatrixWorld(true);
    m.group.updateMatrixWorld(true);
    const h = d.group.worldToLocal(H.clone().add(new THREE.Vector3(0.05, 0.03, 0))),
      q = m.group.worldToLocal(H.clone().add(new THREE.Vector3(-0.06, -0.02, 0)));
    st.pose = P.wrestle(r, h.toArray(), { lean });
    const o = P.wrestle(m.rig, q.toArray(), { kneeling: false, lean: -lean });
    m.to(o, k, 0.016);
  };
  hold(0);
  d.snap(st.pose);
  st.each = () => hold(14);
  d.look3 = m.headAt();
  m.look3 = d.headAt();

  g.fx.clear(new THREE.Vector3(S.x + 0.3, st.y, S.z + 0.9), 3.0);
  st.shot(...VIEW);
  st.hell(1);
  ui.weight("Дед 280 кг : 41 кг Мышка");
  ui.shout("Армрестлинг!");
  await g.wait(0.9);
  st.hell(3);
  await mash(g, "Дави!", "Долби! Это всего лишь мышь", {
    need: 18,
    cap: 0.97,
    tick: (k, push) => {
      w = ease(k) * 0.93;
      d.strain = 0.6 + push * 0.4;
      d.jaw = 0.4 + push * 0.6;
      m.strain = 0.05;
    },
  });
  let stuck = true;
  const jam = (dt) => {
    if (stuck) w = 0.93 + Math.sin(g.t * 23) * 0.012;
    void dt;
  };
  g.tick.add(jam);
  st.hell(4);
  ui.shout("97%", "bad");
  const line = async (who, t) => {
    g.closeups = true;
    await ui.say(who, t);
    ui.hush();
    g.closeups = false;
    st.shot(...VIEW);
  };
  await line(
    "myshka",
    cheese
      ? "Та же рука, тот же пенёк. А пахнет почему-то праздником."
      : "Ты уже начал? Скажи, когда начнёшь.",
  );

  if (!cheese) {
    await line("myshka", "Ладно. Моя очередь.");
    stuck = false;
    m.fire = 1.3;
    g.sound.whoosh(1);
    await g.tween(
      0.16,
      (k) => {
        w = 0.93 - 1.95 * k;
      },
      (u) => u * u,
    );
    g.fx.impact(H.clone().setY(st.y), 1.3, 2.2);
    g.sound.crack(1);
    ui.shout("Бам!", "bad");
    g.app.cinema.flash = 0.8;
    st.each = null;
    m.script = false;
    d.look3 = null;
    const p0 = d.group.position.clone();
    st.pose = P.flat(r);
    await g.tween(
      0.55,
      (k, u) => {
        d.group.position.x = p0.x + 2.2 * u;
        d.group.position.y = p0.y + Math.sin(u * Math.PI) * 1.3;
      },
      (u) => u,
    );
    g.fx.impact(d.group.position.clone().setY(g.h(d.group.position.x, S.z)), 1.1, 2.0);
    d.group.position.y = g.h(d.group.position.x, S.z);
    await g.wait(1.4);
    g.tick.delete(jam);
    await g.cut(() => {
      st.leave();
      m.fire = 0;
      m.look3 = null;
      m.strain = 0;
      d.snap(P.lats(r));
      g.cast.w.ded.place(S.x + 2.9, S.z + 1.0, -1.3);
      g.cast.w.myshka.place(S.x + 0.9, S.z + 1.0, 1.0);
    });
    return false;
  }

  // the argument
  g.ui.hud(true);
  ui.shout("Доставай сыр!");
  ui.goal("Сыр! Жми на сыр в сумке!");
  await new Promise((done) => {
    ui.onItem = (id) => {
      if (id === "cheese") {
        ui.onItem = g.onItem;
        done();
      }
    };
    if (ui.auto) setTimeout(() => ui.onItem?.("cheese"), 300);
  });
  ui.take("cheese");
  g.ui.hud(false);
  const c = g.W.props.cheese;
  c.visible = true;
  g.app.scene.add(c);
  const near = () => {
    const h = m.headAt();
    c.position.set(h.x + 0.3, h.y - 0.02, h.z + 0.26);
    c.rotation.set(0.2, g.t * 1.5, 0.2);
  };
  g.tick.add(near);
  g.sound.ding(1.3);
  await line("myshka", "Это… это маасдам? Выдержанный?.. Нет. Соберись, тряпка. Собери-и-ись…");
  stuck = false;
  m.jaw = 0.8;
  st.hell(5);
  ui.shout("Дави! Дави!");
  st.shot([-1.5, 1.35, 4.9], [-0.75, 0.95, 0], 40);
  await mash(g, "Дожимай!", "Последние три процента. Самые дорогие в жизни", {
    need: 26,
    decay: 0.16,
    tick: (k, push) => {
      w = 0.93 + 0.12 * ease(k);
      d.strain = 1;
      d.jaw = 0.5 + push * 0.5;
      m.strain = 0.8;
      m.fire = 1;
    },
  });
  void slowmo(g, 0.35, 0.8);
  await g.tween(0.2, (k) => {
    w = 1.05 + k * 0.25;
  });
  g.tick.delete(near);
  c.visible = false;
  g.fx.impact(H.clone().setY(st.y), 1.6, 3.2);
  g.sound.crack(1);
  stump.scale.set(1.25, 0.45, 1.25);
  ui.shout("Уложил!");
  g.app.cinema.flash = 0.9;
  await g.wait(1.4);
  st.each = null;
  m.script = false;
  m.strain = 0;
  m.fire = 0;
  m.look3 = null;
  g.tick.delete(jam);
  st.shot([0.2, 1.0, 6.4], [-0.3, 1.8, 0], 38);
  st.pose = P.roar(r);
  d.look3 = null;
  g.sound.growl(48, 1.6, 0.8, 1);
  await g.wait(1.0);
  await g.grow(2200);
  await g.cut(() => {
    st.leave();
    d.snap(P.lats(r));
    g.cast.w.ded.place(S.x + 2.9, S.z + 1.0, -1.3);
    g.cast.w.myshka.place(S.x + 0.9, S.z + 1.0, 1.0);
  });
  return true;
}
