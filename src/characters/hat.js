// What somebody wears on the head: a thing built round it, in the measure of the body at rest.
import * as T from "three/tsl";
import { thing } from "../world/thing.js";

export async function addHat(actor, name) {
  const hat = await thing(name, { clearcoat: 0.2, clearcoatRoughness: 0.4 });
  // contact occlusion comes in a small grain, and on smooth lacquer it shows as a grid
  hat.material.outputNode = T.vec4(T.output.rgb, 0.15);
  return actor.onBone("head", hat);
}
