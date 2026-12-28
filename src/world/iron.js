// Gym gear is huge; buckets are not.
import * as THREE from "three";
import { MAT } from "../kit/mats.js";
import { v } from "../kit/random.js";
import { cyl, mesh } from "../kit/shapes.js";
import { thing } from "./thing.js";

/** The radius of the ball in a bell one unit high. */
const BALL = 0.36;

export function plateGeo(r = 0.5, t = 0.12) {
  const p = [
    [0.07, -t * 0.7],
    [r * 0.32, -t * 0.7],
    [r * 0.36, -t * 0.32],
    [r * 0.8, -t * 0.32],
    [r * 0.85, -t],
    [r * 0.97, -t],
    [r, -t * 0.7],
    [r, t * 0.7],
    [r * 0.97, t],
    [r * 0.85, t],
    [r * 0.8, t * 0.32],
    [r * 0.36, t * 0.32],
    [r * 0.32, t * 0.7],
    [0.07, t * 0.7],
    [0.07, -t * 0.7],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  return new THREE.LatheGeometry(p, 48).rotateZ(Math.PI / 2);
}
/** A copy of a ready plate for one end of the bar, each turned its own way. */
function ready(plate, R, side) {
  const o = plate.clone();
  o.geometry = plate.geometry
    .clone()
    .translate(0, -0.5, 0)
    .rotateZ(R * 40 + side)
    .rotateY((side * Math.PI) / 2);
  o.scale.setScalar(R * 2);
  return o;
}
/** `mat`: what the plates are of, or a plate itself, one unit high and facing z (thing.js). */
export function barbell(rs = [0.5], len = 3, r = 0.035, mat = MAT.iron) {
  const g = new THREE.Group();
  g.add(cyl(v(-len / 2, 0, 0), v(len / 2, 0, 0), r, MAT.steel));
  let x = len / 2 - 0.15 * len * 0.4;
  for (const R of rs) {
    const t = mat.isMesh ? R * 0.2 : R * 0.11;
    for (const s of [1, -1]) {
      const o = mat.isMesh ? ready(mat, R, s) : mesh(plateGeo(R, t), mat);
      o.position.x = s * (x - t);
      g.add(o);
    }
    x -= t * 2.1;
  }
  return g;
}
let cast;
/** One bell from Tripo in three metals. Everybody lifts the same casting, so it is loaded once, before the first `kettlebell`. */
export async function castKettlebells() {
  const { geometry, material } = await thing("chugun"),
    coat = (look) => Object.assign(material.clone(), look);
  cast = {
    geometry,
    iron: coat({ color: new THREE.Color(1.5, 1.45, 1.4), roughness: 0.8 }),
    rust: coat({ color: new THREE.Color(2.3, 1.05, 0.55), metalness: 0.6 }),
    // the picture is black iron; gold keeps only its dents and its shade
    gold: coat({
      color: new THREE.Color(1.0, 0.64, 0.19),
      map: null,
      roughnessMap: null,
      metalnessMap: null,
      roughness: 0.28,
    }),
  };
}
/** `r`: the radius of the ball; `metal`: iron, rust or gold. */
export function kettlebell(r = 0.3, metal = "iron") {
  const m = new THREE.Mesh(cast.geometry, cast[metal]);
  m.castShadow = m.receiveShadow = true;
  m.scale.setScalar(r / BALL);
  return m;
}
export function bucket(r = 0.15) {
  const g = new THREE.Group();
  g.add(
    mesh(new THREE.CylinderGeometry(r, r * 0.78, r * 1.9, 18, 1, true), MAT.log, [0, r * 0.95, 0]),
  );
  MAT.log.side = THREE.DoubleSide;
  for (const y of [0.45, 1.5])
    g.add(
      mesh(
        new THREE.TorusGeometry(r * (0.82 + y * 0.1), r * 0.05, 6, 24).rotateX(Math.PI / 2),
        MAT.rust,
        [0, r * y, 0],
      ),
    );
  g.add(mesh(new THREE.TorusGeometry(r, r * 0.04, 6, 20, Math.PI), MAT.iron, [0, r * 1.85, 0]));
  g.add(
    mesh(new THREE.CircleGeometry(r * 0.9, 18).rotateX(-Math.PI / 2), MAT.steel, [0, r * 1.5, 0]),
  );
  return g;
}
