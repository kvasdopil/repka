// The end card: moral, score and a way back.
import { forget, underLoad } from "../game/save.js";
import { lang, num, tr } from "../lang/index.js";
import { count } from "../stats/index.js";
import { holdEscape } from "../ui/fullscreen.js";
import { $, el } from "../ui/ui.js";

const LOGO = { ru: "img/logo.webp", uk: "img/logo-uk.webp", en: "img/logo-en.webp" };
const RANK = [
  [0, "Дрыщ-краевед"],
  [3, "Качок-любитель"],
  [6, "Мастер репкотяга"],
  [9, "Легенда огорода"],
];

export function credits(g) {
  const box = $("end"),
    n = g.found.size,
    total = g.eggTotal,
    rank = RANK.filter(([k]) => n >= k).at(-1)[1],
    min = Math.max(1, Math.round(underLoad(g) / 60));
  const logo = el("img");
  logo.src = LOGO[lang()];
  logo.alt = tr("Репка");
  logo.width = 1100;
  logo.height = 550;
  const again = el("button", "plate big", tr("Ещё подход"));
  again.type = "button";
  again.addEventListener("click", () => location.reload());
  box.replaceChildren(
    logo,
    el("p", "score", tr("{0}. Пасхалок: {1} из {2}", tr(rank), n, total)),
    el(
      "p",
      "",
      tr(
        "Тут и сказке конец, а кто дошёл — тому протеина корец. Тестостерон: {0} нг/дл. Время под нагрузкой: {1} мин.",
        num(g.ui.test),
        min,
      ),
    ),
    ...(n && n < total
      ? [el("p", "", tr("Пасхалки остаются с тобой. Остальные ждут во дворе."))]
      : []),
    again,
    el(
      "small",
      "",
      tr(
        "Русская народная сказка. По мотивам ролика «Брутальная версия Репки». Ни один корнеплод не пострадал. Пытались.",
      ),
    ),
  );
  g.ui.hud(false);
  box.hidden = false;
  g.finished = true;
  holdEscape(false);
  forget();
  count("end");
}
