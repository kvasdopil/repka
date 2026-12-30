// Things with a mesh and three pictures of their own: made by a generator and slimmed by tools/thing.py, or built by a script, as the goose's helmet is by tools/shlem.py.
import * as THREE from "three";
import { loadModel } from "../engine/loader.js";
import { texture } from "../engine/textures.js";

/** One unit high, on its feet, front to +z; what somebody wears is in the measure of his body. `look` goes to the material. */
export async function thing(name, look = {}) {
  const pic = (kind, srgb = false) => texture(`${name}-${kind}`, { repeat: false, srgb }),
    pics = [pic("color", true), pic("normal"), pic("surface")],
    [map, normalMap, surface] = pics,
    { parts } = await loadModel(name);
  await Promise.all(pics.map((t) => t.userData.ready));
  const m = new THREE.Mesh(
    parts[0].g,
    new THREE.MeshPhysicalMaterial({
      map,
      normalMap,
      aoMap: surface,
      roughnessMap: surface,
      metalnessMap: surface,
      metalness: 1,
      ...look,
    }),
  );
  m.castShadow = m.receiveShadow = true;
  return m;
}
