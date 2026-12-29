// The lamps of the village disco: four buckets on a barbell between two logs, each with a coloured beam.
import * as THREE from "three/webgpu";
import * as T from "three/tsl";
import { MAT } from "../kit/mats.js";
import { v } from "../kit/random.js";
import { cyl } from "../kit/shapes.js";
import { bucket } from "../world/iron.js";
import { groundH } from "../world/terrain.js";

const COLOURS = [
    [1, 0.1, 0.42],
    [0.12, 0.55, 1],
    [1, 0.62, 0.08],
    [0.2, 1, 0.3],
  ].map((c) => new THREE.Color(...c)),
  HIGH = 5,
  WIDE = 0.3; // radians from the middle of a beam to its edge

/** Light in dusty air: brightest at the lamp, gone at its edges and before it reaches the grass. */
function beamMaterial() {
  const colour = T.uniform(new THREE.Color()),
    m = new THREE.NodeMaterial();
  Object.assign(m, {
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
    // the alpha of the picture says how much contact shade a surface takes, and air takes none away
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
  });
  m.fragmentNode = T.Fn(() => {
    // clamped: a hair past the end the power of a negative number is no number, and the bloom spreads it over the picture
    const down = T.positionGeometry.y.negate().clamp(),
      edge = T.normalView.dot(T.positionViewDirection).abs().clamp().pow(1.6);
    return T.vec4(colour.mul(edge).mul(down.oneMinus().pow(1.7)), 0);
  })();
  m.userData.colour = colour.value;
  return m;
}

export class Spotlights {
  /**
   * `at` is what they light, `z` the line they hang on, `w` half the distance between the logs. The group has the buckets
   * and the beams; the light itself is `lights`, for `Lamps.shine`.
   */
  constructor(at, z, w) {
    this.at = at;
    this.group = new THREE.Group();
    const top = at.y + HIGH;
    for (const x of [at.x - w, at.x + w])
      this.group.add(cyl(v(x, groundH(x, z) - 0.2, z), v(x, top + 0.25, z), 0.13, MAT.bark, 0.1));
    this.group.add(cyl(v(at.x - w - 0.4, top, z), v(at.x + w + 0.4, top, z), 0.05, MAT.iron));
    const cone = new THREE.CylinderGeometry(0.03, Math.tan(WIDE), 1, 40, 1, true).translate(
      0,
      -0.5,
      0,
    );
    this.lamps = COLOURS.map((_, i) => {
      const light = new THREE.SpotLight(0xffffff, 1, 0, WIDE * 1.15, 0.6, 1),
        beam = new THREE.Mesh(cone, beamMaterial()),
        head = bucket(0.2),
        glass = new THREE.Mesh(
          new THREE.CircleGeometry(0.17, 20).rotateX(-Math.PI / 2),
          new THREE.MeshBasicMaterial(),
        );
      glass.position.y = 0.33;
      head.add(glass);
      light.position.set(at.x + w * (i - 1.5) * 0.52, top - 0.3, z + 0.15);
      beam.position.copy(light.position);
      head.position.copy(light.position);
      beam.frustumCulled = false;
      this.group.add(beam, head);
      return { light, beam, head, glass };
    });
  }

  get lights() {
    return this.lamps.map((l) => l.light);
  }

  /**
   * Every bar the colours move on by one lamp. `power` 0 to 1 is how hard they burn, `on` what they light, both for all of
   * them or a list with one for each; `wide` is how far from it they stray.
   */
  update(beat, power, on = this.at, wide = 1) {
    const own = (x, i) => (Array.isArray(x) ? x[i] : x),
      down = new THREE.Vector3(0, -1, 0),
      up = new THREE.Vector3(0, 1, 0),
      way = new THREE.Vector3();
    this.lamps.forEach(({ light, beam, head, glass }, i) => {
      const a = beat * 0.39 + i * 1.7,
        c = COLOURS[(i + Math.floor(beat / 4)) % COLOURS.length],
        at = own(on, i),
        burn = own(power, i);
      light.target.position.set(
        at.x + Math.sin(a) * 2.3 * wide,
        at.y + 0.6,
        at.z + Math.cos(a * 1.31) * 1.9 * wide,
      );
      for (const o of [light, light.target]) o.updateMatrixWorld();
      way.copy(light.target.position).sub(light.position);
      const far = way.length() * 1.12;
      way.normalize();
      beam.quaternion.setFromUnitVectors(down, way);
      beam.scale.setScalar(far);
      head.quaternion.setFromUnitVectors(up, way);
      light.color.copy(c);
      light.intensity = 190 * burn;
      beam.material.userData.colour.copy(c).multiplyScalar(0.5 * burn);
      glass.material.color.copy(c).multiplyScalar(9 * burn);
    });
  }
}
