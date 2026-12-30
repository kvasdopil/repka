// How the disco begins: a lamp finds the boombox, and the goose stands before it with his back to the player until the lamp
// comes over to him. He is alone, the others come out of the dark one by one and dance at half the
// speed. The song tells them to sit down, the drums fall silent, and when the bass comes in all of them are in the air.
import * as THREE from "three";
import * as H from "../game/hop.js";
import * as P from "../game/poses.js";
import { clamp, ease, OFF, poseLerp } from "../engine/rig.js";
import { hit } from "./solo.js";

/** The beat of the song on which the bass comes in. */
export const DROP = 48;
/** The goose turns round, the lamp is on him, and the song is let out of the small box. */
export const TURN = 8;

const BOX = 0.4, // how hard the lamp burns on the boombox
  FULL = 32, // the drums are here, and nobody dances at half the speed any more
  SIT = 41.5, // «присел»
  // the jump, in beats: the legs push before the bass and leave the ground with it
  PUSH = 0.75,
  AIR = 1.4,
  LAND = DROP + AIR,
  SOFT = 1.2, // until he dances again
  HIGH = 0.475, // in his own sizes, and so are the knees after it
  DEEP = 0.2,
  FAST = H.speed(HIGH, AIR),
  /** On which beat who joins. The song calls Ded itself. */
  JOIN = { gus: TURN, vnuchka: 12, zhuchka: 15, babka: 18, myshka: 21, ded: 24, koshka: 28 },
  /** Whom each lamp picks out, from the left to the right: it lights up for the first and moves on to the next. */
  LAMPS = [["zhuchka", "babka"], ["myshka", "koshka"], ["gus"], ["vnuchka", "ded"]];

const mix = (a, b, k) => a + (b - a) * k;

export class Opening {
  /** `row(a)` is everybody's place in the crowd, `box` where the music comes from. */
  constructor(g, mid, solos, row, box) {
    this.mid = mid;
    this.box = box;
    this.solos = solos;
    this.row = row;
    this.lamps = LAMPS.map((names) =>
      names.map((n) => g.cast[n]).filter((a) => g.cast.list.includes(a)),
    );
    this.land = LAND;
    this.end = LAND + SOFT;
  }

  /** Puts `a` where he belongs at `beat`; returns how he stands there (`Solos.own`). */
  place(a, at, beat) {
    const r = a.rig,
      from = JOIN[a.name],
      k = ease((beat - from) / 2);
    a.fire = 0.8 * k;
    a.group.position.copy(at);
    a.heading = 0;
    a.group.rotation.set(0, 0, 0);
    if (beat >= DROP - PUSH) return this.jump(a, at, beat);
    let p = r.quad
      ? r.over(r.base(), { head: [0.12 * hit(beat), 0, 0] })
      : r.over(P.armsFolded(r), { head: [0.12 * hit(beat), 0, 0] });
    if (k) {
      // nobody turns round any more once he sits down
      const b = Math.min(beat, SIT);
      // at half the speed one comes out on the beat at `FULL`; Ded starts from his squats, for the lens that is on him alone
      const slow = a.name === "ded" ? (b - from) / 2 : (b + FULL) / 2;
      p = poseLerp(p, this.solos.crowd(a, at, b < FULL ? slow : b).p, k);
    }
    if (a.name === "gus") a.group.rotation.y += Math.PI * (1 - ease((beat - TURN + 0.3) / 1.1));
    const down = ease((beat - SIT) / 1.3);
    if (down) {
      a.group.position.lerp(at, down);
      p = poseLerp(p, this.sit(r, beat), down);
    }
    return { p: a.name === "gus" ? r.over(p, { jaw: 0.7 * hit(beat) }) : p }; // the voice of the song is his
  }

  /** On their haunches; before the jump they go down a little more. */
  sit(r, beat) {
    const b = Math.min(beat, DROP - PUSH);
    return P.haunches(r, 0.5 * hit(b) + clamp(b - DROP + PUSH + 1));
  }

  /** Off the ground with the bass, all of them at once, and from the landing on into the dance. */
  jump(a, at, beat) {
    const r = a.rig,
      t = beat - DROP,
      s = clamp(1 + t / PUSH),
      q = clamp(t / AIR),
      after = t - AIR,
      top = H.tiptoe(r),
      low = this.sit(r, beat),
      show = r.quad ? r.over(r.base(), { head: [-0.4, 0, 0], jaw: 1 }) : P.doubleBiceps(r),
      stand = show[OFF.hip + 1],
      p = poseLerp(low, show, ease(s));
    this.solos.crowd(a, at, SIT); // she sits at an angle, and that is how she jumps
    a.group.position.copy(at);
    p[OFF.hip + 1] =
      stand +
      (t < 0
        ? H.push(s, low[OFF.hip + 1] - stand, top, FAST * PUSH)
        : after < 0
          ? top
          : H.give(after, top, FAST, DEEP));
    if (q < 1) a.group.position.y += H.flight(q, HIGH) * a.scale;
    if (r.quad) {
      const { h, f } = H.paws(r);
      p[OFF.hipR] =
        t < 0
          ? H.REAR * ease(s)
          : after < 0
            ? H.REAR + (H.DIVE - H.REAR) * ease(q)
            : H.DIVE * (1 - ease(after * 2));
      H.pawed(r, p, "h", h, h, clamp((t + 0.3) / (AIR + 0.3)));
      H.pawed(r, p, "f", f, f, clamp(t / (AIR + 0.18)));
    } else if (t < 0) H.grounded(r, p, H.soles(low));
    else if (after < 0) H.aloft(r, p, q, H.soles(low), H.soles(show), { lift: 0.2, back: 0.14 });
    else H.grounded(r, p, H.soles(show));
    if (after < 0) return { p, firm: s };
    const { x, y, z } = a.group.position,
      face = a.heading,
      k = ease(after / SOFT),
      next = this.solos.crowd(a, at, beat);
    a.group.position.lerp(new THREE.Vector3(x, y, z), 1 - k);
    a.heading = mix(face, a.heading, k);
    a.group.rotation.set(0, a.heading, 0);
    return { p: poseLerp(p, next.p, k), firm: 1 - k };
  }

  /** What the lamps do at `beat`: how hard each of them burns, what it lights and how far it strays from it. */
  light(beat) {
    const all = ease((beat - FULL) / 4),
      // the voice is left alone, and then the lamps come up with the noise before the bass
      hush = mix(1, 0.3, ease((beat - SIT - 2) / 2)) + 0.5 * clamp(beat - DROP + 1);
    return {
      power: this.lamps.map(([first]) => {
        if (!first) return 0;
        const from = JOIN[first.name];
        if (first.name === "gus" && beat < from) return BOX * ease(from - 0.4 - beat);
        return ease((beat - from) * 2) * hush;
      }),
      on: this.lamps.map((list) => {
        if (list[0]?.name === "gus" && beat < TURN) return this.box;
        const here = list.filter((a) => beat >= JOIN[a.name]),
          last = here.at(-1) ?? list[0];
        if (!last) return this.mid;
        const before = here.at(-2) ?? last;
        return new THREE.Vector3()
          .copy(this.row(before))
          .lerp(this.row(last), ease((beat - JOIN[last.name]) / 1.5))
          .lerp(this.mid, all);
      }),
      wide: mix(0.15, 1, all),
    };
  }

  /** How bright the evening round the lamps is, 0 to 1 of what the show has. */
  dawn(beat) {
    return mix(0.36, 1, ease(beat / FULL));
  }
}
