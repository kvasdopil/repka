// Where a very wide person can stand, and how to get there: a coarse grid and A*.
const X0 = -18.4,
  X1 = 20.4,
  Z0 = -7.6,
  Z1 = 6.6,
  C = 0.4;
const W = Math.round((X1 - X0) / C),
  H = Math.round((Z1 - Z0) / C);

export class Nav {
  constructor() {
    this.solid = new Uint8Array(W * H);
    this.shapes = [];
  }

  circle(x, z, r) {
    this.shapes.push((px, pz) => Math.hypot(px - x, pz - z) < r);
    return this;
  }
  box(x, z, hw, hd, yaw = 0) {
    const c = Math.cos(yaw),
      s = Math.sin(yaw);
    this.shapes.push((px, pz) => {
      const dx = px - x,
        dz = pz - z;
      return Math.abs(dx * c - dz * s) < hw && Math.abs(dx * s + dz * c) < hd;
    });
    return this;
  }
  /** Something that can move or go away; call bake() after changing it. */
  dynamic(f) {
    this.shapes.push(f);
    return this;
  }

  bake() {
    for (let j = 0; j < H; j++)
      for (let i = 0; i < W; i++) {
        const x = X0 + (i + 0.5) * C,
          z = Z0 + (j + 0.5) * C;
        this.solid[j * W + i] = this.shapes.some((f) => f(x, z)) ? 1 : 0;
      }
  }

  cell(x, z) {
    return [
      Math.min(W - 1, Math.max(0, Math.floor((x - X0) / C))),
      Math.min(H - 1, Math.max(0, Math.floor((z - Z0) / C))),
    ];
  }
  /** The same spot, or the closest one that is still in the yard. */
  inside(x, z) {
    const h = C / 2;
    return [Math.min(X1 - h, Math.max(X0 + h, x)), Math.min(Z1 - h, Math.max(Z0 + h, z))];
  }
  point(i, j) {
    return [X0 + (i + 0.5) * C, Z0 + (j + 0.5) * C];
  }
  free(i, j) {
    return i >= 0 && j >= 0 && i < W && j < H && !this.solid[j * W + i];
  }

  /** Closest free cell to a point, looking outwards ring by ring. */
  nearest(x, z) {
    const [ci, cj] = this.cell(x, z);
    for (let r = 0; r < 24; r++) {
      let best = null,
        bd = 1e9;
      for (let j = -r; j <= r; j++)
        for (let i = -r; i <= r; i++) {
          if (Math.max(Math.abs(i), Math.abs(j)) !== r || !this.free(ci + i, cj + j)) continue;
          const [px, pz] = this.point(ci + i, cj + j),
            d = Math.hypot(px - x, pz - z);
          if (d < bd) {
            bd = d;
            best = [ci + i, cj + j];
          }
        }
      if (best) return best;
    }
    return [ci, cj];
  }

  clear(ax, az, bx, bz) {
    const n = Math.ceil(Math.hypot(bx - ax, bz - az) / (C * 0.5));
    for (let k = 0; k <= n; k++) {
      const [i, j] = this.cell(ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n);
      if (!this.free(i, j)) return false;
    }
    return true;
  }

  /** A list of [x, z] corners, ending as close to the goal as possible. */
  route(ax, az, bx, bz) {
    const s = this.nearest(ax, az),
      g = this.nearest(bx, bz),
      id = (i, j) => j * W + i,
      start = id(...s),
      goal = id(...g);
    const cost = new Float32Array(W * H).fill(Infinity),
      from = new Int32Array(W * H).fill(-1),
      open = [[0, start]];
    cost[start] = 0;
    while (open.length) {
      let b = 0;
      for (let k = 1; k < open.length; k++) if (open[k][0] < open[b][0]) b = k;
      const [, c] = open[b];
      open[b] = open.at(-1);
      open.pop();
      if (c === goal) break;
      const ci = c % W,
        cj = (c - ci) / W;
      for (let dj = -1; dj <= 1; dj++)
        for (let di = -1; di <= 1; di++) {
          if ((!di && !dj) || !this.free(ci + di, cj + dj)) continue;
          if (di && dj && (!this.free(ci + di, cj) || !this.free(ci, cj + dj))) continue;
          const n = id(ci + di, cj + dj),
            w = cost[c] + Math.hypot(di, dj);
          if (w < cost[n] - 1e-6) {
            cost[n] = w;
            from[n] = c;
            open.push([w + Math.hypot(ci + di - g[0], cj + dj - g[1]), n]);
          }
        }
    }
    if (cost[goal] === Infinity) return [];
    const cells = [];
    for (let c = goal; c !== -1; c = from[c]) cells.unshift(this.point(c % W, Math.floor(c / W)));
    const [gi, gj] = this.cell(bx, bz);
    if (this.free(gi, gj)) cells.push([bx, bz]);
    const out = [];
    let at = [ax, az],
      k = 0;
    while (k < cells.length) {
      // string pulling: skip every corner that is in plain sight
      let far = k;
      for (let q = cells.length - 1; q > k; q--)
        if (this.clear(at[0], at[1], cells[q][0], cells[q][1])) {
          far = q;
          break;
        }
      at = cells[far];
      out.push(at);
      k = far + 1;
    }
    return out;
  }
}
