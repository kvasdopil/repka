// Locks of fur grown on a painted body, on top of what the skin or the coat already shows.
import * as THREE from "three";
import { tuftMaterial } from "../materials/tuft.js";
import { onTriangles } from "./fuzz.js";
import { rnd } from "./ribbons.js";

const V3 = THREE.Vector3;
const HAIRS = 9, // in a lock
  JOINTS = 3; // where a hair bends

/** One lock: flat hairs, each a strip that ends in a point. */
function lock() {
  const at = [],
    index = [];
  for (let h = 0; h < HAIRS; h++) {
    // spread evenly over a round patch
    const r = Math.sqrt((h + 0.5) / HAIRS),
      a = h * 2.4,
      from = at.length / 4;
    for (let j = 0; j < JOINTS; j++)
      for (const side of [-1, 1]) at.push(r * Math.cos(a), r * Math.sin(a), j / JOINTS, side);
    at.push(r * Math.cos(a), r * Math.sin(a), 1, 0);
    for (let j = 0; j < JOINTS - 1; j++) {
      const k = from + j * 2;
      index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
    const k = from + (JOINTS - 1) * 2;
    index.push(k, k + 1, k + 2);
  }
  return { at, index };
}

/**
 * Grows `count` locks on a part of a body. `comb(p, n, i, way)` looks at a place on the skin and its nearest corner,
 * turns `way` the way the hair goes there and returns its length, or 0 where nothing grows.
 */
export function addTufts(actor, part, { count, comb, near = 1.7 * actor.scale, ...look }) {
  const from = part.geometry,
    A = from.attributes,
    pick = onTriangles(from),
    // eight buffers are all a card has to take
    place = new Float32Array(count * 3),
    normal = new Float32Array(count * 3),
    tangent = new Float32Array(count * 4),
    copies = ["aux", "acol", "skinIndex", "skinWeight"].map((name) => {
      const a = A[name];
      return { name, a, to: new a.array.constructor(count * a.itemSize) };
    }),
    p = new V3(),
    n = new V3(),
    way = new V3();
  let grown = 0;
  for (let tries = count * 30; grown < count && tries > 0; tries--) {
    const i = pick(p, n),
      long = comb(p, n, i, way);
    if (!long) continue;
    way.addScaledVector(n, -way.dot(n));
    if (way.lengthSq() < 1e-6) continue;
    way.normalize();
    // nobody combs an animal: the locks swirl a little, neighbours the same way
    const a =
      0.4 * Math.sin(p.x * 23 + p.y * 17 + 1) + 0.3 * Math.sin(p.z * 31 - p.y * 13 + p.x * 9);
    way.applyAxisAngle(n, a);
    p.toArray(place, grown * 3);
    n.toArray(normal, grown * 3);
    tangent.set([way.x, way.y, way.z, long], grown * 4);
    for (const { a, to } of copies)
      for (let k = 0; k < a.itemSize; k++) to[grown * a.itemSize + k] = a.array[i * a.itemSize + k];
    grown++;
  }
  const g = new THREE.InstancedBufferGeometry(),
    { at, index } = lock(),
    put = (name, array, size, norm) =>
      g.setAttribute(name, new THREE.InstancedBufferAttribute(array, size, norm));
  put("position", place, 3);
  put("normal", normal, 3);
  put("tangent", tangent, 4);
  for (const { name, a, to } of copies) put(name, to, a.itemSize, a.normalized);
  g.setAttribute("blade", new THREE.Float32BufferAttribute(at, 4));
  g.setIndex(index);
  g.instanceCount = grown;
  const material = tuftMaterial({ U: actor.U, count: grown, mild: actor.look.mild, ...look }),
    m = new THREE.SkinnedMesh(g, material),
    shown = material.userData.uShown.value,
    here = new V3(),
    eye = new V3();
  m.receiveShadow = true;
  m.frustumCulled = false;
  m.bind(actor.rig.skeleton, new THREE.Matrix4());
  /** Of all the locks, how many are drawn at most. */
  m.userData.share = 1;
  m.onBeforeRender = (_, __, camera) => {
    // the further away, the fewer and the wider: a hair has to cover a pixel anyway
    here.setFromMatrixPosition(actor.rig.b.chest.matrixWorld);
    const d =
        (eye.setFromMatrixPosition(camera.matrixWorld).distanceTo(here) * 2.6) /
        camera.projectionMatrix.elements[5],
      part = Math.min(1, Math.max(0.08, (near / d) ** 1.5)) * m.userData.share;
    g.instanceCount = Math.max(1, Math.ceil(grown * part));
    shown.set(g.instanceCount, Math.min(2.5, part ** -0.5));
  };
  actor.group.add(m);
  (actor.tufts ??= []).push(m);
  return m;
}

const lum = (C, i) => Math.max(C.getX(i), C.getY(i), C.getZ(i));

/** All over a body that has been combed. Nothing grows on skin lighter than `below`, nor where the sun shines through. */
export function coatTufts(actor, { long: times, below = 1, ...look }) {
  const part = actor.meshes[0],
    { comb: C, acol, aux } = part.geometry.attributes;
  addTufts(actor, part, {
    ...look,
    comb(p, n, i, way) {
      const long = C.getW(i);
      if (long < 0.0045 || lum(acol, i) > below || aux.getW(i) > 0.1) return 0;
      way.set(C.getX(i), C.getY(i), C.getZ(i));
      return long * times * rnd(0.85, 1.15);
    },
  });
}

/**
 * On a part of the skin that is hair or somebody else's fur. `grows` tells by the place, the red and blue of the paint,
 * the roughness and the skin mask whether there is hair, `way` where it goes; a pelt falls away from the neck and down.
 */
export function peltTufts(actor, { part: tag, grows, way: goes, long, ...look }) {
  const part = actor.meshes.find((m) => m.name === tag),
    { acol, aux } = part.geometry.attributes,
    { neck } = actor.rig.rest,
    c = new V3(...actor.meta.headc);
  addTufts(actor, part, {
    ...look,
    comb(p, n, i, way) {
      const place = {
        p,
        c,
        r: acol.getX(i),
        b: acol.getZ(i),
        rough: aux.getY(i),
        skin: aux.getZ(i),
      };
      if (!grows(place) || acol.getW(i) < 0.2) return 0; // out of a deep crease a lock sticks like a twig
      if (goes) way.set(...goes(place));
      else way.set(p.x - neck.x, -0.3, p.z - neck.z);
      return long * rnd(0.7, 1.2);
    },
  });
}
