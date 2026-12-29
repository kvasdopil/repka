// node tools/pack-models.mjs [name...]: turns the raw sculpts from Blender (build/models) into the small files the game ships (models). Without names it takes all that lie there, also old ones that a newer body from main has replaced since.
import { gzipSync } from "node:zlib";
import fs from "node:fs";
import path from "node:path";
import { MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";

/** Simplify, reorder for locality, then delta + byte planes: gzip does the rest. */
function pack(b, enc, sim) {
  const hl = b.readUInt32LE(0),
    meta = JSON.parse(b.subarray(4, 4 + hl)),
    o = b.byteOffset + 4 + hl,
    buf = b.buffer,
    chunks = [];
  let at = 0;
  const put = (u8) => {
    const x = at;
    chunks.push(u8);
    at += u8.length;
    return [x, u8.length];
  };
  for (const p of meta.parts) {
    const idx0 = Uint32Array.from(
      p.big
        ? new Uint32Array(buf.slice(o + p.idx, o + p.idx + p.tri * 12))
        : new Uint16Array(buf.slice(o + p.idx, o + p.idx + p.tri * 6)),
    );
    const at16 = (off) => new Uint16Array(buf.slice(o + off, o + off + p.n * 8)),
      at8 = (off) => new Uint8Array(buf.slice(o + off, o + off + p.n * 4)),
      q = at16(p.pos),
      P = new Float32Array(p.n * 3);
    for (let i = 0; i < p.n; i++)
      for (let k = 0; k < 3; k++)
        P[i * 3 + k] = p.lo[k] + (q[i * 4 + k] / 65535) * (p.hi[k] - p.lo[k]);
    // a body with a painted skin comes with as few triangles as it needs, and every seam of the picture has to stay
    const painted = p.uv !== undefined,
      keep = p.tag === "head" ? 0.8 : 0.5,
      [idx] = painted
        ? [idx0]
        : sim.simplify(idx0, P, 3, Math.floor((idx0.length * keep) / 3) * 3, 0.0016, [
            "LockBorder",
          ]);
    const [remap, n] = enc.reorderMesh(idx, true, true),
      pick = (src, w, from = 4) => {
        const d = new src.constructor(n * w);
        for (let i = 0; i < p.n; i++)
          if (remap[i] !== 0xffffffff)
            for (let k = 0; k < w; k++) d[remap[i] * w + k] = src[i * from + k];
        return d;
      };
    const planes = (a, w) => {
      const by = a.BYTES_PER_ELEMENT,
        out = new Uint8Array(n * w * by),
        mask = by === 2 ? 0xffff : 0xff;
      for (let k = 0; k < w; k++) {
        let last = 0;
        for (let i = 0; i < n; i++) {
          const v = a[i * w + k],
            d = (v - last) & mask,
            z =
              by === 2
                ? ((d << 1) & 0xffff) ^ (d & 0x8000 ? 0xffff : 0)
                : ((d << 1) & 0xff) ^ (d & 0x80 ? 0xff : 0);
          last = v;
          for (let y = 0; y < by; y++) out[(k * by + y) * n + i] = (z >> (8 * y)) & 255;
        }
      }
      return put(out);
    };
    const vb = [];
    let last = 0;
    for (const v of idx) {
      let z = v - last;
      last = v;
      z = z < 0 ? -z * 2 - 1 : z * 2;
      while (z > 127) {
        vb.push((z & 127) | 128);
        z >>>= 7;
      }
      vb.push(z);
    }
    const w4 = pick(at8(p.sw), 4),
      s4 = pick(at8(p.si), 4);
    Object.assign(p, {
      pos: planes(pick(q, 3), 3),
      nor: planes(pick(at16(p.nor), 3), 3),
      col: planes(pick(at8(p.col), 4), 4),
      aux: planes(pick(at8(p.aux), 4), 4),
      si: planes(s4, 4),
      sw: planes(w4, 4),
      ...(painted && {
        uv: planes(pick(new Uint16Array(buf.slice(o + p.uv, o + p.uv + p.n * 4)), 2, 2), 2),
      }),
      idx: put(Uint8Array.from(vb)),
      n,
      tri: idx.length / 3,
    });
  }
  const head = Buffer.from(JSON.stringify(meta)),
    len = Buffer.alloc(4);
  len.writeUInt32LE(head.length);
  console.log(meta.name, meta.parts.map((p) => `${p.tag} ${p.n}v ${p.tri}t`).join(", "));
  return Buffer.concat([len, head, ...chunks]);
}

const root = path.resolve(import.meta.dirname, ".."),
  from = path.join(root, "build/models"),
  to = path.join(root, "models");
await MeshoptEncoder.ready;
await MeshoptSimplifier.ready;
fs.mkdirSync(to, { recursive: true });
const only = process.argv.slice(2);
for (const f of fs
  .readdirSync(from)
  .filter((x) => x.endsWith(".bin") && (!only.length || only.includes(x.slice(0, -4)))))
  fs.writeFileSync(
    path.join(to, `${f}.gz`),
    gzipSync(pack(fs.readFileSync(path.join(from, f)), MeshoptEncoder, MeshoptSimplifier), {
      level: 9,
    }),
  );
