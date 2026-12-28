import * as THREE from "three";
import { rnd, v } from "./random.js";

const V3 = THREE.Vector3,
  Q = THREE.Quaternion,
  UP = new V3(0, 1, 0);

/** Up to 1024 matrices three writes into the shader, and every batch would need one of its own. */
const ROOM = 1025;

/** Collects transforms, then becomes one InstancedMesh. */
export class Batch {
  constructor(geo, mat, shadow = true) {
    this.geo = geo;
    this.mat = mat;
    this.list = [];
    this.shadow = shadow;
  }
  add(p, q, s) {
    this.list.push(new THREE.Matrix4().compose(p, q, s));
    return this;
  }
  span(a, b, r, r2 = r) {
    const d = b.clone().sub(a),
      l = d.length();
    return this.add(
      a.clone().add(b).multiplyScalar(0.5),
      new Q()
        .setFromUnitVectors(UP, d.normalize())
        .multiply(new Q().setFromAxisAngle(UP, rnd(0, 6.28))),
      v(r, l, r2),
    );
  }
  build(parent) {
    if (!this.list.length) return null;
    // `own`: the size of each piece and its place in the noise, for the surface shader
    const own = new Float32Array(this.list.length * 4),
      geo = this.geo.clone(),
      m = new THREE.InstancedMesh(geo, this.mat, Math.max(ROOM, this.list.length)),
      size = new V3();
    m.count = this.list.length;
    this.list.forEach((x, i) => {
      m.setMatrixAt(i, x);
      const [px, py, pz] = x.elements.slice(12);
      size.setFromMatrixScale(x).toArray(own, i * 4);
      own[i * 4 + 3] = (Math.abs(px * 3.17 + py * 5.91 + pz * 7.33) % 1) * 9;
    });
    geo.setAttribute("own", new THREE.InstancedBufferAttribute(own, 4));
    m.castShadow = this.shadow;
    m.receiveShadow = true;
    m.computeBoundingSphere();
    parent.add(m);
    return m;
  }
}

export function roughCylinder(seg = 10, rows = 3, jitter = 0.1, taper = 0) {
  const g = new THREE.CylinderGeometry(1 - taper, 1, 1, seg, rows),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      a = Math.atan2(z, x),
      k = 1 + jitter * (Math.sin(a * 3 + y * 5) * 0.5 + Math.sin(a * 5 - y * 9) * 0.5);
    p.setX(i, x * k + jitter * 0.4 * Math.sin(y * 6));
    p.setZ(i, z * k + jitter * 0.4 * Math.cos(y * 5));
  }
  g.computeVertexNormals();
  return g;
}

export function boxGeo(jit = 0.02) {
  const g = new THREE.BoxGeometry(1, 1, 1, 2, 4, 2),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++)
    p.setXYZ(
      i,
      p.getX(i) + Math.sin(p.getY(i) * 9 + p.getZ(i) * 4) * jit,
      p.getY(i),
      p.getZ(i) + Math.cos(p.getY(i) * 7 + p.getX(i) * 5) * jit,
    );
  g.computeVertexNormals();
  return g;
}

export function cyl(a, b, r, mat, r2 = r, seg = 20) {
  const d = b.clone().sub(a),
    l = d.length(),
    m = new THREE.Mesh(new THREE.CylinderGeometry(r2, r, l, seg), mat);
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(UP, d.normalize());
  m.castShadow = m.receiveShadow = true;
  return m;
}
export function mesh(geo, mat, p = [0, 0, 0], s = 1, r = [0, 0, 0]) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(...p);
  if (Array.isArray(s)) m.scale.set(...s);
  else m.scale.setScalar(s);
  m.rotation.set(...r);
  m.castShadow = m.receiveShadow = true;
  return m;
}
