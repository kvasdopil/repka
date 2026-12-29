// A hut far too small for its owners.
import * as THREE from "three";
import { MAT } from "../kit/mats.js";
import { reseed, rnd, v } from "../kit/random.js";
import { Batch, boxGeo, cyl, mesh, roughCylinder } from "../kit/shapes.js";
import { barbell } from "./iron.js";
import { groundH } from "./terrain.js";
import { thing } from "./thing.js";

/** To the top of the chimney. Everything below is counted in shares of it. */
const HIGH = 4.72;

export async function izba(scene, at, yaw) {
  const g = new THREE.Group(),
    house = await thing("izba"),
    k = (x, y, z) => v(x, y, z).multiplyScalar(HIGH);
  // its front wall stands where the yard expects one
  g.position.copy(at).add(v(Math.sin(yaw), 0, Math.cos(yaw)).multiplyScalar(0.35));
  g.position.y = groundH(at.x, at.z) - 0.05;
  g.rotation.y = yaw;
  house.scale.setScalar(HIGH);
  g.add(house);
  // the light between the bars of the window and its painted panes
  g.add(
    mesh(
      new THREE.PlaneGeometry(0.105 * HIGH, 0.105 * HIGH),
      MAT.glow,
      k(0.274, 0.292, 0.2835).toArray(),
    ),
  );
  // a floor, for those who look up at it; and a hatch, because Ded carries the house on his neck and his face has to be seen
  const floor = new Batch(roughCylinder(12, 4, 0.05), MAT.log),
    cellar = new Batch(boxGeo(), MAT.old),
    [W, BACK, FRONT, DEEP] = [0.75, -0.6, 1.12, 1.15],
    board = (x, y, z, ...size) => cellar.add(v(x, y, z), new THREE.Quaternion(), v(...size));
  reseed(21);
  for (let i = 0; i < 12; i++) {
    const z = (i * 0.05 - 0.28) * HIGH,
      r = 0.027 * HIGH,
      a = v((-0.57 + rnd(-0.01, 0.01)) * HIGH, 0, z),
      b = v((0.56 + rnd(-0.01, 0.01)) * HIGH, 0, z);
    if (z > BACK && z < FRONT) {
      floor.span(a, v(-W, 0, z), r);
      floor.span(v(W, 0, z), b, r);
    } else floor.span(a, b, r);
  }
  for (const s of [1, -1]) board(s * W, DEEP / 2, (BACK + FRONT) / 2, 0.08, DEEP, FRONT - BACK);
  for (const z of [BACK, FRONT]) board(0, DEEP / 2, z, W * 2, DEEP, 0.08);
  board(0, DEEP, (BACK + FRONT) / 2, W * 2, 0.08, FRONT - BACK);
  floor.build(g);
  cellar.build(g);
  // where a carved horse should be, a barbell
  const bb = barbell([0.3, 0.24], 1.1, 0.03),
    ridge = k(0.555, 0.85, 0);
  bb.position.copy(ridge).add(v(0, 0.3, 0));
  bb.rotation.y = 0.35;
  g.add(bb, cyl(ridge, bb.position, 0.03, MAT.old));
  scene.add(g);
  return g;
}
