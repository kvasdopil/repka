// The bed when it gives way: a crust that swells, cracks with fire under them, a hole, and lumps all over the yard.
import * as THREE from "three/webgpu";
import * as T from "three/tsl";
import { Debris } from "../kit/debris.js";
import { MAT } from "../kit/mats.js";
import { rnd, v } from "../kit/random.js";
import { Batch } from "../kit/shapes.js";
import { noise } from "../materials/noise.js";
import { lump } from "../world/ground.js";
import { groundH, SPOT } from "../world/terrain.js";

const REACH = 7.5, // how far the cracks run
  HOLE = 3.1;

/** Lies on every furrow: `heat` 0 to 1 sends the cracks outwards, `hole` 0 to 1 opens the dark in the middle. */
function woundMaterial() {
  const { float, smoothstep, uniform, vec3, vec4 } = T,
    U = { heat: uniform(0), hole: uniform(0) },
    at = T.positionWorld.xz;
  const m = new THREE.NodeMaterial();
  Object.assign(m, {
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
  });
  m.fragmentNode = T.Fn(() => {
    const d = at.sub(T.vec2(SPOT.turnip.x, SPOT.turnip.z)).length().toConst(),
      n = noise(at.mul(0.11)).toConst(),
      fine = noise(at.mul(0.37)).toConst(),
      far = d.div(REACH).add(n.r.sub(0.5).mul(0.35)).toConst(),
      open = smoothstep(far, far.add(0.12), U.heat.mul(1.15)),
      line = smoothstep(0.02, 0.13, n.a.add(fine.r.sub(0.5).mul(0.09)))
        .oneMinus()
        .toConst(),
      thin = smoothstep(0.02, 0.1, fine.a)
        .oneMinus()
        .mul(smoothstep(0.75, 0.3, far)),
      hot = line
        .max(thin.mul(0.6))
        .mul(open)
        .mul(smoothstep(1, 0.55, far))
        .toConst(),
      dark = smoothstep(U.hole.mul(HOLE).sub(0.7), U.hole.mul(HOLE), d.add(n.r.sub(0.5).mul(1.4)))
        .oneMinus()
        .mul(smoothstep(0, 0.1, U.hole))
        .toConst(),
      glow = vec3(5.5, 1.25, 0.16)
        .mul(hot.mul(hot))
        .mul(float(1).sub(dark))
        .add(
          vec3(0.5, 0.07, 0.01)
            .mul(dark)
            .mul(smoothstep(HOLE * 0.3, HOLE, d))
            .mul(U.heat),
        );
    return vec4(glow, hot.mul(0.5).max(dark.mul(0.97)));
  })();
  m.userData.U = U;
  return m;
}

