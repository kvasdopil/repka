// Once upon a time there was a turnip with very wide lats.
import { SHAPE } from "../game/travel.js";
import { attempt } from "./chain.js";

export async function intro(g) {
  // down from the sky over the yard to the leaves
  g.cam.frame([-4.6, 0.55, 5.2], [-3.6, 0.85, 0.6], 40, {
    cut: true,
    aperture: 0.9,
    from: { back: 2.6, up: 3.4, turn: 0.5, look: [2.2, 0.6, -1] },
    over: 6,
    shape: SHAPE.glide,
  });
  await g.scene(async () => {
    await g.wait(0.6);
    await g.ui.say("narrator", "Посадил дед репку.");
    await g.ui.say(
      "narrator",
      "Выросла репка большая-пребольшая. Плечи — во. Широчайшие — во. Ботва натуральная.",
    );
    await g.ui.say("ded", "Ну что, корнеплод. Сегодня день спины.");
    g.ui.goal("Подойди к репке и потяни её");
  });
}

/** Ded alone against the vegetable. */
export async function firstPull(g) {
  await attempt(
    g,
    ["ded"],
    "Стал дед репку из земли тянуть. Тянет-потянет…",
    "…вытянуть не может.",
  );
  await g.ui.say("ded", "Двести восемьдесят становой. А овощ не идёт.");
  await g.ui.say("ded", "Понятно. Не хватает объёма. И людей.");
  const k = await g.ui.say("ded", "Кто у нас отвечает за базу?", [
    "Бабка",
    "Фундамент",
    "Я и сам база",
  ]);
  await g.ui.say(
    "ded",
    [
      "Тогда к ней. Она как раз блины льёт. Чугунные.",
      "Фундамент, верно. А кто его закладывал? Бабка. Одной ходкой. К ней.",
      "Был база. Триста нанограмм — это не база, это справка в санаторий. К Бабке.",
    ][k],
  );
  g.flags.quest = "babka";
  g.ui.goal("Найди Бабку у избы");
}
