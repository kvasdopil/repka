// The village disco itself: a ring dance round a kettlebell on the stump, there and back again, then everybody poses.
import * as THREE from "three";
import { angle } from "../game/walker.js";
import * as P from "../game/poses.js";
import { calm } from "../engine/calm.js";
import { SHAPE } from "../game/travel.js";
import { kettlebell } from "../world/iron.js";
import { SPOT } from "../world/terrain.js";
import { Spotlights } from "./spotlights.js";

const BEAT = 60 / 128, // of the track
  HOPS = 5, // one way; a hop takes two beats
  STEP = (Math.PI * 2) / 15,
  BACK = HOPS * 2,
  POSE = HOPS * 4,
  END = POSE + 12,
  /** From the front to the right and round: the small ones in front, the mountains behind. */
  RING = ["gus", "vnuchka", "ded", "koshka", "babka", "zhuchka", "myshka"],
  ARMS = 1.5, // how much of the ring one holds, in his own sizes
  LONG = 2.3, // and a dog, in metres
  /** For the last picture everybody has a place where nobody hides him, counted from the stump. */
  ROW = {
    gus: [1.0, 2.5],
    vnuchka: [3.5, 0.9],
    ded: [1.8, -1.3],
    koshka: [-1.6, -1.6],
    babka: [-3.9, 0.1],
    zhuchka: [-2.4, 2.0],
    myshka: [-0.7, 2.6],
  },
  /** Held upright, a phone has no room at the sides. */
  TALL = {
    gus: [1.3, 2.8],
    vnuchka: [2.7, 0.9],
    ded: [1.2, -1.4],
    koshka: [-1.1, -2.0],
    babka: [-2.9, -0.2],
    zhuchka: [-1.5, 2.5],
    myshka: [0.1, 3.0],
  };

/** Everybody's place on the ring and its radius: whoever is large gets more of it. */
function ring(people) {
  const w = people.map((a) => (a.rig.quad ? LONG : ARMS * a.scale)),
    all = w.reduce((s, x) => s + x, 0);
  let at = 0;
  return {
    R: all / (Math.PI * 2),
    angles: w.map((x) => ((at += x) - x / 2) * ((Math.PI * 2) / all)),
  };
}

