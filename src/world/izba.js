// A hut far too small for its owners.
import * as THREE from "three";
import { MAT } from "../kit/mats.js";
import { reseed, rnd, v } from "../kit/random.js";
import { Batch, boxGeo, cyl, mesh, roughCylinder } from "../kit/shapes.js";
import { barbell } from "./iron.js";
import { groundH } from "./terrain.js";

export function izba(scene, at, yaw) {
  const g = new THREE.Group();
  g.position.copy(at);
  g.position.y = groundH(at.x, at.z) - 0.05;
  g.rotation.y = yaw;
  const L = new Batch(roughCylinder(12, 4, 0.05), MAT.log),
    E = new Batch(new THREE.CylinderGeometry(1, 1, 1, 14), MAT.end),
    O = new Batch(roughCylinder(8, 3, 0.1), MAT.old),
    B = new Batch(boxGeo(), MAT.old);
  const W = 2.35,
    D = 1.75,
    r = 0.135,
    N = 10;
  reseed(21);
  for (let i = 0; i < N; i++) {
    const y = r + i * r * 1.82,
      o = 0.32;
    for (const s of [1, -1]) {
      const x0 = v(-W - o, y, s * D),
        x1 = v(W + o, y, s * D);
      if (s === 1 && i > 0 && i < 7) {
        L.span(x0, v(-0.95, y, s * D), r);
        L.span(v(0.95 - 0.55, y, s * D), x1, r);
      } else L.span(x0, x1, r);
      const y2 = y + r * 0.9;
      L.span(v(s * W, y2, -D - o), v(s * W, y2, D + o), r);
      for (const q of [1, -1]) {
        E.span(v(q * (W + o) - 0.004, y, s * D), v(q * (W + o) + 0.004, y, s * D), r * 0.94);
        E.span(v(s * W, y2, q * (D + o) - 0.004), v(s * W, y2, q * (D + o) + 0.004), r * 0.94);
      }
    }
  }
  const top = N * r * 1.82 + r,
    ridge = top + 1.45,
    ov = 0.75;
  for (const s of [1, -1])
    for (let i = 0; i < 5; i++) {
      const t = i / 5;
      L.span(
        v(s * (W - 0.02), top + t * 1.35, -(D * (1 - t))),
        v(s * (W - 0.02), top + t * 1.35, D * (1 - t)),
        r * 0.95,
      );
    }
  L.span(v(-W - ov - 0.3, ridge, 0), v(W + ov + 0.3, ridge, 0), 0.12);
  L.build(g);
  E.build(g);
  // thatch: slabs under a coat of straw bundles
  const st = new Batch(new THREE.ConeGeometry(1, 1, 5, 1, true).translate(0, 0, 0), MAT.straw),
    len = Math.hypot(D + ov, 1.55);
  for (const s of [1, -1]) {
    const down = v(0, ridge - 0.05, 0),
      e = v(0, ridge - 1.72, s * (D + ov)),
      dir = e.clone().sub(down).normalize(),
      nor = v(0, Math.abs(dir.z), s * Math.abs(dir.y)).normalize();
    const slab = mesh(
      new THREE.BoxGeometry((W + ov) * 2, 0.16, len + 0.2),
      MAT.straw,
      down.clone().add(e).multiplyScalar(0.5).toArray(),
    );
    slab.quaternion.setFromRotationMatrix(
      new THREE.Matrix4().makeBasis(v(1, 0, 0), nor, v(1, 0, 0).cross(nor)),
    );
    g.add(slab);
    for (let row = 0; row < 15; row++)
      for (let i = 0; i < 120; i++) {
        const t = (row + rnd(0, 0.9)) / 15,
          p = down
            .clone()
            .addScaledVector(dir, t * (len + 0.18))
            .addScaledVector(nor, 0.09 + rnd(0, 0.07));
        p.x = rnd(-W - ov - 0.05, W + ov + 0.05);
        const q = p
          .clone()
          .addScaledVector(dir, rnd(0.26, 0.5))
          .addScaledVector(nor, rnd(-0.03, 0.05));
        q.x += rnd(-0.1, 0.1);
        st.span(q, p, rnd(0.016, 0.05), rnd(0.012, 0.03));
      }
    for (let i = 0; i < 9; i++) {
      const x = -W - ov + 0.3 + (i * ((W + ov) * 2 - 0.6)) / 8;
      O.span(
        v(x, ridge + 0.16, -s * 0.12),
        v(x + rnd(-0.1, 0.1), ridge - 1.2, s * (D + ov) * 0.76 + s * 0.12),
        0.026,
      );
    }
  }
  st.build(g);
  // a door for ordinary people, doll-sized next to the household
  B.add(v(-0.28, 0.7, D + 0.02), new THREE.Quaternion(), v(0.62, 1.25, 0.06));
  for (const x of [-0.64, 0.08])
    B.add(v(x, 0.7, D + 0.05), new THREE.Quaternion(), v(0.09, 1.4, 0.12));
  B.add(v(-0.28, 1.42, D + 0.05), new THREE.Quaternion(), v(0.95, 0.11, 0.14));
  g.add(mesh(new THREE.SphereGeometry(0.03, 10, 8), MAT.iron, [-0.08, 0.68, D + 0.08]));
  for (const x of [1.35]) {
    g.add(mesh(new THREE.BoxGeometry(0.44, 0.44, 0.04), MAT.glow, [x, 1.12, D + 0.13]));
    B.add(v(x, 1.12, D + 0.16), new THREE.Quaternion(), v(0.035, 0.46, 0.03));
    B.add(v(x, 1.12, D + 0.16), new THREE.Quaternion(), v(0.46, 0.035, 0.03));
    for (const s of [1, -1]) {
      B.add(v(x + s * 0.38, 1.12, D + 0.15), new THREE.Quaternion(), v(0.26, 0.56, 0.04));
      B.add(v(x, 1.12 + s * 0.29, D + 0.16), new THREE.Quaternion(), v(0.66, 0.09, 0.07));
    }
  }
  // chimney and, where a carved horse should be, a barbell
  const br = new Batch(boxGeo(0.03), MAT.stone);
  for (let i = 0; i < 9; i++)
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2 + (i % 2) * 0.1;
      br.add(
        v(-1.2 + Math.cos(a) * 0.15, ridge - 0.4 + i * 0.13, -0.6 + Math.sin(a) * 0.15),
        new THREE.Quaternion().setFromAxisAngle(v(0, 1, 0), a),
        v(0.12, 0.12, 0.3),
      );
    }
  br.build(g);
  O.build(g);
  B.build(g);
  const bb = barbell([0.3, 0.24], 1.1, 0.03);
  bb.position.set(W + ov, ridge + 0.28, 0);
  bb.rotation.y = 0.35;
  g.add(bb);
  g.add(cyl(v(W + ov, ridge, 0), v(W + ov, ridge + 0.3, 0), 0.03, MAT.old));
  scene.add(g);
  g.userData.chimney = g.localToWorld(v(-1.2, ridge + 0.9, -0.6));
  return g;
}
