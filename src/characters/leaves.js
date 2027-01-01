// The turnip's hair, in the bed and on her head: photographs of two leaves on bent sheets, with stalks one can hold.
import * as THREE from "three";
import * as T from "three/tsl";
import { texture } from "../engine/textures.js";
import { LitMaterial } from "../materials/lit.js";
import { rnd } from "./ribbons.js";

/** The golden angle: leaves that turn by it never grow right over one another. */
export const GOLDEN = 2.4,
  ROUND = 6; // sides of a stalk
const LEAVES = 13,
  ALONG = 22,
  ACROSS = 10,
  STALK = 9, // its rings
  WIDE = 0.25; // half the width of a leaf, in its lengths

let material;
/** The picture holds both leaves in colour in its left half and their shapes in the right one (`leafAtlas` in tools/pack-art.mjs). */
function leafMaterial() {
  if (material) return material;
  const map = texture("leaf", { repeat: false }),
    at = T.uv(),
    blade = T.smoothstep(0.18, 0.4, at.y), // the stalks are nearly white in the pictures
    shape = T.texture(map, at.add(T.vec2(0.5, 0))).r;
  return (material = new LitMaterial({
    colorNode: T.vec4(
      T.texture(map, at).rgb.mul(T.mix(T.vec3(0.55, 0.62, 0.5), T.vec3(1), blade)),
      shape,
    ),
    // not `alphaTest`: one thing with it among all that cast shadows, and three checks every one of them anew in every frame
    maskNode: shape.greaterThan(0.45),
    roughness: 0.46,
    side: THREE.DoubleSide,
    clearcoat: 0.25,
    clearcoatRoughness: 0.4,
    // the sun shines through a leaf, but not through its stalk
    lit({ out, L, S, V }) {
      const b = V.negate().dot(L).max(0);
      out.directDiffuse.addAssign(
        S.mul(T.diffuseColor.rgb)
          .mul(T.vec3(1.3, 1.0, 0.4))
          .mul(b.mul(b).mul(0.8).add(0.1))
          .mul(blade),
      );
    },
  }));
}

/** Leaves and stalks on their way into one mesh. */
export class Greenery {
  pos = [];
  uv = [];
  idx = [];

  /**
   * A leaf that starts at `p` and grows up and to where `turn` looks. `lean` is its tilt at the root, `droop` how much more
   * of it there is at the tip, `L` the length. `from` cuts the lower part of the stalk off, in shares of the length.
   */
  leaf(p, { i, turn, L, lean, droop, from = 0 }) {
    const { pos, uv, idx } = this,
      cell = i % 2,
      wave = i * 1.7,
      side = new THREE.Vector3(Math.cos(turn), 0, -Math.sin(turn)),
      out = new THREE.Vector3(),
      spine = [];
    p = p.clone();
    for (let j = 0; j <= ALONG; j++) {
      const t = j / ALONG,
        a = lean + droop * t * t;
      out.set(Math.sin(turn) * Math.sin(a), Math.cos(a), Math.cos(turn) * Math.sin(a));
      // the upper face of the leaf looks to the middle of the bunch
      const up = new THREE.Vector3().crossVectors(side, out);
      spine.push({ u: from + (1 - from) * t, p: p.clone(), up });
      p.addScaledVector(out, (L * (1 - from)) / ALONG);
    }
    const first = pos.length / 3;
    for (const { u, p, up } of spine)
      for (let q = 0; q <= ACROSS; q++) {
        const w = (q / ACROSS) * 2 - 1,
          edge = Math.abs(w),
          blade = Math.min(1, Math.max(0, (u - 0.2) / 0.25)),
          lift =
            L *
            blade *
            (edge * 0.075 + // folded along the midrib
              edge * edge * 0.045 * Math.sin(u * 21 + wave + w * 2) +
              edge * 0.014 * Math.sin(u * 47 + wave * 3 + w * 5));
        pos.push(
          p.x + side.x * w * WIDE * L - up.x * lift,
          p.y + side.y * w * WIDE * L - up.y * lift,
          p.z + side.z * w * WIDE * L - up.z * lift,
        );
        uv.push((cell + 0.5 + w * 0.484) / 4, 0.008 + u * 0.984);
      }
    sheet(idx, first, ALONG, ACROSS);
    // a photograph of a stalk is flat; this one is round and as thick as the picture shows it
    const rings = spine.slice(0, STALK + 1).map(({ u, p, up }, j) => ({
      p,
      side,
      up,
      r: L * (0.031 - 0.026 * (j / STALK)),
      v: 0.02 + u * 0.98,
    }));
    this.tube(rings, i);
  }

  /** A stalk through `rings`; `v` is where on the picture of leaf `i` each of them takes its colour. */
  tube(rings, i) {
    const { pos, uv, idx } = this,
      first = pos.length / 3;
    for (const { p, side, up, r, v } of rings)
      for (let q = 0; q <= ROUND; q++) {
        const a = (q / ROUND) * Math.PI * 2,
          c = Math.cos(a) * r,
          s = Math.sin(a) * r * 0.8;
        pos.push(
          p.x + side.x * c + up.x * s,
          p.y + side.y * c + up.y * s,
          p.z + side.z * c + up.z * s,
        );
        uv.push(((i % 2) + 0.5 + Math.cos(a) * 0.035) / 4, v);
      }
    sheet(idx, first, rings.length - 1, ROUND);
  }

  mesh() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.idx);
    g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, leafMaterial());
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }
}

/**
 * One bunch, its stalks in the origin; `k` is the length of a long leaf. `young` is how many of the leaves in the middle
 * are missing.
 */
export function turnipLeaves(k = 1, young = 0) {
  const g = new Greenery();
  for (let i = young; i < LEAVES; i++) {
    const turn = i * GOLDEN,
      age = i / (LEAVES - 1); // the young ones stand in the middle, the old ones hang outside
    g.leaf(new THREE.Vector3(Math.sin(turn), 0, Math.cos(turn)).multiplyScalar(0.03 + age * 0.05), {
      i,
      turn,
      L: k * rnd(0.82, 1.08) * (1 - age * 0.16),
      lean: 0.1 + age * 0.62,
      droop: 0.35 + age * 1.05,
    });
  }
  return g.mesh();
}

/** Triangles of a grid that starts at vertex `at`. */
function sheet(idx, at, rows, columns) {
  for (let j = 0; j < rows; j++)
    for (let q = 0; q < columns; q++) {
      const o = at + j * (columns + 1) + q,
        n = o + columns + 1;
      idx.push(o, o + 1, n, o + 1, n + 1, n);
    }
}
