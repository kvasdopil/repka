// The ring round the kettlebell: hand in hand, hop by hop to one side and back again. Whoever hops sideways is under way
// before his feet leave the ground, does not change his speed in the air, and sways past his feet when they are down again.
import * as THREE from "three";
import * as H from "../game/hop.js";
import * as P from "../game/poses.js";
import { clamp, ease } from "../engine/rig.js";

const PI = Math.PI,
  HOPS = 4, // one way
  LONG = 2, // beats in a hop
  STEP = (PI * 2) / 15,
  /** The share of a hop in the air: they are down on the next beat. */
  AIR = 0.52,
  GROUND = 1 - AIR,
  /** How far before his feet he lands, and how far past them he is when he goes again, by the length of a hop. */
  SWAY = 0.12,
  /** A family is not a guard of honour: each of them is a little late in a way of their own. In hops. */
  LATE = 0.012,
  ARMS = 1.5, // how much of the ring one holds, in his own sizes
  DOG = 2.3; // and a dog, in metres

/** From the front to the right and round: the small ones in front, the mountains behind. */
export const RING = ["gus", "vnuchka", "ded", "koshka", "babka", "zhuchka", "myshka"];
/** Beats, there and back. */
export const RINGS = HOPS * 2 * LONG;
/** The share of a hop at which the feet come down. */
export const DOWN = AIR;

const mix = (a, b, k) => a + (b - a) * k,
  /** Where the feet are after `n` hops. */
  spot = (n) => (n <= HOPS ? n : 2 * HOPS - n),
  /** Which way hop `n` goes. */
  way = (n) => spot(n + 1) - spot(n);

/** How far all of them have got at time `at`, both in hops. */
function along(at) {
  const n = Math.floor(at),
    x = at - n,
    far = 1 - 2 * SWAY;
  if (x < AIR) return spot(n) + way(n) * (SWAY + (far * x) / AIR);
  const t = (x - AIR) / GROUND,
    fast = (far / AIR) * GROUND,
    a = -SWAY * way(n),
    b = SWAY * way(n + 1),
    t2 = t * t,
    t3 = t2 * t;
  return (
    spot(n + 1) +
    a * (2 * t3 - 3 * t2 + 1) +
    b * (3 * t2 - 2 * t3) +
    fast * (way(n) * (t3 - 2 * t2 + t) + way(n + 1) * (t3 - t2))
  );
}

export class Ring {
  /** `people` stand round `mid` in this order; whoever is large gets more of the ring. */
  constructor(g, mid, people) {
    const w = people.map((a) => (a.rig.quad ? DOG : ARMS * a.scale)),
      all = w.reduce((s, x) => s + x, 0);
    let at = 0;
    this.g = g;
    this.mid = mid;
    this.people = people;
    this.R = all / (PI * 2);
    this.angles = w.map((x) => ((at += x) - x / 2) * ((PI * 2) / all));
    this.hands = new THREE.Vector3();
  }

  /** Place `turn` of the ring, in hops from where `i` begins, for somebody who faces the middle. A dog runs along instead. */
  frame(i, turn, side = 0) {
    const a = this.angles[i] + turn * STEP,
      x = this.mid.x + Math.sin(a) * this.R,
      z = this.mid.z + Math.cos(a) * this.R;
    return { x, z, face: a + (this.people[i].rig.quad ? (side * PI) / 2 : PI) };
  }

  /** Where `i` is at beat `b`: on the ring, how high above the ground, and how far the hips are above a stand. */
  body(i, b) {
    const a = this.people[i],
      at = b / LONG - i * LATE,
      n = Math.floor(at), // which hop it is, and how much of it is over
      x = at - n,
      // the smaller, the higher, for their size
      high = 0.12 / a.scale ** 2 + 0.16 / a.scale,
      deep = clamp(0.6 * high, 0.13, a.rig.quad ? 0.14 : 0.2),
      top = H.tiptoe(a.rig),
      air = x < AIR,
      q = Math.min(1, x / AIR),
      // she turns about in the air, nose outwards
      side = a.rig.quad && way(n - 1) !== way(n) ? way(n - 1) + 2 * way(n) * ease(q) : way(n),
      f = this.frame(i, along(at), side),
      dy = air ? top : H.bounce(x - AIR, GROUND, top, H.speed(high, AIR), deep);
    return {
      ...f,
      n,
      q,
      t: air ? 0 : (x - AIR) / GROUND,
      air,
      up: air ? H.flight(q, high) * a.scale : 0,
      dy,
      low: (top - dy) / deep, // 0 on the toes, 1 as deep as he gets
    };
  }

