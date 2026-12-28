// What stands between a lens and a face: the kettlebells, stones, trees and houses of the yard.
import * as THREE from "three";

/** Smaller things hide nobody, bigger ones are the ground and the sky. */
const SMALL = 0.3,
  VAST = 40;

export class Sight {
  /** Call it while the yard is still empty of people. */
  constructor(scene) {
    this.ray = new THREE.Raycaster();
    this.things = [];
    scene.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh || o.geometry.isInstancedBufferGeometry) return;
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      const r = o.geometry.boundingSphere.radius;
      if (r > SMALL && r < VAST) this.things.push(o);
    });
  }

  /** Nothing solid from `a` to the lens at `b`, nor right in front of it. */
  free(a, b) {
    const d = b.clone().sub(a),
      far = d.length() + 0.25;
    this.ray.set(a, d.normalize());
    this.ray.far = far;
    return this.things.every((o) => !shown(o) || !this.ray.intersectObject(o, false).length);
  }
}

function shown(o) {
  for (; o; o = o.parent) if (!o.visible) return false;
  return true;
}
