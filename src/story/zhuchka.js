import { attempt } from "./chain.js";
import { pushups } from "../exercises/pushups.js";
import { present } from "./present.js";

export async function zhuchka(g) {
  const { ui } = g,
    q = g.flags.quest;
  if (["babka", "vnuchka", undefined].includes(q))
    return ui.say("zhuchka", "Гав. (Перевод: рано. По тексту я после внучки.)");
  if (!g.flags.boneAsked) {
    await ui.say("ded", "Жучка, ко мне! Репку тянуть.");
    await present(g, "zhuchka");
    await ui.say("zhuchka", "Гав. (Перевод: а белок?)");
    await ui.say("ded", "Какой белок? Ты собака.");
    await ui.say(
      "zhuchka",
      "Гав-гав. Гав. (Перевод: два грамма на кило веса. Во мне сто десять кило. Считай.)",
    );
    await ui.say("ded", "Двести двадцать грамм… В день?! Кость пойдёт?");
    await ui.say(
      "zhuchka",
      "Гав! (Перевод: на грядке торчит. Мамонтова. Я её с ледникового периода берегу.)",
    );
    g.flags.boneAsked = true;
    ui.goal("Выдерни кость из грядки справа");
    return;
  }
  if (!ui.have.includes("bone"))
    return ui.say("zhuchka", "Гав. (Перевод: кость. На грядке. Белая такая. Не репка.)");
  ui.take("bone");
  g.sound.set("talk");
  g.sound.crack(1);
  await ui.say("zhuchka", "Хрум. (Перевод: хрум.)");
  await ui.say("zhuchka", "Гав! (Перевод: упор лёжа принять!)");
  const k = await ui.say("ded", "Это она мне?", ["Принять упор", "Я вообще-то хозяин"]);
  await ui.say(
    "zhuchka",
    k ? "Р-р-р. (Перевод: хозяин — упор лёжа принять.)" : "Гав. (Перевод: молодец. Хороший дед.)",
  );
  ui.hush();
  await pushups(g);
  await ui.say("ded", "Сутки теперь на полчаса короче.");
  await ui.say("zhuchka", "Гав. (Перевод: значит, ужин на полчаса ближе.)");
  ui.hush();
  g.join("zhuchka");
  g.flags.quest = "koshka";
  await attempt(
    g,
    ["ded", "babka", "vnuchka", "zhuchka"],
    "Жучка за внучку, внучка за бабку, бабка за дедку, дедка за репку. Тянут-потянут…",
    "…вытянуть не могут. Соседи вызвали землемера.",
  );
  ui.goal("Позови Кошку: она под кривым деревом");
}
