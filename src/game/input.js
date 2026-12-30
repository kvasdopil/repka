// Point and click: finds what is under the finger, labels it, and turns taps into orders.
import * as THREE from "three";
import { groundH } from "../world/terrain.js";

const V3 = THREE.Vector3,
  HOLD = 220, // ms before a finger that stays down starts to lead him
  FAR = 0.45; // metres the finger has to move over the ground before he gets a new order

export class Input {
  constructor(game, canvas) {
    this.g = game;
    this.el = canvas;
    this.hots = [];
    this.mouse = { x: -1, y: -1 };
    this.over = null;
    this.reveal = false;
    this.space = false;
    this.fingers = new Map(); // every finger that is down, the latest one last
    this.lead = null;
    this.keys = new Set();
    this.taps = new Set();
    this.last = 0;
    canvas.addEventListener("pointermove", (e) => {
      this.touch = e.pointerType !== "mouse";
      const f = this.fingers.get(e.pointerId);
      if (f) Object.assign(f, { x: e.clientX, y: e.clientY });
      this.mouse = { ...(this.finger ?? { x: e.clientX, y: e.clientY }) };
    });
    canvas.addEventListener("pointerleave", (e) => {
      if (e.pointerType === "mouse") this.mouse = { x: -1, y: -1 };
    });
    addEventListener("pointerdown", (e) => {
      game.sound.unlock();
      if (e.target.closest?.("button") || game.app.paused) return;
      this.touch = e.pointerType !== "mouse";
      this.mouse = { x: e.clientX, y: e.clientY };
      this.fingers.delete(e.pointerId);
      this.fingers.set(e.pointerId, { ...this.mouse });
      this.press(e);
    });
    for (const type of ["pointerup", "pointercancel"])
      addEventListener(type, (e) => {
        this.fingers.delete(e.pointerId);
        if (this.finger) this.mouse = { ...this.finger };
        if (this.lead?.id === e.pointerId) this.letGo();
      });
    addEventListener("contextmenu", (e) => {
      if (e.target === canvas) e.preventDefault();
    });
    addEventListener("keydown", (e) => {
      if (game.app.paused) return;
      if (e.target.closest?.("button") && ["Space", "Enter"].includes(e.code)) return;
      this.keys.add(e.code);
      if (e.code === "Space") {
        e.preventDefault();
        this.reveal = true;
        if (!e.repeat) {
          this.space = true;
          this.fire();
        }
      }
      game.onKey?.(e.code);
    });
    addEventListener("keyup", (e) => {
      this.keys.delete(e.code);
      if (e.code === "Space") {
        this.reveal = false;
        this.space = false;
      }
    });
    addEventListener("blur", () => {
      this.keys.clear();
      this.fingers.clear();
      this.letGo();
      this.space = false;
      this.reveal = false;
    });
  }

  /** The finger that went down last and is still down. */
  get finger() {
    return Array.from(this.fingers.values()).at(-1);
  }
  get pressed() {
    return this.space || this.fingers.size > 0;
  }

  /** Mini-games listen for taps here; returns the function that stops listening. */
  onTap(f) {
    this.taps.add(f);
    return () => this.taps.delete(f);
  }
  fire() {
    Array.from(this.taps).forEach((f) => f()); // a copy: a tap may end one game and start the next
  }

  /**
   * A hotspot. Besides where it is and what it does it may say what it means to whoever looks round: `egg` is the one it hides,
   * `awaited` tells that the tale still needs this person, `secret` keeps it out altogether.
   */
  add(h) {
    this.hots.push({ h: 1.2, r: 0.6, when: () => true, ...h });
    return h;
  }
  remove(id) {
    this.hots = this.hots.filter((x) => x.id !== id);
  }

  screen(p) {
    const q = p.clone().project(this.g.app.camera);
    return { x: (q.x * 0.5 + 0.5) * innerWidth, y: (0.5 - q.y * 0.5) * innerHeight, z: q.z };
  }

