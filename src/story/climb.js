// Out of the bed with thirty tons: two heaves on the fists, the first of them slips, then a boot over the edge, the other one
// after it, and up out of a deep squat. Fists and boots stay where they are put, and the body goes where they push it.
// Everything is in the turnip's own sizes, from the ground up; times are in seconds.
import { clamp, ease, OFF, poseLerp } from "../engine/rig.js";
import * as P from "../game/poses.js";
import { rnd, v } from "../kit/random.js";

const PI = Math.PI,
  SIDES = ["L", "R"],
  mix = (a, b, k) => a + (b - a) * k,
  /** Where its boots come down, on both sides of the hole, and how high the hips are when it stands like that. */
  EDGE = [0.42, 0.22],
  TALL = 0.915;

/** A road through `keys`, [time, value] each: it rounds the corners and never goes past a key. */
function road(...keys) {
  const n = keys.length,
    slope = keys.slice(1).map(([t, x], i) => (x - keys[i][1]) / (t - keys[i][0])),
    lean = keys.map((_, i) => {
      const a = slope[i - 1],
        b = slope[i];
      return i && i < n - 1 && a * b > 0 ? (2 * a * b) / (a + b) : 0;
    });
  return (t) => {
    if (t <= keys[0][0]) return keys[0][1];
    if (t >= keys[n - 1][0]) return keys[n - 1][1];
    let i = 0;
    while (t > keys[i + 1][0]) i++;
    const [t0, a] = keys[i],
      [t1, b] = keys[i + 1],
      h = t1 - t0,
      u = (t - t0) / h,
      w = u * u * (3 - 2 * u);
    return a + (b - a) * w + h * u * (1 - u) * (lean[i] * (1 - u) - lean[i + 1] * u);
  };
}

/** When what happens. The left edge gives way at `SLIP`, and the fist finds another place. */
const SLIP = 1.05,
  AGAIN = 1.5,
  FIRST = 2.85, // the left boot is down
  PUSH = 2.88, // the right fist has given its last push
  SECOND = 3.75, // and the right one
  UP = 4.95,
  END = 5.3;

const X = road([0, 0], [1, -0.02], [1.3, 0.05], [2.05, 0], [2.6, -0.02], [3.45, 0.2], [4.1, 0]),
  /** The hips over the ground: `from` is how deep they sit. */
  Y = (from) =>
    road(
      [0, from],
      [0.35, from - 0.06],
      [1.05, from + 0.27],
      [1.32, from + 0.18],
      [1.6, from + 0.19],
      [2.35, 0.02],
      [FIRST, 0.04],
      [3.55, 0.4],
      [SECOND, 0.41],
      [4.1, 0.31],
      [UP, TALL],
    ),
  Z = road([0, 0], [2.2, -0.05], [FIRST, -0.05], [3.45, 0.06], [4.05, -0.06], [UP, 0.028]),
  PITCH = road(
    [0, 0.12],
    [0.35, 0.34],
    [1.05, 0.12],
    [1.35, 0.36],
    [1.6, 0.4],
    [2.3, 0.55],
    [FIRST, 0.66],
    [3.45, 0.5],
    [4.05, 0.62],
    [UP, -0.03],
    [END, 0],
  ),
  ROLL = road([0, 0], [1, 0.04], [1.32, -0.13], [1.7, -0.03], [2.5, 0.02], [3.4, -0.15], [4, 0]),
  YAW = road([0, 0], [2.2, 0], [2.6, -0.1], [3.4, 0.16], [4.05, 0]),
  NOD = road(
    [0, 0],
    [0.35, 0.45],
    [1.05, -0.35],
    [1.35, 0.4],
    [2.3, -0.35],
    [3.2, -0.1],
    [4.05, 0.45],
    [UP, -0.3],
    [END, 0],
  ),
  /** How hard it is. */
  STRAIN = road([0, 0.6], [0.4, 1], [1.05, 1], [1.4, 0.7], [1.7, 1], [4.2, 1], [END, 0.2]);

/** Standing astride the hole, whatever else pose `p` does. */
export const astride = (r, p) => {
  const [x, z] = EDGE;
  return r.over(p, { hip: [0, TALL, 0.028], fB: [x, r.rest.footL.y, z], tB: [0, 0.4, 0] });
};

/** Bends leg `s` of pose `p` the way a leg bends: ahead when the boot is below, up when it is ahead. Returns the knee. */
function bend(r, p, s) {
  const { l1, l2 } = r.limb["leg" + s],
    hip = r.follow(p, ["thigh" + s]),
    way = r.get(p, "f" + s).sub(hip),
    d = Math.min(way.length(), (l1 + l2) * 0.9985),
    ahead = v(s === "L" ? 0.6 : -0.6, 0, 1).normalize();
  way.normalize();
  const out = ahead.clone().multiplyScalar(-way.y);
  out.y = way.dot(ahead);
  p.set(out.toArray(), OFF["k" + s]);
  out.addScaledVector(way, -out.dot(way)).normalize();
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  return hip.addScaledVector(way, a).addScaledVector(out, Math.sqrt(Math.max(0, l1 * l1 - a * a)));
}

/** The leaves come after the head, and past it. */
class Swing {
  constructor() {
    this.at = [0, 0];
    this.v = [0, 0];
  }
  step(dt, to) {
    for (let left = dt; left > 0; left -= 1 / 90) {
      const h = Math.min(left, 1 / 90);
      for (const i of [0, 1]) {
        this.v[i] += ((to[i] - this.at[i]) * 60 - this.v[i] * 5) * h;
        this.at[i] += this.v[i] * h;
      }
    }
    return this.at.map((x, i) => clamp((x - to[i]) * 0.8, -0.5, 0.5));
  }
}

