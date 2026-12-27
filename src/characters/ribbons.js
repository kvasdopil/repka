// Strands as camera-facing ribbons, and how one hair grows.
import * as THREE from "three";

const V3 = THREE.Vector3;
let seed = 5;
export const rnd = (a = 0, b = 1) => {
  seed = (seed * 16807) % 2147483647;
  return a + (seed / 2147483647) * (b - a);
};
export const lin = (r, g, b) => new THREE.Color().setRGB(r, g, b, THREE.SRGBColorSpace).toArray();

/** Build ribbon geometry from polylines. */
export function ribbons(lines) {
  let nv = 0,
    ni = 0;
  for (const l of lines) {
    nv += l.p.length * 2;
    ni += (l.p.length - 1) * 6;
  }
  const pos = new Float32Array(nv * 3),
    nor = new Float32Array(nv * 3),
    tan = new Float32Array(nv * 3),
    st = new Float32Array(nv * 3),
    idx = new Uint32Array(ni);
  let v = 0,
    i = 0;
  const T = new V3();
  for (const l of lines) {
    const n = l.p.length,
      r = l.r ?? rnd();
    for (let k = 0; k < n; k++) {
      T.copy(l.p[Math.min(k + 1, n - 1)])
        .sub(l.p[Math.max(k - 1, 0)])
        .normalize();
      for (const s of [-1, 1]) {
        l.p[k].toArray(pos, v * 3);
        (l.n?.[k] ?? l.n0).toArray(nor, v * 3);
        T.toArray(tan, v * 3);
        st.set([s, k / (n - 1), r], v * 3);
        if (k < n - 1 && s === 1) {
          const a = v - 1;
          idx.set([a, a + 1, a + 2, a + 1, a + 3, a + 2], i);
          i += 6;
        }
        v++;
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  g.setAttribute("tang", new THREE.BufferAttribute(tan, 3));
  g.setAttribute("st", new THREE.BufferAttribute(st, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.computeBoundingSphere();
  g.boundingSphere.radius *= 1.6;
  return g;
}

/** Grow one strand: outward push, gravity, curl, and ellipsoids it must stay outside of. */
export function strand(
  root,
  dir,
  len,
  { seg = 9, grav = 1, curl = 0.2, solids = [], stiff = 0.5, c, face },
) {
  const p = [root.clone()],
    d = dir.clone().normalize(),
    step = len / seg,
    w = new V3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)),
    q = root.clone(),
    ph = rnd(0, 6),
    n = [];
  for (let i = 0; i < seg; i++) {
    d.y -= grav * (1 - stiff * (1 - i / seg)) * 0.42;
    d.normalize();
    q.addScaledVector(d, step);
    const cu = curl * step * 0.45 * Math.min(1, i / 3);
    q.x += Math.sin(ph + i * 1.05) * cu;
    q.z += Math.cos(ph * 1.3 + i * 0.95) * cu;
    q.y += Math.sin(ph * 2.1 + i * 1.1) * cu * 0.5;
    q.addScaledVector(w, step * 0.09);
    if (face) {
      const l = q.clone().sub(face);
      if (l.z > -0.01 && l.y < 0.075 && l.y > -0.2 && Math.abs(l.x) < 0.092) {
        if (l.y > 0.05) q.z -= step;
        else q.x = face.x + Math.sign(l.x || 1) * 0.092;
      }
    }
    for (const s of solids) {
      const l = q.clone().sub(s.c).divide(s.r),
        k = l.length();
      if (k < 1)
        q.copy(
          l
            .multiplyScalar(1.001 / k)
            .multiply(s.r)
            .add(s.c),
        );
    }
    p.push(q.clone());
  }
  for (const a of p)
    n.push(
      a
        .clone()
        .sub(c)
        .setY((a.y - c.y) * 0.35 + 0.05)
        .normalize(),
    );
  return { p, n };
}
