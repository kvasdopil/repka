// The bodies in models/ keep their normals as three numbers of 16 bits, a third of the whole weight. The page gets them as a point on an
// octahedron, two numbers of 11 bits: half of that, and no normal turns by more than 0.12 degrees.
import { gunzipSync, gzipSync } from "node:zlib";
import { OCT, planes } from "../src/engine/loader.js";
import { toPlanes } from "./planes.mjs";

const PIECES = ["pos", "nor", "col", "aux", "si", "sw", "uv", "idx"];

function octahedron(nor, n) {
  const out = new Uint16Array(n * 2);
  for (let i = 0; i < n; i++) {
    const [x, y, z] = nor.subarray(i * 3, i * 3 + 3),
      l = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1,
      a = [x / l, y / l];
    // the lower half is folded over the corners of the upper one
    const [u, v] =
      z < 0
        ? [(1 - Math.abs(a[1])) * (x < 0 ? -1 : 1), (1 - Math.abs(a[0])) * (y < 0 ? -1 : 1)]
        : a;
    out[i * 2] = Math.round((u + 1) * OCT);
    out[i * 2 + 1] = Math.round((v + 1) * OCT);
  }
  return out;
}

/** Takes and returns a packed file. A file of poses has no parts and stays as it is. */
export function slim(file) {
  const b = gunzipSync(file),
    from = 4 + b.readUInt32LE(0),
    meta = JSON.parse(b.subarray(4, from));
  if (!meta.parts) return file;
  const chunks = [];
  let at = 0;
  for (const p of meta.parts)
    for (const k of PIECES.filter((x) => p[x])) {
      let piece = b.subarray(from + p[k][0], from + p[k][0] + p[k][1]);
      if (k === "nor")
        piece = toPlanes(octahedron(new Int16Array(planes(piece, p.n, 3, 2).buffer), p.n), p.n, 2);
      p[k] = [at, piece.length];
      at += piece.length;
      chunks.push(piece);
    }
  const head = Buffer.from(JSON.stringify(meta)),
    size = Buffer.alloc(4);
  size.writeUInt32LE(head.length);
  return gzipSync(Buffer.concat([size, head, ...chunks]), { level: 9 });
}
