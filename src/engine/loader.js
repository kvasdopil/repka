import * as THREE from "three";
import { came } from "./came.js";

export async function inflate(b64) {
  const bin = atob(b64),
    bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Uint8Array(
    await new Response(
      new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip")),
    ).arrayBuffer(),
  );
}

/** Half the side of the square an octahedron of normals is unfolded on; tools/slim-models.mjs folds them. */
export const OCT = 1023;

/** Undo the zigzag delta and byte planes written by tools/planes.mjs. */
export function planes(src, n, w, by) {
  const out = by === 2 ? new Uint16Array(n * w) : new Uint8Array(n * w),
    m = by === 2 ? 0xffff : 0xff;
  for (let k = 0; k < w; k++) {
    let v = 0;
    for (let i = 0; i < n; i++) {
      let z = src[k * by * n + i];
      if (by === 2) z |= src[(k * by + 1) * n + i] << 8;
      v = (v + ((z >>> 1) ^ -(z & 1))) & m;
      out[i * w + k] = v;
    }
  }
  return out;
}

export async function loadModel(name) {
  await came("models", name);
  const buf = await inflate(globalThis.REPKA_MODELS[name]);
  globalThis.REPKA_MODELS[name] = null;
  const hl = new DataView(buf.buffer).getUint32(0, true),
    meta = JSON.parse(new TextDecoder().decode(buf.subarray(4, 4 + hl))),
    o = 4 + hl;
  const parts = meta.parts.map((p) => {
    const at = ([a, l]) => buf.subarray(o + a, o + a + l),
      g = new THREE.BufferGeometry(),
      q = planes(at(p.pos), p.n, 3, 2),
      pos = new Float32Array(p.n * 3);
    for (let i = 0; i < p.n; i++)
      for (let k = 0; k < 3; k++)
        pos[i * 3 + k] = p.lo[k] + (q[i * 3 + k] / 65535) * (p.hi[k] - p.lo[k]);
    const oct = planes(at(p.nor), p.n, 2, 2),
      nor = new Float32Array(p.n * 3);
    for (let i = 0; i < p.n; i++) {
      let x = oct[i * 2] / OCT - 1,
        y = oct[i * 2 + 1] / OCT - 1;
      const z = 1 - Math.abs(x) - Math.abs(y);
      if (z < 0)
        [x, y] = [(1 - Math.abs(y)) * (x < 0 ? -1 : 1), (1 - Math.abs(x)) * (y < 0 ? -1 : 1)];
      const l = Math.hypot(x, y, z);
      nor[i * 3] = x / l;
      nor[i * 3 + 1] = y / l;
      nor[i * 3 + 2] = z / l;
    }
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
    for (const [a, k, norm] of [
      ["acol", "col", true],
      ["aux", "aux", true],
      ["skinIndex", "si", false],
      ["skinWeight", "sw", true],
    ])
      g.setAttribute(a, new THREE.BufferAttribute(planes(at(p[k]), p.n, 4, 1), 4, norm));
    if (p.uv) g.setAttribute("uv", new THREE.BufferAttribute(planes(at(p.uv), p.n, 2, 2), 2, true));
    const s = at(p.idx),
      idx = new Uint32Array(p.tri * 3);
    let v = 0,
      j = 0;
    for (let i = 0; i < idx.length; i++) {
      let z = 0,
        sh = 0,
        b;
      do {
        b = s[j++];
        z |= (b & 127) << sh;
        sh += 7;
      } while (b & 128);
      v += z & 1 ? -((z + 1) / 2) : z / 2;
      idx[i] = v;
    }
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.computeBoundingSphere();
    return { tag: p.tag, g };
  });
  return { meta, parts };
}
