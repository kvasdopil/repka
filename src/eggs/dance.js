// The village disco itself: everybody's own dance, all at once and then one by one, a ring round a kettlebell on the stump,
// there and back again, and then all of them pose.
import * as THREE from "three";
import { angle } from "../game/walker.js";
import { prepare } from "../game/warm.js";
import * as P from "../game/poses.js";
import { calm } from "../engine/calm.js";
import { SHAPE } from "../game/travel.js";
import { kettlebell } from "../world/iron.js";
import { SPOT } from "../world/terrain.js";
import { passes, title } from "./clip.js";
import { DROP, Opening } from "./opening.js";
import { hit, Solos } from "./solo.js";
import { Spotlights } from "./spotlights.js";
import { EVENING } from "../world/daytime.js";

// The song is played as it is, so the show is cut to it: twelve bars without a bass, a chorus, the goose calls everybody by
// name, a stretch without a voice for the dances, «Тянем-потянем» for the ring, and the name of the show, shouted, over the
// last picture.
const BEAT = 60 / 145.25, // of the track
  CALLS = 80, // the beat of the first name
  CROWD = 104, // beats, before the first of them dances alone
  HOPS = 4, // one way; a hop takes two beats
  STEP = (Math.PI * 2) / 15,
  SUN = 0.22, // what is left of it, or nobody would see the lamps
  BACK = HOPS * 2,
  RINGS = HOPS * 4, // beats, there and back
  /** From the front to the right and round: the small ones in front, the mountains behind. */
  RING = ["gus", "vnuchka", "ded", "koshka", "babka", "zhuchka", "myshka"],
  ARMS = 1.5, // how much of the ring one holds, in his own sizes
  LONG = 2.3, // and a dog, in metres
  /** In the crowd and in the last picture everybody has a place where nobody hides him, counted from the stump. */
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

