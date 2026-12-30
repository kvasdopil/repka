// The main menu: the game stands still behind it, and what is not needed on every step lies here.
import { onLang, put, tr } from "../lang/index.js";
import { $ } from "../ui/ui.js";
import { mute, muted, restart } from "./save.js";

export function menu(g) {
  const box = $("menu"),
    again = $("restart");
  let sure = 0,
    since = 0;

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
  /** Not behind the poster and not on the end card, which has a button of its own. */
  const playing = () => $("title").classList.contains("gone") && $("end").hidden;
  const open = () => {
    if (box.open || !playing()) return;
    eggs();
    // scenes are cut to their music, so it waits with them; in the yard it goes on, and the sound button can be heard
    if (g.mode === "play") g.sound.clank(0.4, 1.6);
    else g.sound.freeze(true);
    g.input.reveal = false;
    g.app.paused = true;
    since = performance.now();
    box.showModal();
  };

  for (const id of ["more", "pause"])
    $(id).addEventListener("click", (e) => {
      if (e.detail) $(id).blur(); // or the focus comes back here, and the next Space, meant for the game, opens the menu again
      open();
    });
  // while a thumb holds the balance the tap of another finger is no click
  $("pause").addEventListener("pointerup", () => g.input.fingers.size && open());
  addEventListener("keydown", (e) => {
    // a scene that can be skipped has Escape for that
    if (e.code !== "Escape" || box.open || !playing() || !$("skip").hidden) return;
    e.preventDefault(); // or the same press closes it
    if (!e.repeat) open();
  });
  // a call, or another tab, in the middle of a set: it waits for him. A line does that anyway
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && g.mode === "scene" && $("dialog").hidden) open();
  });
  $("resume-yard").addEventListener("click", () => box.close());
  // Escape closes it too, without any button
  box.addEventListener("close", () => {
    calm();
    g.startedAt += performance.now() - since; // nobody is under load here
    g.sound.freeze(false);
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
