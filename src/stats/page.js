// Tells GoatCounter how far people get and what broke. No script of theirs, no cookies, nothing about who plays.
// Runs before everything else, so that a game that never starts can still say why; tools/build.mjs writes it down for old browsers too.

const SITE = "guskov", // the account's name, as in https://NAME.goatcounter.com; while it is empty nothing is sent
  HOME = "repka.guskov.dev", // a copy on a disk, a dev machine or a fork is not a visit
  PAGE = "/repka/", // its path at the old address, kept so that the history does not break in two
  LOADING = "repka-loading",
  GAP = 500, // ms; they drop whatever comes faster than four a second
  RUSH = 2 * GAP, // so three may go at once: a page that is about to die has no time to queue
  ENOUGH = 5; // a broken frame breaks sixty times a second

const attempt = (f) => {
  try {
    return f();
  } catch {
    return null;
  }
};

function post(data) {
  const url = `https://${SITE}.goatcounter.com/count?${new URLSearchParams({
    ...data,
    s: screen.width,
    rnd: Math.random().toString(36).slice(2, 7), // or a cache may answer instead of them
  })}`;
  // refused by the browser or an extension: a picture may still get through
  if (!attempt(() => navigator.sendBeacon(url))) new Image().src = url;
}

let free = 0; // when the queue is empty again
function send(data) {
  // a browser driven by a script is a test of ours or a bot
  if (!SITE || location.hostname !== HOME || navigator.webdriver) return;
  const now = performance.now(),
    at = Math.max(now, free - RUSH);
  free = Math.max(now, free) + GAP;
  if (at > now) setTimeout(post, at - now, data);
  else post(data);
}

/** Something happened. The same name from the same person within eight hours counts once. */
const count = (name, title = "") => send({ p: name, t: title, e: true });

// ---- what broke
const told = new Set();
const short = (text, n) =>
  String(text)
    .split(location.href.replace(/[^/]*$/, ""))
    .join("")
    .replace(/\s+/g, " ")
    .slice(0, n);

/** `what` is an Error or anything else that was thrown; `where` is for when it does not know its own place. */
function broke(what, where = "") {
  const stack = what?.stack ?? "",
    text = what?.message ? `${what.name}: ${what.message}` : what;
  if (/-extension:\/\//.test(stack + where)) return; // somebody else's code on our page
  const name = "error: " + short(text, 200);
  if (told.has(name) || told.size >= ENOUGH) return;
  told.add(name);
  // the name is the same for everybody, the title is from the first one it happened to
  count(name, `${short(stack || where, 400)} | ${navigator.userAgent}`);
}

addEventListener(
  "error",
  (e) => {
    const file = e.target?.src ?? e.target?.href;
    if (file) {
      // a script, a sheet or a picture of ours that did not come; the typeface may stay away
      // it is the connection that broke, whichever of the many files was on its way: one name for a folder
      if (file.startsWith(location.origin))
        broke(
          "not loaded " + file.replace(/\/(models|art|art-small|audio)\/[^/]+$/, "/$1.js"),
          file,
        );
      return;
    }
    if (e.message === "Script error.") return; // not ours: ours are never hidden from us
    if (e.filename && !e.filename.startsWith(location.origin)) return;
    broke(e.error ?? e.message, `${e.filename}:${e.lineno}:${e.colno}`);
  },
  true, // such errors do not bubble
);
addEventListener("unhandledrejection", (e) => broke(e.reason ?? "a promise, without a reason"));

// three does not throw when the card is lost or refuses a shader, it writes to the console
const { error } = console;
console.error = (...a) => {
  error.apply(console, a);
  attempt(() => broke(a.find((x) => x instanceof Error) ?? a.join(" ")));
};

// ---- a phone that runs out of memory closes the page without a word, and then the mark of the last try is still there
let loading = true;
const mark = (on) =>
  attempt(() => (on ? sessionStorage.setItem(LOADING, "1") : sessionStorage.removeItem(LOADING)));
const died = attempt(() => sessionStorage.getItem(LOADING));
mark(true);
addEventListener("pagehide", () => mark(false)); // left by hand
document.addEventListener("visibilitychange", () => {
  if (loading) mark(!document.hidden); // a tab in the background may be closed by the phone at any time
});

/** The game has loaded and waits for the player. */
function ready() {
  loading = false;
  mark(false);
  count("ready");
}

if (!location.hash.startsWith("#view-")) {
  send({ p: PAGE, r: document.referrer, q: location.search });
  if (died) count("crashed", navigator.userAgent);
  // the style sheets lay the game out for a thumb by the same sign
  count(matchMedia("(pointer: coarse)").matches ? "platform-phone" : "platform-computer");
}

globalThis.REPKA_STATS = { count, ready };
