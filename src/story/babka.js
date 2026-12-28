import { attempt } from "./chain.js";
import { barbell } from "../exercises/barbell.js";
import { present } from "./present.js";

export async function babka(g) {
  const { ui } = g;
  if (g.flags.quest !== "babka")
    return ui.say("babka", "Сначала репку пощупай. Потом приходи с выводами.");
  await ui.say("ded", "Бабка! Репка не идёт. Становись за мной.");
  await present(g, "babka");
  await ui.say("babka", "За тобой? Дед, за тобой только сквозняк стоит.");
  const k = await ui.say("babka", "Ты когда последний раз базу делал?", [
    "В понедельник",
    "При Рюриковичах",
    "Что такое база?",
  ]);
  await ui.say(
    "babka",
    [
      "В понедельник все делают. Ты в пятницу приходи, когда страшно.",
      "Оно и видно. С тех пор только жим лёжа. На печи.",
      "База — это когда блины не едят, а вешают.",
    ][k],
  );
  await ui.say(
    "babka",
    "Вот гриф. Вот блины. Сорок кило, восемьдесят и дальше по рецепту. Поднимешь — встану за тобой.",
  );
  ui.hush();
  await barbell(g);
  await ui.say("babka", "…Одной рукой. На шпагате. Ну, для разминки сойдёт.");
  await ui.say("ded", "Для какой ещё разминки?!");
  await ui.say(
    "babka",
    "Для той, что перед репкой. Держись, старый. Был за тобой сквозняк, теперь — несущая стена.",
  );
  ui.hush();
  ui.join("babka");
  g.flags.quest = "vnuchka";
  await attempt(
    g,
    ["ded", "babka"],
    "Бабка за дедку, дедка за репку. Тянут-потянут…",
    "…вытянуть не могут. Но что-то хрустнуло. Дед говорит, что репка.",
  );
  ui.goal("Позови Внучку: она у амбара");
}
