import * as THREE from "three/webgpu";
import * as T from "three/tsl";
import { value2 } from "../materials/noise.js";
import { rnd } from "./random.js";

function puffMaterial() {
  const { float, smoothstep, vec2, vec4 } = T,
    a = T.attribute("a", "vec4"), // place and size
    b = T.attribute("b", "vec4"), // colour and strength, with one added for light
    c = T.attribute("c", "vec4"), // turn, stretch and life
    q = T.positionGeometry.xy;
  const m = new THREE.NodeMaterial();
  Object.assign(m, {
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
  });
  m.vertexNode = T.Fn(() => {
    const s = c.x.sin().toConst(),
      k = c.x.cos().toConst(),
      turned = vec2(q.x.mul(k).sub(q.y.mul(s)), q.x.mul(s).add(q.y.mul(k))),
      view = T.cameraViewMatrix.mul(vec4(a.xyz, 1)).toVar();
    view.xy.addAssign(turned.mul(a.w).mul(vec2(1, c.y)));
    return T.cameraProjectionMatrix.mul(view);
  })();
  m.fragmentNode = T.Fn(() => {
    const light = b.a.greaterThanEqual(1).toConst(),
      strength = light.select(b.a.sub(1), b.a),
      d = q.dot(q).toConst(),
      seed = c.z.add(c.x.mul(3)).toConst();
    d.greaterThan(1).discard();
    const torn = smoothstep(
        0.18,
        0.75,
        value2(q.mul(1.8).add(seed.mul(7)))
          .mul(0.6)
          .add(value2(q.mul(4.2).add(seed.mul(3))).mul(0.4))
          .add(0.12),
      ),
      f = light
        .select(d.oneMinus().max(0).pow(2.2), d.oneMinus().max(0).pow(1.2).mul(torn))
        .mul(strength)
        .toConst();
    return vec4(b.rgb.mul(f), light.select(float(0), f));
  })();
  return m;
}

/** Soft billboards: k = 0 smoke that occludes, 1 light that adds. */
export class Particles {
  constructor(scene, max = 1400) {
    this.max = max;
    this.n = 0;
    this.p = [];
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute(
      "position",
      new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3),
    );
    g.setIndex([0, 1, 2, 0, 2, 3]);
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4);
    this.b = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4);
    this.c = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4);
    for (const x of [this.a, this.b, this.c]) x.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute("a", this.a);
    g.setAttribute("b", this.b);
    g.setAttribute("c", this.c);
    this.m = puffMaterial();
    const m = new THREE.Mesh(g, this.m);
    m.frustumCulled = false;
    m.renderOrder = 6;
    g.instanceCount = 0;
    scene.add(m);
    this.g = g;
  }
  emit(o) {
    if (this.p.length < this.max)
      this.p.push({
        vx: 0,
        vy: 0,
        vz: 0,
        g: 0,
        drag: 1,
        size: 0.3,
        grow: 0,
        life: 1,
        age: 0,
        r: 1,
        gC: 1,
        bC: 1,
        al: 0.5,
        add: 0,
        rot: rnd(0, 6),
        spin: rnd(-0.6, 0.6),
        st: 1,
        ...o,
      });
  }
  dust(p, n = 12, k = 1, c = [0.42, 0.31, 0.21]) {
    for (let i = 0; i < n; i++) {
      const a = rnd(0, 6.28),
        s = rnd(0.5, 2.2) * k;
      this.emit({
        x: p.x + Math.cos(a) * 0.2 * k,
        y: p.y + 0.08,
        z: p.z + Math.sin(a) * 0.2 * k,
        vx: Math.cos(a) * s,
        vz: Math.sin(a) * s,
        vy: rnd(0.1, 0.9) * k,
        drag: 2.6,
        size: rnd(0.15, 0.4) * k,
        grow: rnd(0.4, 1.0) * k,
        life: rnd(0.8, 2.0),
        r: c[0],
        gC: c[1],
        bC: c[2],
        al: 0.34,
      });
    }
  }
  sparks(p, n = 20, k = 1, c = [6, 2.4, 0.5]) {
    for (let i = 0; i < n; i++) {
      const a = rnd(0, 6.28),
        s = rnd(1, 6) * k;
      this.emit({
        x: p.x,
        y: p.y,
        z: p.z,
        vx: Math.cos(a) * s,
        vz: Math.sin(a) * s,
        vy: rnd(1, 7) * k,
        g: 9,
        drag: 0.4,
        size: rnd(0.015, 0.035),
        life: rnd(0.4, 1.2),
        r: c[0],
        gC: c[1],
        bC: c[2],
        al: 1,
        add: 1,
      });
    }
  }
  steam(p, n = 1, c = [0.75, 0.62, 0.55]) {
    for (let i = 0; i < n; i++)
      this.emit({
        x: p.x + rnd(-0.3, 0.3),
        y: p.y + rnd(-0.3, 0.2),
        z: p.z + rnd(-0.2, 0.2),
        vy: rnd(0.6, 1.5),
        vx: rnd(-0.2, 0.2),
        drag: 0.5,
        size: rnd(0.1, 0.25),
        grow: 0.5,
        life: rnd(0.7, 1.5),
        r: c[0],
        gC: c[1],
        bC: c[2],
        al: 0.16,
      });
  }
  ember(p, spread = 2, n = 1) {
    for (let i = 0; i < n; i++)
      this.emit({
        x: p.x + rnd(-spread, spread),
        y: p.y + rnd(0, 0.4),
        z: p.z + rnd(-spread, spread),
        vy: rnd(0.8, 2.6),
        vx: rnd(-0.4, 0.4),
        vz: rnd(-0.3, 0.3),
        drag: 0.1,
        size: rnd(0.012, 0.03),
        life: rnd(1, 2.6),
        r: 7,
        gC: 1.7,
        bC: 0.25,
        al: 1,
        add: 1,
      });
  }
  update(dt) {
    const A = this.a.array,
      B = this.b.array,
      C = this.c.array;
    let j = 0;
    for (const p of this.p) {
      p.age += dt;
      if (p.age >= p.life) continue;
      const d = Math.exp(-p.drag * dt);
      p.vx *= d;
      p.vz *= d;
      p.vy = p.vy * d - p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      if (p.g && p.y < 0.02) {
        p.y = 0.02;
        p.vy *= -0.35;
      }
      p.size += p.grow * dt;
      p.rot += p.spin * dt;
      const u = p.age / p.life,
        f = Math.min(1, u * 8) * (1 - u) * (p.add ? 1 : 1 - u * 0.3),
        i = j * 4;
      this.p[j++] = p;
      A[i] = p.x;
      A[i + 1] = p.y;
      A[i + 2] = p.z;
      A[i + 3] = p.size;
      B[i] = p.r;
      B[i + 1] = p.gC;
      B[i + 2] = p.bC;
      B[i + 3] = p.al * f + (p.add ? 1 : 0);
      C[i] = p.rot;
      C[i + 1] = p.st;
      C[i + 2] = p.life;
    }
    this.p.length = j;
    this.g.instanceCount = j;
    for (const x of [this.a, this.b, this.c]) x.needsUpdate = true;
  }
}
