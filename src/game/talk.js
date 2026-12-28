// Who films a conversation. Every line gets a shot of its own, chosen by what the line does: the first one shows where
// they are, a question is asked over a shoulder, a short answer is a pair of eyes, a long speech is walked around.
import * as THREE from "three";
import { groundH } from "../world/terrain.js";
import { SHAPE } from "./travel.js";

const V3 = THREE.Vector3;
/** Letters in a line that is all punch, and in one that takes its time. */
const PUNCH = 16,
  SPEECH = 75;
/** Further apart than this two people are not in one picture any more. */
const TOGETHER = 8;
/** From wide to close: whoever goes on talking is looked at closer with every line. */
const CLOSER = { two: "shoulder", shoulder: "face", face: "eyes", eyes: "low", low: "shoulder" };

export class Talk {
  constructor(g) {
    this.g = g;
    this.begin();
  }

  /** A new conversation, if it is known already between whom. */
  begin(a = null, b = null) {
    this.pair = a && b ? [a, b] : null;
    this.said = 0;
    this.last = null;
    this.kind = null;
    this.quiet(this.pair ?? []);
  }

  /** Nobody flexes in a conversation: one biceps next to the lens, and there is no telling who talks. */
  quiet(people) {
    for (const a of this.still ?? []) a.still = false;
    this.still = people;
    for (const a of people) a.still = true;
  }

  /** Whoever `a` talks to: the other one of the two, or the last one who spoke. */
  partner(a) {
    const o = this.pair?.includes(a) ? this.pair.find((b) => b !== a) : this.last;
    return o &&
      o !== a &&
      o.group.visible &&
      o.group.position.distanceTo(a.group.position) < TOGETHER
      ? o
      : null;
  }

  choose(a, b, text, asks) {
    const again = this.last === a;
    if (b && !this.said) return "two";
    if (text.length <= PUNCH) return "eyes";
    if (again) return CLOSER[this.kind] ?? "face";
    if (asks) return b && a !== this.g.ded ? "shoulder" : "face";
    if (text.length > SPEECH) return "low";
    if (b && this.said % 5 === 4) return "two"; // where were we
    return b && this.said % 2 ? "shoulder" : "face";
  }

  /** `text` is in Russian whatever the language is, so that the cut does not depend on it. */
  line(a, text = "", asks = false) {
    const b = this.partner(a),
      kind = this.choose(a, b, text, asks),
      side = b ? this.side(a, b) : undefined;
    const both =
      b &&
      (kind === "two" ? this.two(a, b, side) : kind === "shoulder" && this.shoulder(a, b, side));
    if (!both) this.alone(a, kind === "shoulder" ? "low" : kind, side);
    this.said++;
    this.last = a;
    this.kind = kind;
  }

  /** Both of them are filmed from one side of the line between them, the one that is open to the front of the yard. */
  side(a, b) {
    const { x, z } = this.across(a, b);
    return (z || x) > 0 ? 1 : -1;
  }
  /** Square to the line from `b` to `a`, along the ground. */
  across(a, b) {
    const d = a.group.position.clone().sub(b.group.position).setY(0).normalize();
    return new V3(d.z, 0, -d.x);
  }

  /** Whether somebody's face can be seen from [x, y, z]; `but` may stand in the way. */
  sees(a, [x, y, z], but) {
    return this.g.cam.clear(a, a.headAt(), x, z, { y, but });
  }

  /** Both in profile, from low down, and the lens comes nearer. */
  two(a, b, side) {
    const { cam } = this.g,
      p = a.group.position,
      q = b.group.position,
      out = this.across(a, b).multiplyScalar(side),
      tall = Math.max(a.scale, b.scale),
      up = cam.portrait(),
      far = (Math.max(p.distanceTo(q), 2.4) * 1.2 + tall * 2.6) * (up ? 1.45 : 1),
      middle = () => p.clone().add(q).multiplyScalar(0.5),
      m = middle(),
      [x, z] = [m.x + out.x * far, m.z + out.z * far],
      lens = [x, groundH(x, z) + 0.55 * tall, z],
      fov = up ? 44 : 32,
      // the taller one has air over his head, and what is under the words are only boots
      top = Math.max(...[a, b].map((o) => o.headAt().y + 0.3 * o.scale)),
      at = top - (up ? 0.22 : 0.36) * 2 * Math.tan((fov * Math.PI) / 360) * far;
    const begin = [m.x + (x - m.x) * 1.25, lens[1] + 0.4, m.z + (z - m.z) * 1.25],
      waist = new V3(m.x, m.y + tall * 0.7, m.z);
    for (const spot of [lens, begin])
      if (
        !this.sees(a, spot, b) ||
        !this.sees(b, spot, a) ||
        !cam.sight.free(waist, new V3(...spot))
      )
        return false;
    cam.frame(lens, [m.x, at, m.z], fov, {
      cut: true,
      aperture: 0.5,
      from: { back: 1.2, turn: 0.16 * side, up: 0.5 },
      over: 5,
    });
    this.light(a, 0.8);
    this.stay(middle);
    return true;
  }

