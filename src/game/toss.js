// The ground kicks whoever is on it. Nobody jumps here, so nobody is ready for it: the knees give way first, the body goes
// up crooked while the arms look for something to hold on to, and only the landing is his own work again.
// Heights are in metres of the yard, times in seconds.
import { clamp, ease, OFF, poseLerp } from "../engine/rig.js";
import { rnd } from "../kit/random.js";
import * as H from "./hop.js";
import { flail } from "./leap.js";
import { flat } from "./poses.js";

const PI = Math.PI,
  PULL = 12, // of the earth: a little more than outside, they are heavy
  BUCKLE = 0.07, // the knees give way, by `DIP`, and then the ground has them
  DIP = 0.07,
  KICK = 0.12,
  DEEP = 0.2, // how far the knees go when he is down again, in his own sizes
  SOFT = 0.65, // until he stands as before
  FIRM = 400; // hips and feet are where the clock has them in the same frame

/** Who is on the way at the moment: `up` is how far off the ground he feels, 0 to 1. */
const flying = new WeakMap();
export const airborne = (a) => flying.get(a);

/** Runs `f(dt, t)` until it is over or the ground kicks again; whoever drove `a` before has him back then. */
async function fly(g, a, f) {
  const me = { up: 0, was: flying.get(a)?.was ?? a.script };
  flying.set(a, me);
  a.script = true;
  await g.clock.loop((dt, t) => flying.get(a) !== me || f(dt, t, me));
  if (flying.get(a) !== me) return;
  flying.delete(a);
  a.script = me.was;
}

/** Somebody on his feet, or on his paws. With `load` his hands stay on what he holds over his head. */
function toss(g, a, high, load) {
  const r = a.rig,
    o = a.group,
    from = Float32Array.from(a.pose),
    end = load ? from : g.cast.w[a.name].idle,
    [first, last] = r.quad ? [] : [H.soles(from), H.soles(end)],
    time = Math.sqrt((8 * high) / PULL),
    tall = high / a.scale,
    fast = H.speed(tall, time),
    top = H.tiptoe(r),
    stand = end[OFF.hip + 1],
    low = from[OFF.hip + 1] - DIP,
    off = BUCKLE + KICK,
    side = Math.random() < 0.5 ? 1 : -1,
    lead = Math.floor(rnd(0, 2)),
    lean = (load ? 0.06 : rnd(0.16, 0.28)) * side,
    tip = load ? 0 : rnd(-0.22, 0.1),
    since = rnd(0, 3);
  let down = false;
  return fly(g, a, (dt, t, me) => {
    const q = clamp((t - off) / time),
      after = t - off - time,
      up = (me.up = Math.sin(PI * q)),
      // the arms go up late, and come down when the knees have done their work
      row = load ? 0 : ease((t - BUCKLE) / 0.22) * (1 - ease((after + 0.08) / 0.4)),
      p = poseLerp(poseLerp(from, end, ease(q)), flail(r, t + since), r.quad ? 0 : row),
      hip =
        t < BUCKLE
          ? low + DIP * (1 - ease(t / BUCKLE))
          : t < off
            ? stand + H.push((t - BUCKLE) / KICK, low - stand, top, fast * KICK)
            : after < 0
              ? stand + top
              : stand + H.give(after, top, fast, DEEP),
      sunk = clamp((stand - hip) / DEEP);
    p[OFF.hip] = end[OFF.hip];
    p[OFF.hip + 1] = hip;
    p[OFF.hip + 2] = end[OFF.hip + 2];
    p[OFF.ex] = Math.max(end[OFF.ex], 0.8 * Math.max(up, row * 0.6));
    o.position.y = g.h(o.position.x, o.position.z) + H.flight(q, tall) * a.scale;
    if (r.quad) {
      const { h, f } = H.paws(r);
      p.set([(H.REAR * (1 - q) + H.DIVE * q) * 0.7 * up, 0, lean * up], OFF.hipR);
      p[OFF.head] -= 0.3 * up;
      H.pawed(r, p, "h", h, h, clamp((t - off + 0.05) / (time + 0.05)));
      H.pawed(r, p, "f", f, f, clamp((t - off) / (time + 0.04)));
      // nothing under them, and still they run
      for (const [i, s] of ["hL", "hR", "fL", "fR"].entries())
        p[OFF[s] + 2] += 0.13 * up * Math.sin(t * 17 + i * 2.2);
    } else {
      const bow = load ? 0.12 : 0.42;
      p.set([end[OFF.hipR] + tip * up + bow * sunk, 0.3 * lean * up, lean * up], OFF.hipR);
      p[OFF.head] -= 0.6 * bow * sunk;
      for (const s of ["hL", "hR"]) p[OFF[s] + 1] += hip - stand;
      if (t < off) H.grounded(r, p, first);
      else if (after < 0) {
        const wide = load ? 0.02 : 0.07;
        H.aloft(r, p, q, first, last, { lift: load ? 0.1 : 0.2, back: 0.12, wide, lead });
      } else H.grounded(r, p, last);
    }
    a.to(p, 24, dt, FIRM, FIRM);
    if (after >= 0 && !down) {
      down = true;
      g.particles.dust(o.position, 8, 0.7);
      g.sound.thud(0.25);
    }
    return after >= SOFT;
  });
}

/** Somebody flat on his back: the hips go first, and shoulders, heels and hands come after them, up and down. */
function jolt(g, a, high) {
  const r = a.rig,
    bed = flat(r),
    pull = PULL / a.scale,
    fast = Math.sqrt(2 * PULL * high) / a.scale,
    start = 0.07, // until the hips are as fast as that
    back = start + (fast + Math.sqrt(fast * (fast + pull * start))) / pull,
    hits = pull * (back - start) - fast,
    late = [rnd(0.08, 0.13), rnd(0.08, 0.13)],
    turn = rnd(-0.14, 0.14);
  /** How high something is `t` after the kick has reached it. */
  const height = (t) => {
    if (t <= 0) return 0;
    if (t < start) return (fast * t * t) / (2 * start);
    const u = t - start;
    return t < back
      ? (fast * start) / 2 + fast * u - (pull * u * u) / 2
      : H.give(t - back, 0, hits, 0.045); // as soft as a back and a bed of earth are
  };
  let down = false;
  return fly(g, a, (dt, t, me) => {
    const y = height(t),
      behind = Math.asin(clamp((y - height(t - 0.065)) / 0.5, -0.7, 0.7)),
      p = Float32Array.from(bed);
    me.up = clamp((y * a.scale) / high);
    p[OFF.hip + 1] += y;
    p[OFF.hipR] -= behind;
    p[OFF.hipR + 2] += turn * me.up;
    p[OFF.head] -= behind * 0.8;
    p[OFF.ex] = 0.7 * me.up;
    for (const [i, s] of ["L", "R"].entries()) {
      p[OFF["h" + s] + 1] += Math.max(0, height(t - late[i] - 0.03));
      p[OFF["f" + s] + 1] += Math.max(0, height(t - late[1 - i]));
    }
    a.to(p, 30, dt, FIRM, FIRM);
    if (t >= back && !down) {
      down = true;
      g.particles.dust(a.group.position, 6, 0.6);
    }
    return t >= back + 0.35;
  });
}

/** The ground throws `a` up by about `high`. Resolves when he is as he was. */
export async function kicked(g, a, high, { lying = false, load = false } = {}) {
  await g.wait(rnd(0, 0.08)); // it does not get to all of them at once
  // a beast that was thrown is on its paws again already
  await (lying && !a.rig.quad ? jolt(g, a, high) : toss(g, a, high, load));
}
