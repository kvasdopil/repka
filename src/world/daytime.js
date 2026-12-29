// The hour of the day: where the light comes from, what colour everything takes from it, and what sky hangs behind the crags.
import * as THREE from "three/webgpu";
import { DAYLIGHT } from "../engine/app.js";
import { rnd, v } from "../kit/random.js";
import { DAY } from "../materials/keylight.js";
import { SKY } from "./sky.js";
import { groundH } from "./terrain.js";

/** Everything is a number or a list of them, so that one hour can melt into another. */
export const HOURS = {
  morning: {
    from: [-0.8, 0.36, 0.3], // low from the side: long shadows across the bed, half of every face in gold
    sun: [10.5, 6.6, 3.5],
    above: [0.5, 0.58, 0.9],
    below: [0.27, 0.23, 0.14],
    sky: 1.55,
    fill: [0.9, 0.78, 0.86, 0.8],
    key: [1.9, 1.42, 1.08],
    rim: [0.8, 0.72, 0.98],
    fog: [0.2, 0.16, 0.2],
    dust: 0.0015,
    look: { exposure: 1.12, sat: 1.22, vig: 0.26 },
    lift: [0.004, 0.006, 0.014],
    tint: [1.02, 1.0, 0.98],
    domeLow: [0.46, 0.31, 0.27],
    domeHigh: [0.2, 0.28, 0.54],
    domeSun: [1, 0.82, 0.6, 0.9],
    painted: 0,
    low: [0.92, 0.4, 0.27],
    high: [0.13, 0.24, 0.62],
    cloud: [1.1, 0.5, 0.42],
    shade: [0.42, 0.3, 0.5],
    cloudy: 0.55,
    cool: 0.95,
    land: [0.96, 0.8, 0.79],
    air: [0.52, 0.3, 0.3],
    disc: [2.4, 1.5, 0.8],
    glow: [0.42, 0.2, 0.08],
    stars: 0,
    lights: 0.6,
  },
  noon: {
    from: [-0.42, 0.74, 0.52], // over the shoulder of whoever looks: faces are lit and the sky is deep
    sun: [8.6, 7.7, 6.2],
    above: [0.5, 0.68, 0.95],
    below: [0.24, 0.27, 0.13],
    sky: 2.3,
    fill: [0.9, 0.86, 0.8, 0.8],
    key: [1.3, 1.16, 0.96],
    rim: [0.7, 0.85, 1.05],
    fog: [0.12, 0.25, 0.42],
    dust: 0.0004,
    look: { exposure: 1.12, sat: 1.22, vig: 0.22 },
    lift: [0, 0.004, 0.012],
    tint: [1.0, 1.0, 1.0],
    domeLow: [0.34, 0.42, 0.52],
    domeHigh: [0.2, 0.36, 0.72],
    domeSun: [1, 0.93, 0.8, 1],
    painted: 0,
    low: [0.24, 0.55, 0.98],
    high: [0.03, 0.17, 0.6],
    cloud: [1.25, 1.25, 1.25],
    shade: [0.5, 0.62, 0.8],
    cloudy: 0.52,
    cool: 1,
    land: [0.78, 1.08, 0.98],
    air: [0.13, 0.33, 0.62],
    disc: [2.4, 2.1, 1.6],
    glow: [0.3, 0.27, 0.18],
    stars: 0,
    lights: 0.18,
  },
  evening: {
    from: [-0.52, 0.5, -0.7],
    sun: [7.6, 5.7, 3.7],
    above: [0.5, 0.62, 0.86],
    below: [0.24, 0.22, 0.12],
    sky: 1.25,
    fill: [0.9, 0.8, 0.74, 1.15],
    key: [2.5, 1.86, 1.36],
    rim: [0.5, 0.72, 1.05],
    fog: [0.05, 0.085, 0.115],
    dust: 0.0032,
    look: { exposure: 1.08, sat: 1.12, vig: 0.45 },
    lift: [0, 0.006, 0.014],
    tint: [1.01, 1.0, 0.99],
    domeLow: [0.19, 0.17, 0.15],
    domeHigh: [0.22, 0.26, 0.36],
    domeSun: [1, 0.72, 0.42, 1],
    painted: 1,
    low: [0.6, 0.3, 0.12],
    high: [0.12, 0.14, 0.2],
    cloud: [0.9, 0.5, 0.25],
    shade: [0.2, 0.15, 0.15],
    cloudy: 0.6,
    cool: 0,
    land: [1, 1, 1],
    air: [0.6, 0.35, 0.15],
    disc: [0, 0, 0],
    glow: [0.3, 0.2, 0.1],
    stars: 0,
    lights: 1,
  },
  dusk: {
    from: [-0.62, 0.3, -0.72],
    sun: [3.4, 1.5, 0.95],
    above: [0.28, 0.42, 1.0],
    below: [0.12, 0.1, 0.12],
    sky: 1.25,
    fill: [0.7, 0.62, 0.85, 0.55],
    key: [2.3, 1.45, 1.0],
    rim: [0.6, 0.55, 1.1],
    fog: [0.04, 0.05, 0.12],
    dust: 0.0022,
    look: { exposure: 1.12, sat: 1.16, vig: 0.45 },
    lift: [0, 0.002, 0.02],
    tint: [1.0, 1.0, 1.02],
    domeLow: [0.2, 0.12, 0.17],
    domeHigh: [0.08, 0.1, 0.26],
    domeSun: [1, 0.42, 0.4, 0.45],
    painted: 0,
    low: [1.05, 0.36, 0.16],
    high: [0.05, 0.075, 0.27],
    cloud: [1.0, 0.3, 0.26],
    shade: [0.13, 0.09, 0.22],
    cloudy: 0.75,
    cool: 0.6,
    land: [0.36, 0.32, 0.44],
    air: [0.4, 0.17, 0.14],
    disc: [0.95, 0.72, 0.66],
    glow: [0.3, 0.12, 0.1],
    stars: 0.35,
    lights: 1.6,
  },
  night: {
    from: [-0.5, 0.56, -0.66],
    sun: [1.1, 1.6, 2.8],
    above: [0.2, 0.34, 0.8],
    below: [0.06, 0.08, 0.12],
    sky: 0.9,
    fill: [0.5, 0.62, 1.0, 0.3],
    key: [2.7, 1.8, 1.06],
    rim: [0.4, 0.7, 1.3],
    fog: [0.012, 0.024, 0.055],
    dust: 0.0022,
    look: { exposure: 1.18, sat: 1.1, vig: 0.5 },
    lift: [0, 0.004, 0.02],
    tint: [0.97, 1.0, 1.05],
    domeLow: [0.03, 0.045, 0.09],
    domeHigh: [0.02, 0.035, 0.09],
    domeSun: [0.5, 0.75, 1.2, 0.5],
    painted: 0,
    low: [0.05, 0.095, 0.21],
    high: [0.008, 0.018, 0.065],
    cloud: [0.13, 0.19, 0.33],
    shade: [0.018, 0.028, 0.07],
    cloudy: 0.5,
    cool: 1,
    land: [0.14, 0.22, 0.42],
    air: [0.06, 0.12, 0.26],
    disc: [1.05, 1.15, 1.25],
    glow: [0.07, 0.12, 0.24],
    stars: 1,
    lights: 1.7,
  },
};

