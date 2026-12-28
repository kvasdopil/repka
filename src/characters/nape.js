// All that anybody sees of the turnip until the last pull: the top of her head, from behind.
import * as THREE from "three";

const CUT = 1.34, // under her shoulders, which the pull must not lift out of the ground
  SIZE = 3;

/** Where she looks: away from the player, but not straight away, or the furrow of her spine cuts the hump in two. */
export const AWAY = -2.05;

/** Her own body from the shoulders up, without its bones. The crown comes to where `leaves` grow. */
export function nape({ meshes: [body], meta }, leaves) {
  const { attributes, index } = body.geometry,
    g = new THREE.BufferGeometry(),
    kept = [];
  for (const [name, a] of Object.entries(attributes))
    if (!name.startsWith("skin")) g.setAttribute(name, a);
  for (let i = 0; i < index.count; i += 3) {
    const tri = [0, 1, 2].map((k) => index.getX(i + k));
    if (tri.every((k) => attributes.position.getY(k) > CUT)) kept.push(...tri);
  }
  g.setIndex(kept);
  g.computeBoundingSphere();
  const m = new THREE.Mesh(g, body.material),
    [, y, z] = meta.crown;
  m.castShadow = m.receiveShadow = true;
  m.scale.setScalar(SIZE);
  m.rotation.y = AWAY;
  m.position.set(0, -y, -z).applyEuler(m.rotation).multiplyScalar(SIZE).add(leaves.position);
  return m;
}
