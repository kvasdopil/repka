// The main menu: the yard stands still behind it, and what is not needed on every step lies here.
import { onLang, put, tr } from "../lang/index.js";
import { $ } from "../ui/ui.js";
import { mute, muted, restart } from "./save.js";

export function menu(g) {
  const box = $("menu"),
    again = $("restart");
  let sure = 0;

  const calm = () => {
    clearTimeout(sure);
    sure = 0;
    put(again, "Начать заново");
    again.classList.remove("sure");
  };
  /** Under the button that starts over, because they are what it does not take away. */
  const eggs = () => {
    $("found").hidden = !g.found.size;
    $("found").textContent = tr("Пасхалок: {0} из {1}. Не сгорят", g.found.size, g.eggTotal);
  };
  onLang(eggs);
  const open = () => {
    eggs();
    g.sound.clank(0.4, 1.6);
    g.input.reveal = false;
    g.app.paused = true;
    box.showModal();
  };

  $("more").addEventListener("click", (e) => {
    if (e.detail) $("more").blur(); // or the focus comes back here, and the next Space, meant for the yard, opens the menu again
    open();
  });
  addEventListener("keydown", (e) => {
    // where the button can be pressed: not behind the poster, not in a scene
    if (e.code !== "Escape" || box.open || $("hud").classList.contains("off")) return;
    if (!$("title").classList.contains("gone")) return;
    e.preventDefault(); // or the same press closes it
    if (!e.repeat) open();
  });
  $("resume-yard").addEventListener("click", () => box.close());
  // Escape closes it too, without any button
  box.addEventListener("close", () => {
    calm();
    g.app.paused = false;
  });

  const toggle = () => {
    const on = g.sound.toggle();
    put($("mute"), on ? "Звук: вкл" : "Звук: выкл");
    return on;
  };
  if (muted()) toggle();
  $("mute").addEventListener("click", () => mute(!toggle()));
  // the second press is the real one: a workout is not thrown away by a stray thumb
  again.addEventListener("click", () => {
    if (sure) return restart(g);
    put(again, "Точно? Сказку с нуля");
    again.classList.add("sure");
    sure = setTimeout(calm, 3000);
  });
}
