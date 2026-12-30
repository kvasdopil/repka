// Everybody's own dance: all of them at once in a crowd, or one in front of the stump, in the light of all four lamps,
// while the others stand round him and clap.
import * as THREE from "three";
import * as P from "../game/poses.js";
import { SHAPE } from "../game/travel.js";
import { clamp, ease, poseLerp } from "../engine/rig.js";

const PI = Math.PI,
  /** Metres from the stump to whoever dances, and to those who watch. */
  FRONT = 1.7,
  ROUND = 3.1,
  /** Who dances for how many beats, the head of the family last; and where he stands while the others do, as an angle from the front. */
  TURNS = [
    ["gus", 4, 1.25],
    ["vnuchka", 4, 1.85],
    ["zhuchka", 4, -1.75],
    ["myshka", 4, -1.2],
    ["babka", 4, -2.4],
    ["koshka", 4, PI],
    ["ded", 8, 2.4],
  ];

/** 1 on the beat, 0 between two of them; `off` is the other way round. */
export const hit = (b) => 0.5 + 0.5 * Math.cos(2 * PI * b);

/** From one side to the other and there on every beat, quick in between. */
const swing = (b) => Math.sin((PI / 2) * Math.cos(PI * b)),
  off = (b) => Math.abs(Math.sin(PI * b)),
  mix = (a, b, k) => a + (b - a) * k;

/**
 * The dances: `b` beats after the first, of `n`. A pose, and how the body moves as a whole: `up` and `side` in his own
 * sizes, `turn` and `pitch` in radians.
 */
