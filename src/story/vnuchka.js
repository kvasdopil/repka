import { attempt } from "./chain.js";
import { squat } from "../exercises/squat.js";
import { present } from "./present.js";

export async function vnuchka(g) {
  const { ui } = g,
    q = g.flags.quest;
  if (q === "babka" || !q) return ui.say("vnuchka", "Я после Бабки. У нас очередь по весу.");
  if (!g.flags.chalkAsked) {
    await ui.say("ded", "Внучка, пойдём репку тянуть.");
    await present(g, "vnuchka");
    await ui.say("vnuchka", "Дед, у меня вообще-то сессия. Силовая.");
    await ui.say(
      "vnuchka",
      "И без магнезии я ни за что не хватаюсь. Руки скользят от ответственности.",
    );
    await ui.say("ded", "Где ж я тебе магнезию возьму?");
    await ui.say(
      "vnuchka",
      "Забыла мешочек у камня. Там, где гиря торчит. Не пытайся вытащить, все пытались.",
    );
    g.flags.chalkAsked = true;
    ui.goal("Принеси магнезию: мешочек у камня справа");
    return;
  }
  if (!ui.have.includes("chalk"))
    return ui.say("vnuchka", "Магнезия у камня с гирей. Направо до упора. Я пока постою в планке.");
  ui.take("chalk");
  g.sound.set("talk");
  await ui.say("vnuchka", "О, моя. Мелкий помол, горный сбор, послевкусие турника.");
  await ui.say("vnuchka", "Но за спасибо я в цепь не встаю. Ты приседаешь, я считаю.");
  const k = await ui.say("vnuchka", "Что на плечи?", ["Коромысло", "Бревно", "Избу"]);
  await ui.say(
    "vnuchka",
    [
      "Им начнём. Закончим не им.",
      "Бревно будет. На второе.",
      "Ипотеку, значит. Уважаю. Но сперва разогреемся.",
    ][k],
  );
  ui.hush();
  await squat(g);
  await ui.say("vnuchka", "Глубина есть. Печь не расплескал. Засчитано.");
  await ui.say("ded", "Там Бабкины банки внутри были.");
  await ui.say("vnuchka", "Уже не банки. Уже смузи. Вечером скажем, что так и задумано.");
  ui.hush();
  g.join("vnuchka");
  g.flags.quest = "zhuchka";
  await attempt(
    g,
    ["ded", "babka", "vnuchka"],
    "Внучка за бабку, бабка за дедку, дедка за репку. Тянут-потянут…",
    "…вытянуть не могут. Зато какая спина у всех.",
  );
  ui.goal("Позови Жучку: она у будки справа");
}
