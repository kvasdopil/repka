// Gym gear is huge; buckets are not.
import * as THREE from "three";
import { MAT } from "../kit/mats.js";
import { v } from "../kit/random.js";
import { cyl, mesh } from "../kit/shapes.js";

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
export function kettlebell(r = 0.3, mat = MAT.iron) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.SphereGeometry(r, 32, 24), mat, [0, r * 0.92, 0], [1, 0.96, 1]));
  const h = mesh(
    new THREE.TorusGeometry(r * 0.56, r * 0.15, 14, 32, Math.PI * 1.25).rotateZ(-Math.PI * 0.125),
    mat,
    [0, r * 1.82, 0],
  );
  g.add(h);
  return g;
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