export const DANCE = {
  /** Hardbass: from foot to foot, the fists pump, the beak pecks. */
  gus(r, b) {
    const c = swing(b),
      { armL: a, footL: f, hips: h } = r.rest,
      foot = (x, k) => [x, f.y + 0.24 * k, f.z + 0.16 * k];
    return {
      side: 0.3 * swing(b / 2),
      p: r.over(P.stand(r), {
        hip: [0.07 * c, h.y - 0.08, 0],
        spine: [0.14, 0, 0],
        chest: [0.06, 0.24 * c, 0],
        neck: [0.3 * hit(b), 0, 0],
        head: [-0.25 * hit(b), 0, 0],
        hL: [a.x, a.y - 0.16 + 0.24 * c, 0.44],
        hR: [-a.x, a.y - 0.16 - 0.24 * c, 0.44],
        eB: [1, -0.4, -0.3],
        fL: foot(f.x + 0.04, Math.max(0, -c)),
        fR: foot(-f.x - 0.04, Math.max(0, c)),
        jaw: 0.7 * hit(b),
        fist: 1,
      }),
    };
  },
  /**
   * The floss: the arms go one way, the hips the other. The arm that crosses goes round the body, before it or behind it,
   * and changes over only out on its own side, where nothing is in its way.
   */
  vnuchka(r, b) {
    const c = swing(b),
      { armL: a, footL: f, hips: h } = r.rest,
      hand = (x, out, turn) => {
        const z = Math.sin((PI / 2) * Math.sin((PI / 2) * turn));
        return [x * mix(-0.06, a.x + 0.36, out), a.y - 0.5, z * (z > 0 ? 0.5 : 0.36)];
      };
    return {
      p: r.over(P.stand(r), {
        hip: [-0.13 * c, h.y - 0.05, 0],
        hipR: [0, 0, 0.14 * c],
        chest: [0, 0, -0.1 * c],
        head: [0, 0, 0.08 * c],
        hL: hand(1, 0.5 + 0.5 * c, b),
        hR: hand(-1, 0.5 - 0.5 * c, b - 1),
        eB: [1, 0, -0.4],
        fB: [f.x + 0.08, f.y, f.z],
        fist: 1,
      }),
    };
  },
  /** Rocks on her paws, then hunts her own tail. */
  zhuchka(r, b) {
    const c = swing(b),
      k = clamp((b - 2) / 1.9);
    return {
      up: (b < 2 ? 0.06 : 0.2) * off(b),
      pitch: b < 2 ? -0.13 * c : 0,
      turn: 0.5 + 2 * PI * SHAPE.glide(k),
      p: r.over(r.base(), { head: [-0.15 * c, k > 0 && k < 1 ? 0.5 : 0, 0.2 * c], jaw: hit(b) }),
    };
  },
  /**
   * Hands on the hips, and the chest dances alone; then a biceps on every beat, left and right in turn, while the other
   * fist stays on the hip. A fist only goes up and down at the side: shoulders this wide do not let an arm go round.
   */
  myshka(r, b) {
    const s = Math.sin(PI * b),
      c = Math.cos(PI * b),
      { armL: a, footL: f, hips: h } = r.rest,
      still = r.over(P.stand(r), {
        hip: [0.08 * s, h.y - 0.06, 0.06 * c],
        hipR: [0, 0, -0.1 * s],
        chest: [-0.16, 0, 0.08 * s],
        head: [0.05, 0, 0.12 * s],
        hB: [a.x + 0.02, h.y + 0.12, 0.12],
        eB: [1, 0.1, -0.35],
        fB: [f.x + 0.1, f.y, f.z],
        fist: 1,
      }),
      left = P.arm(
        r,
        r.over(still, {
          hip: [-0.06, h.y - 0.04 - 0.05 * off(b), 0],
          hipR: [0, 0, 0.06],
          chest: [-0.14, 0.12, 0.08],
          head: [0, 0.4, 0.06],
          hR: [-a.x - 0.12, h.y + 0.1, 0.08], // the hips have gone that way
        }),
        "L",
        [1, 0, 0],
        [-0.5, 1, 0.2],
      ),
      // the right one is the last, and comes down before the dance begins anew
      flex = poseLerp(P.mirrored(left), left, 0.5 + 0.5 * swing(Math.min(b, 3)));
    return { pecs: b < 2, p: poseLerp(still, flex, ease((b - 1.6) * 2.5) * ease((4 - b) * 2.5)) };
  },
  /** Барыня: one hand on the hip, the other over her head, a stamp and once round. */
  babka(r, b) {
    const { armL: a, footL: f, hips: h } = r.rest,
      quick = swing(b * 2),
      foot = (x, k) => [x, f.y + 0.1 * k, f.z + 0.1 * k],
      p = r.over(P.stand(r), {
        hip: [0.05 * swing(b), h.y - 0.05 - 0.03 * hit(b), 0],
        chest: [-0.12, 0.12 * swing(b), 0],
        head: [-0.05, 0.25, 0.1 * swing(b)],
        hL: [a.x + 0.02, h.y + 0.12, 0.1],
        eL: [1, 0.1, -0.35],
        fL: foot(f.x, Math.max(0, quick)),
        fR: foot(-f.x, Math.max(0, -quick)),
        palms: 1,
        fist: 0.6,
      });
    return {
      turn: 2 * PI * SHAPE.glide(clamp((b - 1.6) / 2.2)),
      p: P.arm(r, p, "R", [1, 0.1, 0], [0.35 * Math.cos(PI * b), 1, 0.35 * Math.sin(PI * b)]),
    };
  },
  /** Lezginka: one arm away, the other across the chest, on her toes. */
  koshka(r, b) {
    const { footL: f, hips: h } = r.rest,
      quick = swing(b * 2),
      foot = (x, k) => [x, f.y + 0.03 + 0.16 * k, f.z + 0.14 * k],
      one = r.over(P.stand(r), {
        hip: [0, h.y - 0.03, 0],
        chest: [-0.08, 0.2, 0],
        head: [0, 0.6, 0],
        fist: 0.8,
      }),
      left = P.arm(
        r,
        P.arm(r, one, "L", [1, 0.05, 0.1], [1, 0.1, 0.15]),
        "R",
        [1, 0, 0.3],
        [-1, 0.05, 0.5],
      );
    return {
      side: 0.22 * Math.sin((PI * b) / 2),
      up: 0.03 * off(b * 2),
      p: r.over(poseLerp(P.mirrored(left), left, 0.5 + 0.5 * swing(b)), {
        fL: foot(f.x, Math.max(0, quick)),
        fR: foot(-f.x, Math.max(0, -quick)),
      }),
    };
  },
  /** Присядка: down on his heels, a leg out on every beat; then up in the air and there he stands. */
  ded(r, b, n) {
    const jump = b - (n - 2);
    if (jump >= 0) {
      const u = Math.min(1, jump);
      return { up: 1.6 * u * (1 - u), p: P.doubleBiceps(r) };
    }
    const c = swing(b),
      { armL: a, footL: f, hips: h } = r.rest,
      low = mix(h.y, h.y * 0.46 + 0.1 * off(b), ease(b * 3)),
      down = h.y - low,
      kick = [Math.max(0, c), Math.max(0, -c)],
      foot = (s, k) => [s * (f.x + 0.08 + 0.3 * k), f.y + 0.26 * k, mix(0, 0.56, k)], // out to the side, or from the front nobody sees it
      toes = (s, k) => [-1.25 * k, s * 0.35, 0]; // he kicks with the heel, and the toes look up
    return {
      p: r.over(P.stand(r), {
        hip: [0, low, -0.14],
        spine: [0.12, 0, 0],
        head: [-0.05, 0, 0.1 * c],
        hL: [-0.14, a.y - down - 0.26, 0.44],
        hR: [0.14, a.y - down - 0.2, 0.48],
        eB: [1, 0.15, 0.3],
        fL: foot(1, kick[0]),
        fR: foot(-1, kick[1]),
        tL: toes(1, kick[0]),
        tR: toes(-1, kick[1]),
        kB: [0.8, 0, 1],
        shrug: 0.3,
        fist: 0.6,
      }),
    };
  },
};

