// Runs before everything else, so that the page never flashes in the wrong language. The Russian text in the code is the key; English is looked up.
import { EN } from "./en/index.js";

const KEY = "repka-lang",
  NAME = { ru: "Русский", en: "English" },
  RUSSIAN = /^(ru|uk|be|kk)\b/;

const attempt = (f) => {
  try {
    return f();
  } catch {
    return null;
  }
};
const keep = (l) => attempt(() => localStorage.setItem(KEY, l));

/** A link may ask for a language (?lang=en), then comes the last choice, then the browser. */
function first() {
  const url = new URL(location.href),
    asked = url.searchParams.get("lang");
  if (asked === "ru" || asked === "en") {
    keep(asked);
    url.searchParams.delete("lang");
    attempt(() => history.replaceState(null, "", url)); // or a reload would undo the switch
    return asked;
  }
  return (
    attempt(() => localStorage.getItem(KEY)) ??
    (navigator.languages.some((l) => RUSSIAN.test(l)) ? "ru" : "en")
  );
}

let now = first();
const heard = new Set();

const lang = () => now;
/** The line in the language of the moment. `{0}` and `{1}` are filled with what follows. */
const tr = (text, ...a) =>
  ((now === "en" && EN[text]) || text).replace(/\{(\d)\}/g, (_, i) => a[i]);
const num = (n) => n.toLocaleString(now === "en" ? "en-GB" : "ru-RU");

/** Writes a line that follows the switch for as long as it stays on the page. */
function put(el, text) {
  el.dataset.t = text;
  el.textContent = tr(text);
}

/** Text in the page itself: `data-t` is the content, `data-t-alt` and `data-t-aria-label` are attributes. */
function page() {
  document.documentElement.lang = now;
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
  for (const el of document.querySelectorAll("[data-switch]")) {
    el.lang = now === "ru" ? "en" : "ru";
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
  const b = e.target.closest?.("[data-switch]");
  if (!b) return;
  speak(now === "ru" ? "en" : "ru");
  if (e.detail) b.blur(); // or the next Space, meant for the yard, would switch back
});

globalThis.REPKA_LANG = { lang, tr, num, put, page, speak, onLang: (f) => heard.add(f) };
