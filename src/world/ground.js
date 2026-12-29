import * as THREE from "three";
import * as T from "three/tsl";
import { MAT } from "../kit/mats.js";
import { reseed, rnd, v } from "../kit/random.js";
import { Batch } from "../kit/shapes.js";
import { texture } from "../engine/textures.js";
import { LitMaterial } from "../materials/lit.js";
import { bumpN, noise } from "../materials/noise.js";
import { fbm2, foot, furrow, groundH, hash, path, PUDDLES, soil, sstep } from "./terrain.js";

/** How dry the meadow is, the same for the blades and for what lies under them. */
export const dryness = (x, z) => sstep(0.4, 0.6, fbm2(x * 0.22 + 7, z * 0.22, 3));

/**
 * Turf, dug soil, trodden earth, moss and water. They do not fade into each other: at a border the higher one wins, so
 * crumbs lie in the grass and tufts stand in the soil.
 */
function groundMaterial() {
  const { mix, smoothstep, vec2, vec3 } = T,
    height = T.property("float", "groundHeight"),
    rough = T.property("float", "groundRough"),
    /** Bed, trodden, moss, dryness. */
    land = T.attribute("land", "vec4"),
    crest = T.attribute("crest", "float"),
    at = T.positionWorld.xz,
    pools = T.uniformArray(PUDDLES.map((p) => new THREE.Vector3(...p))),
    clay = (uv) => T.texture(texture("soil"), uv).rgb,
    /** Grass that lies flat, combed along `a`. */
    combed = (a, k) =>
      noise(
        vec2(
          at.x
            .mul(Math.cos(a))
            .add(at.y.mul(Math.sin(a)))
            .mul(0.34 * k),
          at.y
            .mul(Math.cos(a))
            .sub(at.x.mul(Math.sin(a)))
            .mul(2.3 * k),
        ),
      ).b;
  const m = new LitMaterial({
    paint() {
      const n0 = noise(at.mul(0.035)).toConst(),
        n1 = noise(at.mul(0.21)).toConst(),
        n2 = noise(at.mul(0.93)).toConst(),
        n3 = noise(at.mul(2.3)).toConst(),
        tx = mix(
          clay(at.mul(0.42)),
          clay(at.yx.mul(0.17).add(0.3)),
          smoothstep(0.35, 0.65, n1.r),
        ).toConst(),
        crumbs = tx.dot(vec3(0.33)).max(0).sqrt().mul(2.6).toConst();
      // turf
      const blades = mix(combed(0.5, 1), combed(1.9, 1.13), smoothstep(0.42, 0.58, n2.r))
          .max(combed(2.8, 0.9).mul(0.92))
          .toConst(),
        lawn = blades.sub(0.36).mul(3.2).clamp().toConst(),
        worn = land.y.mul(1.33).toConst(),
        straw = land.w
          .add(n1.r.sub(0.5).mul(0.6))
          .add(smoothstep(0.05, 0.6, worn.max(land.x)).mul(0.55)) // trampled along every border
          .clamp()
          .toConst(),
        turf = mix(vec3(0.013, 0.034, 0.006), vec3(0.075, 0.135, 0.02), lawn)
          .mul(straw.oneMinus())
          .add(mix(vec3(0.034, 0.024, 0.009), vec3(0.2, 0.135, 0.04), lawn).mul(straw))
          .mul(n2.r.mul(0.7).add(n0.r.mul(0.7)).add(0.35)),
        turfH = lawn.mul(0.34).add(n2.r.mul(0.7)).toConst();
      // dug soil: dry on the crests, dark and damp in the furrows
      const dug = tx
          .mul(vec3(1.25, 1.0, 0.82))
          .mul(n1.r.add(n2.g.mul(0.4)).add(0.5))
          .mul(crest.mul(0.42).add(0.86)),
        // trodden earth: paler, flat, with pebbles pressed into it
        pebble = smoothstep(0.52, 0.8, n3.a)
          .mul(smoothstep(0.45, 0.6, n2.r))
          .toConst(),
        trodden = mix(vec3(0.105, 0.072, 0.045), tx.mul(vec3(2.1, 1.75, 1.4)), 0.42)
          .mul(n2.r.mul(0.75).add(n1.r.mul(0.7)).add(0.3))
          .add(vec3(0.06, 0.056, 0.05).mul(pebble)),
        troddenH = crumbs.mul(0.22).add(pebble.mul(0.5)).add(n2.r.mul(0.5)).toConst();
      const dig = smoothstep(
          0.4,
          0.56,
          land.x
            .add(n2.r.sub(0.5).mul(0.5))
            .add(crumbs.sub(1).mul(0.16))
            .sub(turfH.sub(0.5).mul(0.3)),
        ).toConst(),
        tread = smoothstep(
          0.38,
          0.6,
          worn
            .add(n2.r.sub(0.5).mul(0.55))
            .add(n1.g.sub(0.5).mul(0.25))
            .sub(lawn.sub(0.5).mul(0.3)),
        )
          .mul(dig.oneMinus())
          .toConst();
      const c = mix(mix(turf, trodden, tread), dug, dig).toVar(),
        h = mix(mix(turfH, troddenH, tread), crumbs.add(n2.r.mul(0.25)), dig).toVar(),
        dull = mix(
          mix(0.95, 0.88, tread),
          n2.b.mul(0.25).add(0.66).add(crest.mul(0.1)),
          dig,
        ).toVar();
      // moss creeps out from the arches
      const moss = smoothstep(0.34, 0.62, land.z.add(n2.r.sub(0.5).mul(0.9)))
        .mul(dig.oneMinus())
        .toConst();
      c.assign(
        mix(
          c,
          vec3(0.05, 0.085, 0.014).mul(n3.b.mul(1.5).add(n2.g.mul(0.6)).add(0.1)),
          moss.mul(0.9),
        ),
      );
      h.assign(mix(h, n3.r.mul(0.9).add(n3.b.mul(0.35)), moss));
      // water, and the mud round it
      const pool = T.float(9).toVar();
      T.Loop(PUDDLES.length, ({ i }) => {
        const p = pools.element(i).toConst();
        pool.assign(pool.min(at.sub(p.xy).mul(vec2(0.72, 1.25)).length().div(p.z)));
      });
      const shore = pool.add(n1.r.sub(0.5).mul(0.9)).add(n2.r.sub(0.5).mul(0.5)).toConst(),
        mud = smoothstep(0.85, 1.7, shore).oneMinus().mul(tread.max(dig)).toConst(),
        water = smoothstep(0.74, 0.84, shore).oneMinus().toConst();
      c.mulAssign(mud.mul(-0.55).add(1));
      dull.assign(mix(dull, 0.42, mud.mul(0.8)));
      T.diffuseColor.rgb.assign(mix(c, c.mul(0.12).add(vec3(0.014, 0.011, 0.007)), water));
      height.assign(mix(h, 0.4, water));
      rough.assign(mix(dull, 0.06, water));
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
    land = new Float32Array(P.count * 4),
    crest = new Float32Array(P.count);
  for (let i = 0; i < P.count; i++) {
    const u = P.getX(i) * 2,
      w = P.getY(i) * 2,
      x = Math.sign(u) * (Math.abs(u) * 22 + Math.abs(u) ** 5 * 40),
      z = -w * 13 - Math.sign(w) * Math.abs(w) ** 5 * 22 - 1;
    P.setXYZ(i, x, groundH(x, z), z);
    land.set([soil(x, z), path(x, z), foot(x, z), dryness(x, z)], i * 4);
    crest[i] = furrow(x, z);
  }
  gp.setAttribute("land", new THREE.BufferAttribute(land, 4));
  gp.setAttribute("crest", new THREE.BufferAttribute(crest, 1));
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

/** Clods in the bed, sods along its edge, stones in the grass and where feet have kicked them out of the way. */
export function scatterStones(scene) {
  const ico = lump(),
    cl = new Batch(ico, MAT.clod),
    st = new Batch(ico, MAT.stone),
    turned = () =>
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd(0, 6), rnd(0, 6), rnd(0, 6)));
  reseed(3);
  for (let i = 0; i < 9000; i++) {
    const x = rnd(-10, 14),
      z = rnd(-2.5, 6),
      s = soil(x, z);
    if (rnd() > s * (0.62 + 0.55 * furrow(x, z))) continue; // they roll off the plough on to the crests
    const r = 0.01 + 0.095 * rnd() ** 4.5;
    cl.add(v(x, groundH(x, z) + r * 0.25, z), turned(), v(r, r * rnd(0.6, 1), r * rnd(0.7, 1.1)));
  }
  for (let i = 0; i < 5200; i++) {
    const x = rnd(-11, 15),
      z = rnd(-3.5, 6.8),
      s = soil(x, z);
    if (rnd() > (4 * s * (1 - s)) ** 2) continue;
    const r = rnd() < 0.12 ? rnd(0.09, 0.19) : 0.012 + 0.07 * rnd() ** 2;
    cl.add(v(x, groundH(x, z) + r * 0.1, z), turned(), v(r * 1.25, r * 0.65, r));
  }
  cl.build(scene);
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
  for (let i = 0; i < 2600; i++) {
    const x = rnd(-14, 16),
      z = rnd(-24, -1.4),
      p = path(x, z);
    if (p < 0.06 || p > 0.5 || soil(x, z) > 0.1 || rnd() > 0.34) continue;
    const r = 0.018 + 0.13 * rnd() ** 4;
    st.add(v(x, groundH(x, z) + r * 0.15, z), turned(), v(r, r * 0.75, r));
  }
  st.build(scene);
}
