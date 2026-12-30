// Remembers the workout: who is in the chain, what is in the bag, how much iron is in the blood, and which set was the last.
const KEY = "repka-1",
  MUTE = "repka-mute", // apart from the workout, as the language is: starting over does not turn the sound on
  EGGS = "repka-eggs", // apart as well: the yard hides them again for every new tale, but what was found stays found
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

/** Whether the player has switched the sound off, on this visit or an earlier one. */
export const muted = () => attempt(() => localStorage.getItem(MUTE)) === "1";
export const mute = (on) =>
  attempt(() => (on ? localStorage.setItem(MUTE, "1") : localStorage.removeItem(MUTE)));

/** Ids of all the eggs this player has ever found, in this tale or an earlier one, and of `more`. Writes them down again. */
export function collection(more = []) {
  const kept = attempt(() => [...JSON.parse(localStorage.getItem(EGGS))]) ?? [],
    // a tale from before 30 December 2026 had them in its own record only
    all = new Set([...kept, ...(saved()?.eggs ?? []), ...more]);
  attempt(() => localStorage.setItem(EGGS, JSON.stringify([...all])));
  return all;
}

/** Seconds under load, those of earlier visits too. */
export const underLoad = (g) => (g.before ?? 0) + (performance.now() - g.startedAt) / 1000;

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
    time: underLoad(g),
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
  attempt(() =>
    localStorage.setItem(KEY, JSON.stringify({ ...JSON.parse(yard), time: underLoad(g), at })),
  );
}

/** Puts the yard back the way it was left. */
export function restore(g, s) {
  const { ui, ded, cast } = g;
  g.flags = s.flags;
  g.before = s.time ?? 0; // a record from before 30 December 2026 has none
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
    ui.join(n);
    cast.line(n);
  }
  g.nav.bake();
}
