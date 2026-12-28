// The film light a person carries along: a warm key from the front and a cold rim from behind.
// The sun stands behind everybody, so without it a face is a dark hole between white hair and shoulders.
// Directions are in the lens's space: whatever the camera does, the key is up on its right and the sun keeps the left edge.
import * as THREE from "three";

const V3 = THREE.Vector3;
const DAY = { dir: new V3(0.62, 0.62, 0.55), key: [2.5, 1.86, 1.36], rim: [0.5, 0.72, 1.05] },
  HELL = { dir: new V3(0.42, -0.62, 0.62), key: [3.6, 0.92, 0.24], rim: [2.6, 0.42, 0.1] }; // from below, as from a furnace

export const KEY = {
  uKeyD: { value: new V3().copy(DAY.dir).normalize() },
  uKeyC: { value: new THREE.Color(...DAY.key) },
  uRimD: { value: new V3(0.86, 0.3, -0.42).normalize() },
  uRimC: { value: new THREE.Color(...DAY.rim) },
};

/** `hell` 0 to 1 takes the light from the shoulder of the operator down into the furnace; `sun` dims it with the day. */
export function keyLight(hell, sun = 1) {
  const mix = (a, b) => a.map((x, i) => (x + (b[i] - x) * hell) * sun);
  KEY.uKeyD.value.lerpVectors(DAY.dir, HELL.dir, hell).normalize();
  KEY.uKeyC.value.setRGB(...mix(DAY.key, HELL.key));
  KEY.uRimC.value.setRGB(...mix(DAY.rim, HELL.rim));
}

export const KEY_HEAD = `uniform vec3 uKeyD,uKeyC,uRimD,uRimC; uniform float uShine;`;

/** For lit materials with N·V in `NV`, view vector in `V` and baked occlusion in `ao`. */
export const KEY_SKIN = `
  if(uShine>0.){ float cut=mix(.22,1.,ao*ao); // the cuts between muscles stay dark: this light has no shadows of its own
    IncidentLight k; k.visible=true; k.direction=uKeyD; k.color=uKeyC*uShine*cut;
    RE_Direct(k,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
    float kw=dot(normal,uKeyD); // light that went through the skin and came out red past the edge of the shadow
    reflectedLight.directDiffuse += uKeyC*uShine*cut*diffuseColor.rgb*vec3(1.,.38,.22)*smoothstep(-.45,.15,kw)*(1.-smoothstep(0.,.5,kw))*.16*skin;
    reflectedLight.directSpecular += uRimC*uShine*cut*pow(1.-NV,2.6)*smoothstep(-.1,.7,dot(normal,uRimD))*.55; }`;

export const KEY_HAIR = `
  reflectedLight.directDiffuse += diffuseColor.rgb*uShine*(uKeyC*(.035+.085*smoothstep(-.3,.8,dot(normal,uKeyD)))+uRimC*.16*smoothstep(.1,.9,dot(normal,uRimD)));`;
