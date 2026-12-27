import { MAT } from "../kit/mats.js";
import { rnd, v } from "../kit/random.js";
import { Batch, roughCylinder } from "../kit/shapes.js";
import { groundH } from "./terrain.js";

export function fence(scene, pts, h = 1.0) {
  const O = new Batch(roughCylinder(7, 3, 0.14, 0.25), MAT.old);
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i],
      b = pts[i + 1],
      n = Math.max(1, Math.round(a.distanceTo(b) / 1.15)),
      gy = (p) => p.setY(groundH(p.x, p.z));
    for (let k = 0; k <= n; k++) {
      const p = gy(a.clone().lerp(b, k / n));
      O.span(
        p.clone().add(v(0, -0.2, 0)),
        p.clone().add(v(rnd(-0.1, 0.1), h * rnd(0.95, 1.4), rnd(-0.08, 0.08))),
        rnd(0.045, 0.075),
      );
    }
    for (let k = 0; k < n; k++)
      for (let j = 0; j < 6; j++) {
        const p = gy(a.clone().lerp(b, k / n)),
          q = gy(a.clone().lerp(b, (k + 1) / n)),
          y = h * (0.12 + j * 0.145) + rnd(-0.04, 0.04),
          s = (k + j) % 2 ? 0.05 : -0.05;
        if (rnd() < 0.1) continue;
        O.span(
          p.add(v(rnd(-0.2, 0), y, s)),
          q.add(v(rnd(0, 0.2), y + rnd(-0.06, 0.06), -s)),
          rnd(0.014, 0.028),
        );
      }
  }
  return O.build(scene);
}