  /** People shift and straighten up while they talk: the lens looks where `at` goes, and stands where `pos` does. */
  stay(at, pos = at) {
    const follow = (where, v) => {
      const was = where();
      return (dt) => {
        const d = where()
          .sub(was)
          .multiplyScalar(1 - Math.exp(-4 * dt));
        was.add(d);
        v.add(d);
      };
    };
    const { shot } = this.g.cam,
      steps = [follow(at, shot.at), follow(pos, shot.pos)];
    shot.follow = (_, dt) => {
      for (const f of steps) f(dt);
    };
  }

  /** Past the shoulder of whoever listens, which slides out of the way. */
  shoulder(a, b, side) {
    const { cam } = this.g,
      h = a.headAt(),
      o = b.headAt(),
      out = this.across(a, b).multiplyScalar(side),
      d = h.clone().sub(o).setY(0).normalize(),
      s = b.scale,
      up = cam.portrait(),
      long = b.rig.quad ? 1.9 : 1.35, // a beast has a back behind its shoulders
      pos = o
        .clone()
        .addScaledVector(d, -long * s)
        .addScaledVector(out, (up ? 0.9 : 1.04) * s);
    pos.y = Math.max(groundH(pos.x, pos.z) + 0.35, o.y - 0.02 * s);
    if (s > 1.6 * a.scale || !this.sees(a, pos.toArray(), b)) return false; // that shoulder is a wall
    const gap = pos.distanceTo(h),
      fov = Math.min(38, (2 * Math.atan((0.55 * a.scale) / gap) * 180) / Math.PI + 9);
    h.y -= 0.3 * a.scale; // the lower third belongs to the words
    h.addScaledVector(out, up ? 0 : -0.12 * gap * 0.5); // the listener has his own part of the picture
    cam.frame(pos.toArray(), h.toArray(), up ? fov * 1.5 : fov, {
      cut: true,
      aperture: 0.9,
      from: { turn: 0.045 * side, back: 1.05 },
      over: 4,
    });
    this.light(a, 1.5);
    if (!b.still) this.quiet([...this.still, b]);
    // the shoulder next to the face keeps its place in the picture while its owner shifts his weight
    const aside = (arm) => b.at(arm).sub(pos).setY(0).normalize().dot(d),
      arm = aside("armL") > aside("armR") ? "armL" : "armR";
    this.stay(
      () => a.headAt(),
      () => b.at(arm),
    );
    return true;
  }

  /** Only one of them: a face, a pair of eyes, or the whole weight of the man from below. */
  alone(a, kind, side) {
    const { cam } = this.g,
      s = this.turn(a, side);
    if (kind === "eyes")
      cam.face(a, {
        side: s,
        fov: 17,
        chest: 0.07,
        up: 0,
        from: { zoom: 1.5, roll: 0.05 * (s ?? 1) },
        over: 0.45,
        shape: SHAPE.whip,
      });
    else if (kind === "low")
      cam.face(a, {
        side: s,
        dist: 2.9,
        up: -0.62,
        chest: 0.2,
        fov: 29,
        from: { turn: 0.32 * (s ?? 1), back: 1.12 },
        over: 7,
      });
    else cam.face(a, { side: s, from: { back: 1.16, turn: 0.07 * (s ?? 1) }, over: 6 });
    this.stay(() => a.headAt());
  }

  /** On which side of somebody's nose the lens stands to stay on its side of the two. */
  turn(a, side) {
    const b = side && this.partner(a);
    if (!b) return undefined;
    const out = this.across(a, b).multiplyScalar(side),
      g = a.gaze() + 0.5;
    return Math.sin(g) * out.x + Math.cos(g) * out.z >
      Math.sin(g - 1) * out.x + Math.cos(g - 1) * out.z
      ? 1
      : -1;
  }

  light(a, key) {
    Object.assign(this.g.cam.shot, { key, shadow: 8, focus: a.group.position });
  }
}
