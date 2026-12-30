// The last rep, from the sixth pull on: six of them above, one below, and a vegetable that was cutting.
import { mash } from "../exercises/minigames.js";
import { slowmo } from "../exercises/stage.js";
import * as P from "../game/poses.js";
import { SHAPE } from "../game/travel.js";
import { battle } from "./battle.js";
import { Chain, takeHold } from "./chain.js";
import { credits } from "./credits.js";
import { giant, tall } from "./giant.js";
import { mole } from "./mole.js";
import { farewell, lineUp } from "./photo.js";
import { card } from "./present.js";
import { look, relay } from "./relay.js";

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
  let c = await takeHold(g, ALL),
    read = false;
  const eyes = (async () => {
    // the lens goes along their faces with the refrain, and one pair of eyes after another lights up
    for (const a of [...people].reverse()) {
      await g.clock.until(() => read || g.cam.goalAt.x < a.group.position.x + 0.5);
      a.fire = 0.9;
      a.pecT = 0.4;
      if (read) continue; // whoever skips the line gets all of them at once
      g.sound.clank(0.5, 0.7 + people.indexOf(a) * 0.08);
      g.particles.dust(a.group.position, 4, 0.4);
      g.cam.punch(0.2);
    }
  })();
  await ui.say(
    "narrator",
    "Мышка за кошку, кошка за Жучку, Жучка за внучку, внучка за бабку, бабка за дедку, дедка за репку…",
  );
  read = true;
  await eyes;
  c.k = 0.75; // the slack goes out of the chain, and the leaves out of his face
  look(g, cast.ded, true);
  await ui.say("ded", "Ну что, семья. Вдох. Выдох. Лопатки вместе.");
  look(g, cast.myshka, true);
  await ui.say("myshka", "На три.");
  ui.hush();
  cast.koshka.group.visible = true; // she had stepped aside for the mouse
  c.wide();
  await c.haul();
  await g.wait(0.15);
  c.away();
  await ui.say("narrator", "Репка пошла! …И встала. Как будто снизу кто-то держит.");
  ui.hush();
  // they lean on it once more, it does not stir, and the yard moves away from him
  g.cam.face(cast.ded, {
    side: 1,
    stay: true,
    dist: 1.9,
    chest: 0.2,
    fov: 30,
    from: { back: 2.6, vertigo: true },
    over: 2.6,
  });
  g.film.stay(() => cast.ded.headAt()); // he leans back into it
  g.fx.rage(0.3);
  await g.tween(0.5, (k) => {
    c.k = 0.8 * k;
    for (const a of people) a.fire = 0.4 * k;
  });
  await g.wait(0.7);
  await ui.say("ded", "Не идёт. Там снизу… кто-то тоже качается.");
  ui.hush();

  // down the root
  await g.tween(1.1, (k) => {
    g.cam.frame(
      [spot.x + 0.6, 1.2 - k * 1.1, 4.6 - k * 2.2],
      [spot.x, 0.6 - k * 1.4, 0.6],
      38 - k * 10,
      { cut: true, roll: k * k * 1.3 }, // screwed into the ground
    );
    g.app.cinema.fade = 1 - k * k;
  });
  c.leave();
  for (const a of people) a.group.visible = false;
  const lair = g.sets.lair.enter();
  g.cast.krot.group.updateMatrixWorld(true);
  g.fx.rage(0);
  g.sound.set("talk");
  g.closeups = false;
  // down the root to two claws, and back until there is somebody behind them
  lair.shot([0.3, 2.3, 7.6], [0, 2.75, 0], 40, {
    from: { look: [0.1, 3.1, 0], back: 0.54, up: -0.5, turn: 0.35, roll: 0.12 },
    over: 3.4,
    shape: SHAPE.glide,
  });
  void g.fade(1, 0.8);
  await g.wait(3.0);
  await card(g, "krot");
  let last = 1;
  const near = (o) => {
      last = -last;
      lair.shot([-0.9 * last, 3.0, 5.2], [0, 3.05, 0], 36, {
        from: { back: 1.14, turn: 0.12 * last },
        ...o,
      });
    },
    wide = () => lair.shot([0.4, 2.2, 10.2], [0, 2.7, 0], 40, { from: { back: 0.8, turn: -0.2 } }),
    // his fist with the cup, and the finger that sticks out
    tea = () => {
      const { x, y, z } = lair.cup.position;
      lair.shot([x + 1.1, y + 0.75, z + 2.5], [x + 0.15, y + 0.1, z], 34, {
        aperture: 1,
        from: { back: 1.25, turn: 0.25 },
      });
    },
    // where the voices come from
    above = () =>
      lair.shot([1.0, 1.7, 5.4], [0.1, 4.25, 0], 40, { from: { back: 0.85, roll: 0.1 }, over: 3 });
  near();
  await ui.say("krot", "Так. Кто дёргает мою люстру?");
  tea();
  const k = await ui.say("krot", "Я, между прочим, чай пью.", [
    "Это наша репка!",
    "А ты её… двумя пальцами?",
    "С чем чай?",
  ]);
  near();
  await ui.say(
    "krot",
    [
      "Сверху ваша. А снизу моя. Читайте кадастр.",
      "Остальные держат чашку. Мизинец оттопырен. Мы под землёй, но не дикари.",
      "С чабрецом. И с люстрой, если ещё раз дёрнете.",
    ][k],
  );
  above();
  await ui.say("ded", "Мужик, отпусти. Нас там шестеро.");
  near();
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
  c.verse();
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
  near({ from: { back: 1.6, roll: 0.08 * last }, over: 0.9, shape: SHAPE.whip });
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
      g.cam.shot.roll = Math.sin(g.t * 4) * 0.05 * x;
      g.fx.sun = 0.35 + x * 0.3;
      if (Math.random() < 0.2)
        g.particles.dust({ x: (Math.random() - 0.5) * 6, y: -194.5, z: 0.5 }, 2, 0.8);
    },
  });
  void slowmo(g, 0.4, 1.0);
  lair.pull = 2.2;
  ui.shout("Мой чай!", "bad");
  tea();
  g.sound.crack(1);
  g.app.cinema.flash = 0.6;
  await g.wait(0.5);
  g.sound.whoosh(1);
  above(); // and up he goes, with the chandelier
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
  const up = () =>
      tall(g, [7.6, 1.5, 9.0], [-1.7, 4.4, 1.2], 48, {
        far: 1.3,
        key: 0.9,
        from: { back: 1.12, turn: 0.1 },
      }),
    down = (o) => tall(g, [-0.6, 8.6, 6.2], [4.6, 0.3, 2.4], 48, { far: 1.25, key: 2.2, ...o }),
    // from the ground nobody can see that it is her mouth that talks
    closer = () =>
      g.cam.face(rp, { up: -0.6, dist: 1.8, from: { turn: 0.32, back: 1.12 }, over: 7 });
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
    g.sound.set("talk");
    rp.group.rotation.y = rp.heading = 0.1;
    rp.fire = 0.9;
    rp.strain = 0;
    const bent = () => rp.rig.over(P.lats(rp.rig), { hipR: [0.2, 0, 0], chest: [0.05, 0, 0] });
    it.act(bent, 3);
    rp.snap(bent()); // its boots were on the edges of the hole
    // over its shoulder: that is how small they are
    down({ from: { back: 0.55, look: [0.4, 0.6, 0] }, over: 2.6, shape: SHAPE.glide });
  });
  await g.wait(2.0);
  // up along the beard of roots to the lock itself
  tall(g, [-6.4, 6.4, 12.4], [-3.4, 6.9, 2.0], 32, {
    far: 1.5,
    key: 1.4,
    from: { look: [0.6, -2.2, 0], up: -1.2, back: 1.1 },
    over: 2.4,
    shape: SHAPE.glide,
  });
  await ui.say("ded", "Так. Это мы её, выходит, за чубчик тянули.");
  ui.hush();
  rp.group.rotation.y = rp.heading = 0.62; // it has noticed them
  tall(g, [-9.0, 1.3, 16.6], [-8.9, 2.3, 5.4], 36, {
    upright: [[-9.6, 1.5, 20], [-9.9, 3.0, 5.4], 48],
    key: 0.9,
    from: { look: [4.5, 0.8, 0], back: 1.05 }, // round to where he lands
    over: 1.5,
    shape: SHAPE.glide,
  });
  await mole(g);
  await ui.say("krot", "Потолок, между прочим, был несущий.");
  up();
  await ui.say("repka", "Кто. Прервал. Сушку.");
  down();
  await ui.say("ded", "…Мы это. На ужин хотели.");
  closer();
  await ui.say(
    "repka",
    "Меня? В суп? Я тридцать лет под землёй. На одном перегное. Без единого читмила.",
  );
  g.cam.face(cast.babka);
  await ui.say("babka", "Дед. У нас нет такой кастрюли.");
  up();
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
  const clear = await battle(g, it, people);

  // the photograph
  await g.cut(() => {
    clear();
    g.fx.at = null;
    g.fx.rage(0.55);
    g.sound.set("workout", 1);
    lineUp(g, it);
  });
  await g.wait(5); // the line would cover the bow they do together
  await ui.say("narrator", "Тянули-потянули — и вытянули Репку. На областные.");
  ui.hush();
  await g.wait(0.4);
  farewell(g);
  credits(g);
  await new Promise(() => {});
}
