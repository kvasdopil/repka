// Point and click: finds what is under the finger, labels it, and turns taps into orders.
import * as THREE from "three";
import { groundH } from "../world/terrain.js";

const V3 = THREE.Vector3;

export class Input {
  constructor(game, canvas) {
    this.g = game;
    this.el = canvas;
    this.hots = [];
    this.mouse = { x: -1, y: -1 };
    this.over = null;
    this.reveal = false;
    this.pressed = false;
    this.keys = new Set();
    this.taps = new Set();
    this.last = 0;
    canvas.addEventListener("pointermove", (e) => {
      this.mouse = { x: e.clientX, y: e.clientY };
      this.touch = e.pointerType === "touch";
    });
    canvas.addEventListener("pointerleave", () => {
      this.mouse = { x: -1, y: -1 };
    });
    addEventListener("pointerdown", (e) => {
      game.sound.unlock();
      if (e.target.closest?.("button")) return;
      this.mouse = { x: e.clientX, y: e.clientY };
      this.pressed = true;
      this.press(e);
    });
    addEventListener("pointerup", () => {
      this.pressed = false;
    });
    addEventListener("pointercancel", () => {
      this.pressed = false;
    });
    addEventListener("contextmenu", (e) => {
      if (e.target === canvas) e.preventDefault();
    });
    addEventListener("keydown", (e) => {
      if (e.target.closest?.("button") && ["Space", "Enter"].includes(e.code)) return;
      this.keys.add(e.code);
      if (e.code === "Space") {
        e.preventDefault();
        this.reveal = true;
        if (!e.repeat) {
          this.pressed = true;
          this.fire();
        }
      }
      game.onKey?.(e.code);
    });
    addEventListener("keyup", (e) => {
      this.keys.delete(e.code);
      if (e.code === "Space") {
        this.reveal = false;
        this.pressed = false;
      }
    });
    addEventListener("blur", () => {
      this.keys.clear();
      this.pressed = false;
      this.reveal = false;
    });
  }

  /** Mini-games listen for taps here; returns the function that stops listening. */
  onTap(f) {
    this.taps.add(f);
    return () => this.taps.delete(f);
  }
  fire() {
    Array.from(this.taps).forEach((f) => f()); // a copy: a tap may end one game and start the next
  }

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
    if (e.target !== this.el) return;
    const g = this.g,
      { x, y } = this.mouse,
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
      void g.use(h, twice);
      return;
    }
    const p = this.ground(x, y);
    if (p) g.walkTo(p.x, p.z, twice);
  }

  label(h) {
    return typeof h.label === "function" ? h.label() : h.label;
  }

  update() {
    const g = this.g,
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
    const list =
      this.reveal && g.mode === "play"
        ? this.hots.filter((q) => q.when() && !q.secret)
        : h && !h.secret
          ? [h]
          : [];
    g.ui.labels(
      list
        .map((q) => {
          const p = (typeof q.at === "function" ? q.at() : q.at).clone(),
            s = this.screen(p.setY(p.y + q.h));
          return { text: this.label(q), x: s.x, y: s.y, z: s.z };
        })
        .filter((q) => q.z < 1 && q.x > 0 && q.x < innerWidth),
    );
  }
}
