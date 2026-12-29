// The painted backdrop wrapped around the horizon, melting into a procedural sky above it.
import * as THREE from "three/webgpu";
import * as T from "three/tsl";
import { texture } from "../engine/textures.js";
import { G } from "../materials/globals.js";
import { value2 } from "../materials/noise.js";

const { mix, smoothstep, vec2, vec3 } = T;

const R = 190,
  /** How the painting hangs: radians across and up it, and where straight ahead and the horizon are in it. */
  WIDE = 2.5,
  AHEAD = 0.508,
  TALL = 0.84,
  BELOW = 0.13;

/** Where a spot of the painting hangs in the world; `u` and `v` count from its lower left corner. */
function hung(u, v) {
  const a = (u - AHEAD) * WIDE,
    e = v * TALL - BELOW;
  return new THREE.Vector3(
    Math.sin(a) * Math.cos(e),
    Math.sin(e),
    -Math.cos(a) * Math.cos(e),
  ).multiplyScalar(R);
}
/** The painted sun. The sky does not travel with the lens, so this is a place and not a direction. */
export const SUN = hung(0.247, 0.544);

function skyColour(sunDir) {
  const r = T.positionGeometry.normalize().toConst(),
    m = r.dot(T.uniform(sunDir)).max(0).toConst(),
    uv = vec2(
      T.atan(r.x, r.z.negate()).div(WIDE).add(AHEAD),
      r.y.clamp(-1, 1).asin().add(BELOW).div(TALL),
    ).toConst(),
    // the painting is warm all over; away from the sun its air is cooled
    air = mix(vec3(0.7, 0.96, 1.4), vec3(1.12, 1, 0.88), smoothstep(0.55, 0.97, m)),
    pic = T.texture(texture("backdrop"), vec2(uv.x, uv.y.clamp(0.004, 0.996)))
      .rgb.mul(air)
      .toConst(),
    q = r.xz.div(r.y.abs().add(0.22)).mul(1.5).add(G.time.mul(0.012)).toConst(),
    clouds = value2(q)
      .mul(0.5)
      .add(value2(q.mul(2.3)).mul(0.28))
      .add(value2(q.mul(5.1)).mul(0.15))
      .toConst(),
    high = mix(
      mix(vec3(0.17, 0.17, 0.175), vec3(0.08, 0.11, 0.17), smoothstep(0.2, 1, r.y)),
      vec3(0.25, 0.22, 0.2),
      smoothstep(0.45, 0.8, clouds).mul(0.6),
    );
  return mix(
    pic.mul(pic).mul(0.85).add(pic.mul(0.26)),
    high,
    smoothstep(0.72, 1.02, uv.y.add(clouds.sub(0.5).mul(0.12))),
  ).add(vec3(1, 0.66, 0.34).mul(m.pow(6).mul(0.07).add(m.pow(90).mul(0.35))));
}

export function buildSky(scene, sunDir) {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false });
  m.colorNode = T.Fn(() => skyColour(sunDir))();
  const sky = new THREE.Mesh(new THREE.SphereGeometry(R, 48, 24), m);
  sky.frustumCulled = false;
  scene.add(sky);
  return sky;
}
