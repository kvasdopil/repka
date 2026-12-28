import * as THREE from "three";
import * as T from "three/tsl";
import { MAT } from "../kit/mats.js";
import { reseed, rnd, v } from "../kit/random.js";
import { Batch } from "../kit/shapes.js";
import { texture } from "../engine/textures.js";
import { LitMaterial } from "../materials/lit.js";
import { bumpN, noise } from "../materials/noise.js";
import { groundH, hash, path, soil } from "./terrain.js";

/** Turf that turns into dug soil where the `soil` of a vertex says so. */
function groundMaterial() {
  const { mix, smoothstep, vec3 } = T,
    height = T.property("float", "groundHeight"),
    rough = T.property("float", "groundRough"),
    at = T.positionWorld.xz,
    clay = (uv) => T.texture(texture("soil"), uv).rgb;
  const m = new LitMaterial({
    paint() {
      const n0 = noise(at.mul(0.035)).toConst(),
        n1 = noise(at.mul(0.21)).toConst(),
        n2 = noise(at.mul(0.93)).toConst(),
        n3 = noise(at.mul(3.1)).toConst();
      const tx = mix(
          clay(at.mul(0.42)),
          clay(at.yx.mul(0.17).add(0.3)),
          smoothstep(0.35, 0.65, n1.r),
        ).toConst(),
        dirt = tx.mul(vec3(1.25, 1.0, 0.82)).mul(n1.r.add(n2.g.mul(0.4)).add(0.5)),
        turf = mix(
          vec3(0.03, 0.04, 0.01),
          vec3(0.115, 0.07, 0.022),
          smoothstep(0.36, 0.62, n0.r),
        ).mul(n2.r.mul(0.8).add(n3.b.mul(0.4)).add(0.4));
      const s = smoothstep(
        0.35,
        0.65,
        T.attribute("soil", "float").add(n2.r.sub(0.5).mul(0.5)).add(n3.g.sub(0.5).mul(0.2)),
      ).toConst();
      T.diffuseColor.rgb.assign(mix(turf, dirt, s));
      height.assign(
        mix(
          n2.r.mul(0.5).add(n2.g.mul(0.45)).add(n3.g.mul(0.22)).add(n3.b.mul(0.1)).mul(0.55),
          tx.dot(vec3(0.33)).max(0).sqrt().mul(2.6).add(n2.r.mul(0.25)),
          s,
        ),
      );
      rough.assign(mix(0.95, n2.b.mul(0.25).add(0.72), s));
    },
  });
  m.roughnessNode = rough;
  m.normalNode = bumpN(T.normalView, T.positionView, height, 0.085);
  return m;
}

export function buildGround(scene) {
  // ground
  const NX = 260,
    NZ = 150,
    gp = new THREE.PlaneGeometry(1, 1, NX, NZ),
    P = gp.attributes.position,
    so = new Float32Array(P.count);
  for (let i = 0; i < P.count; i++) {
    const u = P.getX(i) * 2,
      w = P.getY(i) * 2,
      x = Math.sign(u) * (Math.abs(u) * 22 + Math.abs(u) ** 5 * 40),
      z = -w * 13 - Math.sign(w) * Math.abs(w) ** 5 * 22 - 1;
    P.setXYZ(i, x, groundH(x, z), z);
    so[i] = Math.max(soil(x, z), path(x, z) * 0.8);
  }
  gp.setAttribute("soil", new THREE.BufferAttribute(so, 1));
  gp.computeVertexNormals();
  {
    const n = gp.attributes.normal;
    let flip = 0;
    for (let i = 0; i < n.count; i += 97) flip += n.getY(i);
    if (flip < 0) {
      const ix = gp.index.array;
      for (let i = 0; i < ix.length; i += 3) {
        const t = ix[i];
        ix[i] = ix[i + 1];
        ix[i + 1] = t;
      }
      gp.computeVertexNormals();
    }
  }
  const ground = new THREE.Mesh(gp, groundMaterial());
  ground.receiveShadow = true;
  ground.name = "ground";
  ground.frustumCulled = false;
  scene.add(ground);
  return ground;
}

/** A lump of earth or a stone. */
export function lump() {
  const ico = new THREE.IcosahedronGeometry(1, 1),
    ip = ico.attributes.position;
  for (let i = 0; i < ip.count; i++) {
    const x = ip.getX(i),
      y = ip.getY(i),
      z = ip.getZ(i),
      k = 1 + 0.32 * (hash(Math.round(x * 50), Math.round(y * 50 + z * 90)) - 0.5);
    ip.setXYZ(i, x * k, y * k * 0.8, z * k);
  }
  ico.computeVertexNormals();
  return ico;
}

/** Clods in the bed, stones in the grass. */
export function scatterStones(scene) {
  const ico = lump(),
    cl = new Batch(ico, MAT.clod);
  reseed(3);
  for (let i = 0; i < 9000; i++) {
    const x = rnd(-10, 14),
      z = rnd(-2.5, 6),
      s = soil(x, z);
    if (rnd() > s) continue;
    const r = 0.012 + 0.075 * rnd() ** 4;
    cl.add(
      v(x, groundH(x, z) + r * 0.3, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd(0, 6), rnd(0, 6), rnd(0, 6))),
      v(r, r, r),
    );
  }
  cl.build(scene);
  const st = new Batch(ico, MAT.stone);
  for (let i = 0; i < 150; i++) {
    const x = rnd(-24, 24),
      z = rnd(-14, 8),
      r = 0.05 + 0.32 * rnd() ** 5;
    if (soil(x, z) > 0.4) continue;
    st.add(
      v(x, groundH(x, z) + r * 0.2, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd(0, 6), rnd(0, 6), 0)),
      v(r, r * 0.8, r),
    );
  }
  st.build(scene);
}
