// The game on the whole screen: a plate on the title, which has no room for words, and one in the menu.
import { put } from "../lang/index.js";
import { $ } from "./ui.js";

const page = document.documentElement, // not the canvas: the menu, the lines and the gauges have to come along
  refused = () => {}; // by the browser, and then everything simply stays as it is

/**
 * Escape opens the menu, but on the whole screen a browser takes it to leave. Chrome gives it to the page on request and leaves when
 * it is held down; elsewhere the first press leaves and the next one is ours. Only while there is a menu to open: on the title and on
 * the end card Escape leaves, as it does everywhere.
 */
export function holdEscape(on) {
  if (on) navigator.keyboard?.lock?.(["Escape"]).catch(refused);
  else navigator.keyboard?.unlock?.();
}

export function fullscreen() {
  if (!document.fullscreenEnabled) return; // an iPhone does it for films only
  const show = () => {
    const on = !!document.fullscreenElement;
    $("full").setAttribute("aria-pressed", on);
    put($("full-yard"), on ? "Весь экран: вкл" : "Весь экран: выкл");
  };
  show();
  document.addEventListener("fullscreenchange", show);
  for (const id of ["full", "full-yard"]) {
    const b = $(id);
    b.hidden = false;
    b.addEventListener("click", (e) => {
      if (e.detail) b.blur(); // or the next Space, meant for the yard, would switch back
      (document.fullscreenElement ? document.exitFullscreen() : page.requestFullscreen()).catch(
        refused,
      );
    });
  }
}
