// The four things a player can do to a weight. Each resolves when the rep is done; nobody ever loses, they just get shouted at.
import { clamp, damp } from "../engine/rig.js";
import { sway, swaying } from "./sway.js";

const FAILS = ["Мимо!", "Не дышишь!", "Техника!", "Спину держи!", "Где амплитуда?!"];
/** Seconds for which a miss leaves the arc cold. Taps do nothing meanwhile, so hammering is the slowest way through. */
const COLD = 0.7,
  /** Radians by which it makes the arc wider, so that nobody is stuck here. */
  EASIER = 0.05,
  /** Seconds in which a tap is left over from the set before, or the second half of a hit, and not a miss. */
  STRAY = 0.35;
const pick = (a) => a[Math.floor(Math.random() * a.length)];

/**
 * Hammer the button. The weight slips back at no more than two taps a second, and stops slipping after ten seconds,
 * so an ordinary thumb always gets there. `tick(k, push)` gets progress 0..1 and a decaying kick for every tap.
 */
export async function mash(
  g,
  title,
  tip,
  { need = 14, decay = 0.1, cap = 1, tick = () => {} } = {},
) {
  const ui = g.ui;
  ui.widget("mash", title, tip);
  let k = 0,
    push = 0,
    auto = 0;
  const off = g.input.onTap(() => {
    k += 1 / need;
    push = 1;
    ui.hit(true);
    g.cam.shake(0.16);
    g.sound.tap(k);
  });
  await g.clock.loop((dt, t) => {
    if (ui.auto && (auto += dt) > 0.1) {
      auto = 0;
      g.input.fire();
    }
    const slip = Math.min(decay, 1.4 / need) * clamp((10 - t) / 3);
    k = clamp(k - slip * dt * (0.5 + k), 0, cap);
    push = damp(push, 0, 7, dt);
    ui.fill(k);
    g.cam.effort = k;
    tick(k, push, dt);
    return k >= 0.995 || (cap < 1 && k >= cap - 0.005 && t > 1);
  });
  off();
  ui.widget(null);
  g.cam.effort = 0;
  g.rep();
}

/**
 * Tap when the hand crosses the glowing arc. A miss cools the arc down for a moment, and it comes back a little wider.
 * `of` is for one hit out of a longer row: [how many are done, how many there are].
 */
