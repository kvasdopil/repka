// node tools/hero/plain.mjs in.glb out.glb: Tripo's connector squeezes its files with meshopt and stores fractions in bytes; Blender and unpack.py want plain floats.
import fs from "node:fs";
import { MeshoptDecoder } from "meshoptimizer";

const [from, to] = process.argv.slice(2),
  raw = fs.readFileSync(from),
  size = raw.readUInt32LE(12),
  gltf = JSON.parse(raw.subarray(20, 20 + size).toString()),
  bin = raw.subarray(28 + size),
  EXT = "EXT_meshopt_compression";
await MeshoptDecoder.ready;

const views = gltf.bufferViews.map((v) => {
  const e = v.extensions?.[EXT],
    at = e ?? v,
    src = bin.subarray(at.byteOffset ?? 0, (at.byteOffset ?? 0) + at.byteLength);
  if (!e) return src;
  const out = new Uint8Array(e.count * e.byteStride);
  MeshoptDecoder.decodeGltfBuffer(out, e.count, e.byteStride, src, e.mode, e.filter);
  return out;
});

const KIND = {
    5120: [Int8Array, 127],
    5121: [Uint8Array, 255],
    5122: [Int16Array, 32767],
    5123: [Uint16Array, 65535],
    5125: [Uint32Array, 1],
    5126: [Float32Array, 1],
  },
  WIDE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const chunks = [],
  list = [];
let end = 0;
const add = (bytes) => {
  list.push({ buffer: 0, byteOffset: end, byteLength: bytes.byteLength });
  chunks.push(bytes, new Uint8Array(-bytes.byteLength & 3));
  end += (bytes.byteLength + 3) & ~3;
  return list.length - 1;
};
for (const a of gltf.accessors) {
  const [Kind, top] = KIND[a.componentType],
    wide = WIDE[a.type],
    step = gltf.bufferViews[a.bufferView].byteStride ?? wide * Kind.BYTES_PER_ELEMENT,
    src = views[a.bufferView],
    out = new (a.normalized ? Float32Array : Kind)(a.count * wide);
  for (let i = 0; i < a.count; i++) {
    const at = (a.byteOffset ?? 0) + i * step,
      row = new Kind(src.slice(at, at + wide * Kind.BYTES_PER_ELEMENT).buffer);
    for (let k = 0; k < wide; k++)
      out[i * wide + k] = a.normalized ? Math.max(-1, row[k] / top) : row[k];
  }
  if (a.normalized) a.componentType = 5126;
  delete a.normalized;
  delete a.byteOffset;
  a.bufferView = add(new Uint8Array(out.buffer));
}
for (const im of gltf.images ?? []) im.bufferView = add(views[im.bufferView]);
gltf.bufferViews = list;
gltf.buffers = [{ byteLength: end }];
delete gltf.extensionsUsed;
delete gltf.extensionsRequired;

const text = Buffer.from(JSON.stringify(gltf)),
  json = Buffer.concat([text, Buffer.alloc(-text.length & 3, 32)]),
  head = Buffer.alloc(20),
  mid = Buffer.alloc(8);
head.write("glTF");
head.writeUInt32LE(2, 4);
head.writeUInt32LE(28 + json.length + end, 8);
head.writeUInt32LE(json.length, 12);
head.write("JSON", 16);
mid.writeUInt32LE(end, 0);
mid.write("BIN\0", 4);
fs.writeFileSync(to, Buffer.concat([head, json, mid, ...chunks]));
console.log(to, ((28 + json.length + end) / 1e6).toFixed(1), "MB");
