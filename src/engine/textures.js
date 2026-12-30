// Painted textures, decoded once from the data URIs in art/, or in art-small/ on a phone.
import * as THREE from "three";
import { bytes } from "./bytes.js";
import { came } from "./came.js";

const cache = {};

/** An address for a picture that is not the picture itself: a data URI would stay in the memory for as long as the texture does. */
function take(name) {
  const [, type, data] = /^data:([^;]+);base64,(.*)$/s.exec(globalThis.REPKA_ART[name]);
  delete globalThis.REPKA_ART[name];
  return URL.createObjectURL(new Blob([bytes(data)], { type }));
}

let land = () => {};
/** `f` gets every picture as soon as it is there, to lay it on the card: in one go with the first frame they would stop the page for a second. */
export const onPicture = (f) => {
  land = f;
};

export function texture(name, { repeat = true, srgb = true } = {}) {
  if (cache[name]) return cache[name];
  const t = (cache[name] = new THREE.Texture());
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = t.wrapT = repeat ? THREE.MirroredRepeatWrapping : THREE.ClampToEdgeWrapping;
  t.anisotropy = 8;
  t.userData.ready = new Promise((done) => {
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(img.src);
      t.image = img;
      t.needsUpdate = true;
      land(t);
      done(t);
    };
    img.onerror = () => done(t);
    came("art", name).then(() => {
      img.src = take(name);
    });
  });
  return t;
}

/** Resolves when everything asked for so far has been decoded. */
export const texturesReady = () => Promise.all(Object.values(cache).map((t) => t.userData.ready));
