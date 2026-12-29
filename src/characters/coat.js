// A coat of fur on a painted body: how long it is where, which way it is combed, and the layers that make it.
import * as THREE from "three";
import { furMaterial } from "../materials/fur.js";

const V3 = THREE.Vector3;
const LAYERS = 20,
  FEWER = 6; // ten cost a graphics card as much as twenty

/** From 0 at `a` to 1 at `b`, also when `b` is the smaller one, which three's own does not do. */
const step = (a, b, x) => {
  const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/** Writes `comb` on the body: a direction along the skin and, in `w`, the length of the hair. */
export function combed(g, meta, coat) {
  const { position: P, normal: N, aux, skinIndex: SI, skinWeight: SW } = g.attributes,
    out = new Float32Array(P.count * 4),
    at = Object.fromEntries(meta.bones.map(({ n, p }) => [n, new V3(...p)])),
    eyes = meta.eyes.map((e) => new V3(...e.c)),
    lip = new V3(0, meta.lip[1], meta.lip[2]),
    ways = meta.bones.map(({ n }) => {
      // from the shoulder to the claws, from the root of the tail to its end, down the trunk and back over the skull
      const [, limb, side] =
        n.match(/^(arm|fore|hand|thumb|index|middle|ring|pinky)\d?([LR])$/) ?? [];
      if (limb)
        return at["hand" + side]
          .clone()
          .sub(at["arm" + side])
          .normalize();
      const link = n.match(/^tail(\d)$/);
      if (link)
        return (at[`tail${+link[1] + 1}`] ?? new V3(...meta.tailend))
          .clone()
          .sub(at[n])
          .normalize();
      return n === "head" || n === "jaw" ? new V3(0, -0.25, -1).normalize() : new V3(0, -1, 0);
    }),
    part = meta.bones.map(({ n }) => n.replace(/[LR]$/, "").replace(/\d$/, "")),
    head = meta.bones.map((b) => b.n === "head"),
    crown = Math.max(...eyes.map((e) => e.y)) + 0.05,
    up = new V3(0, 1, 0),
    p = new V3(),
    n = new V3(),
    way = new V3();
  for (let i = 0; i < P.count; i++) {
    p.fromBufferAttribute(P, i);
    n.fromBufferAttribute(N, i);
    way.set(0, 0, 0);
    let long = 0;
    for (let k = 0; k < 4; k++) {
      const b = SI.getComponent(i, k),
        w = SW.getComponent(i, k);
      way.addScaledVector(ways[b], w);
      long += (coat[part[b]] ?? coat.body) * w;
    }
    // the hill behind the head carries a mane, the front stays short enough for the muscles to show
    const hill = step(at.chest.y, at.neck.y, p.y) * step(at.armL.x + 0.1, 0.1, Math.abs(p.x));
    // shackles sit tight on the wrists, and long hair would come through the iron
    const wrist = Math.min(p.distanceTo(at.handL), p.distanceTo(at.handR));
    if (long > coat.hand) long += (coat.cuff - long) * step(0.15, 0.1, wrist);
    const behind = step(0.06, -0.04, p.z);
    if (long < coat.back) long += (coat.back - long) * behind * step(at.hips.y, at.chest.y, p.y);
    long += (coat.mane - coat.back) * hill * behind;
    const bare = Math.min(
      ...eyes.map((e) => step(0.014, 0.036, p.distanceTo(e))),
      step(0.02, 0.075, p.distanceTo(lip)),
    );
    // an ear is thinner than its own hair is long: there it lies flat and points to the tip
    const ear = step(crown, crown + 0.03, p.y) * (long > 0 && head[SI.getX(i)] ? 1 : 0);
    way.lerp(up, ear);
    long += (coat.ear - long) * ear;
    way.addScaledVector(n, -way.dot(n));
    out.set([way.x, way.y, way.z, long * bare * step(0.75, 1, aux.getZ(i))], i * 4);
  }
  g.setAttribute("comb", new THREE.BufferAttribute(out, 4));
}

export function addCoat(actor, paint) {
  const body = actor.meshes[0],
    g = new THREE.InstancedBufferGeometry();
  g.index = body.geometry.index;
  Object.assign(g.attributes, body.geometry.attributes);
  g.instanceCount = LAYERS;
  const material = furMaterial({ U: actor.U, paint, layers: LAYERS, ...actor.look.coat }),
    m = new THREE.SkinnedMesh(g, material);
  m.receiveShadow = true;
  m.frustumCulled = false;
  m.bind(actor.rig.skeleton, new THREE.Matrix4());
  actor.group.add(m);
  actor.thinPile = () => {
    g.instanceCount = material.userData.uLayers.value = FEWER;
  };
}
