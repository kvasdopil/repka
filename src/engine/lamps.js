// Spot lamps that every surface knows from the start. One more light in the scene changes the shaders of everything, and a
// phone stands still for seconds until it has built them; these are in the shaders already and cost nothing while there
// are none of them.
import * as THREE from "three/webgpu";
import SpotLightDataNode from "three/addons/tsl/lighting/data/SpotLightDataNode.js";

const MOST = 4;

export class Lamps extends THREE.Light {
  constructor(renderer) {
    super();
    if (!renderer.library.getLightNodeClass(Lamps)) renderer.library.addLight(LampsNode, Lamps);
    this.data = new SpotLightDataNode(MOST);
  }

  /** What burns whenever nobody asks for a show. */
  always(lights) {
    this.own = lights;
    if (!this.show?.length) this.data.setLights(lights);
  }

  /** `lights` are three's spot lights. They stay out of the scene, and whoever moves them updates their matrices. */
  shine(lights) {
    this.show = lights;
    this.data.setLights(lights.length ? lights : (this.own ?? []));
  }
}

/** What stands in a shader for all of them together. */
class LampsNode extends THREE.AnalyticLightNode {
  static get type() {
    return "LampsNode";
  }

  setup(builder) {
    this.light.data.build(builder);
  }
}
