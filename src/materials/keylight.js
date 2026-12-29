// The film light a person carries along: a warm key from the front and a cold rim from behind.
// The sun stands behind everybody, so without it a face is a dark hole between white hair and shoulders.
// Directions are in the lens's space: whatever the camera does, the key is up on its right and the sun keeps the left edge.
import * as THREE from "three";
import { diffuseColor, mix, smoothstep, uniform, vec3 } from "three/tsl";

const V3 = THREE.Vector3;
/** `key` and `rim` change with the hour (world/daytime.js). */
export const DAY = {
  dir: new V3(0.62, 0.62, 0.55),
  key: [2.5, 1.86, 1.36],
  rim: [0.5, 0.72, 1.05],
};
const HELL = { dir: new V3(0.42, -0.62, 0.62), key: [3.6, 0.92, 0.24], rim: [2.6, 0.42, 0.1] }; // from below, as from a furnace

export const KEY = {
  uKeyD: uniform(new V3().copy(DAY.dir).normalize()),
  uKeyC: uniform(new THREE.Color(...DAY.key)),
  uRimD: uniform(new V3(0.86, 0.3, -0.42).normalize()),
  uRimC: uniform(new THREE.Color(...DAY.rim)),
};

/** `hell` 0 to 1 takes the light from the shoulder of the operator down into the furnace; `sun` dims it with the day. */
export function keyLight(hell, sun = 1) {
  const mix = (a, b) => a.map((x, i) => (x + (b[i] - x) * hell) * sun);
  KEY.uKeyD.value.lerpVectors(DAY.dir, HELL.dir, hell).normalize();
  KEY.uKeyC.value.setRGB(...mix(DAY.key, HELL.key));
  KEY.uRimC.value.setRGB(...mix(DAY.rim, HELL.rim));
}

/** On skin, `skin` of it, with baked occlusion `ao`. */
export function keyOnSkin({ out, N, NV, lamp }, { shine, skin, ao }) {
  const { uKeyD, uKeyC, uRimD, uRimC } = KEY,
    cut = mix(0.22, 1, ao.mul(ao)).mul(shine).toConst(); // the cuts between muscles stay dark: this light has no shadows of its own
  lamp(uKeyD, uKeyC.mul(cut));
  const kw = N.dot(uKeyD).toConst(); // light that went through the skin and came out red past the edge of the shadow
  out.directDiffuse.addAssign(
    uKeyC
      .mul(cut)
      .mul(diffuseColor.rgb)
      .mul(vec3(1, 0.38, 0.22))
      .mul(
        smoothstep(-0.45, 0.15, kw)
          .mul(smoothstep(0, 0.5, kw).oneMinus())
          .mul(0.16)
          .mul(skin),
      ),
  );
  out.directSpecular.addAssign(
    uRimC.mul(cut).mul(
      NV.oneMinus()
        .pow(2.6)
        .mul(smoothstep(-0.1, 0.7, N.dot(uRimD)))
        .mul(0.55),
    ),
  );
}

export function keyOnHair({ out, N }, shine) {
  const { uKeyD, uKeyC, uRimD, uRimC } = KEY;
  out.directDiffuse.addAssign(
    diffuseColor.rgb
      .mul(shine)
      .mul(
        uKeyC
          .mul(smoothstep(-0.3, 0.8, N.dot(uKeyD)).mul(0.085).add(0.035))
          .add(uRimC.mul(smoothstep(0.1, 0.9, N.dot(uRimD)).mul(0.16))),
      ),
  );
}

/** White skin and hair in the low sun: the brighter the light, the more of it is taken away, so that the shape stays. */
export function soothe({ directDiffuse, directSpecular }, k) {
  for (const light of [directDiffuse, directSpecular]) light.divAssign(light.mul(k).add(1));
}
