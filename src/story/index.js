// The order of the tale.
import { eggs } from "../eggs/index.js";
import * as exercises from "../exercises/index.js";
import { HOME } from "../game/cast.js";
import { rewind } from "../game/rewind.js";
import { forget, playing, restore, returning, saved } from "../game/save.js";
import { put } from "../lang/index.js";
import { count, ready } from "../stats/index.js";
import { holdEscape } from "../ui/fullscreen.js";
import { $ } from "../ui/ui.js";
import { aim } from "./aim.js";
import { babka } from "./babka.js";
import { finale } from "./finale.js";
import { intro } from "./intro.js";
import { koshka } from "./koshka.js";
import { myshka } from "./myshka.js";
import { CHAIN_TALK, person } from "./people.js";
import { vnuchka } from "./vnuchka.js";
import { yard } from "./yard.js";
import { zhuchka } from "./zhuchka.js";

const QUEST = { babka, vnuchka, zhuchka, koshka, myshka };

/** Waits at the poster for a decision. Resolves with the visit to pick up, or null for a fresh start. */
function title(g) {
  const old = saved();
  if (returning()) return Promise.resolve(old);
  $("loading").hidden = true;
  if (old) put($("start"), "Начать сначала");
  return new Promise((done) => {
    const go = (visit) => {
      g.sound.unlock();
      g.sound.clank(1, 0.6);
      g.sound.boom(0.6);
      for (const id of ["resume", "start"]) $(id).hidden = true;
      count(visit ? "resume" : "start");
      done(visit);
    };
    for (const [id, visit] of [
      ["resume", old],
      ["start", null],
    ]) {
      const b = $(id);
      b.hidden = id === "resume" && !old;
      b.addEventListener("click", () => go(visit), { once: true });
    }
    $(old ? "resume" : "start").focus({ preventScroll: true });
  });
}

/** The poster burns away. */
function curtain() {
  $("title").classList.add("gone");
  holdEscape(true);
  setTimeout(() => {
    $("title").hidden = true;
  }, 950);
}

/** Someone already in the chain has only small talk left. */
const lines = {};
const chat = (g, n) => {
  const list = CHAIN_TALK[n];
  lines[n] = (lines[n] ?? -1) + 1;
  return g.ui.say(n, list[lines[n] % list.length]);
};

export async function story(g) {
  for (const n of Object.keys(HOME)) g.cast.enter(n);
  for (const [n, f] of Object.entries(QUEST))
    person(g, n, () => (g.ui.team.includes(n) ? chat(g, n) : f(g)));
  yard(g);
  eggs(g);
  g.ui.join("ded");
  Object.assign(g, { exercises, scenes: { ...QUEST, finale, intro }, aim: () => aim(g) });
  g.nav.bake();
  g.cam.jump();
  globalThis.READY = true;
  ready();
  const visit = await title(g);
  playing();
  g.startedAt = performance.now();
  if (!visit) {
    forget();
    curtain();
    await intro(g);
    return;
  }
  await g.scene(() => {
    restore(g, visit);
    exercises.traces(g, visit.team);
  });
  if (visit.at) {
    $("loading").hidden = false;
    await rewind(g, visit.at);
  }
  g.cam.jump();
  curtain();
}