export async function timing(
  g,
  title,
  tip,
  { hits = 3, speed = 2.6, width = 0.75, of = [0, hits], tick = () => {}, onHit, onMiss } = {},
) {
  const ui = g.ui;
  ui.widget("ring", title, tip);
  let a = 0,
    from = 2.2,
    n = 0,
    deaf = STRAY,
    cold = 0,
    kick = 0;
  const inside = () => {
    const d = (((a - from) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    return d < width;
  };
  const off = g.input.onTap(() => {
    if (deaf > 0 || cold > 0) return;
    if (inside()) {
      n++;
      deaf = STRAY;
      kick = 1;
      ui.hit(true);
      g.cam.shake(0.35);
      from = (a + 1.7 + Math.random() * 2.6) % (Math.PI * 2);
      width = Math.max(0.5, width * 0.93);
      if (onHit) onHit(n);
      else g.sound.clank(0.7, 1 + n * 0.1);
    } else {
      cold = COLD;
      width += EASIER;
      ui.hit(false);
      ui.shout(pick(FAILS), "bad");
      ui.tip("Промах — и дуга остыла. Не долби, жди стрелку");
      onMiss?.();
    }
  });
  await g.clock.loop((dt) => {
    a = (a + dt * speed * (1 + n * 0.1)) % (Math.PI * 2);
    deaf -= dt;
    cold -= dt;
    kick = damp(kick, 0, 4, dt);
    ui.ring(a, from, from + width, of[0] + n, of[1], cold > 0);
    g.cam.effort = (n + kick * 0.6) / hits;
    if (ui.auto && inside()) g.input.fire();
    tick(n / hits, kick, dt);
    return n >= hits;
  });
  off();
  ui.widget(null);
  g.cam.effort = 0;
  g.rep();
}

/** Keep the fist inside the glowing zone by holding left or right. `tick(x, k)`: x is the lean −1..1. */
export async function balance(
  g,
  title,
  tip,
  { time = 5, zone = 0.35, wild = 1, tick = () => {}, onSlip } = {},
) {
  const ui = g.ui;
  ui.widget("balance", title, tip);
  const s = swaying(),
    { keys, taps } = g.input,
    stop = () => {};
  let k = 0,
    slip = 0;
  taps.add(stop);
  await g.clock.loop((dt, t) => {
    const left = keys.has("ArrowLeft") || keys.has("KeyA"),
      right = keys.has("ArrowRight") || keys.has("KeyD");
    let f = (right ? 1 : 0) - (left ? 1 : 0);
    if (g.input.pressed && !left && !right) f = g.input.mouse.x < innerWidth / 2 ? -1 : 1;
    // small steps, so that a slow machine falls no faster than a quick one
    const n = Math.ceil(dt * 60);
    let slipped = false;
    for (let i = 0; i < n; i++) {
      if (ui.auto) f = clamp(-(s.x * 3 + s.v * 1.4), -1, 1);
      slipped = sway(s, f, t, dt / n, wild) || slipped;
    }
    if (slipped) {
      slip = 1;
      g.cam.shake(0.5);
      ui.hit(false);
      onSlip?.();
      ui.shout(pick(["Держи!", "Ровнее!", "Кор! Где кор?!"]), "bad");
      k = Math.max(0, k - 0.04);
    }
    const inside = Math.abs(s.x) < zone && s.saved <= 0;
    if (inside) k = clamp(k + dt / time);
    slip = damp(slip, 0, 3, dt);
    ui.beam(s.x, zone, k, inside, f);
    g.cam.effort = k;
    tick(s.x, k, slip);
    return k >= 1;
  });
  taps.delete(stop);
  ui.widget(null);
  g.cam.effort = 0;
  g.rep();
}

/** Hold to push up, release to breathe. Resolves after `reps` full strokes. */
export async function reps(
  g,
  title,
  tip,
  { count = 3, up = 0.9, down = 1.5, tick = () => {}, onRep, showCount = false } = {},
) {
  const ui = g.ui;
  ui.widget("hold", title, tip);
  let k = 0,
    n = 0,
    armed = true;
  const stop = () => {};
  g.input.taps.add(stop);
  await g.clock.loop((dt) => {
    const on = ui.auto ? armed : g.input.pressed;
    k = clamp(k + (on ? up * (1.15 - k * 0.55) : -down) * dt);
    ui.fill(k);
    g.cam.effort = (n + k) / (count + 1);
    if (armed && k >= 0.99) {
      armed = false;
      n++;
      ui.hit(true);
      g.cam.shake(0.4);
      if (onRep) onRep(n);
      else g.sound.whoosh(0.55);
      if (showCount) ui.shout(String(n));
      else if (count > 2 && n === count - 1) ui.shout("Ещё!!!");
    }
    if (!armed && k < 0.12) armed = true;
    tick(k, on ? 1 : 0, n);
    return n >= count && k < 0.6;
  });
  g.input.taps.delete(stop);
  ui.widget(null);
  g.cam.effort = 0;
  g.rep();
}

/** Lets the player click objects in the yard until `done()`. */
export async function picking(g, hots, done, each = 0.12) {
  const was = g.mode;
  g.mode = "pick";
  for (const h of hots) g.input.add({ ...h, pick: true });
  let a = 0;
  await g.clock.loop((dt) => {
    if (g.ui.auto && (a += dt) > each) {
      a = 0;
      const h = g.input.hots.find((q) => q.pick && q.when());
      if (h) void h.act();
    }
    return done();
  });
  g.input.hots = g.input.hots.filter((h) => !h.pick);
  g.mode = was;
  g.rep();
}