export class Crater {
  constructor(g) {
    this.g = g;
    this.group = new THREE.Group();
    const c = SPOT.turnip,
      skin = new THREE.RingGeometry(0.02, REACH, 72, 34).rotateX(-Math.PI / 2),
      P = skin.attributes.position;
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i) + c.x,
        z = P.getZ(i) + c.z;
      P.setXYZ(i, x, groundH(x, z) + 0.03, z);
    }
    const mat = woundMaterial();
    this.U = mat.userData.U;
    const wound = new THREE.Mesh(skin, mat);
    wound.frustumCulled = false;
    wound.renderOrder = 2;
    this.group.add(wound);
    // slabs in three rings, then small stuff in between; all of it waits under the turf
    const lumps = new Batch(lump(), MAT.clod);
    this.slabs = [];
    const put = (r, a, s) => {
      const x = c.x + Math.cos(a) * r,
        z = c.z + Math.sin(a) * r;
      this.slabs.push({ r, a, tall: s.y });
      lumps.add(
        v(x, groundH(x, z) - s.y - 0.1, z),
        new THREE.Quaternion().setFromAxisAngle(v(0, 1, 0), -a),
        s,
      );
    };
    for (const [n, r, size] of [
      [7, 0.95, 0.55],
      [13, 2.0, 0.72],
      [21, 3.3, 0.85],
    ])
      for (let i = 0; i < n; i++)
        put(
          r + rnd(-0.2, 0.2),
          ((i + rnd(-0.25, 0.25)) / n) * Math.PI * 2,
          v(size * rnd(0.8, 1.2), size * rnd(0.3, 0.5), size * rnd(0.8, 1.25)),
        );
    for (let i = 0; i < 260; i++) {
      const k = 0.07 + 0.3 * rnd() ** 3;
      put(rnd(0.3, 4.1), rnd(0, 6.28), v(k, k * rnd(0.6, 1), k * rnd(0.7, 1.2)));
    }
    this.mesh = lumps.build(this.group);
  }

  enter() {
    const { g } = this;
    g.app.scene.add(this.group);
    this.crust = new Debris(this.mesh, groundH);
    this.crust.pieces.forEach((o, i) => Object.assign(o, this.slabs[i], { q0: o.q.clone() }));
    this.roof = new Debris(g.W.barn.userData.roof, groundH);
    this.up = 0;
    this.tick = (dt) => {
      this.crust.update(dt);
      this.roof.update(dt);
    };
    g.tick.add(this.tick);
    return this;
  }

  /** How much higher the turf is at a distance from the middle. */
  swell(r) {
    return this.up * 0.95 * Math.exp(-((r / 2.5) ** 2));
  }

  /** The crust rises like a loaf, 0 to 1, and its slabs begin to lean out. */
  heave(k) {
    this.up = k;
    const lean = new THREE.Quaternion(),
      across = new THREE.Vector3();
    for (const o of this.crust.pieces) {
      if (this.crust.flying.has(o)) continue;
      const { x, z } = o.p,
        out = Math.max(0, 1 - o.r / 4.6);
      o.p.y = groundH(x, z) - (o.tall + 0.1) * (1 - Math.min(1, k * 1.6)) + this.swell(o.r) * 0.9;
      across.set(Math.sin(o.a), 0, -Math.cos(o.a));
      o.q.copy(o.q0).premultiply(lean.setFromAxisAngle(across, k * out * 0.75));
      this.crust.put(o);
    }
  }

  /**
   * It gives way. What was in the middle goes up, the outer ring stays as a rim. Slabs that would come towards the
   * lens turn off to the sides, or one of them lies down in front of the two eyes that are about to look out.
   */
  burst(k = 1) {
    for (const o of this.crust.pieces) {
      if (o.r > 2.9 && o.tall > 0.2) continue;
      const s = rnd(2, 6.5) * k,
        slab = o.tall > 0.2,
        a = slab && Math.sin(o.a) > 0.7 ? o.a - Math.sign(Math.cos(o.a)) * 0.7 : o.a;
      this.crust.throw(
        o,
        v(Math.cos(a) * s, rnd(5, 12.5) * k * (slab ? 0.8 : 1), Math.sin(a) * s),
        7,
      );
    }
  }

  /** Somebody has swept up before the photograph. */
  tidy() {
    this.U.hole.value = 0;
    this.U.heat.value = 0.5;
    for (const o of this.crust.pieces) {
      if (o.p.z < -1.5) continue;
      this.crust.flying.delete(o);
      o.p.y -= 4;
      this.crust.put(o);
    }
  }

  /** The barn loses its hat, plank by plank, the near ones first. */
  unroof() {
    const { g, roof } = this,
      from = SPOT.turnip;
    let left = [...roof.pieces].sort((a, b) => a.p.x - b.p.x);
    const n = left.length;
    return g.tween(
      1.1,
      (k) => {
        const go = left.length - Math.round(n * (1 - k));
        for (const o of left.splice(0, Math.max(0, go))) {
          const away = o.p.clone().sub(from).setY(0).normalize();
          roof.throw(
            o,
            away.multiplyScalar(rnd(5, 12)).add(v(rnd(-2, 2), rnd(5, 11), rnd(-2, 3))),
            8,
          );
          if (Math.random() < 0.4) g.particles.dust(o.p, 3, 0.8);
        }
      },
      (u) => u,
    );
  }
}
