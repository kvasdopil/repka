// The last rep, from the sixth pull on: six of them above, one below, and a vegetable that was cutting.
import { mash } from "../exercises/minigames.js";
import { slowmo } from "../exercises/stage.js";
import * as P from "../game/poses.js";
import { battle } from "./battle.js";
import { Chain, chainShot, takeHold } from "./chain.js";
import { credits } from "./credits.js";
import { giant, tall } from "./giant.js";
import { mole } from "./mole.js";
import { farewell, lineUp } from "./photo.js";
import { relay } from "./relay.js";

const ALL = ["ded", "babka", "vnuchka", "zhuchka", "koshka", "myshka"];
/** Where the family gets to its feet, all of it looking up. */
const CROWD = {
  ded: [2.4, 3.4],
  vnuchka: [3.9, 0.9],
  babka: [4.6, 4.6],
  zhuchka: [6.2, 2.6],
  koshka: [5.9, 0.0],
  myshka: [2.6, 5.7],
};

export async function finale(g) {
  const { ui, cast } = g,
    T = g.W.turnip,
    spot = T.position.clone();
  const people = ALL.map((n) => cast[n]);
  let c = await takeHold(g, ALL);
  await ui.say(
    "narrator",
    "Мышка за кошку, кошка за Жучку, Жучка за внучку, внучка за бабку, бабка за дедку, дедка за репку…",
  );
  await ui.say("ded", "Ну что, семья. Вдох. Выдох. Лопатки вместе.");
  await ui.say("myshka", "На три.");
  ui.hush();
  await c.haul();
  await g.wait(0.15);
  await ui.say("narrator", "Репка пошла! …И встала. Как будто снизу кто-то держит.");
  ui.hush();
  // they lean on it once more, and it does not stir
  g.fx.rage(0.3);
  await g.tween(0.5, (k) => {
    c.k = 0.8 * k;
    for (const a of people) a.fire = 0.4 * k;
  });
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
  await g.fade(0, 0.35);
  lair.leave();

  // from the mouse to the old man
  for (const a of people) a.group.visible = true;
  c = new Chain(g, ALL).enter();
  c.lift = 0.05;
  chainShot(g, "myshka");
  g.fx.at = spot;
  g.sound.set("pull");
  void g.fade(1, 0.4);
  await ui.say("narrator", "Тянут-потянут…");
  ui.hush();
  await relay(g, c);

  // what it looks like from below
  g.app.cinema.flash = 0.5;
  c.leave();
  for (const a of people) a.group.visible = false;
  lair.enter();
  g.closeups = false;
  lair.calm = false;
  const kr = g.cast.krot;
  near();
  g.sound.set("workout", 0.9);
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
  g.sound.whoosh(1);
  await g.tween(
    0.6,
    (u) => {
      lair.pull = 2.2 + u * 15;
    },
    (u) => u * u,
  );
  kr.fire = 0;
  kr.strain = 0;
  await g.fade(0, 0.25);

  // out it comes
  lair.leave();
  for (const a of people) a.group.visible = true;
  c = new Chain(g, ALL).enter();
  c.k = 1;
  c.lift = 0.33;
  void g.fade(1, 0.15);
  const it = await giant(g, c, people),
    { rp } = it;

  // everybody gets up and looks up
  const above = () => tall(g, [7.6, 1.5, 9.0], [-1.7, 4.4, 1.2], 48, { far: 1.3, key: 0.9 }),
    below = () => tall(g, [-0.6, 8.6, 6.2], [4.6, 0.3, 2.4], 48, { far: 1.25, key: 2.2 }),
    closer = () => g.cam.face(rp, { up: -0.6, dist: 1.8 }); // from the ground nobody can see that it is her mouth that talks
  await g.cut(() => {
    for (const a of people) {
      const [x, z] = CROWD[a.name],
        p = rp.group.position;
      a.group.rotation.set(0, 0, 0);
      cast.w[a.name].place(x, z, Math.atan2(p.x - x, p.z - z));
      a.look3 = rp.headAt();
      a.fire = 0;
      a.strain = 0;
    }
    g.sound.set("pull");
    rp.group.rotation.y = rp.heading = 0.1;
    rp.fire = 0.9;
    rp.strain = 0;
    it.act(() => rp.rig.over(P.lats(rp.rig), { hipR: [0.2, 0, 0], chest: [0.05, 0, 0] }), 3);
    below();
  });
  await g.wait(1.4);
  tall(g, [-6.4, 6.4, 12.4], [-3.4, 6.9, 2.0], 32, { far: 1.5, key: 1.4 }); // the lock itself
  await ui.say("ded", "Так. Это мы её, выходит, за чубчик тянули.");
  ui.hush();
  rp.group.rotation.y = rp.heading = 0.62; // it has noticed them
  tall(g, [-9.0, 1.3, 16.6], [-8.9, 2.3, 5.4], 36, {
    upright: [[-9.6, 1.5, 20], [-9.9, 3.0, 5.4], 48],
    key: 0.9,
  });
  await mole(g);
  await ui.say("krot", "Потолок, между прочим, был несущий.");
  above();
  await ui.say("repka", "Кто. Прервал. Сушку.");
  below();
  await ui.say("ded", "…Мы это. На ужин хотели.");
  closer();
  await ui.say(
    "repka",
    "Меня? В суп? Я тридцать лет под землёй. На одном перегное. Без единого читмила.",
  );
  g.cam.face(cast.babka);
  await ui.say("babka", "Дед. У нас нет такой кастрюли.");
  above();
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
  const down = await battle(g, it, people);

  // the photograph
  await g.cut(() => {
    down();
    g.fx.at = null;
    g.fx.rage(0.55);
    g.sound.set("workout", 1);
    lineUp(g, it);
  });
  await g.wait(4); // the line would cover the bow they do together
  await ui.say("narrator", "Тянули-потянули — и вытянули Репку. На областные.");
  ui.hush();
  await g.wait(0.4);
  farewell(g);
  credits(g);
  await new Promise(() => {});
}
