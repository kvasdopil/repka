// How the numbers of a mesh lie in a file: every component by itself, each number as the difference from the one before, low bytes apart
// from high ones. gzip does the rest. `planes` in src/engine/loader.js reads it back.

/** `a` holds `n` groups of `w` numbers, of one byte or of two. */
export function toPlanes(a, n, w) {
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
  return out;
}