/** The day goes by in the order above: 0 is morning, 4 is night. */
const DAY_LONG = Object.values(HOURS);
export const EVENING = 2,
  DUSK = 3;
/** What hour it is when Ded looks for each of them. The sun moves on while the family pulls. */
const QUEST = { babka: 0.5, vnuchka: 1, zhuchka: 1.5, koshka: EVENING, myshka: DUSK, final: 4 };
/** How thick the mist on the meadow is at night. */
const MIST = 0.34;
/** Hours a second, and how far the sky moves before what shines back from wet skin is drawn again. */
const PACE = 0.13,
  STEP = 0.08;

const blend = (a, b, k) =>
  Array.isArray(a)
    ? a.map((x, i) => blend(x, b[i], k))
    : typeof a === "object"
      ? Object.fromEntries(Object.keys(a).map((n) => [n, blend(a[n], b[n], k)]))
      : a + (b - a) * k;
const between = (a, b, x) => Math.max(0, Math.min(1, (x - a) / (b - a)));

export class Daytime {
  constructor(g) {
    this.g = g;
    const { izba, torches } = g.W,
      spot = (colour, angle, decay, from, to) => {
        const l = new THREE.SpotLight(new THREE.Color(...colour), 1, 0, angle, 1, decay);
        l.position.copy(from);
        l.target.position.copy(to);
        for (const o of [l, l.target]) o.updateMatrixWorld();
        return l;
      },
      fire = [1, 0.45, 0.13];
    izba.updateMatrixWorld(true);
    // four lamps are all there are (engine/lamps.js), so one stands for a whole length of fence
    this.lights = [
      [
        30,
        spot(
          [1, 0.5, 0.17],
          0.72,
          1.4,
          izba.localToWorld(v(1.29, 1.5, 1.42)),
          izba.localToWorld(v(1.6, -0.6, 6.5)),
        ),
      ],
      [95, spot(fire, 1.25, 1.25, torches.tops[2], v(-9, 0.6, 1.5))],
      [120, spot(fire, 1.25, 1.25, torches.tops[6], v(-1.5, 0.6, 2))],
      [135, spot(fire, 1.25, 1.25, torches.tops[10], v(5, 0.6, 2))],
    ];
    this.jump(0);
  }

