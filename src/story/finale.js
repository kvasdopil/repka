// The last rep: six of them above, one below, and a vegetable that was cutting.
import * as THREE from "three";
import { timing, mash } from "../exercises/minigames.js";
import { slowmo } from "../exercises/stage.js";
import { SLOT, SLOT_Z } from "../game/cast.js";
import * as P from "../game/poses.js";
import { Chain, chainShot } from "./chain.js";
import { credits } from "./credits.js";

const ALL = ["ded", "babka", "vnuchka", "zhuchka", "koshka", "myshka"];

export async function finale(g) {
  const { ui, cast } = g,
    T = g.W.turnip,
    spot = T.position.clone();
  let c;
  const people = ALL.map((n) => cast[n]);
  await ui.say("ded", "Ну что, семья. Вдох. Выдох. Лопатки вместе.");
  await ui.say("myshka", "На три.");
  ui.hush();
  await g.cut(() => {
    c = new Chain(g, ALL).enter();
    chainShot(g, "myshka");
    g.fx.at = spot;
  });
  const burn = (n) => {
    g.fx.rage([0, 0.3, 0.6, 0.95, 1.25][n]);
    for (const a of people) a.fire = [0, 0.5, 0.9, 1.2, 1.5][n];
    g.sound.set("phonk", n / 4);
    g.sound.fire();
  };
  burn(1);
  ui.shout("Тянем!");
  await timing(g, "И — раз!", "Жми в раскалённой дуге: вся цепь дышит вместе", {
    hits: 6,
    speed: 2.5,
    width: 0.8,
    tick: (n, kick, dt) => {
      c.k += ((kick > 0.15 ? 1 : 0.35) - c.k) * Math.min(1, dt * 9);
    },
    onHit: (n) => {
      c.lift += 0.055;
      g.sound.growl(50, 0.7, 0.7, 0.9);
      g.fx.impact(spot, 0.45 + n * 0.09, 1 + n * 0.25);
      if (n === 3) {
        burn(2);
        ui.shout("Пошла!");
      }
      if (n === 5) burn(3);
    },
  });
  ui.shout("Стоп.", "bad");
  c.k = 0.8;
  g.sound.set("pull");
  g.fx.rage(0.3);
  for (const a of people) a.fire = 0.4;
  await g.wait(1.0);
  await ui.say("ded", "Не идёт. Там снизу… кто-то тоже качается.");
  ui.hush();

  // down the root
  await g.tween(1.1, (k) => {
    g.cam.frame(
      [spot.x + 0.6, 1.2 - k * 1.1, 4.6 - k * 2.2],
      [spot.x, 0.6 - k * 1.4, 0.6],
      38 - k * 10,
      { cut: true },
    );
    g.app.cinema.fade = 1 - k * k;
  });
  c.leave();
  for (const a of people) a.group.visible = false;
  const lair = g.sets.lair.enter();
  g.cast.krot.group.updateMatrixWorld(true);
  g.fx.rage(0);
  g.sound.set("calm");
  g.closeups = false;
  lair.shot([0.4, 2.2, 10.2], [0, 2.7, 0], 40);
  await g.wait(0.4);
  await g.fade(1, 1.1);
  await g.wait(0.7);
  const near = () => lair.shot([-0.9, 3.0, 5.2], [0, 3.05, 0], 36),
    wide = () => lair.shot([0.4, 2.2, 10.2], [0, 2.7, 0], 40);
  near();
  await ui.say("krot", "Так. Кто дёргает мою люстру?");
  const k = await ui.say("krot", "Я, между прочим, чай пью.", [
    "Это наша репка!",
    "А ты её… двумя пальцами?",
    "С чем чай?",
  ]);
  await ui.say(
    "krot",
    [
      "Сверху ваша. А снизу моя. Читайте кадастр.",
      "Остальные держат чашку. Мизинец оттопырен. Мы под землёй, но не дикари.",
      "С чабрецом. И с люстрой, если ещё раз дёрнете.",
    ][k],
  );
  await ui.say("ded", "Мужик, отпусти. Нас там шестеро.");
  await ui.say("krot", "Я заметил. Штукатурка сыплется. Вшестером, а спины круглые.");
  wide();
  await ui.say("krot", "Уговор такой. Вытянете чисто, без рывков, — ваша. Прольёте чай — обижусь.");
  ui.hush();

  lair.calm = false;
  const kr = g.cast.krot;
  near();
  g.sound.set("phonk", 0.9);
  g.fx.rage(0.9);
  kr.fire = 1.2;
  ui.shout("Перетягивай!");
  await mash(g, "Крот против семьи", "Долби! Он держит двумя когтями. Уже тремя", {
    need: 34,
    decay: 0.12,
    tick: (x, push) => {
      lair.pull = x * 1.2 + push * 0.25;
      kr.strain = x;
      kr.jaw = 0.2 + push * 0.6;
      g.fx.sun = 0.35 + x * 0.3;
      if (Math.random() < 0.2)
        g.particles.dust({ x: (Math.random() - 0.5) * 6, y: -194.5, z: 0.5 }, 2, 0.8);
    },
  });
  void slowmo(g, 0.4, 1.0);
  lair.pull = 2.2;
  ui.shout("Мой чай!", "bad");
  g.sound.crack(1);
  g.app.cinema.flash = 0.6;
  await g.wait(0.5);
  await g.tween(0.35, (u) => {
    lair.pull = 2.2 + u * 12;
  });
  kr.fire = 0;
  kr.strain = 0;
  await g.fade(0, 0.25);

  // out she comes
  lair.leave();
  g.closeups = true;
  for (const a of people) a.group.visible = true;
  c = new Chain(g, ALL).enter();
  c.k = 1;
  c.lift = 0.33;
  chainShot(g, "myshka");
  burn(4);
  g.fx.at = spot;
  void g.fade(1, 0.15);
  g.sound.growl(46, 1.6, 0.9, 1);
  ui.shout("Иииии!");
  await g.wait(1.1);
  g.tick.delete(c.tick);
  g.sound.boom(1.5);
  g.app.cinema.flash = 1;
  g.fx.impact(spot, 1.6, 3.4);
  void slowmo(g, 0.32, 2.4);
  g.sound.whoosh(1);
  ui.shout("Пошлааа!");
  const from = people.map((a) => a.group.position.clone());
  for (const a of people) if (!a.rig.quad) a.busy = true;
  const y0 = T.position.y,
    far = new THREE.Vector3(1.6, 0, 4.4);
  far.y = g.h(far.x, far.z);
  await g.tween(
    1.7,
    (_, u) => {
      T.position.set(
        spot.x + (far.x - spot.x) * u,
        y0 + Math.sin(u * Math.PI) * 6.2 + 0.6 * u,
        spot.z + (far.z - spot.z) * u,
      );
      T.rotation.z = -u * 9;
      T.scale.setScalar(0.8 + u * 0.5);
      people.forEach((a, i) => {
        const q = Math.min(1, Math.max(0, u * 1.9 - i * 0.1));
        a.group.position.x = from[i].x + q * (0.9 + i * 0.05);
        a.group.position.y = from[i].y + Math.sin(q * Math.PI) * 0.45;
        if (!a.rig.quad) a.to(P.flat(a.rig), 5, 0.016);
      });
    },
    (u) => u,
  );
  g.app.timeScale = 1;
  T.visible = false;
  const rp = cast.enter("repka", { x: far.x, z: far.z, face: 0 });
  rp.script = true;
  rp.snap(P.kneel(rp.rig));
  rp.fire = 1;
  g.fx.impact(far, 1.8, 4.2);
  for (let i = 0; i < 5; i++) g.particles.dust(far, 26, 1.6);
  g.cam.frame([far.x + 0.9, far.y + 0.7, far.z + 6.6], [far.x, far.y + 1.5, far.z], 38, {
    cut: true,
  });
  g.fx.rage(0.6);
  g.sound.set("pull");
  await g.wait(1.3);
  await g.tween(1.2, (u) => {
    rp.to(P.lats(rp.rig), 3 + u * 3, 0.016);
  });
  rp.pecT = 1.2;
  ui.shout("Репка!!!");
  g.sound.growl(38, 1.5, 0.9, 1);
  await g.wait(1.4);
  await ui.say("repka", "Кто. Прервал. Сушку.");
  await ui.say("ded", "…Мы это. На ужин хотели.");
  await ui.say(
    "repka",
    "Меня? В суп? Я тридцать лет под землёй. На одном перегное. Без единого читмила.",
  );
  const w = await ui.say("repka", "Предложение, дед. Вам поесть или выступить?", [
    "Выступать!",
    "А можно и то, и другое?",
  ]);
  await ui.say(
    "repka",
    w
      ? "Можно. Сначала областные, потом салат из ботвы. Ботва отрастёт, а титул — нет."
      : "Наш человек. Построились. Животы втянули. У кого есть.",
  );
  ui.hush();

  // the photograph
  await g.cut(() => {
    const tall = g.cam.portrait(),
      row = tall
        ? [
            ["myshka", -1.6, 3.4],
            ["zhuchka", 1.5, 3.5],
            ["ded", -1.4, 1.2],
            ["repka", 1.6, 1.0],
            ["babka", 0.2, -0.9],
            ["vnuchka", -2.4, -1.2],
            ["koshka", 2.5, -1.6],
          ]
        : [
            ["myshka", -4.1, 3.4],
            ["vnuchka", -2.7, 1.9],
            ["ded", -0.9, 1.2],
            ["repka", 1.6, 1.6],
            ["koshka", 4.3, 0.6],
            ["babka", 5.9, 2.2],
            ["zhuchka", 3.5, 3.9],
          ];
    for (const [n, x, z] of row) {
      const a = cast[n];
      a.script = true;
      a.look3 = null;
      a.strain = 0.25;
      a.jaw = 0;
      cast.w[n].place(x, z, a.rig.quad ? -0.5 : 0);
      a.group.rotation.set(0, a.heading, 0);
      a.fire = 1.1;
    }
    g.fx.rage(0.55);
    g.sound.set("phonk", 1);
    const x = tall ? 0.1 : 0.9;
    g.cam.frame([x, 0.8, tall ? 21 : 13.6], [x, 2.0, 1.5], 40, { cut: true, aperture: 0.15 });
    g.focus = new THREE.Vector3(0.9, 0, 1);
  });
  let beat = 0;
  g.tick.add((dt, t) => {
    const b = Math.floor((t * 132) / 120);
    if (b !== beat) {
      beat = b;
      g.cam.shake(0.22);
    }
    for (const n of [...ALL, "repka"]) {
      const a = cast[n],
        r = a.rig;
      if (r.quad) a.to(r.over(r.base(), { head: [b % 2 ? -0.35 : 0.1, 0, 0], jaw: b % 2 }), 9, dt);
      else a.to(b % 4 < 2 ? P.doubleBiceps(r) : P.mostMuscular(r), 8, dt);
      if (b % 4 === 1) a.pecT = 0.3;
    }
  });
  await g.wait(3.2);
  credits(g);
  void SLOT;
  void SLOT_Z;
  await new Promise(() => {});
}
