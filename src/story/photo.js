// The last picture: the family in front, the champion behind, the neighbour on the side.
import * as P from "../game/poses.js";
import { SHAPE } from "../game/travel.js";
import { v } from "../kit/random.js";

const ROW = [
    ["myshka", -0.6, 4.9],
    ["vnuchka", -4.0, 1.9],
    ["babka", -1.6, 2.6],
    ["ded", 0.9, 2.2],
    ["zhuchka", 2.9, 4.0],
    ["koshka", 4.4, 1.6],
    ["krot", 8.0, 0.2],
    ["repka", 0.9, -3.4],
  ],
  /** Held upright, a phone shows two rows. */
  TALL = [
    ["myshka", -2.5, 5.0],
    ["zhuchka", 3.2, 4.9],
    ["ded", 0.1, 3.2],
    ["babka", -1.9, 2.4],
    ["vnuchka", 1.8, 2.6],
    ["koshka", 3.9, 0.2],
    ["krot", -3.7, -1.0],
    ["repka", 0.1, -3.6],
  ];

/** Seconds from one beat of the music to the next, and the beat of the first common bow. */
const BEAT = 60 / 71.09,
  BOW = 4;

const other = (f) => (r) => P.mirrored(f(r)),
  /** What each of them shows before all of them bow together. The mouse always aims the other way than the turnip. */
  SHOW = {
    repka: [P.archer, other(P.archer)],
    myshka: [other(P.archer), P.archer],
    vnuchka: [P.victory, other(P.victory)],
    ded: [P.doubleBiceps, P.armsFolded],
    babka: [P.handsOnHips, P.doubleBiceps],
    koshka: [P.lats, P.doubleBiceps],
  };

/** Everybody takes a place. `giant` is what the exit of the turnip returned. */
export function lineUp(g, giant) {
  const { cast, cam } = g,
    upright = cam.portrait();
  giant.bed.tidy();
  for (const [n, x, z] of upright ? TALL : ROW) {
    const a = cast[n];
    a.script = true;
    a.look3 = null;
    a.strain = 0.25;
    a.jaw = 0;
    a.fire = 1.1;
    if (n === "krot") a.fire = 0.4;
    if (n === "krot" || n === "repka") a.group.position.set(x, g.h(x, z), z);
    else cast.w[n].place(x, z, a.rig.quad ? -0.35 : 0);
    if (n === "repka") a.heading = 0;
    a.group.rotation.set(0, n === "krot" ? (upright ? 0.3 : -0.3) : a.heading, 0);
  }
  const x = upright ? 0.1 : 1.1,
    /** All of them, for the moment when they bow together. */
    wide = () => {
      cam.frame([x, 1.0, upright ? 33 : 20], [x, upright ? 4.6 : 4.9, 0], upright ? 44 : 38, {
        cut: true,
        aperture: 0.12,
        from: { back: 0.82 },
        over: 1.4,
      });
      Object.assign(cam.shot, { shadow: 15, focus: v(x, 0, 0), key: 0.9 });
      g.app.cinema.flash = 0.5;
    };
  // first along the row, from the knees
  cam.frame([4.6, 0.8, upright ? 13 : 11], [4.0, 2.1, 2.4], upright ? 50 : 34, {
    cut: true,
    aperture: 0.4,
    from: { look: [-7.4, 0.2, 0], roll: 0.05 },
    over: BOW * BEAT + 0.4,
    shape: SHAPE.even,
    roll: -0.04,
  });
  Object.assign(cam.shot, { shadow: 12, focus: v(x, 0, 2), key: 1.2 });
  // the ground answers every beat
  const start = g.t;
  let beat = 0;
  const turn = () => Math.floor(beat / 2) % 3, // two beats for each pose
    shown = Object.fromEntries(Object.keys(SHOW).map((n) => [n, 0])),
    due = {}, // a family is not a guard of honour: each of them changes a little after the beat, every time by another while
    pose = (n, r) => (SHOW[n][shown[n]] ?? P.crab)(r);
  giant.act(() => pose("repka", giant.rp.rig), 8);
  g.tick.add((dt, t) => {
    const b = Math.floor((t - start) / BEAT);
    if (b !== beat) {
      beat = b;
      if (b === BOW) wide();
      const together = turn() === 2;
      cam.shake(together && b % 2 === 0 ? 0.6 : 0.22);
      if (b % 2 === 0) for (const n in SHOW) due[n] = t + Math.random() * (together ? 0.4 : 0.9);
      if (b % 6 === 1) for (const n of ["ded", "repka", "koshka"]) cast[n].pecT = 0.3;
    }
    for (const n in SHOW) {
      if (!(t >= due[n])) continue;
      due[n] = Infinity;
      shown[n] = turn();
      cast[n].strain = shown[n] === 2 ? 0.8 : 0.25;
    }
    for (const [n] of ROW) {
      if (n === "krot" || n === "repka") continue;
      const a = cast[n],
        r = a.rig;
      if (r.quad) a.to(r.over(r.base(), { head: [b % 2 ? -0.35 : 0.1, 0, 0], jaw: b % 2 }), 9, dt);
      else a.to(pose(n, r), 8, dt);
    }
  });
}

/** Away from them, slowly, until the end card has room under their boots, or beside them where a screen is this low. */
export function farewell(g) {
  const { cam } = g,
    { pos, at } = cam.shot;
  cam.speed = 0.45;
  if (matchMedia("(max-height: 480px)").matches) {
    pos.x -= 17;
    at.x -= 17;
    pos.z += 18;
    at.y = 3;
    return;
  }
  pos.z += cam.portrait() ? 8 : 11;
  pos.y = 1.8;
  at.y = cam.portrait() ? 1 : -0.5;
}
