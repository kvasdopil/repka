// Ded against forty kilos of mouse. Without cheese this cannot be won.
import * as THREE from "three";
import { ease, OFF } from "../engine/rig.js";
import { thrown } from "../game/leap.js";
import * as P from "../game/poses.js";
import { SPOT } from "../world/terrain.js";
import { mash } from "./minigames.js";
import { slowmo, Stage } from "./stage.js";

const VIEW = [[-0.9, 1.75, 5.6], [-0.75, 0.95, 0], 40],
  AWAY = 1.56, // of Ded from the stump: his elbow comes down on its edge
  SWING = 0.36, // the length of the arc
  RISE = 0.7, // how steeply his hand stands; hers makes a right angle with it
  PALM = 0.03; // from the middle of her fist to the middle of her hand

/** What the stump looks like after the rematch. */
export const squash = (g) => g.W.props.stump.scale.set(1.25, 0.45, 1.25);

/** Resolves true when the mouse goes down. `cheese` is whether Ded has the argument ready. */
export async function armwrestle(g, cheese) {
  const S = SPOT.stump,
    st = new Stage(g, S.x + AWAY, S.z, -Math.PI / 2).enter(),
    { d, r } = st,
    ui = g.ui,
    m = g.cast.myshka,
    top = st.y + 0.64;
  g.cast.w.myshka.place(S.x - 0.54, S.z - 0.02, Math.PI / 2);
  m.script = true;
  let w = 0,
    sunk = 0; // how far the stump has given way
  const H = new THREE.Vector3(), // the knot of two hands, swinging over the stump
    PAW = new THREE.Vector3(),
    CROSS = new THREE.Vector3();
  const hold = (dt) => {
    const a = w * 1.35,
      up = Math.cos(a),
      side = Math.sin(a);
    H.set(S.x - 0.07, top + 0.1 + up * SWING - sunk, S.z + side * SWING);
    d.group.updateMatrixWorld(true);
    m.group.updateMatrixWorld(true);
    st.pose = P.wrestle(r, d.group.worldToLocal(H.clone()).toArray(), {
      rise: RISE,
      tilt: a,
      closed: 0.72,
    });
    PAW.set(0, side, -up).multiplyScalar(PALM).add(H);
    const o = P.wrestle(m.rig, m.group.worldToLocal(PAW).toArray(), {
      huge: false,
      rise: Math.PI / 2 - RISE, // along the axis of his fist
      tilt: -a,
      closed: 0.55,
      stoop: sunk,
    });
    m.to(o, dt && st.follow, dt);
  };
  // his heavy arm comes late, trembles and swings past; hers lies in it, palm to palm, wherever it is in this frame
  const clasp = (p) => {
    const from = (f) => [...p.subarray(OFF[f], OFF[f] + 3)],
      dir = from("dR"),
      curl = p[OFF.curl + 1];
    d.group.localToWorld(r.fist("R", PAW));
    PAW.addScaledVector(CROSS.set(...dir).transformDirection(m.group.matrixWorld), PALM);
    m.rig.grip(p, "R", m.group.worldToLocal(PAW).toArray(), from("gR"), dir);
    p[OFF.curl + 1] = curl;
  };
  hold(0);
  d.snap(st.pose);
  st.each = hold;
  m.last = clasp;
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
  // from the far side: from anywhere else his arm is in front of her face, or there is only the back of her head
  const line = async (who, t, fov = 32) => {
    const h = m.headAt(),
      up = g.cam.portrait(),
      a = m.gaze() + 0.9,
      far = up ? 1.5 : 1.7;
    g.cam.frame(
      [h.x + Math.sin(a) * far, h.y + 0.17, h.z + Math.cos(a) * far],
      [h.x + 0.05, h.y - (up ? 0.12 : 0.08), h.z],
      up ? fov * 1.6 : fov,
      { cut: true, aperture: 0.9, from: { zoom: 1.35, back: 1.1 }, over: fov < 30 ? 0.6 : 5 },
    );
    Object.assign(g.cam.shot, { key: 1.5, shadow: 6 });
    await ui.say(who, t);
    ui.hush();
    st.shot(...VIEW);
  };
  await line(
    "myshka",
    cheese
      ? "Та же рука, тот же пенёк. А пахнет почему-то праздником."
      : "Ты уже начал? Скажи, когда начнёшь.",
  );

  if (!cheese) {
    await line("myshka", "Ладно. Моя очередь.", 19);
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
    st.each = m.last = null;
    m.script = false;
    d.look3 = null;
    const to = d.group.position.clone();
    to.x += 2.2;
    to.y = g.h(to.x, to.z);
    st.shot([0.1, 1.75, 7.0], [0.75, 0.95, 0], 42, { cut: false, from: null, speed: 3 });
    await thrown(g, d, {
      to,
      time: 0.8,
      high: 0.75,
      act: (p) => {
        st.pose = p;
      },
      hit: () => g.fx.impact(to, 1.1, 2.0),
    });
    await g.wait(1.0);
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
    // over the fists, or Ded's arm hides it; it swings like a hypnotist's watch, the tip between the two cameras, so that each sees a side with holes
    c.position.set(h.x + 0.14, h.y + 0.13, h.z - 0.02);
    c.rotation.set(0, 2.3 + 0.5 * Math.sin(g.t * 2.2), 0);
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
  g.cam.move({ turn: 0.45, back: 0.9 }, 1.6);
  await g.tween(0.2, (k) => {
    w = 1.05 + k * 0.25;
  });
  g.tick.delete(near);
  c.visible = false;
  g.fx.impact(H.clone().setY(st.y), 1.6, 3.2);
  g.sound.crack(1);
  squash(g);
  sunk = 0.35; // and their hands go down with it
  ui.shout("Уложил!");
  g.app.cinema.flash = 0.9;
  await g.wait(1.4);
  st.each = m.last = null;
  m.script = false;
  m.strain = 0;
  m.fire = 0;
  m.look3 = null;
  g.tick.delete(jam);
  st.shot([0.2, 1.0, 6.4], [-0.3, 1.8, 0], 38);
  st.pose = P.roar(r);
  d.look3 = null;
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
