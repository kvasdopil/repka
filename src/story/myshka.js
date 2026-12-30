import { armwrestle } from "../exercises/armwrestle.js";
import { finale } from "./finale.js";
import { present } from "./present.js";

export async function myshka(g) {
  const { ui } = g,
    q = g.flags.quest;
  if (!["myshka", "final"].includes(q))
    return ui.say("myshka", "Дед. Рано. Последний повтор всегда мой.");
  if (!g.flags.cheeseAsked) {
    await ui.say("ded", "Мышка! Мышка-норушка! Ты где, маленькая?");
    await present(g, "myshka");
    await ui.say("myshka", "Здесь.");
    await ui.say("ded", "…Это у тебя голос такой?");
    await ui.say("myshka", "Это у меня шея такая.");
    await ui.say(
      "myshka",
      "Помогу. Если уложишь меня на пеньке. Рука на руку. Без сыра и без жалости.",
    );
    ui.hush();
    await armwrestle(g, false);
    g.flags.cheeseAsked = true;
    await ui.say("ded", "Кто ж тебя так кормит?..");
    await ui.say("myshka", "Амбар. Меня кормит амбар. Только про сыр при мне не говори. Слабею.");
    await ui.say("ded", "Про какой ещё сыр?");
    await ui.say("myshka", "Ни про какой. У амбара. Справа от двери. Забудь.");
    ui.goal("Забери сыр у амбара и вызови Мышку на реванш");
    return;
  }
  if (!ui.have.includes("cheese"))
    return ui.say("myshka", "Реванш? Рука зажила? Приходи подготовленным.");
  g.sound.set("talk");
  await ui.say("ded", "Реванш.");
  await ui.say("myshka", "Чем это пахнет?");
  await ui.say("ded", "Техникой.");
  ui.hush();
  await armwrestle(g, true);
  await ui.say("myshka", "Нечестно. Но вкусно.");
  // the last fork: from the sixth pull on there is no way back to the yard. The first answer is the tale itself, for the autopilot
  const later = await ui.say(
    "myshka",
    "Идём. Сделаем последний повтор. Или у тебя во дворе ещё дела?",
    ["Идём. До победного", "Сперва обойду двор"],
  );
  if (later) await ui.say("myshka", "Обойди. Я у репки. Не остывай.");
  ui.hush();
  g.join("myshka");
  g.flags.quest = "final";
  ui.goal("Все в сборе. Подойди к репке — и до победного");
  if (later)
    return g.cut(() => {
      g.cast.line("myshka");
      g.nav.bake();
    });
  g.next("turnip"); // nobody has to be sent there: the sixth pull is the one that wakes Krot
  await finale(g);
}