/** Resolves to false when somebody has had enough of it. */
export async function dance(g) {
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
    solos = new Solos(g, mid, CROWD),
    calls = solos.calls(CALLS),
    POSE = solos.end + RINGS,
    END = POSE + 16,
    was = { sun: fx.sun, exposure: L.exposure, dust: L.dust },
    rig = (g.lamps ??= new Spotlights(mid, mid.z - 5.45, 3.5));
  bell.position.set(mid.x, top, mid.z);
  for (const a of people) {
    a.script = true;
    a.look3 = null;
    a.fire = 0.8;
  }
  const places = cam.portrait() ? TALL : ROW,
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
  /** His place when all of them face the player. */
  const row = (a, out) => {
    const [x, z] = places[a.name];
    return out.set(mid.x + x, g.h(mid.x + x, mid.z + z), mid.z + z);
  };
  const opening = new Opening(g, mid, solos, (a) => row(a, new THREE.Vector3()));
  /** What they do: the same thing until the next cut. */
  const part = (beat) =>
    beat < CROWD ? "crowd" : beat < solos.end ? solos.now(beat) : beat < POSE ? "ring" : "pose";
  let act,
    landed = false;
  /** One frame of the dance for all of them. */
  const step = (dt, beat) => {
    const last = act;
    act = part(beat);
    const cut = act !== last, // the lens is somewhere else already, and nobody sees them jump into place
      posing = act === "pose",
      own =
        act !== "crowd"
          ? (a) => solos.place(a, beat)
          : beat < opening.end
            ? (a) => opening.place(a, row(a, spot), beat)
            : (a) => solos.crowd(a, row(a, spot), beat),
      b = beat - solos.end, // of the ring
      hop = Math.floor(b / 2),
      u = b / 2 - hop;
    spin.dir = b < BACK ? 1 : -1;
    const done = (h) => (h <= HOPS ? h : 2 * HOPS - h);
    people.forEach((a, i) => {
      const r = a.rig,
        w = cast.w[a.name];
      if (beat < solos.end) {
        const p = own(a);
        a.group.updateMatrixWorld(true);
        a.to(p, cut ? 0 : 24, dt);
        return;
      }
      // a family is not a guard of honour: each of them is a little late in a way of their own
      const late = Math.min(1, Math.max(0, (u - i * 0.012) / 0.52)),
        air = posing ? 0 : 4 * late * (1 - late),
        dip = Math.abs(Math.sin(beat * Math.PI)) * 0.06,
        land = late >= 1 ? Math.exp(-(u - 0.52) * 9) : 0,
        side = Math.sin(beat * Math.PI);
      spin.at = STEP * (done(hop) + (done(hop + 1) - done(hop)) * SHAPE.glide(late));
      if (posing) row(a, spot);
      else stand(i, spot);
      const round = angles[i] + spin.at,
        to = posing
          ? 0
          : a.rig.quad
            ? round + (spin.dir * Math.PI) / 2 // a dog cannot hold hands, so she runs along
            : round + Math.PI;
      a.heading = cut || posing ? to : a.heading + angle(to - a.heading) * (1 - Math.exp(-9 * dt));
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
      if (a === cast.gus) p = r.over(p, { jaw: 0.7 * hit(beat) }); // the voice of the song is his
      a.to(p, cut ? 0 : 16, dt);
    });
    const kick = Math.max(0, 1 - (beat % 1) * 1.6) ** 2;
    g.W.props.boombox.scale.setScalar(1 + 0.07 * kick);
    bell.position.y = top + (posing ? 0 : 0.16 * Math.max(0, Math.sin((u - 0.52) * 6.5)));
    bell.rotation.y = beat * 0.12;
    const alone = beat >= CROWD && beat < solos.end,
      called = calls.find((s) => beat >= s.from && beat < s.to);
    const dawn = opening.dawn(beat);
    fx.sun = SUN * dawn;
    L.exposure = was.lit * dawn;
    const burn = (calm.matches ? 0.8 : 0.62 + 0.38 * kick) * cam.shot.lamps;
    if (beat < DROP) {
      const { power, on, wide } = opening.light(beat);
      rig.update(
        beat,
        power.map((x) => (x * burn) / dawn), // the picture is dark, the lamps are not
        on,
        wide,
      );
    } else
      rig.update(
        beat,
        burn,
        alone ? solos.at : called ? row(called.a, spot) : mid,
        alone || called ? 0.6 : 1,
      );
    if (dt && beat >= opening.end && !landed) {
      landed = true;
      for (const a of people)
        g.particles.dust(row(a, spot), 4 + Math.round(a.scale * 4), 0.5 * a.scale);
      cam.shake(0.5);
      fx.hop(mid, 1.8);
    }
    if (dt) name.update(beat, kick);
    fx.clear(alone ? solos.lawn : mid, alone ? 6.5 : R + 2.2);
  };
  const cut = passes(g, mid, BEAT, solos, calls, (a) => row(a, new THREE.Vector3()), POSE),
    name = title(g, DROP, END);
  let enough = false;
  const settle = g.ui.skip(() => (enough = true));
  try {
    // the lights go out, and the sign flickers until the beams have their shaders
    C.fade = 0;
    sound.clank(0.7, 0.5);
    await g.wait(0.12); // until the dark is on the screen
    app.scene.add(rig.group, bell);
    app.lamps.shine(rig.lights);
    if (g.day.hour < EVENING) g.day.stage(EVENING); // by daylight nobody would see the beams
    was.lit = L.exposure;
    L.dust = 0.002;
    cut(0);
    step(0, 0);
    const jobs = [];
    await prepare(app, [rig.group, bell], L.aperture, jobs, () => {});
    await Promise.all([...jobs, g.wait(0.5)]);
    cam.age = 0; // the first pass waited for the lamps as well
    sound.set("disco"); // from its first beat, which is the one they hop to
    let dark = true;
    await g.clock.loop((dt, t) => {
      // a slow phone stretches the time of the game, never the song, and the song calls people by name
      const beat = Math.max(t, sound.time) / BEAT;
      C.fade = Math.min(1, beat / 3); // first one hears him, and then one sees him
      if (dark && beat >= DROP) {
        dark = false;
        C.flash = 0.35;
      }
      cut(beat);
      step(dt, beat);
      return enough || beat >= END;
    });
    g.egg("disco", "сельская дискотека"); // only now: until here the letters say the same
    return !enough;
  } finally {
    C.fade = 1;
    app.lamps.shine([]);
    name.remove();
    settle();
    app.scene.remove(rig.group, bell);
    Object.assign(L, { exposure: was.exposure, dust: was.dust });
    g.day.stage();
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
