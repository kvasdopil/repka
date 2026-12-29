// Torches tied to the fence. They are there all day and burn when it gets dark, one after another from the hut to the kennel.
import * as THREE from "three/webgpu";
import * as T from "three/tsl";
import { MAT } from "../kit/mats.js";
import { v } from "../kit/random.js";
import { Batch, roughCylinder } from "../kit/shapes.js";
import { G } from "../materials/globals.js";
import { value2 } from "../materials/noise.js";
import { groundH } from "./terrain.js";

/** Where they stand along the fences (index.js), from left to right. */
const PLACES = [
    [-20.4, 3.6],
    [-21, -3],
    [-20, -8.9],
    [-17.6, -9.2],
    [-15.6, -9.5],
    [-7.5, -10.9],
    [-4.9, -11.2],
    [-2.3, -11.5],
    [6.7, -10.9],
    [8.2, -6.4],
    [14.9, -7.5],
    [19, -6.3],
    [21.4, -2],
    [21.9, 2.8],
  ],
  HIGH = 2.05,
  FLAME = 1.3, // metres from the cloth to the tip
  AURA = 2.4; // how much wider than the flame the light in the air around it is

/** Tongues that climb and tear off at the top. A sheet of light that turns to the lens but stays upright. */
function flameMaterial(lit) {
  const { float, mix, smoothstep, vec2, vec3, vec4 } = T,
    at = T.attribute("at", "vec4"), // its foot, and its place in the row from 0 to 1
    q = T.positionGeometry.xy,
    m = new THREE.NodeMaterial();
  Object.assign(m, {
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
    // the alpha of the picture says how much contact shade a surface takes, and fire takes none away
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
  });
  m.vertexNode = T.Fn(() => {
    const on = smoothstep(at.w.mul(0.8), at.w.mul(0.8).add(0.2), lit),
      view = T.cameraViewMatrix
        .mul(
          vec4(
            at.xyz.add(
              vec3(
                0,
                q.y
                  .sub(0.25)
                  .mul(FLAME * 1.5)
                  .mul(on),
                0,
              ),
            ),
            1,
          ),
        )
        .toVar();
    view.x.addAssign(q.x.mul(FLAME * 0.42 * AURA).mul(on));
    return T.cameraProjectionMatrix.mul(view);
  })();
  m.fragmentNode = T.Fn(() => {
    const y = q.y.mul(1.5).sub(0.375).toConst(),
      own = T.varying(at.w.mul(37)).toConst(),
      t = G.time.mul(1.9).add(own).toConst(),
      sway = value2(vec2(own, y.mul(1.7).sub(t.mul(1.3))))
        .sub(0.5)
        .mul(y)
        .mul(1.1),
      x = q.x.mul(AURA).add(sway).toConst(),
      torn = value2(vec2(x.mul(2.6).add(own), y.mul(2.4).sub(t.mul(1.8))))
        .mul(0.65)
        .add(value2(vec2(x.mul(6).sub(own), y.mul(5.5).sub(t.mul(3.1)))).mul(0.35))
        .toConst(),
      // fat above the cloth, a thread at the tip
      wide = smoothstep(0, 0.16, y).mul(y.oneMinus().max(0).pow(0.8)).mul(0.78).add(0.02),
      body = float(1).sub(x.abs().div(wide)).toConst(),
      heat = body.mul(0.9).add(torn.mul(1.15)).sub(y.mul(0.75)).sub(0.32).clamp().toConst(),
      edge = smoothstep(0, 0.12, body).mul(smoothstep(0.02, 0.3, heat)),
      colour = mix(vec3(1.5, 0.22, 0.02), vec3(5.2, 2.6, 0.62), smoothstep(0.12, 0.75, heat));
    const off = vec2(q.x, q.y.sub(0.45).mul(2)).length(),
      aura = vec3(0.5, 0.17, 0.035)
        .mul(smoothstep(0, 1, off).oneMinus().pow(2.4))
        .mul(torn.mul(0.5).add(0.75));
    return vec4(colour.mul(edge).mul(heat.mul(0.9).add(0.25)).add(aura), 0);
  })();
  return m;
}

export function torches(scene) {
  const lit = T.uniform(0),
    poles = new Batch(roughCylinder(8, 3, 0.1, 0.2), MAT.old),
    heads = new Batch(roughCylinder(9, 3, 0.16), MAT.clod),
    at = new Float32Array(PLACES.length * 4);
  PLACES.forEach(([x, z], i) => {
    const y = groundH(x, z),
      lean = [Math.sin(i * 2.4) * 0.13, Math.cos(i * 1.7) * 0.07 + 0.08],
      along = (k) => v(x + lean[0] * k, y + HIGH * k, z + 0.09 + lean[1] * k);
    poles.span(along(0.02), along(0.96), 0.042);
    heads.span(along(0.88), along(1.02), 0.092);
    at.set([...along(0.96).toArray(), i / (PLACES.length - 1)], i * 4);
  });
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute(
    "position",
    new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3),
  );
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute("at", new THREE.InstancedBufferAttribute(at, 4));
  g.instanceCount = PLACES.length;
  const fire = new THREE.Mesh(g, flameMaterial(lit));
  fire.frustumCulled = false;
  fire.renderOrder = 5;
  poles.build(scene);
  heads.build(scene);
  scene.add(fire);
  return {
    lit,
    tops: PLACES.map((_, i) => v(...at.slice(i * 4, i * 4 + 3)).setY(at[i * 4 + 1] + 0.3)),
  };
}
