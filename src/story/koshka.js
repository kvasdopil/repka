import { attempt } from "./chain.js";
import { pullups } from "../exercises/pullups.js";
import { present } from "./present.js";

export async function koshka(g) {
  const { ui } = g,
    q = g.flags.quest;
  if (!["koshka", "myshka", "final"].includes(q))
    return ui.say("koshka", "Не сейчас. Я занята. Я стою.");
  if (!g.flags.creamAsked) {
    await ui.say("ded", "Кис-кис-кис.");
    await present(g, "koshka");
    await ui.say("koshka", "Кто сказал «кис»?");
    await ui.say("ded", "…Ветер.");
    await ui.say(
      "koshka",
      "Помогать не люблю. Но жирное люблю. Сметана, тридцать процентов. У избы, в крынке.",
    );
    await ui.say("ded", "Это ж Бабкина.");
    await ui.say("koshka", "Была.");
    g.flags.creamAsked = true;
    ui.goal("Добудь сметану: крынка у крыльца избы");
    return;
  }
  if (!ui.have.includes("cream"))
    return ui.say(
      "koshka",
      "Сметана. У избы. Не заставляй меня повторять, я и первый раз-то не хотела.",
    );
  ui.take("cream");
  g.sound.set("talk");
  await ui.say("koshka", "Мр. Двадцать восемь процентов. Но ты старался.");
  await ui.say("koshka", "Перекладину видишь? Подтянись. А я посмотрю. Сверху.");
  const k = await ui.say("koshka", "Сколько раз?", ["Пока не рухнет", "Три, и бородой"]);
  await ui.say(
    "koshka",
    k
      ? "Бородой. Наконец-то в этой семье кто-то с фантазией."
      : "Рухнет кто? Ты или дерево? Не отвечай. Увидим.",
  );
  ui.hush();
  await pullups(g);
  await ui.say("koshka", "Я этого не забуду.");
  await ui.say("ded", "Ты ж на четыре лапы.");
  await ui.say("koshka", "На четыре лапы и одну репутацию. Ладно. Где ваша репка?");
  ui.hush();
  g.join("koshka");
  g.flags.quest = "myshka";
  await attempt(
    g,
    ["ded", "babka", "vnuchka", "zhuchka", "koshka"],
    "Кошка за Жучку, Жучка за внучку, внучка за бабку, бабка за дедку, дедка за репку. Тянут-потянут…",
    "…вытянуть не могут. Не хватает ровно сорока одного килограмма.",
  );
  ui.goal("Найди Мышку в высокой траве у пня слева");
}