/**
 * From two fists on the edge, `deep` below it, to its full height. `hit(at, k)` is called for every blow the yard gets:
 * where, and how hard.
 */
export async function climbOut(g, rp, deep, hit) {
  const r = rp.rig,
    { rest } = r,
    { particles, sound, cam } = g,
    swing = new Swing(),
    held = P.climb(r, 0),
    stand = astride(r, P.lats(r)),
    y = Y(held[OFF.hip + 1] - deep),
    cues = [],
    at = (x, z) => rp.group.localToWorld(v(x, 0, z)),
    /** A fist or a boot that comes down. */
    blow = (t, x, z, k) => cues.push([t, () => hit(at(x, z), k)]),
    crumble = (n, s = 1) => {
      for (let i = 0; i < n; i++) {
        const a = rnd(0, 6.28),
          p = at(Math.cos(a) * 0.5, Math.sin(a) * 0.5);
        particles.dust({ x: p.x, y: p.y + 0.3, z: p.z }, 3, s);
      }
    },
    fist = r.get(held, "hL");
  cues.push([0.4, () => (sound.creak(), crumble(4))]);
  cues.push([SLIP, () => (sound.crack(0.7), cam.shake(0.3), crumble(8, 1.4))]);
  blow(AGAIN, 0.76, 0.24, 0.35);
  cues.push([1.75, () => (sound.creak(), crumble(5))]);
  blow(FIRST, ...EDGE, 0.6);
  blow(SECOND, -EDGE[0], EDGE[1], 1);
  cues.push([4.15, () => sound.creak()]);

  /** Boot `i` on its way from the wall of the hole over the edge, down at `t1`. */
  const boot = (p, i, t, t1) => {
    const s = SIDES[i],
      side = i ? -1 : 1,
      w = clamp((t - t1 + 0.9) / 0.9),
      k = ease(w),
      from = [0.2, p[OFF.hip + 1] - 0.72, 0.02 + 0.08 * Math.sin(t * 5 + i * PI)],
      over = Math.sin(PI * w ** 1.6);
    p.set(
      [
        side * (mix(from[0], EDGE[0], ease(w * 1.7)) + 0.05 * over), // out first, or it would run into the hip
        mix(from[1], rest.footL.y, ease(w * 1.45)) + 0.2 * over,
        mix(from[2], EDGE[1], k) + 0.04 * over,
      ],
      OFF["f" + s],
    );
    p.set([0.75 * (1 - ease(w * 1.1)) - 0.2 * over * k, side * 0.4 * k, 0], OFF["t" + s]);
  };

  /** Hand `i`: on the edge until `t0`, for `s1` seconds on its way to the `knee`, and off it when the legs do the rest. */
  const hand = (p, i, t, t0, s1, knee) => {
    const s = SIDES[i],
      side = i ? -1 : 1,
      go = ease((t - t0) / s1),
      let_ = ease((t - 4.25) / 0.6),
      slots = ["h", "e", "g", "d"].map((f) => OFF[f + s]);
    if (!i) {
      // the earth goes from under the left one, and it is thrown out a little further
      const lost = ease((t - SLIP) / 0.14) * (1 - ease((t - SLIP - 0.2) / 0.12)),
        w = clamp((t - SLIP - 0.18) / (AGAIN - SLIP - 0.18));
      p[slots[0]] = fist.x - 0.05 * lost + 0.04 * ease(w);
      p[slots[0] + 1] = fist.y - 0.13 * lost + 0.24 * Math.sin(PI * w ** 1.6);
    }
    if (!go) return;
    const on = [knee.x + side * 0.03, knee.y + 0.09, knee.z + 0.01],
      bow = Math.sin(PI * go) * 0.12,
      free = [on, [side, 0, -0.5], [0, 0, 0], [0, 0, 0]];
    for (const [j, o] of slots.entries())
      for (let c = 0; c < 3; c++)
        p[o + c] =
          mix(mix(p[o + c], free[j][c], go), stand[o + c], let_) + (j || c !== 1 ? 0 : bow);
  };

  await g.clock.loop((dt, t) => {
    while (t >= cues[0]?.[0]) cues.shift()[1]();
    const done = ease((t - 4.2) / 0.75),
      p = poseLerp(held, stand, done),
      hard = STRAIN(t);
    p.set([X(t), y(t), Z(t)], OFF.hip);
    p.set([PITCH(t), YAW(t), ROLL(t)], OFF.hipR);
    p[OFF.spine] += 0.35 * PITCH(t);
    p[OFF.spine + 2] -= 0.5 * ROLL(t);
    p[OFF.head] += NOD(t);
    boot(p, 0, t, FIRST);
    boot(p, 1, t, SECOND);
    const knees = SIDES.map((s) => bend(r, p, s));
    for (const f of ["kL", "kR"])
      for (let c = 0; c < 3; c++) p[OFF[f] + c] = mix(p[OFF[f] + c], stand[OFF[f] + c], done);
    hand(p, 0, t, FIRST + 0.05, 0.42, knees[0]);
    hand(p, 1, t, PUSH, 0.85, knees[1]); // the arm is straight, so that was all it could do
    rp.snap(p);
    rp.strain = hard;
    rp.jaw = 0.55 * clamp(hard * 2 - 1) * (1 - done);
    const [fore, side] = swing.step(dt, [PITCH(t) + 0.4 * NOD(t), ROLL(t)]);
    rp.tuft.rotation.set(fore, 0, side);
    return t >= END;
  });
  // what is left of the swing goes on by itself
  void g.tween(1.2, (_, u) => {
    rp.tuft.rotation.x *= 1 - u;
    rp.tuft.rotation.z *= 1 - u;
  });
}
