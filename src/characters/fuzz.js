// Short body hair that catches the backlight.
import * as THREE from "three";
import * as T from "three/tsl";
import { LitMaterial } from "../materials/lit.js";
import { rnd } from "./ribbons.js";

const V3 = THREE.Vector3;

/** Picks a place anywhere on the triangles, larger ones more often; returns the nearest corner. */
export function onTriangles(g) {
  const I = g.index,
    P = g.attributes.position,
    N = g.attributes.normal,
    n = I.count / 3,
    upTo = new Float32Array(n),
    v = [new V3(), new V3(), new V3()],
    put = (out, from, t, k) => {
      v.forEach((q, j) => q.fromBufferAttribute(from, I.getX(t * 3 + j)));
      out.set(0, 0, 0);
      v.forEach((q, j) => out.addScaledVector(q, k[j]));
    };
  let sum = 0;
  for (let t = 0; t < n; t++) {
    v.forEach((q, j) => q.fromBufferAttribute(P, I.getX(t * 3 + j)));
    sum += v[1].sub(v[0]).cross(v[2].sub(v[0])).length();
    upTo[t] = sum;
  }
  return (p, normal) => {
    const x = rnd(0, sum);
    let lo = 0,
      hi = n - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (upTo[mid] < x) lo = mid + 1;
      else hi = mid;
    }
    const a = Math.sqrt(rnd(0, 1)),
      b = rnd(0, 1),
      k = [1 - a, a * (1 - b), a * b];
    put(p, P, lo, k);
    put(normal, N, lo, k);
    normal.normalize();
    return I.getX(lo * 3 + k.indexOf(Math.max(...k)));
  };
}

/** Picks a point of the mesh and steps a little aside: enough where points are dense. */
function onPoints(g) {
  const { position: P, normal: N } = g.attributes;
  return (p, n) => {
    const i = Math.floor(rnd(0, P.count));
    p.fromBufferAttribute(P, i);
    n.fromBufferAttribute(N, i);
    p.x += rnd(-1, 1) * 0.006;
    p.y += rnd(-1, 1) * 0.006;
    p.z += rnd(-1, 1) * 0.006;
    return i;
  };
}

/**
 * Short hairs scattered over the skin, one triangle each, skinned with the body.
 * A painted body has few points and large triangles, so there they are scattered over the triangles.
 */
export function fuzzGeometry(g, count, len, cond) {
  const pick = (g.attributes.uv ? onTriangles : onPoints)(g),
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
    const i = pick(p, n);
    if (A.getZ(i) < 0.15) continue;
    if (cond && !cond(p, n, i)) continue;
    dir.set(rnd(-1, 1), rnd(-1.4, 0.4), rnd(-1, 1)).multiplyScalar(0.55).add(n).normalize();
    a.crossVectors(dir, new V3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)))
      .normalize()
      .multiplyScalar(len * 0.03);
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

/** With `rim` there are hairs only round the outline of a body: on skin that faces the lens they look like scratches. */
export function fuzzMaterial(lift, glow, rim = false) {
  const { smoothstep, uniform } = T,
    uLift = uniform(new THREE.Color(...lift)),
    uGlow = uniform(glow);
  const m = new LitMaterial({
    roughness: 0.6,
    side: THREE.DoubleSide,
    mask: rim ? 0.2 : undefined, // contact occlusion paints a white hair black
    paint() {
      T.diffuseColor.rgb.assign(T.attribute("fcol", "vec3").pow(2.2).add(uLift));
    },
    lit({ out, L, S, V, NV }) {
      const b = V.negate().dot(L).max(0),
        far = smoothstep(3, 10, T.positionView.length()).mul(-0.78).add(1); // from afar a hair is one bright pixel, and a man looks covered in lint
      out.directDiffuse.addAssign(
        S.mul(T.diffuseColor.rgb.add(0.06)).mul(
          b
            .mul(b)
            .mul(uGlow)
            .add(0.05)
            .mul(T.attribute("ftip", "float").mul(0.6).add(0.4))
            .mul(rim ? far.mul(smoothstep(0.25, 0.8, NV.oneMinus())) : far),
        ),
      );
    },
  });
  m.normalNode = T.normalViewGeometry;
  if (rim) m.maskNode = T.normalViewGeometry.dot(T.positionViewDirection).lessThan(0.7);
  return m;
}
