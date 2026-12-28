// Idle life: every so often somebody has to flex.
import { clamp, ease, poseLerp } from "../engine/rig.js";
import * as P from "./poses.js";
import { BENDS, TWISTS, YAWN } from "./stretch.js";

/** Everybody else snaps into a pose, holds it and lets go. */
const PLAIN = [P.doubleBiceps, P.mostMuscular],
  BEAST = [
    (r) => r.over(r.base(), { head: [0.1, 0.5, 0.3] }),
    (r) => r.over(r.base(), { head: [-0.3, 0, 0], jaw: 0.8 }),
  ];

// Ded does it properly: turns to the audience, gathers himself, hits it, squeezes twice, lets it go.
// A step is [seconds, speed, pose]; an act with `front` is worth nothing from behind.
const gather = (r) => {
    const a = r.rest.armL;
    return r.over(P.lats(r), {
      hip: [0, r.rest.hips.y - 0.13, -0.05],
      hipR: [0.2, 0, 0],
      spine: [0.18, 0, 0],
      chest: [0.14, 0, 0],
      head: [0.16, 0, 0],
      hB: [0.2, a.y - 0.66, 0.42],
      eB: [1, -0.2, -0.1],
      shrug: 0.7,
      fist: 1,
    });
  },
  tilt = (r, x) =>
    r.over(P.lats(r), {
      neck: [0.04, 0, x * 0.14],
      head: [0.05, x * -0.22, x * 0.22],
      chest: [-0.06, 0, x * -0.05],
      shrug: 0.05,
    }),
  shoulders = (r, u) =>
    r.over(P.lats(r), {
      chest: [-0.04 - 0.1 * Math.sin(u), 0, 0],
      head: [0.1 * Math.cos(u), 0, 0],
      shrug: 0.4 + 0.75 * Math.sin(u + 1.2),
    }),
  beard = (r, u) => {
    const h = r.rest.head;
    return r.over(P.lats(r), {
      hR: [-0.17, h.y - 0.3 - 0.26 * u, 0.44 - 0.04 * u],
      eR: [-0.75, -0.8, 0.1],
      chest: [-0.03, 0.12, 0],
      head: [-0.1 + 0.14 * u, 0.08, 0.05],
    });
  };
// A posing routine from a recording, whole and in parts: [from, to].
const ROUTINE = [
    [0, 1],
    [0.08, 0.62],
    [0.6, 1],
  ],
  WEIGHT = 1.7; // he weighs three times as much as the man in the suit
const front = (act) => Object.assign(act, { front: true });
const recorded = (move, from, to) =>
  front([
    [0.6, 4.5, () => move.at(from)],
    [move.sec * (to - from) * WEIGHT, 15, (r, u) => move.at(from + (to - from) * u)],
    [0.9, 3.2, P.lats],
  ]);
const squeeze = (pose) => (r, u) =>
  poseLerp(P.lats(r), pose(r), 1 + 0.07 * Math.max(0, Math.sin(u * Math.PI * 4)));
const show = (pose) =>
    front([
      [0.7, 4.5, gather],
      [2.6, 6.5, squeeze(pose)],
      [0.9, 3.2, P.lats],
    ]),
  ACTS = (moves) => [
    ...ROUTINE.map((part) => recorded(moves.flex, ...part)),
    show(P.doubleBiceps),
    show(P.mostMuscular),
    [
      [0.8, 5, (r) => tilt(r, 1)],
      [0.5, 3.5, P.lats],
      [0.8, 5, (r) => tilt(r, -1)],
      [0.7, 3.5, P.lats],
    ],
    [
      [3.2, 7, (r, u) => shoulders(r, u * Math.PI * 4)],
      [0.4, 5, P.lats],
    ],
    [
      [0.6, 6, (r) => beard(r, 0)],
      [0.8, 9, (r, u) => beard(r, ease(u))],
      [0.4, 6, (r) => beard(r, 0)],
      [0.8, 9, (r, u) => beard(r, ease(u))],
      [0.5, 5, P.lats],
    ],
  ];
const any = (list) => list[Math.floor(Math.random() * list.length)];
const held = (f) => [[2.2, undefined, f]];
/** Whoever warms up does it in this order, over and over; everybody else does what comes to mind. */
const WARM_UP = {
  myshka: [BENDS, held(P.doubleBiceps), YAWN, TWISTS, held(P.mostMuscular)],
};

/** Returns what the walker asks every idle frame: which pose, and in `w.pace` how fast to get there. */
export function flex(a, w) {
  const acts = a.moves ? ACTS(a.moves) : (a.rig.quad ? BEAST : PLAIN).map(held),
    plan = WARM_UP[a.name];
  let rest = 4 + Math.random() * 6,
    done = 0,
    act = null,
    step = 0,
    t = 0;
  const p = a.group.position,
    spot = p.clone(); // where he began the act
  return (dt) => {
    if (a.busy || a.still || ((a.heft || act?.calm) && a.talking)) act = null; // the hands are needed elsewhere, or the mouth, or it is not his turn
    if (act && p.distanceTo(spot) > 0.1) act = null; // he was sent somewhere, and it is over
    if (!act) {
      w.pace = undefined;
      rest -= dt;
      if (rest > 0 || a.busy || a.still || a.talking) return w.idle;
      act = plan ? plan[done++ % plan.length] : any(acts);
      step = t = 0;
      spot.copy(p);
      rest = 6 + Math.random() * 8;
      if (!a.heft && !act.calm) a.pecT = 1.2;
      if (act.front) {
        w.faceLens(); // while he turns nobody asks for a pose, so the act waits
        return w.idle;
      }
    }
    t += dt;
    if (t > act[step][0]) {
      t = 0;
      if (++step >= act.length) {
        act = null;
        return w.idle;
      }
    }
    const [long, pace, pose] = act[step];
    w.pace = pace;
    return pose(a.rig, clamp(t / long));
  };
}
