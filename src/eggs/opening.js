// How the disco begins: a lamp finds the boombox, and the goose stands before it with his back to the player until the lamp
// comes over to him. He is alone, the others come out of the dark one by one and dance at half the
// speed. The song tells them to sit down, the drums fall silent, and when the bass comes in all of them are in the air.
import * as THREE from "three";
import * as P from "../game/poses.js";
import { clamp, ease, poseLerp } from "../engine/rig.js";
import { hit } from "./solo.js";

/** The beat of the song on which the bass comes in. */
export const DROP = 48;
/** The goose turns round, the lamp is on him, and the song is let out of the small box. */
export const TURN = 8;

const BOX = 0.4, // how hard the lamp burns on the boombox
  FULL = 32, // the drums are here, and nobody dances at half the speed any more
  SIT = 41.5, // «присел»
  LAND = DROP + 1.4,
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
    this.end = LAND;
  }

  /** Puts `a` where he belongs at `beat`; returns how he stands there. */
  place(a, at, beat) {
    const r = a.rig,
      from = JOIN[a.name],
      k = ease((beat - from) / 2);
    a.fire = 0.8 * k;
    a.group.position.copy(at);
    a.heading = 0;
    a.group.rotation.set(0, 0, 0);
    if (beat >= DROP) {
      const u = clamp((beat - DROP) / (LAND - DROP));
      a.group.position.y += 1.9 * u * (1 - u) * a.scale;
      return r.quad ? r.over(r.base(), { head: [-0.4, 0, 0], jaw: 1 }) : P.doubleBiceps(r);
    }
    let p = r.quad
      ? r.over(r.base(), { head: [0.12 * hit(beat), 0, 0] })
      : r.over(P.armsFolded(r), { head: [0.12 * hit(beat), 0, 0] });
    if (k) {
      // nobody turns round any more once he sits down
      const b = Math.min(beat, SIT);
      // at half the speed one comes out on the beat at `FULL`; Ded starts from his squats, for the lens that is on him alone
      const slow = a.name === "ded" ? (b - from) / 2 : (b + FULL) / 2;
      p = poseLerp(p, this.solos.crowd(a, at, b < FULL ? slow : b), k);
    }
    if (a.name === "gus") a.group.rotation.y += Math.PI * (1 - ease((beat - TURN + 0.3) / 1.1));
    const down = ease((beat - SIT) / 1.3);
    if (down) {
      a.group.position.lerp(at, down);
      p = poseLerp(p, P.haunches(r, 0.5 * hit(beat) + clamp(beat - DROP + 1)), down);
    }
    return a.name === "gus" ? r.over(p, { jaw: 0.7 * hit(beat) }) : p; // the voice of the song is his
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
