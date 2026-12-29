// How the disco begins: the goose is alone under one lamp, the others come out of the dark one by one and dance at half the
// speed. The song tells them to sit down, the drums fall silent, and when the bass comes in all of them are in the air.
import * as THREE from "three";
import * as P from "../game/poses.js";
import { clamp, ease, poseLerp } from "../engine/rig.js";
import { hit } from "./solo.js";

/** The beat of the song on which the bass comes in. */
export const DROP = 48;

const FULL = 32, // the drums are here, and nobody dances at half the speed any more
  SIT = 41.5, // «присел»
  LAND = DROP + 1.4,
  /** On which beat who joins. The song calls Ded itself; the others keep to bars, or their dance would jump at `FULL`. */
  JOIN = { gus: 0, vnuchka: 8, zhuchka: 12, babka: 16, myshka: 20, ded: 24, koshka: 28 },
  /** Whom each lamp picks out, from the left to the right: it lights up for the first and moves on to the next. */
  LAMPS = [["zhuchka", "babka"], ["myshka", "koshka"], ["gus"], ["vnuchka", "ded"]];

const mix = (a, b, k) => a + (b - a) * k;

export class Opening {
  /** `row(a)` is everybody's place in the crowd. */
  constructor(g, mid, solos, row) {
    this.mid = mid;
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
      p = poseLerp(p, this.solos.crowd(a, at, b < FULL ? (b - from) / 2 : b), k);
    }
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
      power: this.lamps.map(([first]) => (first ? ease((beat - JOIN[first.name]) * 2) * hush : 0)),
      on: this.lamps.map((list) => {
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
