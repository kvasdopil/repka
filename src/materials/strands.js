import * as THREE from "three";
import * as T from "three/tsl";
import { G } from "./globals.js";
import { keyOnHair } from "./keylight.js";
import { LitMaterial } from "./lit.js";

const { mix, smoothstep, uniform, vec3 } = T;
const tang = T.attribute("tang", "vec3"),
  st = T.attribute("st", "vec3"),
  t = st.y,
  rand = st.z;

/** Ribbon strands that always face the lens. geometry: position, tang, side(x)/t(y)/rand(z), normal */
export function strandMaterial({
  color,
  tip = color,
  width = 0.004,
  rough = 0.5,
  back = 1.6,
  sway = 1,
  shine = 0,
}) {
  const U = { uSway: uniform(new THREE.Vector3()) },
    root = uniform(new THREE.Color(...color)),
    end = uniform(new THREE.Color(...tip)),
    own = uniform(new THREE.Vector4(width, sway, back * 0.3, shine));
  const m = new LitMaterial({
    roughness: rough,
    side: THREE.DoubleSide,
    mask: 0.25, // contact occlusion turns single hairs into noise
    move() {
      const k = t.mul(t).mul(own.y).toConst(),
        time = G.time,
        drift = vec3(
          time.mul(1.7).add(rand.mul(9)).add(T.positionGeometry.y.mul(5)).sin(),
          time.mul(2.3).add(rand.mul(17)).sin().mul(0.3),
          time.mul(1.3).add(rand.mul(13)).cos(),
        );
      const p = T.positionGeometry
        .add(U.uSway.mul(k))
        .add(drift.mul(k.mul(0.035).mul(G.wind)))
        .toConst();
      const eye = T.modelWorldMatrixInverse.mul(T.vec4(T.cameraPosition, 1)).xyz,
        across = T.cross(tang, p.sub(eye)).add(1e-5).normalize(),
        w = t.mul(t).mul(-0.75).add(1).mul(rand.mul(0.8).add(0.6)).mul(own.x);
      return p.add(across.mul(st.x).mul(w));
    },
    paint() {
      T.diffuseColor.rgb.assign(
        mix(root, end, t)
          .mul(rand.mul(0.75).add(0.55))
          .mul(smoothstep(0, 0.35, t).mul(0.55).add(0.45)),
      );
    },
    lit(sun) {
      const { out, L, S, V, NL, NV } = sun,
        bk = V.negate().dot(L).max(0),
        W = mix(S, vec3(S.dot(vec3(0.4, 0.4, 0.2))), 0.5).mul(vec3(1.04, 0.92, 0.98));
      out.directDiffuse.mulAssign(0.3);
      out.directDiffuse.addAssign(
        W.mul(T.diffuseColor.rgb).mul(
          bk
            .pow(1.5)
            .mul(own.z)
            .mul(NV.oneMinus().pow(2).mul(0.94).add(0.06))
            .add(smoothstep(-0.2, 0.7, NL).mul(0.14))
            .add(0.035),
        ),
      );
      out.directSpecular.mulAssign(0.6);
      if (shine) keyOnHair(sun, own.w);
    },
  });
  m.normalNode = T.normalViewGeometry; // both sides of a ribbon are the same hair
  m.userData.U = U;
  return m;
}
