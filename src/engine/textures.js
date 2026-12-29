// Painted textures, decoded once from the data URIs in art.js, or in art-small.js on a phone.
import * as THREE from "three";

const cache = {};

export function texture(name, { repeat = true, srgb = true } = {}) {
  if (cache[name]) return cache[name];
  const t = (cache[name] = new THREE.Texture());
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = t.wrapT = repeat ? THREE.MirroredRepeatWrapping : THREE.ClampToEdgeWrapping;
  t.anisotropy = 8;
  t.userData.ready = new Promise((done) => {
    const img = new Image();
    img.onload = () => {
      t.image = img;
      t.needsUpdate = true;
      done(t);
    };
    img.onerror = () => done(t);
    img.src = globalThis.REPKA_ART?.[name] ?? "";
  });
  return t;
}

/** Resolves when everything asked for so far has been decoded. */
export const texturesReady = () => Promise.all(Object.values(cache).map((t) => t.userData.ready));
