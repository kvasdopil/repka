import * as THREE from "three";
import { MAT } from "../kit/mats.js";
import { reseed, rnd, v } from "../kit/random.js";
import { Batch, boxGeo, mesh, roughCylinder } from "../kit/shapes.js";
import { groundH } from "./terrain.js";

export function barn(scene, at, yaw) {
  const g = new THREE.Group();
  g.position.copy(at);
  g.position.y = groundH(at.x, at.z) - 0.1;
  g.rotation.y = yaw;
  const B = new Batch(boxGeo(0.03), MAT.old),
    roof = new Batch(boxGeo(0.03), MAT.old), // apart from the walls: one day it leaves without them
    O = new Batch(roughCylinder(9, 3, 0.1), MAT.old),
    I = new THREE.Quaternion();
  reseed(33);
  const W = 2.9,
    D = 2.0,
    tilt = () => new THREE.Quaternion().setFromAxisAngle(v(0, 0, 1), rnd(-0.03, 0.03));
  for (let x = -W; x < W; x += 0.235)
    for (const s of [1, -1]) {
      if (s === 1 && Math.abs(x) < 0.9) continue;
      const h = 2.6 + rnd(-0.15, 0.35);
      B.add(v(x, h / 2, s * D + rnd(-0.03, 0.03)), tilt(), v(0.215, h, 0.05));
    }
  for (let z = -D; z < D; z += 0.235)
    for (const s of [1, -1]) {
      const h = 2.6 + (1 - Math.abs(z) / D) * 1.25 + rnd(-0.1, 0.25);
      B.add(v(s * W + rnd(-0.03, 0.03), h / 2, z), tilt(), v(0.05, h, 0.215));
    }
  for (const s of [1, -1])
    for (let x = -W - 0.5; x < W + 0.5; x += 0.26) {
      const a = v(x + rnd(-0.04, 0.04), 4.05 + rnd(-0.05, 0.25), -s * 0.1),
        b = v(x + rnd(-0.08, 0.08), 2.5 + rnd(-0.35, 0.05), s * (D + 0.6)),
        d = b.clone().sub(a),
        l = d.length();
      if (rnd() < 0.05) continue;
      roof.add(
        a.clone().add(b).multiplyScalar(0.5),
        new THREE.Quaternion().setFromUnitVectors(v(0, 0, 1), d.normalize()),
        v(0.235, 0.05, l),
      );
    }
  for (const x of [-W, W, -0.95, 0.95])
    for (const s of [1, -1]) O.span(v(x, 0, s * D), v(x + rnd(-0.05, 0.05), 2.9, s * D), 0.12);
  for (const s of [1, -1]) O.span(v(-W - 0.4, 2.6, s * D), v(W + 0.4, 2.6, s * D), 0.11);
  g.add(
    mesh(new THREE.BoxGeometry(1.8, 2.5, 0.05), new THREE.MeshBasicMaterial({ color: 0x030202 }), [
      0,
      1.25,
      D - 0.6,
    ]),
  );
  B.build(g);
  O.build(g);
  g.userData.roof = roof.build(g);
  void I;
  scene.add(g);
  return g;
}
