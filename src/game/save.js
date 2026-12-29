// Remembers the workout: who is in the chain, what is in the bag, how much iron is in the blood, and which set was the last.
import { SLOT, SLOT_FACE, SLOT_Z } from "./cast.js";
import * as P from "./poses.js";

const KEY = "repka-1",
  LIVE = "repka-live"; // kept by the tab: a reload goes straight back to the yard, a new visit starts at the title
const PROPS = ["bone", "cream", "chalk", "cheese"];

/** Storage may be switched off or full, and then the tale simply is not remembered. */
export const attempt = (f) => {
  try {
    return f();
  } catch {
    return null;
  }
};

/** The stored workout, or null. */
export const saved = () =>
  attempt(() => {
    const s = JSON.parse(localStorage.getItem(KEY));
    return s?.flags ? s : null;
  });

/** True when this tab was already playing before it was reloaded. */
export const returning = () => attempt(() => sessionStorage.getItem(LIVE)) === "1";
export const playing = () => attempt(() => sessionStorage.setItem(LIVE, "1"));
/** The next load of this tab stops at the title. */
export const leave = () => attempt(() => sessionStorage.removeItem(LIVE));

export function forget() {
  attempt(() => localStorage.removeItem(KEY));
}

/** Drops everything and opens the tale from its first line. */
export function restart(g) {
  g.finished = true;
  forget();
  playing();
  location.reload();
}

let yard = null; // how things stood before the scene that is on now

export function save(g) {
  if (g.finished || g.rewinding) return;
  const { ui, ded } = g,
    p = ded.group.position;
  yard = JSON.stringify({
    flags: g.flags,
    team: ui.team,
    have: ui.have,
    test: ui.test,
    goal: ui.goalText,
    eggs: [...(g.eggs ?? [])],
    pump: ded.pump,
    scale: ded.scale,
    pos: [p.x, p.z, ded.heading],
    gone: PROPS.filter((n) => !g.W.props[n].visible),
  });
  attempt(() => localStorage.setItem(KEY, yard));
}

/** Half a scene cannot be stored, so this keeps the yard before it and how many sets of it are done. */
export function checkpoint(g, at) {
  if (!yard || g.finished) return;
  attempt(() => localStorage.setItem(KEY, JSON.stringify({ ...JSON.parse(yard), at })));
}

/** Puts the yard back the way it was left. */
export function restore(g, s) {
  const { ui, ded, cast } = g;
  g.flags = s.flags;
  g.day.jump();
  g.eggs = new Set(s.eggs);
  ui.setTest(s.test, true);
  if (s.goal) ui.goal(s.goal); // in Russian, whatever the language was
  ui.have = s.have;
  ui.inv();
  ded.pump = s.pump;
  ded.scale = s.scale;
  ded.group.scale.setScalar(s.scale);
  if (s.pos) cast.w.ded.place(...s.pos);
  for (const p of s.gone) g.W.props[p].visible = false;
  if (g.eggs.has("sword")) g.W.props.sword.position.y += 1.5;
  for (const n of s.team) {
    if (n === "ded") continue;
    const a = cast[n],
      w = cast.w[n];
    ui.join(n);
    w.idle = a.rig.quad ? a.rig.base() : P.lats(a.rig);
    w.place(SLOT[n], SLOT_Z, SLOT_FACE);
  }
  g.nav.bake();
}
