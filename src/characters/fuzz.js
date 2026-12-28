// Short body hair that catches the backlight.
import * as THREE from "three";
import * as T from "three/tsl";
import { LitMaterial } from "../materials/lit.js";
import { rnd } from "./ribbons.js";

const V3 = THREE.Vector3;

/** Short hairs scattered over the skin (or, with `all`, over everything), one triangle each, skinned with the body. */
export function fuzzGeometry(g, count, len, cond, all = false) {
  const P = g.attributes.position,
    N = g.attributes.normal,
    A = g.attributes.aux,
    C = g.attributes.acol,
    SI = g.attributes.skinIndex,
    SW = g.attributes.skinWeight;
  const pos = [],
    nor = [],
    col = [],
    si = [],
    sw = [],
    tip = [],
    n = new V3(),
    p = new V3(),
    a = new V3(),
    dir = new V3();
  let guard = count * 12;
  while (pos.length < count * 9 && guard-- > 0) {
    const i = Math.floor(rnd(0, P.count));
    if (!all && A.getZ(i) < 0.15) continue;
    p.fromBufferAttribute(P, i);
    n.fromBufferAttribute(N, i);
    if (cond && !cond(p, n)) continue;
    dir.set(rnd(-1, 1), rnd(-1.4, 0.4), rnd(-1, 1)).multiplyScalar(0.55).add(n).normalize();
    a.crossVectors(dir, new V3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)))
      .normalize()
      .multiplyScalar(len * 0.03);
    p.x += rnd(-1, 1) * 0.006;
    p.y += rnd(-1, 1) * 0.006;
    p.z += rnd(-1, 1) * 0.006;
    const L = len * rnd(0.5, 1.25);
    for (const [s, k] of [
      [-1, -0.15],
      [1, -0.15],
      [0, 1],
    ]) {
      pos.push(
        p.x + a.x * s + dir.x * L * k,
        p.y + a.y * s + dir.y * L * k,
        p.z + a.z * s + dir.z * L * k,
      );
      nor.push(n.x, n.y, n.z);
      tip.push(k > 0 ? 1 : 0);
      col.push(C.getX(i), C.getY(i), C.getZ(i));
      for (let q = 0; q < 4; q++) {
        si.push(SI.getComponent(i, q));
        sw.push(SW.getComponent(i, q));
      }
    }
  }
  const o = new THREE.BufferGeometry();
  o.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  o.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  o.setAttribute("fcol", new THREE.Float32BufferAttribute(col, 3));
  o.setAttribute("ftip", new THREE.Float32BufferAttribute(tip, 1));
  o.setAttribute("skinIndex", new THREE.Uint8BufferAttribute(si, 4));
  o.setAttribute("skinWeight", new THREE.Float32BufferAttribute(sw, 4));
  return o;
}
export function fuzzMaterial(lift, glow) {
  const { smoothstep, uniform } = T,
    uLift = uniform(new THREE.Color(...lift)),
    uGlow = uniform(glow);
  const m = new LitMaterial({
    roughness: 0.6,
    side: THREE.DoubleSide,
    paint() {
      T.diffuseColor.rgb.assign(T.attribute("fcol", "vec3").pow(2.2).add(uLift));
    },
    lit({ out, L, S, V }) {
      const b = V.negate().dot(L).max(0),
        far = smoothstep(3, 10, T.positionView.length()).mul(-0.78).add(1); // from afar a hair is one bright pixel, and a man looks covered in lint
      out.directDiffuse.addAssign(
        S.mul(T.diffuseColor.rgb.add(0.06)).mul(
          b
            .mul(b)
            .mul(uGlow)
            .add(0.05)
            .mul(T.attribute("ftip", "float").mul(0.6).add(0.4))
            .mul(far),
        ),
      );
    },
  });
  m.normalNode = T.normalViewGeometry;
  return m;
}