  get goal() {
    return this.pinned ?? QUEST[this.g.flags.quest] ?? 0;
  }

  /** At once, for a visit that is picked up again. */
  jump(to = this.goal) {
    this.hour = to;
    this.apply(to);
  }
  /** One hour for good, whatever the tale says. */
  pin(name) {
    this.pinned = Object.keys(HOURS).indexOf(name);
    this.jump();
  }
  /** Another hour for a set or a show, without torches: the burrow, the planet and the disco were lit for the evening. Without one the tale's is back. */
  stage(hour) {
    this.staged = hour;
    this.apply(hour ?? this.hour);
  }

  apply(hour) {
    const { app, fx, W } = this.g,
      L = app.cinema.look,
      i = Math.min(DAY_LONG.length - 2, Math.floor(hour)),
      h = hour === i ? DAY_LONG[i] : blend(DAY_LONG[i], DAY_LONG[i + 1], hour - i);
    app.sunDir.set(...h.from).normalize();
    DAYLIGHT.splice(0, 3, ...h.sun);
    DAY.key.splice(0, 3, ...h.key);
    DAY.rim.splice(0, 3, ...h.rim);
    app.hemi.color.setRGB(...h.above);
    app.hemi.groundColor.setRGB(...h.below);
    app.hemi.intensity = h.sky;
    app.fill.color.setRGB(...h.fill.slice(0, 3));
    app.fill.intensity = h.fill[3];
    fx.fog.setRGB(...h.fog);
    L.dust = h.dust;
    Object.assign(L, h.look);
    L.mist = MIST * between(DUSK, 4, hour);
    L.lift.setRGB(...h.lift);
    L.tint.setRGB(...h.tint);
    if (hour === this.goal || !(Math.abs(hour - this.shone) < STEP)) {
      app.dome(h.domeLow, h.domeHigh, h.domeSun);
      this.shone = hour;
    }
    for (const n of ["low", "high", "cloud", "shade", "land", "air", "disc", "glow"])
      SKY[n].value.setRGB(...h[n]);
    for (const n of ["painted", "cloudy", "cool", "stars"]) SKY[n].value = h[n];
    W.glow.color.setRGB(5, 2, 0.55).multiplyScalar(h.lights);
    W.torches.lit.value = this.staged === undefined ? between(EVENING + 0.35, DUSK, hour) : 0;
  }

  update(dt, t) {
    const { goal, hour } = this;
    if (this.staged !== undefined) this.g.app.lamps.always([]);
    else {
      if (hour !== goal) {
        const d = goal - hour;
        this.hour += Math.sign(d) * Math.min(Math.abs(d), PACE * dt);
        this.apply(this.hour);
      }
      this.burn(dt, t);
    }
  }

  /** Lamps out of the window and from the fence, sparks and fireflies. */
  burn(dt, t) {
    const { g, hour, lights } = this,
      p = g.particles,
      on = g.W.torches.lit.value,
      often = (n) => Math.random() < n * dt;
    g.app.lamps.always(on > 0 ? lights.map(([, l]) => l) : []);
    if (!on) return;
    lights.forEach(([power, l], i) => {
      const flick = i
        ? 0.88 + 0.07 * Math.sin(t * 9.7 + i * 2) + 0.05 * Math.sin(t * 21 + i * 5)
        : 1;
      l.intensity = power * between(i * 0.2, i * 0.2 + 0.4, on) * flick;
    });
    if (often(5 * on)) p.ember(g.W.torches.tops[Math.floor(rnd(0, g.W.torches.tops.length))], 0.06);
    if (often(26 * between(DUSK + 0.2, 4, hour))) {
      const x = rnd(-17, 17),
        z = rnd(-9, 5);
      p.emit({
        x,
        y: groundH(x, z) + rnd(0.25, 1.7),
        z,
        vx: rnd(-0.25, 0.25),
        vy: rnd(-0.05, 0.12),
        vz: rnd(-0.2, 0.2),
        drag: 0,
        size: rnd(0.02, 0.036),
        life: rnd(2, 5),
        r: 2.6,
        gC: 4.6,
        bC: 0.5,
        al: 1,
        add: 1,
      });
    }
  }
}
