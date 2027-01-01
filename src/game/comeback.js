// A system short of memory takes the graphics card away from the page: the picture turns black and the tale goes on without it.
// The page is loaded again then, with a lighter picture, and goes on from the last save.
import { put } from "../lang/index.js";
import { count } from "../stats/index.js";
import { $ } from "../ui/ui.js";
import { attempt, leave } from "./save.js";

const KEY = "repka-lost", // how many times in this tab; index.html reads it as well
  AWAY = 3000; // ms

const times = () => Number(attempt(() => sessionStorage.getItem(KEY))) || 0;

/** How much the card is spared from the start, from 0 to 2. The page decides it (index.html), because the pictures depend on it. */
export const ease = globalThis.REPKA_EASE;
/** Where memory is short. On a slow processor both are equally fast. */
export const webgl = times() > 0 || matchMedia("(pointer: coarse)").matches;
/** This machine had to give up the blur: for two weeks the page loads the light picture at once, and then tries again. */
export const remember = () => attempt(() => localStorage.setItem("repka-slow", Date.now()));

/** On the poster, which comes back over the black picture when there is one. */
function excuse() {
  const poster = $("title");
  poster.hidden = false;
  poster.classList.remove("gone");
  put(
    poster.querySelector(".hint"),
    "Видеокарта не взяла вес. Закрой лишние вкладки и программы, потом ещё подход.",
  );
}
if (times() > 1) excuse();

let shown = -Infinity,
  going = false;
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) shown = performance.now();
});

export function comeBack(app) {
  if (going) return;
  if (document.hidden) {
    // nobody is looking, and a new picture could be taken away as well
    document.addEventListener("visibilitychange", () => comeBack(app), { once: true });
    return;
  }
  going = true;
  // a phone also takes the card from a page that is not on the screen, and that says nothing about the weight
  const away = performance.now() - shown < AWAY,
    n = times() + (away ? 0 : 1),
    { width, height } = app.renderer.domElement;
  count(
    "picture-lost" + (away ? "-away" : times() ? "-again" : ""),
    `${app.renderer.backend.isWebGPUBackend ? "WebGPU" : "WebGL"} ${width}x${height}, ${Math.round(performance.now() / 1000)} s, ${globalThis.GAME?.mode}`,
  );
  const kept = attempt(() => {
    sessionStorage.setItem(KEY, n);
    return true;
  });
  // the page would go round for ever: it forgets that it has been here, or the light picture does not even load
  if (!kept || (n > 1 && !globalThis.READY)) return excuse();
  if (n > 1) leave(); // the title says what to do, and the next try waits for the player
  location.reload();
}
