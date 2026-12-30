// Runs before everything else, so that the page never flashes in the wrong language. The Russian text in the code is the key; the others are looked up.
import { EN } from "./en/index.js";
import { UK } from "./uk/index.js";

const KEY = "repka-lang",
  LIVE = "repka-live", // game/save.js: this tab was already playing, and a reload goes straight back to the yard
  NAME = { uk: "Українська", ru: "Русский", en: "English" },
  LANGS = Object.keys(NAME),
  LINES = { uk: UK, en: EN },
  FORMAT = { ru: "ru-RU", uk: "uk-UA", en: "en-GB" };

const attempt = (f) => {
  try {
    return f();
  } catch {
    return null;
  }
};
const keep = (l) => attempt(() => localStorage.setItem(KEY, l));

/** What to speak until the player has chosen. The browser lists languages from the dearest on: the first one that we speak, or that is read together with Russian. */
function guess() {
  for (const l of navigator.languages) {
    if (/^uk\b/.test(l)) return "uk";
    if (/^(ru|be|kk)\b/.test(l)) return "ru";
  }
  return "en";
}

/** A link may ask for a language (?lang=en), then comes the last choice. Null when there is neither. */
function chosen() {
  const url = new URL(location.href),
    asked = url.searchParams.get("lang");
  if (LANGS.includes(asked)) {
    keep(asked);
    url.searchParams.delete("lang");
    attempt(() => history.replaceState(null, "", url)); // or a reload would undo the switch
    return asked;
  }
  const kept = attempt(() => localStorage.getItem(KEY));
  return LANGS.includes(kept) ? kept : null;
}

const known = chosen();
let now = known ?? guess();
const root = document.documentElement;
// the first visit: the title shows nothing but the question, while the game loads behind it
if (!known && attempt(() => sessionStorage.getItem(LIVE)) !== "1") root.classList.add("asking");
const heard = new Set();

const lang = () => now;
/** The line in the language of the moment. `{0}` and `{1}` are filled with what follows. */
const tr = (text, ...a) => (LINES[now]?.[text] ?? text).replace(/\{(\d)\}/g, (_, i) => a[i]);
const num = (n) => n.toLocaleString(FORMAT[now]);

/** Writes a line that follows the switch for as long as it stays on the page. */
function put(el, text) {
  el.dataset.t = text;
  el.textContent = tr(text);
}

/** Text in the page itself: `data-t` is the content, `data-t-alt` and `data-t-aria-label` are attributes. */
function page() {
  root.lang = now;
  document.title = tr("Репка: масса");
  for (const el of document.querySelectorAll("[data-t]"))
    put(el, el.dataset.t || el.textContent.trim().replace(/\s+/g, " "));
  for (const name of ["alt", "aria-label"])
    for (const el of document.querySelectorAll(`[data-t-${name}]`)) {
      const at = `data-t-${name}`;
      if (!el.getAttribute(at)) el.setAttribute(at, el.getAttribute(name));
      el.setAttribute(name, tr(el.getAttribute(at)));
    }
  for (const el of document.querySelectorAll("img[data-ru]")) el.src = el.dataset[now];
  // a button for each of the other languages, always in the same order
  const others = LANGS.filter((l) => l !== now);
  for (const el of document.querySelectorAll("[data-switch]")) {
    el.lang = others[el.dataset.switch];
    el.textContent = NAME[el.lang];
  }
}

function speak(l) {
  now = l;
  keep(l);
  page();
  for (const f of heard) f();
}

document.addEventListener("click", (e) => {
  const b = e.target.closest?.("[data-switch], #tongue button");
  if (!b) return;
  speak(b.lang);
  if (e.detail) b.blur(); // or the next Space, meant for the yard, would switch back
  if (!root.classList.contains("asking")) return;
  root.classList.remove("asking");
  // the game wanted to do it when it was ready, but the button was not on the screen yet
  document.querySelector("#title > .big:not([hidden])")?.focus({ preventScroll: true });
});

globalThis.REPKA_LANG = { lang, tr, num, put, page, speak, onLang: (f) => heard.add(f) };
