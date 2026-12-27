// The end card: moral, score and a way back.
import { forget } from "../game/save.js";
import { $, el } from "../ui/ui.js";

const RANK = [
  [0, "Дрыщ-краевед"],
  [3, "Качок-любитель"],
  [6, "Мастер репкотяга"],
  [9, "Легенда огорода"],
];

export function credits(g) {
  const box = $("end"),
    n = g.eggs?.size ?? 0,
    total = g.eggTotal,
    rank = RANK.filter(([k]) => n >= k).at(-1)[1],
    min = Math.max(1, Math.round((performance.now() - (g.startedAt ?? 0)) / 60000));
  const logo = el("img");
  logo.src = "img/logo.webp";
  logo.alt = "Репка";
  logo.width = 1100;
  logo.height = 550;
  const again = el("button", "plate big", "Ещё подход");
  again.type = "button";
  again.addEventListener("click", () => location.reload());
  box.replaceChildren(
    logo,
    el("p", "score", `${rank}. Пасхалок: ${n} из ${total}`),
    el(
      "p",
      "",
      `Тут и сказке конец, а кто дошёл — тому протеина корец. Тестостерон: ${g.ui.test.toLocaleString("ru-RU")} нг/дл. Время под нагрузкой: ${min} мин.`,
    ),
    again,
    el(
      "small",
      "",
      "Русская народная сказка. По мотивам ролика «Брутальная версия Репки». Ни один корнеплод не пострадал. Пытались.",
    ),
  );
  g.ui.hud(false);
  box.hidden = false;
  g.finished = true;
  forget();
}
