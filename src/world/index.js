// Assembles the yard.
import * as THREE from "three";
import { turnipLeaves } from "../characters/leaves.js";
import { loadModel } from "../engine/loader.js";
import { MAT } from "../kit/mats.js";
import { reseed, v } from "../kit/random.js";
import { surfaceMaterial } from "../materials/surface.js";
import { barn } from "./barn.js";
import { fence } from "./fence.js";
import { grass } from "./grass.js";
import { buildGround, scatterStones } from "./ground.js";
import { growth } from "./growth.js";
import { izba } from "./izba.js";
import { LIMBS, straighten } from "./limbs.js";
import { props } from "./props.js";
import { buildSky } from "./sky.js";
import { torches } from "./torches.js";
import { groundH, SPOT } from "./terrain.js";

/** A static sculpt with its baked occlusion; one that has a skeleton gets its bark along it. */
async function rock(name, mat) {
  const { parts } = await loadModel(name),
    g = LIMBS[name] ? straighten(parts[0].g, LIMBS[name]()) : parts[0].g;
  const m = new THREE.Mesh(g, mat);
  m.castShadow = m.receiveShadow = true;
  return m;
}

export async function buildWorld(scene, sunDir) {
  const W = { solids: [], hot: {} };
  W.ground = buildGround(scene);
  scatterStones(scene);
  W.grass = grass(scene, 95000);
  // crags
  const gora = await rock(
    "gora",
    surfaceMaterial({
      a: [0.055, 0.055, 0.05],
      b: [0.17, 0.16, 0.13],
      scale: 2.6,
      bump: 0.012,
      moss: 0.5,
      tex: "rock",
      tiles: [1.1, 1.1, 1.1],
      gain: 0.16,
    }),
  );
  gora.scale.setScalar(17);
  gora.position.set(23, 9, -47);
  gora.rotation.y = -0.15;
  gora.castShadow = false;
  scene.add(gora);
  W.hot.gora = gora;
  const roots = await rock("roots", MAT.bark);
  roots.position.set(4.5, 0.6, -18.5);
  roots.rotation.y = -0.08;
  scene.add(roots);
  const bar = await rock("perekladina", MAT.bark);
  bar.position.copy(SPOT.bar);
  bar.position.y = groundH(SPOT.bar.x, SPOT.bar.z);
  scene.add(bar);
  W.bar = bar;
  growth(scene);
  W.izba = await izba(scene, SPOT.izba, 0.32);
  W.barn = barn(scene, SPOT.barn, -0.24);
  reseed(41);
  fence(scene, [v(-20, 0, -9), v(-15.6, 0, -9.6)]);
  fence(scene, [v(-7.6, 0, -11), v(-2.2, 0, -11.6)], 0.9);
  fence(scene, [v(6.6, 0, -11), v(8.0, 0, -8.8), v(8.3, 0, -6.2)], 1.05);
  fence(scene, [v(14.8, 0, -7.6), v(19, 0, -6.4), v(21.5, 0, -2), v(22, 0, 3)], 1.0);
  fence(scene, [v(-20, 0, -9), v(-21, 0, -3), v(-20.4, 0, 4)], 0.9);
  // the bed with the leaves; the head under them comes with the turnip herself (characters/nape.js)
  const t = (W.turnip = new THREE.Group()),
    lv = turnipLeaves(1.05);
  lv.position.y = 0.32;
  t.add(lv);
  t.position.copy(SPOT.turnip);
  t.position.y = groundH(SPOT.turnip.x, SPOT.turnip.z) + 0.07;
  t.scale.setScalar(0.8);
  scene.add(t);
  W.leaves = lv;
  W.hot.turnip = t;
  await props(W, scene, rock);
  W.sky = buildSky(scene, sunDir);
  W.glow = MAT.glow;
  W.torches = torches(scene);
  return W;
}
