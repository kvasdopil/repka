// Pieces of a batch that come loose: thrown, tumbling, bouncing once and lying where they fell.
import * as THREE from "three";
import { rnd } from "./random.js";

const PULL = 14, // the same gravity the crockery of the yard hops under
  M = new THREE.Matrix4(),
  Q = new THREE.Quaternion();

export class Debris {
  /** `mesh` is a built batch, `ground(x, z)` the height of the yard. */
  constructor(mesh, ground) {
    this.mesh = mesh;
    this.ground = ground;
    this.flying = new Set();
    mesh.frustumCulled = false; // three measured the batch while it was whole
    mesh.updateWorldMatrix(true, false);
    this.out = mesh.matrixWorld.clone();
    this.back = this.out.clone().invert();
    this.pieces = Array.from({ length: mesh.count }, (_, i) => {
      const o = { i, p: new THREE.Vector3(), q: new THREE.Quaternion(), s: new THREE.Vector3() };
      mesh.getMatrixAt(i, M);
      M.premultiply(this.out).decompose(o.p, o.q, o.s);
      return o;
    });
  }

  /** `v` in metres a second, in the yard; `spin` in radians a second. */
  throw(o, v, spin = 4) {
    o.v = v;
    o.axis = new THREE.Vector3(rnd(-1, 1), rnd(-0.4, 0.4), rnd(-1, 1)).normalize();
    o.w = rnd(0.5, 1) * spin;
    this.flying.add(o);
  }

  /** Writes a piece that was moved by hand. */
  put(o) {
    this.mesh.setMatrixAt(o.i, M.compose(o.p, o.q, o.s).premultiply(this.back));
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  update(dt) {
    for (const o of this.flying) {
      o.v.y -= PULL * dt;
      o.p.addScaledVector(o.v, dt);
      o.q.premultiply(Q.setFromAxisAngle(o.axis, o.w * dt));
      const low = this.ground(o.p.x, o.p.z) + Math.min(o.s.x, o.s.y, o.s.z) * 0.4;
      if (o.p.y < low && o.v.y < 0) {
        o.p.y = low;
        o.v.multiplyScalar(0.35);
        o.v.y *= -1;
        o.w *= 0.4;
        if (o.v.y < 0.7) this.flying.delete(o);
      }
      this.put(o);
    }
  }
}