  /** Soles that were put down `n` hops from the beginning, as `i` sees them from `f`. */
  soles(i, n, f, rest) {
    const { x, z, face } = this.frame(i, spot(n), way(n - 1)),
      s = this.people[i].scale,
      turn = face - f.face,
      dx = (x - f.x) / s,
      dz = (z - f.z) / s,
      [c, d] = [Math.cos(f.face), Math.sin(f.face)],
      [e, h] = [Math.cos(turn), Math.sin(turn)];
    return rest.map(([u, v, w]) => [
      dx * c - dz * d + u * e + v * h,
      dx * d + dz * c + v * e - u * h,
      w + turn,
    ]);
  }

  /** Puts `i` where he belongs at beat `b` of the ring; returns how he stands there, and the hop he has landed from. */
  place(i, b) {
    const a = this.people[i],
      r = a.rig,
      f = this.body(i, b),
      y = this.g.h(f.x, f.z);
    a.heading = f.face;
    a.group.position.set(f.x, y + f.up, f.z);
    a.group.rotation.set(0, f.face, 0);
    a.group.updateMatrixWorld(true);
    const p = r.quad ? this.run(i, b, f) : this.dance(i, b, f);
    return { p, firm: 1, landed: f.air ? f.n - 1 : f.n };
  }

  dance(i, b, f) {
    const { g, people } = this,
      a = people[i],
      r = a.rig,
      { armL, hips } = r.rest,
      dir = way(f.n),
      next = way(f.n + 1),
      fly = f.air ? 4 * f.q * (1 - f.q) : 0,
      // he leans the way he goes as he pushes, and his legs are ahead of him when he lands
      lean = 0.1 * (f.air ? dir * Math.cos(PI * f.q) : mix(-dir, next, ease(f.t))),
      o = {
        hip: [0, hips.y - 0.02 + f.dy, 0],
        hipR: [0.04 + 0.12 * f.low, 0, lean],
        spine: [0.06 * f.low, 0, -0.5 * lean],
        chest: [0.1 * f.low - 0.1 * fly, 0, -0.4 * lean],
        head: [0.06 * f.low - 0.14 * fly, 0, 0.5 * lean],
        shrug: 0.2,
        fist: 0.85,
      };
    // left hand to the one before, right hand to the one after; next to the dog the arm goes up instead
    for (const [s, n, x] of [
      ["L", (i + people.length - 1) % people.length, 1],
      ["R", (i + 1) % people.length, -1],
    ]) {
      const other = people[n];
      if (other.rig.quad) {
        o["h" + s] = [x * (armL.x + 0.22), armL.y + 0.44 - 0.1 * f.low, 0.05];
        o["e" + s] = [x, -0.2, -0.3];
        continue;
      }
      // half way between the two of them, whatever either is doing just now, so that both hands get there
      const m = this.body(n, b),
        high = (who, at) => g.h(at.x, at.z) + at.up + who.scale * (1.16 + 0.7 * at.dy);
      const h = a.group.worldToLocal(
        this.hands.set((f.x + m.x) / 2, (high(a, f) + high(other, m)) / 2, (f.z + m.z) / 2),
      );
      o["h" + s] = [h.x - x * 0.04, h.y, h.z];
      o["e" + s] = [x * 0.5, -1, -0.4];
    }
    const p = r.over(P.stand(r), o),
      rest = H.soles(p);
    if (!f.air) return H.grounded(r, p, this.soles(i, f.n + 1, f, rest));
    return H.aloft(r, p, f.q, this.soles(i, f.n, f, rest), this.soles(i, f.n + 1, f, rest), {
      lift: 0.1,
      lead: dir > 0 ? 1 : 0, // facing the middle, his right hand is where the ring goes first
    });
  }

  /** The dog bounds: off the hind legs, down on the front ones. */
  run(i, b, f) {
    const r = this.people[i].rig,
      { h, f: hind } = H.paws(r),
      side = Math.sin(b * PI),
      p = r.over(r.base(), {
        hip: [0, r.rest.hips.y + f.dy, 0],
        hipR: [f.air ? mix(H.REAR, H.DIVE, ease(f.q)) : mix(H.DIVE, H.REAR, ease(f.t)), 0, 0],
        head: [side * 0.2 - 0.1, 0, side * 0.12],
        jaw: side > 0 ? 0.9 : 0.1,
      }),
      x = f.air ? f.q * AIR : AIR + f.t * GROUND,
      /** From share `up` of a hop to share `down` of the next one this pair is off the ground. */
      pair = (key, rest, up, down) => {
        const long = down + 1 - up,
          w = x < down ? (x + 1 - up) / long : x > up ? (x - up) / long : 0,
          n = f.n + (x < down ? 0 : 1);
        H.pawed(r, p, key, this.soles(i, n, f, rest), this.soles(i, n + 1, f, rest), w);
      };
    pair("h", h, AIR + 0.65 * GROUND, AIR);
    // the hind ones leave last and come down last
    pair("f", hind, 1, AIR + 0.25 * GROUND);
    return p;
  }
}
