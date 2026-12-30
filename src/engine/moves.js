// Recorded movement, already turned into poses of the person it is for (tools/motion).
import { came } from "./came.js";
import { inflate, planes } from "./loader.js";
import { POSE_N } from "./rig.js";

const REACH = 4; // every number of a pose lies between -4 and 4

export class Move {
  /** `n` poses that took the man in the suit `sec` seconds. */
  constructor({ n, sec }, data) {
    Object.assign(this, { n, sec, data });
  }

  /** Pose at `u`: 0 is the first frame, 1 the last. */
  at(u, out = new Float32Array(POSE_N)) {
    const { n, data } = this,
      x = Math.min(Math.max(u, 0), 1) * (n - 1),
      i = Math.floor(x),
      j = Math.min(i + 1, n - 1),
      k = x - i;
    for (let c = 0; c < POSE_N; c++) {
      const a = data[i * POSE_N + c];
      out[c] = a + (data[j * POSE_N + c] - a) * k;
    }
    return out;
  }
}

export async function loadMoves(name) {
  await came("models", name);
  const buf = await inflate(globalThis.REPKA_MODELS[name]);
  globalThis.REPKA_MODELS[name] = null;
  const size = new DataView(buf.buffer).getUint32(0, true),
    head = JSON.parse(new TextDecoder().decode(buf.subarray(4, 4 + size)));
  return Object.fromEntries(
    Object.entries(head).map(([k, h]) => {
      const q = planes(buf.subarray(4 + size + h.at), h.n, POSE_N, 2);
      return [
        k,
        new Move(
          h,
          Float32Array.from(q, (v) => (v / 65535) * 2 * REACH - REACH),
        ),
      ];
    }),
  );
}
