import * as THREE from "three/webgpu";
import * as T from "three/tsl";
import { v } from "./random.js";

const Q = THREE.Quaternion,
  UP = new THREE.Vector3(0, 1, 0),
  M = new THREE.Matrix4();

/** `kind` 0 is a dent, above it a star of cracks with that many more rays. It multiplies the ground under it. */
function dentMaterial() {
  const { float, mix, smoothstep, vec3, vec4 } = T,
    q = T.positionGeometry.xz,
    kind = T.varying(T.attribute("kind", "float")),
    roll = (x) => T.fract(T.sin(x.mul(12.9898).add(78.233)).mul(43758.5453)),
    wander = T.Fn(([x]) =>
      mix(roll(x.floor()), roll(x.floor().add(1)), smoothstep(0, 1, x.fract())),
    );
  const m = new THREE.NodeMaterial();
  Object.assign(m, {
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
    blending: THREE.MultiplyBlending,
    premultipliedAlpha: true,
  });
  m.fragmentNode = T.Fn(() => {
    const d = q.length().toConst();
    d.greaterThan(1).discard();
    const dent = mix(0.28, 1, smoothstep(0.55, 0.98, d)),
      a = T.atan(q.y, q.x).toConst(),
      rays = kind.floor().add(7),
      c = a
        .add(
          wander(d.mul(9).add(kind.mul(7)))
            .sub(0.5)
            .mul(0.75)
            .div(d.add(0.4)),
        )
        .div(Math.PI * 2)
        .mul(rays),
      gap = float(0.5).sub(c.fract().sub(0.5).abs()),
      line = smoothstep(
        0,
        d.oneMinus().mul(0.1).add(0.004),
        gap.mul(d.mul(0.9).add(0.08)),
      ).oneMinus(),
      ring = smoothstep(
        0,
        0.02,
        d
          .sub(0.45)
          .sub(wander(a.mul(5)).sub(0.5).mul(0.12))
          .abs(),
      ).oneMinus(),
      cracks = line
        .max(ring.mul(0.6))
        .mul(smoothstep(0.6, 1, d).oneMinus().mul(0.85))
        .oneMinus()
        .mul(mix(0.45, 1, smoothstep(0, 0.32, d)));
    return vec4(vec3(kind.lessThan(0.5).select(dent, cracks).min(1)), 1);
  })();
  return m;
}

/** Dents and cracks pressed into the ground by heavy things. */
export class Decals {
  constructor(scene, max = 160) {
    this.i = 0;
    this.max = max;
    const g = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
    this.k = new THREE.InstancedBufferAttribute(new Float32Array(max), 1);
    g.setAttribute("kind", this.k);
    const m = dentMaterial();
    this.mesh = new THREE.InstancedMesh(g, m, max);
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1;
    scene.add(this.mesh);
  }
  put(p, r, kind = 0, rz = r, yaw = 0) {
    const i = this.i++ % this.max;
    this.k.array[i] = kind;
    this.k.needsUpdate = true;
    this.mesh.setMatrixAt(
      i,
      M.compose(
        v(p.x, p.y + 0.012 + i * 0.00004, p.z),
        new Q().setFromAxisAngle(UP, yaw),
        v(r, 1, rz),
      ),
    );
    this.mesh.count = Math.min(this.i, this.max);
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