  /** The hotspot whose standing capsule is closest to the pointer. */
  pick(x, y) {
    let best = null,
      bd = 1;
    const c = this.g.app.camera,
      f = innerHeight / (2 * Math.tan((c.fov * Math.PI) / 360));
    for (const h of this.hots) {
      if (!h.when() || (this.g.mode === "pick") !== !!h.pick) continue;
      const p = typeof h.at === "function" ? h.at() : h.at,
        a = this.screen(p),
        b = this.screen(p.clone().setY(p.y + h.h));
      if (a.z > 1) continue;
      const d = p.distanceTo(c.position),
        r = Math.max((h.r * f) / d, this.touch ? 30 : 16),
        dx = b.x - a.x,
        dy = b.y - a.y,
        t = Math.min(
          1,
          Math.max(0, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy + 1e-6)),
        );
      const e = Math.hypot(x - a.x - dx * t, y - a.y - dy * t) / r + (h.back ?? 0);
      if (e < bd) {
        bd = e;
        best = h;
      }
    }
    return best;
  }

  ground(x, y) {
    const c = this.g.app.camera,
      o = c.position,
      d = new V3((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2, 0.5)
        .unproject(c)
        .sub(o)
        .normalize();
    for (let i = 0, t = 0.5; i < 90; i++) {
      const p = o.clone().addScaledVector(d, t),
        h = p.y - groundH(p.x, p.z);
      if (h < 0.03) return p;
      t += Math.max(0.05, h * (d.y < 0 ? 0.9 : 2));
      if (t > 60) break;
    }
    return null;
  }

  press(e) {
    if (this.taps.size) return this.fire();
    const g = this.g,
      name =
        this.reveal && g.mode === "play" && g.ui.plate(e.clientX, e.clientY, this.touch ? 12 : 0),
      plate = this.shown?.[name];
    if (plate) {
      this.reveal = false;
      this.tell(plate);
      void g.use(plate);
      return;
    }
    if (e.target !== this.el) return;
    if (!this.space) this.reveal = false; // he has seen enough
    if (g.mode === "scene") return g.ui.nudge();
    const { x, y } = this.mouse,
      h = this.pick(x, y);
    if (g.mode === "pick") {
      if (h) void h.act();
      return;
    }
    if (g.mode !== "play") return;
    const now = performance.now(),
      twice = now - this.last < 330;
    this.last = now;
    if (h) {
      if (this.touch) this.tell(h);
      void g.use(h, twice);
      return;
    }
    this.lead = { id: e.pointerId, since: now, run: twice, on: false };
    const p = this.ground(x, y);
    if (p) g.walkTo(p.x, p.z, twice);
  }

  /** A finger has no cursor to say what it landed on, so the name shows for a moment. */
  tell(h) {
    this.told = { h, until: performance.now() + 1100 };
  }

  /** While the finger stays down he runs after it. */
  follow() {
    const { g, lead: l } = this,
      f = l && this.fingers.get(l.id);
    if (!f || g.mode !== "play") {
      this.lead = null;
      return;
    }
    if (performance.now() - l.since < HOLD) return;
    const p = this.ground(f.x, f.y);
    if (!p || (l.at && Math.hypot(p.x - l.at.x, p.z - l.at.z) < FAR)) return;
    l.on = true;
    l.at = p;
    g.lead(p.x, p.z, l.run);
  }
  letGo() {
    if (this.lead?.on && this.g.mode === "play") this.g.halt();
    this.lead = null;
  }

  label(h) {
    return typeof h.label === "function" ? h.label() : h.label;
  }

  /** What matters most comes first and gets the best place: the goal, people who are still to be called, everything else. */
  rank(h) {
    return h.id === this.g.aim?.() ? 0 : h.awaited?.() ? 1 : 2;
  }

  /** Where Ded stands in the picture, from his soles to his hair. */
  body() {
    const p = this.g.ded.group.position,
      a = this.screen(p),
      b = this.screen(p.clone().setY(p.y + 1.95 * this.g.ded.scale)),
      h = a.y - b.y;
    return new DOMRect(b.x - h * 0.2, b.y, h * 0.4, h);
  }

  update() {
    if (this.lead) this.follow();
    const g = this.g,
      told = this.told?.until > performance.now() && g.mode === "play" ? this.told.h : null,
      live = g.mode === "play" || g.mode === "pick",
      { x, y } = this.mouse,
      h = live && x >= 0 && !this.touch ? this.pick(x, y) : null;
    this.el.dataset.cursor = !live
      ? ""
      : h
        ? (h.kind ?? "use")
        : g.mode === "pick"
          ? "point"
          : "walk";
    const all = this.reveal && g.mode === "play",
      one = h ?? told;
    const list = (
      all ? this.hots.filter((q) => q.when() && !q.secret) : one && !one.secret ? [one] : []
    )
      .map((q) => {
        const p = (typeof q.at === "function" ? q.at() : q.at).clone(),
          s = this.screen(p.setY(p.y + q.h)),
          off = s.x < 0 ? -1 : s.x > innerWidth ? 1 : 0,
          rank = all ? this.rank(q) : 1,
          // that there is something here, but not what: finding out is the game
          text = all && q.egg && !g.found.has(q.egg) ? "?" : this.label(q);
        return { q, off, rank, text, x: s.x, y: s.y, z: s.z };
      })
      // what is out of the frame hangs at its edge, but only what matters
      .filter((q) => q.z < 1 && (!q.off || (all && q.rank < 2)))
      .sort((a, b) => a.rank - b.rank);
    this.shown = list.map((q) => q.q);
    g.ui.labels(list, all && this.body());
  }
}
