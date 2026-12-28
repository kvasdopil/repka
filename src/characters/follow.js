// How a heavy body gets from one pose to the next. Hips set off first, the chest trails them, the head comes last,
// and whatever is heavy swings a little past the mark before it settles.
import { OFF, POSE_N } from "../engine/rig.js";
import { swing } from "../engine/spring.js";

const slots = (...names) => names.flatMap((n) => [OFF[n], OFF[n] + 1, OFF[n] + 2]);

// how quickly (1 is the speed of a plain blend) and how well it is held back
const BODY = [
    { at: slots("hip", "hipR"), quick: 1.95, held: 0.88 },
    { at: slots("spine"), quick: 1.65, held: 0.78 },
    { at: slots("chest"), quick: 1.4, held: 0.62 },
    { at: slots("neck"), quick: 1.4, held: 0.68 },
    { at: slots("head"), quick: 1.25, held: 0.58 },
    { at: [OFF.ex, OFF.ex + 2], quick: 1.8, held: 0.8 }, // jaw and shoulders
  ],
  ARMS = { at: slots("hL", "hR", "eL", "eR"), quick: 1.45, held: 0.66 },
  GRIP = OFF.ex + 1,
  // feet stand on the ground: these go straight there and stop
  STRAIGHT = [...slots("fL", "fR", "kL", "kR", "tL", "tR", "gL", "gR", "dL", "dR", "curl"), GRIP];

export class Follow {
  constructor() {
    this.v = new Float32Array(POSE_N);
  }
  stop() {
    this.v.fill(0);
  }

  /** Move `pose` towards `goal`; `k` is the speed a plain blend would have. */
  step(pose, goal, k, dt) {
    const v = this.v,
      plain = 1 - Math.exp(-k * dt),
      iron = goal[GRIP] > 0.5 || pose[GRIP] > 0.5;
    const blend = (at) => {
      for (const n of at) {
        pose[n] += (goal[n] - pose[n]) * plain;
        v[n] = 0;
      }
    };
    const spring = ({ at, quick, held }) => {
      // with iron in the fists the body may not run away from it
      const [a, b, c, d] = swing(
        k * (iron ? 1 + (quick - 1) * 0.6 : quick),
        iron ? Math.max(held, 0.8) : held,
        dt,
      );
      for (const n of at) {
        const e = pose[n] - goal[n],
          u = v[n];
        pose[n] = goal[n] + a * e + b * u;
        v[n] = c * e + d * u;
      }
    };
    BODY.forEach(spring);
    if (iron) blend(ARMS.at);
    else spring(ARMS);
    blend(STRAIGHT);
  }
}