/** Whoever watches claps on the beat; a dog nods. */
function clap(r, b) {
  if (r.quad)
    return r.over(r.base(), { head: [0.25 * swing(b), 0, 0.1 * swing(b)], jaw: 0.8 * hit(b) });
  const { armL: a, hips: h } = r.rest,
    open = 1 - hit(b);
  return r.over(P.stand(r), {
    hip: [0.05 * swing(b / 2), h.y - 0.04 - 0.05 * hit(b), 0],
    head: [0.14 * hit(b), 0, 0.06 * swing(b / 2)],
    hB: [mix(0.08, a.x + 0.06, open), a.y - 0.22, 0.46],
    eB: [1, -0.2, -0.1],
    palms: 1,
  });
}

/** The part of the show where they dance one by one, from beat `from` on. */
export class Solos {
  constructor(g, mid, from) {
    this.g = g;
    this.mid = mid;
    this.at = new THREE.Vector3(mid.x, g.h(mid.x, mid.z + FRONT), mid.z + FRONT);
    this.lawn = new THREE.Vector3(mid.x, mid.y, mid.z + 3.5); // where the grass lies down: up to the lens
    let t = from;
    this.list = TURNS.filter(([n]) => g.cast.list.includes(g.cast[n])).map(
      ([name, beats, away]) => {
        const x = mid.x + Math.sin(away) * ROUND,
          z = mid.z + Math.cos(away) * ROUND;
        return { a: g.cast[name], beats, from: t, to: (t += beats), x, z };
      },
    );
    this.end = t;
  }
  /** When the song calls whom: in the same order, but twice as fast. */
  calls(from) {
    return this.list.map(({ a, beats }) => ({ a, from, to: (from += beats / 2) }));
  }

  /** Whose turn it is. */
  now(beat) {
    return this.list.find((s) => beat < s.to);
  }

  /** Puts `a` at `at`, `b` beats into his own dance; returns how he stands there. */
  own(a, at, b) {
    const { beats } = this.list.find((o) => o.a === a),
      { p, up = 0, side = 0, turn = 0, pitch = 0, pecs } = DANCE[a.name](a.rig, b, beats);
    a.group.position.set(at.x + side * a.scale, at.y + up * a.scale, at.z);
    a.heading = turn;
    a.group.rotation.set(pitch, turn, 0);
    if (pecs) a.pecT = 0.1;
    return p;
  }

  /** The same with everybody else around: again and again, and a dog keeps off her tail, or she sweeps the others away. */
  crowd(a, at, beat) {
    const { beats } = this.list.find((o) => o.a === a);
    return this.own(a, at, beat % (a.rig.quad ? 2 : beats));
  }

  /** Puts `a` where he belongs at `beat`, when it is somebody's turn; returns how he stands there. */
  place(a, beat) {
    const { at, g } = this,
      s = this.now(beat),
      own = this.list.find((o) => o.a === a);
    if (s !== own) {
      a.group.position.set(own.x, g.h(own.x, own.z), own.z);
      a.heading = Math.atan2(at.x - own.x, at.z - own.z);
      a.group.rotation.set(0, a.heading, 0);
      return clap(a.rig, beat);
    }
    return this.own(a, at, beat - s.from);
  }
}
