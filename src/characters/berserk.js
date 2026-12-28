// A beard for a head whose hair is sculpted: strands stand in for it while he hangs by it, which a sculpture cannot do.
import * as THREE from "three";
import { lin, rnd, strand } from "./ribbons.js";

const V3 = THREE.Vector3,
  DOWN = new V3(0, -1, 0);

/** Points of a mesh that pass `test(position, normal, skin)`, one of them at a time, in no order. */
function* scatter(geometry, test) {
  const P = geometry.attributes.position,
    N = geometry.attributes.normal,
    A = geometry.attributes.aux,
    p = new V3(),
    n = new V3(),
    good = [];
  for (let i = 0; i < P.count; i++) {
    p.fromBufferAttribute(P, i);
    n.fromBufferAttribute(N, i);
    if (test(p, n, A.getZ(i))) good.push([p.clone(), n.clone()]);
  }
  while (good.length) yield good[Math.floor(rnd(0, good.length))];
}

/** Along the surface, the way a comb would go. */
const combed = (n, way, lift) =>
  way
    .clone()
    .addScaledVector(n, -way.dot(n))
    .normalize()
    .addScaledVector(n, lift)
    .add(new V3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(0.12));

export function addSpareBeard(actor, sway) {
  const R = actor.rig.rest,
    c = new V3(...actor.meta.headc),
    head = actor.meshes.find((m) => m.name === "head").geometry,
    chest = [{ c: R.chest.clone().add(new V3(0, 0.12, 0.03)), r: new V3(0.36, 0.33, 0.25) }];
  const grow = (count, test, make) => {
    const roots = scatter(head, (p, n, k) => k < 0.3 && Math.abs(p.x) < 0.17 && test(p, n)),
      list = [];
    for (let i = 0; i < count; i++) {
      const [p, n] = roots.next().value,
        at = p.clone().add(new V3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(0.006));
      list.push(make(at.addScaledVector(n, -0.004), n));
    }
    return list;
  };
  const beard = grow(
    3400,
    (p) => p.z > c.z + 0.02 && p.y < c.y - 0.04 && p.y > c.y - 0.2,
    (p, n) =>
      strand(
        p,
        combed(n, DOWN, 0.3),
        rnd(0.1, 0.26) * (1 - Math.min(1, Math.abs(p.x) / 0.17) * 0.4),
        {
          seg: 10,
          grav: 0.6,
          curl: 0.9,
          solids: chest,
          stiff: 0.6,
          c: c.clone().add(new V3(0, 0, -0.08)),
        },
      ),
  );
  // wound round the bar the tips lie closer together than the roots
  for (const { p } of beard)
    p.forEach((q, i) => (q.x += (c.x - q.x) * 0.55 * (i / (p.length - 1))));
  const o = { color: lin(0.52, 0.45, 0.39), tip: lin(0.8, 0.73, 0.66), width: 0.002, back: 0.95 };
  actor.addStrands(beard, { ...o, sway, hang: "beard" });
  actor.beardSpare = true;
  actor.U.uThroat.value.set(...actor.meta.throat);
  actor.beardTip = beard.reduce((s, l) => s.add(l.p.at(-1)), new V3()).divideScalar(beard.length);
}
