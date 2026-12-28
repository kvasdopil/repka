// The painted backdrop wrapped around the horizon, melting into a procedural sky above it.
import * as THREE from "three/webgpu";
import * as T from "three/tsl";
import { texture } from "../engine/textures.js";
import { G } from "../materials/globals.js";
import { value2 } from "../materials/noise.js";

const { mix, smoothstep, vec2, vec3 } = T;

function skyColour(sunDir) {
  const r = T.positionGeometry.normalize().toConst(),
    m = r.dot(T.uniform(sunDir)).max(0).toConst(),
    uv = vec2(
      T.atan(r.x, r.z.negate()).div(2.5).add(0.508),
      r.y.clamp(-1, 1).asin().add(0.13).div(0.84),
    ).toConst(),
    pic = T.texture(texture("backdrop"), vec2(uv.x, uv.y.clamp(0.004, 0.996))).rgb.toConst(),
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
  const sky = new THREE.Mesh(new THREE.SphereGeometry(190, 48, 24), m);
  sky.frustumCulled = false;
  scene.add(sky);
  return sky;
}