export async function dance(g) {
  g.egg("disco", "сельская дискотека");
  const { app, cam, cast, fx, sound } = g,
    C = app.cinema,
    L = C.look,
    stump = g.W.props.stump,
    mid = new THREE.Vector3(SPOT.stump.x, g.h(SPOT.stump.x, SPOT.stump.z), SPOT.stump.z),
    top = stump.position.y + 0.63 * stump.scale.y,
    bell = kettlebell(0.52),
    people = RING.map((n) => cast[n]).filter((a) => cast.list.includes(a)),
    home = people.map((a) => [a.group.position.x, a.group.position.z, a.heading]),
    { R, angles } = ring(people),
    was = { sun: fx.sun, exposure: L.exposure, dust: L.dust },
    rig = (g.lamps ??= new Spotlights(mid, SPOT.tape.z - 0.95, 3.5));
  bell.position.set(mid.x, top, mid.z);
  // the lights go out: new lamps need new shaders, and the dark hides how long they take
  C.fade = 0;
  sound.clank(0.7, 0.5);
  app.scene.add(rig.group, bell);
  for (const a of people) {
    a.script = true;
    a.look3 = null;
    a.fire = 0.8;
  }
  const upright = cam.portrait(),
    places = upright ? TALL : ROW,
    spot = new THREE.Vector3(),
    hands = new THREE.Vector3(),
    spin = { at: 0, dir: 1 };
  /** Where one stands when the ring has turned by `spin.at`. */
  const stand = (i, out) => {
    const a = angles[i] + spin.at,
      x = mid.x + Math.sin(a) * R,
      z = mid.z + Math.cos(a) * R;
    return out.set(x, g.h(x, z), z);
  };
  /** One frame of the dance for all of them; `dt` 0 puts them there at once. */
  const step = (dt, beat) => {
    const posing = beat >= POSE,
      hop = Math.floor(beat / 2),
      u = beat / 2 - hop;
    spin.dir = beat < BACK ? 1 : -1;
    const done = (h) => (h <= HOPS ? h : 2 * HOPS - h);
    people.forEach((a, i) => {
      const r = a.rig,
        w = cast.w[a.name],
        // a family is not a guard of honour: each of them is a little late in a way of their own
        late = Math.min(1, Math.max(0, (u - i * 0.012) / 0.52)),
        air = posing ? 0 : 4 * late * (1 - late),
        dip = Math.abs(Math.sin(beat * Math.PI)) * 0.06,
        land = late >= 1 ? Math.exp(-(u - 0.52) * 9) : 0,
        side = Math.sin(beat * Math.PI);
      spin.at = STEP * (done(hop) + (done(hop + 1) - done(hop)) * SHAPE.glide(late));
      if (posing) {
        const [x, z] = places[a.name];
        spot.set(mid.x + x, g.h(mid.x + x, mid.z + z), mid.z + z);
      } else stand(i, spot);
      const round = angles[i] + spin.at,
        to = posing
          ? 0
          : a.rig.quad
            ? round + (spin.dir * Math.PI) / 2 // a dog cannot hold hands, so she runs along
            : round + Math.PI;
      a.heading = dt && !posing ? a.heading + angle(to - a.heading) * (1 - Math.exp(-9 * dt)) : to;
      a.group.position.copy(spot);
      a.group.position.y += air * (0.16 + 0.12 / a.scale);
      a.group.rotation.set(0, a.heading, 0);
      a.group.updateMatrixWorld(true);
      if (!posing && dt && late >= 1 && w.landed !== hop) {
        w.landed = hop;
        g.particles.dust(spot, 3 + Math.round(a.scale * 3), 0.4 * a.scale);
        if (a === g.ded) {
          sound.thud(0.7);
          cam.shake(0.32);
          fx.hop(mid, 1.4);
        }
      }
      let p;
      if (r.quad)
        p = r.over(r.base(), {
          head: [side * 0.3 - 0.1, 0, side * 0.15],
          jaw: side > 0 ? 0.9 : 0.1,
        });
      else if (posing) {
        const bar = (Math.floor(beat / 2) + i) % 2;
        p = r.over(beat > END - 4 || bar ? P.doubleBiceps(r) : P.mostMuscular(r), {
          hip: [side * 0.07, r.rest.hips.y - 0.06 - dip, 0],
        });
        a.pecT = 0.2;
      } else {
        const o = {
          hip: [side * 0.05, r.rest.hips.y - 0.04 - land * 0.13, 0],
          chest: [land * 0.12 - air * 0.1, 0, side * 0.06],
          head: [land * 0.15 - air * 0.15, 0, side * 0.1],
          shrug: 0.2,
          fist: 0.85,
        };
        // left hand to the one before, right hand to the one after; next to the dog the arm goes up instead
        for (const [s, n, x] of [
          ["L", (i + people.length - 1) % people.length, 1],
          ["R", (i + 1) % people.length, -1],
        ]) {
          const b = people[n],
            { armL } = r.rest;
          if (b.rig.quad) {
            o["h" + s] = [x * (armL.x + 0.22), armL.y + 0.44 + land * 0.1, 0.05];
            o["e" + s] = [x, -0.2, -0.3];
            continue;
          }
          stand(n, hands).add(spot).multiplyScalar(0.5);
          hands.y += 0.58 * (a.scale + b.scale) + air * 0.2;
          const h = a.group.worldToLocal(hands);
          o["h" + s] = [h.x - x * 0.04, h.y, h.z];
          o["e" + s] = [x * 0.5, -1, -0.4];
        }
        // the knees come up in turn
        const k = hop % 2 ? "L" : "R",
          f = r.rest["foot" + k];
        o["f" + k] = [f.x, f.y + air * 0.2, f.z + air * 0.16];
        p = r.over(P.stand(r), o);
      }
      a.to(p, dt ? 16 : 0, dt);
    });
    const kick = Math.max(0, 1 - (beat % 1) * 1.6) ** 2;
    g.W.props.boombox.scale.setScalar(1 + 0.07 * kick);
    bell.position.y = top + (posing ? 0 : 0.16 * Math.max(0, Math.sin((u - 0.52) * 6.5)));
    bell.rotation.y = beat * 0.12;
    rig.update(beat, calm.matches ? 0.8 : 0.62 + 0.38 * kick);
  };
  const x = mid.x,
    z = mid.z,
    shot = (pos, at, fov, from, beats, key = 1.6) => {
      cam.frame(pos, at, fov, {
        cut: true,
        aperture: 0.12,
        from,
        over: beats * BEAT,
        shape: SHAPE.even,
      });
      Object.assign(cam.shot, { shadow: 8, focus: mid, key });
    },
    up = (y) => mid.y + y,
    SHOTS = [
      // from above, where a ring is a ring
      [
        0,
        () =>
          shot(
            [x + 1.5, up(upright ? 7 : 5.2), z + (upright ? 15 : 10.5)],
            [x, up(1.5), z - 0.4],
            upright ? 48 : 38,
            { turn: -0.35, back: 1.12 },
            BACK,
          ),
      ],
      // from the grass, the other way round, against the lamps
      [
        BACK,
        () =>
          shot(
            [x - 2, up(1.3), z + (upright ? 12 : 8.2)],
            [x, up(2), z],
            upright ? 56 : 46,
            { turn: 0.5 },
            POSE - BACK,
          ),
      ],
      [
        POSE,
        () =>
          shot(
            [x, up(1.7), z + (upright ? 16.5 : 9.6)],
            [x, up(2.1), z],
            upright ? 50 : 40,
            { back: 1.2 },
            END - POSE,
            3.4,
          ),
      ],
    ];
  try {
    fx.sun = 0.22;
    L.dust = 0.002;
    fx.clear(mid, R + 2.2);
    SHOTS[0][1]();
    step(0, 0);
    // The title's progress bar is gone, but the first beat still has to wait for the lamps.
    const jobs = [];
    await C.prepare(jobs, () => {});
    await Promise.all(jobs);
    sound.set("disco"); // from its first beat, which is the one they hop to
    C.flash = 0.35;
    C.fade = 1;
    let next = 1;
    await g.clock.loop((dt, t) => {
      const beat = t / BEAT;
      if (beat >= SHOTS[next]?.[0]) SHOTS[next++][1]();
      step(dt, beat);
      return beat >= END;
    });
  } finally {
    C.fade = 1;
    app.scene.remove(rig.group, bell);
    Object.assign(L, { exposure: was.exposure, dust: was.dust });
    fx.sun = was.sun;
    fx.clear(null);
    g.W.props.boombox.scale.setScalar(1);
    people.forEach((a, i) => {
      a.script = false;
      a.fire = 0;
      delete cast.w[a.name].landed;
      cast.w[a.name].place(...home[i]);
    });
    sound.set("calm");
  }
}
