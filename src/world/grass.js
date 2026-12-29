import * as THREE from "three";
import * as T from "three/tsl";
import { reseed, rnd } from "../kit/random.js";
import { G } from "../materials/globals.js";
import { LitMaterial } from "../materials/lit.js";
import { dryness } from "./ground.js";
import { fbm2, FEET, foot, groundH, path, soil, SPOT, sstep } from "./terrain.js";

/** A blade leans, sways in the wind and lies down under whoever stands on it. */
function grassMaterial() {
  const { float, mix, smoothstep, vec2, vec3 } = T,
    ga = T.attribute("ga", "vec4"), // root and height
    gb = T.attribute("gb", "vec4"), // yaw, bend, dryness and brightness
    t = T.positionGeometry.y,
    push = T.uniformArray(G.push);
  const m = new LitMaterial({
    roughness: 0.55,
    side: THREE.DoubleSide,
    mask: 0.3, // blades this thin hide each other completely, and the meadow turns black
    move() {
      const root = ga.xyz,
        h = ga.w,
        d = vec2(gb.x.cos(), gb.x.sin()).toConst(),
        side = T.positionGeometry.x.mul(0.016).mul(h.mul(1.2).add(1)).toConst(),
        time = G.time;
      T.normalLocal.assign(vec3(gb.x.sin().mul(0.5), 1, gb.x.cos().mul(0.5)).normalize());
      const gust = time
        .mul(1.5)
        .add(root.x.mul(0.55))
        .add(root.z.mul(0.35))
        .sin()
        .mul(0.5)
        .add(time.mul(3.7).add(root.x.mul(1.7)).sub(root.z).sin().mul(0.22));
      const lean = d
        .mul(gb.y)
        .add(vec2(0.8, 0.25).mul(gust).mul(G.wind).mul(0.32))
        .mul(t.mul(t).mul(h));
      const flat = vec2(d.y.negate(), d.x).mul(side).add(lean).toVar(),
        up = t.mul(h).mul(gb.y.mul(t).mul(-0.35).add(1)).toVar();
      T.Loop(6, ({ i }) => {
        const p = push.element(i).toConst(),
          o = root.xz.sub(p.xz).toConst(),
          l = o.length().toConst(),
          k = smoothstep(p.w.mul(0.35), p.w, l)
            .oneMinus()
            .mul(T.step(p.y.sub(root.y).abs(), 1.5))
            .toConst();
        flat.addAssign(o.div(l.add(0.01)).mul(k.mul(t).mul(h).mul(0.9)));
        up.mulAssign(k.mul(-0.78).add(1));
      });
      return root.add(vec3(flat.x, up, flat.y));
    },
    paint() {
      const green = mix(vec3(0.03, 0.1, 0.012), vec3(0.075, 0.165, 0.022), gb.w),
        dry = mix(vec3(0.24, 0.085, 0.018), vec3(0.42, 0.19, 0.045), gb.w);
      T.diffuseColor.rgb.assign(mix(green, dry, gb.z.mul(0.8)).mul(t.mul(0.95).add(0.25)));
    },
    lit({ out, L, S, V }) {
      const bk = V.negate().dot(L).max(0).pow(1.5);
      out.directDiffuse.addAssign(
        S.mul(T.diffuseColor.rgb).mul(bk.mul(0.75).add(0.1).mul(float(t))),
      );
      out.directSpecular.mulAssign(0.35);
    },
  });
  m.normalNode = T.normalViewGeometry;
  return m;
}

export function grass(scene, count) {
  const S = 4,
    pos = [],
    idx = [];
  for (let i = 0; i <= S; i++) {
    const t = i / S,
      w = (1 - t * t) * 0.5;
    pos.push(-w, t, 0, w, t, 0);
    if (i < S) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute(
    "normal",
    new THREE.Float32BufferAttribute(
      pos.map((_, i) => (i % 3 === 1 ? 1 : 0)),
      3,
    ),
  );
  g.setIndex(idx);
  const A = [],
    B = [];
  let n = 0,
    guard = count * 5;
  reseed(9);
  while (n < count && guard-- > 0) {
    const near = rnd() < 0.62,
      x = near ? rnd(-20, 21) : rnd(-34, 34),
      z = near ? rnd(-8, 8.8) : rnd(-20, 10),
      s = soil(x, z),
      p = path(x, z),
      rim = 4 * s * (1 - s), // nobody mows the edge of a bed
      at = foot(x, z);
    if (rnd() < s * 1.02 || rnd() < p * 1.25) continue;
    if (at > 0.5 && FEET.some(([fx, fz, r]) => Math.hypot(x - fx, z - fz) < r)) continue;
    if (Math.abs(x - SPOT.izba.x) < 3 && Math.abs(z - SPOT.izba.z) < 2.3) continue;
    if (Math.abs(x - SPOT.barn.x) < 3.4 && Math.abs(z - SPOT.barn.z) < 2.6) continue;
    const tall = sstep(0.42, 0.62, fbm2(x * 0.31, z * 0.31 + 9, 3)),
      burrow = Math.exp(-((x - SPOT.stump.x) ** 2 + (z - SPOT.stump.z - 0.6) ** 2) * 0.1),
      // a heavy dog lies before her kennel, or the grass would hide its door
      trod = Math.exp(-((x - SPOT.kennel.x - 0.45) ** 2 + (z - SPOT.kennel.z - 0.75) ** 2) * 0.7);
    A.push(
      x,
      groundH(x, z) - 0.02,
      z,
      rnd(0.1, 0.22) *
        (1 + tall * 1.5 + burrow * 1.3 + rim * rnd(0.2, 1.3) + at * rnd(0, 1.6)) *
        (z > 5.5 ? 1.35 : 1) *
        (1 - Math.min(1, p * 2.4) * 0.55) * // trodden down beside the path
        (1 - 0.8 * trod),
    );
    B.push(
      rnd(0, 6.28),
      rnd(0.1, 0.6),
      Math.min(1, Math.max(0, dryness(x, z) + p * 0.9 + rnd(-0.25, 0.25))),
      rnd(),
    );
    n++;
  }
  g.setAttribute("ga", new THREE.InstancedBufferAttribute(new Float32Array(A), 4));
  g.setAttribute("gb", new THREE.InstancedBufferAttribute(new Float32Array(B), 4));
  g.instanceCount = n;
  const mm = new THREE.Mesh(g, grassMaterial());
  mm.frustumCulled = false;
  mm.receiveShadow = true;
  scene.add(mm);
  return mm;
}
