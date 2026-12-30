// The game object: owns the yard, the cast and the clock, and offers the verbs scenes are written in.
import { Sound } from "../audio/sound.js";
import { Decals } from "../kit/decals.js";
import { Particles } from "../kit/particles.js";
import { tr } from "../lang/index.js";
import { G } from "../materials/globals.js";
import { count } from "../stats/index.js";
import { UI } from "../ui/ui.js";
import { groundH } from "../world/terrain.js";
import { CameraRig } from "./camera.js";
import { Cast } from "./cast.js";
import { Clock } from "./clock.js";
import { Fx } from "./fx.js";
import { Input } from "./input.js";
import { Nav } from "./nav.js";
import { checkpoint, collection, save } from "./save.js";
import { Talk } from "./talk.js";

export class Game {
  constructor(app) {
    this.app = app;
    this.mode = "title";
    this.sound = new Sound();
    this.ui = new UI(this.sound);
    this.clock = new Clock();
    this.particles = new Particles(app.scene);
    this.decals = new Decals(app.scene);
    this.cam = new CameraRig(app);
    this.fx = new Fx(this);
    this.nav = new Nav();
    this.cast = new Cast(this);
    this.cam.people = () => this.cast.list;
    this.film = new Talk(this);
    this.input = new Input(this, app.renderer.domElement);
    this.tick = new Set();
    this.flags = {};
    this.found = collection(); // eggs of every tale; `eggs` are those of this one
    this.shadow = 13;
    this.ui.onSpeak = (who, on, text, asks) => this.speaks(who, on, text, asks);
    app.update = (dt, t) => this.update(dt, t);
  }

  get ded() {
    return this.cast.ded;
  }
  wait(s) {
    return this.clock.wait(s);
  }
  tween(s, f, shape) {
    return this.clock.tween(s, f, shape);
  }
  h(x, z) {
    return groundH(x, z);
  }

  // ---- moving about
  walkTo(x, z, run) {
    if (this.mode !== "play") return;
    const w = this.cast.w.ded;
    [x, z] = this.nav.inside(x, z); // the lens sees much further than the fence
    this.particles.dust({ x, y: groundH(x, z), z }, 5, 0.35);
    void w.go(x, z, { run });
    this.idle = 0;
  }

  /** Run after a finger: the same order again and again, without the puff of dust. */
  lead(x, z, run) {
    void this.cast.w.ded.go(...this.nav.inside(x, z), { run });
    this.idle = 0;
  }
  halt() {
    this.cast.w.ded.stop();
  }

  /** Walk up to a hotspot and do what it does. */
  async use(h, run) {
    if (this.mode !== "play") return;
    this.idle = 0;
    const w = this.cast.w.ded;
    if (h.go) {
      const [x, z, face] = typeof h.go === "function" ? h.go() : h.go;
      if (!(await w.go(x, z, { run, face: face ?? null })) || this.mode !== "play") return;
    }
    await this.scene(h.act, h.keep, h.id);
  }

  /** Runs a scripted moment with the controls away, then gives them back. `id` is the hotspot that can start it again. */
  async scene(f, keep, id) {
    const was = this.mode;
    if (was !== "scene") {
      this.at = id ? { id, reps: 0 } : null;
      this.film.begin();
    }
    this.mode = "scene";
    if (!keep) this.ui.hud(false);
    if (!keep) this.bars = 1;
    try {
      await f();
    } finally {
      // whatever happened on stage, the player gets the controls back
      this.ui.hush();
      this.film.begin();
      this.cam.release();
      this.bars = 0;
      this.ui.hud(true);
      this.mode = was === "scene" ? "scene" : "play";
    }
    if (this.mode !== "play") return;
    if (this.sound.mode === "talk") this.sound.set("calm"); // he was sent on an errand
    save(this);
  }

  /** One more set is behind: a reload will not ask for it again. */
  rep() {
    if (!this.at) return;
    this.at.reps++;
    if (!this.rewinding) checkpoint(this, this.at);
  }

  /** The scene runs on into the one of another hotspot: what is behind is kept, and a reload starts from the new one. */
  next(id) {
    this.rewinding = false; // a scene that was being wound forward ends here
    save(this);
    this.at = { id, reps: 0 };
    checkpoint(this, this.at);
  }

  // ---- talking
  speaks(who, on, text, asks) {
    const a = this.cast[who];
    if (!a?.group) return;
    a.talking = on;
    if (on && this.closeups !== false && a.group.visible) this.film.line(a, text, asks);
  }
  /** Turn two people to each other. */
  meet(a, b) {
    a.look3 = b.headAt();
    b.look3 = a.headAt();
    this.film.begin(a, b);
  }
  part(...list) {
    for (const a of list) a.look3 = null;
  }

  async talk(lines) {
    for (const [who, text] of lines) await this.ui.say(who, text);
    this.ui.hush();
  }
  async fade(to, s = 0.45) {
    const from = this.app.cinema.fade;
    await this.tween(s, (k) => {
      this.app.cinema.fade = from + (to - from) * k;
    });
  }

  /** Black out, rearrange the set, come back. */
  async cut(f) {
    await this.fade(0, 0.35);
    await f?.();
    await this.wait(0.12);
    void this.fade(1, 0.5);
  }

  // ---- the numbers
  grow(add) {
    const from = this.ui.test,
      to = from + add,
      a = this.ded,
      p0 = a.pump,
      s0 = a.group.scale.x;
    this.sound.ding(0.5);
    this.sound.fire();
    this.cam.move({ turn: 0.28, back: 0.84 }, 2.2); // round him while he grows
    return this.tween(1.4, (k) => {
      this.ui.setTest(Math.round(from + (to - from) * k), k < 1);
      a.pump = p0 + 0.1 * k;
      a.scale = s0 * (1 + 0.022 * k);
      a.group.scale.setScalar(a.scale);
    });
  }

  /** One more pair of hands in the chain. */
  join(n) {
    this.ui.join(n);
    count("join-" + n);
  }

  /** An egg is found. False when this tale has given it already; one from an earlier tale is met again, but not counted twice. */
  egg(id, text) {
    this.eggs ??= new Set();
    if (this.eggs.has(id)) return false;
    this.eggs.add(id);
    const again = this.found.has(id);
    this.found = collection([...this.found, id]);
    count("egg-" + id);
    this.sound.ding(1.5);
    this.ui.toast(
      again
        ? tr("Повторный подход: {0}", tr(text))
        : tr("Пасхалка {0} из {1}: {2}", this.found.size, this.eggTotal, tr(text)),
      true,
    );
    return true;
  }

  update(dt, t) {
    this.t = t;
    this.clock.update(dt);
    this.cast.update(dt, t);
    for (const f of this.tick) f(dt, t);
    for (const a of this.cast.list)
      if (a.talking !== undefined)
        a.jaw +=
          ((a.talking
            ? 0.25 + 0.55 * Math.abs(Math.sin(t * 17 + a.phase) * Math.sin(t * 7.3))
            : 0) -
            a.jaw) *
          Math.min(1, dt * 18);
    this.fx.update(dt);
    this.particles.update(dt);
    this.cam.update(dt, t);
    this.input.update();
    const C = this.app.cinema;
    C.bars += ((this.bars ?? 0) * 0.075 - C.bars) * Math.min(1, dt * 3);
    G.wind.value = 1 + this.fx.hell * 2;
    const f = this.cam.shot?.focus ?? this.focus ?? this.ded?.group.position;
    if (f) this.app.focusShadow(f, this.cam.shot?.shadow ?? this.shadow);
  }
}
