// Skeleton, inverse kinematics and poses. A pose is a flat Float32Array so any two can be blended.
import * as THREE from "three";

const V3 = THREE.Vector3,
  Q = THREE.Quaternion;
const FIELDS = [
  "hip",
  "hipR",
  "spine",
  "chest",
  "neck",
  "head",
  "hL",
  "hR",
  "eL",
  "eR",
  "gL",
  "gR",
  "dL",
  "dR",
  "fL",
  "fR",
  "kL",
  "kR",
  "tL",
  "tR",
  "ex",
  "curl",
];
export const OFF = Object.fromEntries(FIELDS.map((f, i) => [f, i * 3]));
export const POSE_N = FIELDS.length * 3;
// ex: jaw, grip weight, clavicle shrug. curl: how far the left and the right hand are closed (src/engine/hands.js),
// then how far both palms are turned to the body

export const poseLerp = (a, b, t, out = new Float32Array(POSE_N)) => {
  for (let i = 0; i < POSE_N; i++) out[i] = a[i] + (b[i] - a[i]) * t;
  return out;
};
export const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

// The elbow joint lies behind the middle of the arm: bones that are nearly in line show an elbow that has gone
// through and points forward. So an arm that holds something ends at the first of these bends, where it looks
// straight, and an arm that only hangs at the second. In radians.
const TAUT = 0.35,
  HANGING = 0.52;

const m4 = new THREE.Matrix4(),
  e = new THREE.Euler();
function basis(x, y, out) {
  const X = x.clone().normalize(),
    Y = y.clone().addScaledVector(X, -y.dot(X));
  if (Y.lengthSq() < 1e-8) {
    Y.set(0, 1, 0).addScaledVector(X, -X.y);
    if (Y.lengthSq() < 1e-6) Y.set(0, 0, 1);
  }
  Y.normalize();
  const Z = new V3().crossVectors(X, Y);
  return out.setFromRotationMatrix(m4.makeBasis(X, Y, Z));
}
const between = (x0, y0, x1, y1) => {
  const a = basis(x0, y0, new Q()),
    b = basis(x1, y1, new Q());
  return b.multiply(a.invert());
};

export class Rig {
  constructor(meta) {
    this.meta = meta;
    // how much of a shrug is left with the arm down; how far a raised arm lifts it and how far up it is with the arm down, in radians
    this.shrugs = { low: 1, high: 0, hang: 0 };
    this.spread = 1; // how far from the hips the hands of somebody who just stands are
    this.rest = {};
    this.bones = [];
    this.b = {};
    this.par = {};
    for (const { n, p, par } of meta.bones) {
      const bone = new THREE.Bone();
      bone.name = n;
      this.rest[n] = new V3(...p);
      this.par[n] = par;
      this.b[n] = bone;
      this.bones.push(bone);
      if (par) {
        bone.position.copy(this.rest[n]).sub(this.rest[par]);
        this.b[par].add(bone);
      } else bone.position.copy(this.rest[n]);
    }
    this.root = this.b.hips;
    this.skeleton = new THREE.Skeleton(
      this.bones,
      this.bones.map((q) =>
        new THREE.Matrix4().makeTranslation(this.rest[q.name].clone().negate()),
      ),
    );
    this.wq = {};
    this.wp = {};
    for (const q of this.bones) {
      this.wq[q.name] = new Q();
      this.wp[q.name] = this.rest[q.name].clone();
    }
    const R = this.rest;
    this.limb = {};
    for (const s of ["L", "R"]) {
      this.limb["arm" + s] = this.limbRest("arm" + s, "fore" + s, "hand" + s);
      this.limb["leg" + s] = this.limbRest("thigh" + s, "shin" + s, "foot" + s);
    }
    this.H = R.head.y;
    this.quad = !!meta.quad;
    this.tail = !!meta.tailend;
    this.tailState = [0, 0];
    this.tailAside = 0; // 1 takes the tail out of the way of whoever stands right behind
  }

  limbRest(a, b, c) {
    const R = this.rest,
      A = R[a],
      B = R[b],
      C = R[c],
      up = B.clone().sub(A),
      lo = C.clone().sub(B),
      d = C.clone().sub(A).normalize();
    const pole = up.clone().addScaledVector(d, -up.dot(d)).normalize();
    return { a, b, c, up, lo, l1: up.length(), l2: lo.length(), pole };
  }

  /** How far the hand of arm `key` gets when it is wanted `D` away; `grip` is 1 for a hand that holds something. */
  reach(key, D, grip) {
    const { l1, l2 } = this.limb[key],
      bend = HANGING + (TAUT - HANGING) * clamp(grip),
      max = Math.sqrt(l1 * l1 + l2 * l2 + 2 * l1 * l2 * Math.cos(bend)),
      room = max * 0.04 * (1 - clamp(grip)); // a free arm comes to its end softly, a hand on a bar stays on it
    if (D <= max - room) return D;
    return room > 1e-4 ? max - room * Math.exp((max - room - D) / room) : max;
  }

  /** The rest stance as a pose; every other pose starts from here. */
  base(over = {}) {
    const p = new Float32Array(POSE_N),
      R = this.rest,
      put = (k, v) => p.set([v.x, v.y, v.z], OFF[k]);
    put("hip", R.hips);
    for (const s of ["L", "R"]) {
      const x = s === "L" ? 1 : -1,
        arm = R["arm" + s];
      if (this.quad) {
        put("h" + s, R["hand" + s]);
        put("e" + s, new V3(0, 0, -1));
      } else {
        const l = this.limb["arm" + s],
          len = (l.l1 + l.l2) * 0.93;
        put("h" + s, new V3(arm.x + x * len * 0.52, arm.y - len * 0.83, 0.1));
        put("e" + s, new V3(x * 0.9, 0.1, -0.8));
      }
      put("f" + s, R["foot" + s]);
      put("k" + s, new V3(x * 0.35, 0, 1));
      if (!this.quad) {
        // for a beast this is the turn of a paw, and at rest there is none
        p.set([0, x * 0.18, 0], OFF["t" + s]);
      }
    }
    return this.over(p, over);
  }

  over(p, o) {
    const q = Float32Array.from(p);
    for (const [k, v] of Object.entries(o)) {
      if (k === "jaw") q[OFF.ex] = v;
      else if (k === "grip") q[OFF.ex + 1] = v;
      else if (k === "shrug") q[OFF.ex + 2] = v;
      else if (k === "fist") q.set([v, v], OFF.curl);
      else if (k === "palms") q[OFF.curl + 2] = v;
      else if (k.endsWith("B")) {
        // both sides, mirrored on x (rotations mirror y and z)
        const f = k.slice(0, -1),
          rot = f === "t";
        q.set(v, OFF[f + "L"]);
        q.set(rot ? [v[0], -v[1], -v[2]] : [-v[0], v[1], v[2]], OFF[f + "R"]);
      } else q.set(v, OFF[k]);
    }
    return q;
  }

  get(p, k, out = new V3()) {
    const o = OFF[k];
    return out.set(p[o], p[o + 1], p[o + 2]);
  }
  rot(p, k) {
    const o = OFF[k];
    return new Q().setFromEuler(e.set(p[o], p[o + 1], p[o + 2], "YXZ"));
  }

  setWorld(name, q) {
    const par = this.par[name];
    this.wq[name].copy(q);
    this.b[name].quaternion.copy(this.wq[par].clone().invert().multiply(q));
  }
  place(name) {
    const par = this.par[name];
    this.wp[name]
      .copy(this.rest[name])
      .sub(this.rest[par])
      .applyQuaternion(this.wq[par])
      .add(this.wp[par]);
  }

  solveLimb(key, target, pole, handQ, reach = (D) => D) {
    const l = this.limb[key];
    this.place(l.a);
    const S = this.wp[l.a],
      T = target.clone(),
      d = T.clone().sub(S);
    const D = clamp(reach(d.length()), Math.abs(l.l1 - l.l2) + 0.02, (l.l1 + l.l2) * 0.9985);
    d.setLength(D);
    T.copy(S).add(d);
    d.normalize();
    const P = pole.clone().addScaledVector(d, -pole.dot(d));
    if (P.lengthSq() < 1e-6) P.copy(l.pole);
    P.normalize();
    const a = (l.l1 * l.l1 - l.l2 * l.l2 + D * D) / (2 * D),
      h = Math.sqrt(Math.max(0, l.l1 * l.l1 - a * a));
    const E = S.clone().addScaledVector(d, a).addScaledVector(P, h);
    this.setWorld(l.a, between(l.up, l.pole, E.clone().sub(S), P));
    this.place(l.b);
    const lo = between(l.lo, l.pole, T.clone().sub(E), P);
    let hand = handQ ? handQ(lo, T.clone().sub(E).normalize()) : null;
    if (hand && key.startsWith("arm")) {
      // the forearm carries half of the wrist twist
      const rel = lo.clone().invert().multiply(hand),
        ax = l.lo.clone().normalize();
      const dot = rel.x * ax.x + rel.y * ax.y + rel.z * ax.z,
        tw = new Q(ax.x * dot, ax.y * dot, ax.z * dot, rel.w);
      if (tw.length() > 1e-4) {
        tw.normalize();
        if (tw.w < 0) tw.set(-tw.x, -tw.y, -tw.z, -tw.w);
        lo.multiply(new Q().slerp(tw, 0.55));
      }
    }
    this.setWorld(l.b, lo);
    this.place(l.c);
    this.setWorld(l.c, hand ?? lo);
  }

  /** The hand at the end of forearm `lo`, its palm turned to the body: 0 as the forearm brings it, 1 flat against the thigh. */
  inward(lo, dir, s, k) {
    if (k < 0.01) return lo.clone();
    const flat = (v) => v.addScaledVector(dir, -v.dot(dir)),
      along = this.limb["arm" + s].lo.clone().normalize(),
      palm = along.cross(new V3(0, 0, 1)); // the thumb of a hand at rest points forward
    if (palm.y > 0) palm.negate();
    flat(palm.applyQuaternion(lo));
    const to = flat(new V3(s === "L" ? -1 : 1, 0, -0.2).applyQuaternion(this.wq.chest)),
      a = Math.atan2(new V3().crossVectors(palm, to).dot(dir), palm.dot(to));
    // an arm that points at the body or away from it has no such side
    return new Q()
      .setFromAxisAngle(dir, a * Math.min(k, 1) * clamp(to.length() * 1.6))
      .multiply(lo);
  }

  /**
   * A hand that is free turns as its forearm does (`own`). One that holds something has its thumb at `g` and its knuckles
   * at `d`, or, with no `d`, straight on from the forearm, along `dir`. What is free has neither, and not some direction
   * of its own: on the way from that one to a grip the hand would turn over.
   */
  hold(p, s, own, dir, grip) {
    const g = this.get(p, "g" + s),
      d = this.get(p, "d" + s),
      k = Math.min(grip, g.length());
    if (k < 0.01) return own;
    d.addScaledVector(dir, Math.max(0, k - d.length()));
    return own.slerp(
      between(new V3(0, 0, 1), this.limb["arm" + s].lo.clone().normalize(), g, d),
      k,
    );
  }

  /** How collarbone `s` turns after a hand that is wanted at `to`; the collarbone starts at `from` on a chest turned by `chest`. */
  collar(p, s, to, from, chest) {
    const c = "clav" + s,
      x = s === "L" ? 1 : -1,
      shrug = p[OFF.ex + 2],
      r = this.rest["arm" + s].clone().sub(this.rest[c]).normalize().applyQuaternion(chest),
      dir = to.clone().sub(from).normalize(),
      q = new Q().setFromUnitVectors(r, dir),
      a = 2 * Math.acos(Math.min(1, Math.abs(q.w))),
      up = dir.applyQuaternion(chest.clone().invert()).y,
      lift = ease((up + 0.1) / 0.9), // a raised arm takes its shoulder along
      { low, high, hang = 0 } = this.shrugs;
    return new Q()
      .slerp(q, (0.1 + 0.2 * ease(up * 5 + 0.5)) * Math.min(1, 1.6 / (a + 0.01)))
      .multiply(
        new Q().setFromAxisAngle(
          new V3(0, 0, x),
          shrug * 0.35 * (low + (1 - low) * lift) + high * lift + hang * (1 - lift),
        ),
      )
      .multiply(chest);
  }

  /** How much higher a shoulder is with the arm straight up. */
  get lift() {
    return this.rest.armL.distanceTo(this.rest.clavL) * Math.sin(this.shrugs.high);
  }

  apply(p, dt = 0, t = 0) {
    const b = this.b,
      wq = this.wq,
      wp = this.wp;
    wp.hips.set(p[0], p[1], p[2]);
    b.hips.position.copy(wp.hips);
    wq.hips.copy(this.rot(p, "hipR"));
    b.hips.quaternion.copy(wq.hips);
    for (const [n, k] of [
      ["spine", "spine"],
      ["chest", "chest"],
      ["neck", "neck"],
      ["head", "head"],
    ]) {
      this.place(n);
      const q = this.rot(p, k);
      b[n].quaternion.copy(q);
      wq[n].copy(wq[this.par[n]]).multiply(q);
    }
    this.place("jaw");
    const jq = new Q().setFromEuler(e.set(p[OFF.ex] * 0.42, 0, 0));
    b.jaw.quaternion.copy(jq);
    wq.jaw.copy(wq.head).multiply(jq);
    const grip = p[OFF.ex + 1];
    for (const s of ["L", "R"]) {
      const c = "clav" + s;
      this.place(c);
      const T = this.get(p, "h" + s);
      this.setWorld(c, this.quad ? wq.chest.clone() : this.collar(p, s, T, wp[c], wq.chest));
      this.solveLimb(
        "arm" + s,
        T,
        this.get(p, "e" + s),
        this.quad
          ? () => this.rot(p, "g" + s)
          : (lo, dir) => this.hold(p, s, this.inward(lo, dir, s, p[OFF.curl + 2]), dir, grip),
        this.quad ? undefined : (D) => this.reach("arm" + s, D, grip),
      );
      const foot = this.rot(p, "t" + s);
      this.solveLimb("leg" + s, this.get(p, "f" + s), this.get(p, "k" + s), () => foot);
    }
    if (this.tail)
      for (let i = 0; i < 6; i++) {
        const n = "tail" + i,
          k = 0.05 + i * 0.03;
        this.place(n);
        const q = new Q().setFromEuler(
          e.set(
            Math.sin(t * 1.3 - i * 0.6) * k * 0.7,
            Math.sin(t * 1.9 - i * 0.7) * k * 1.6 + this.tailAside * (i < 2 ? 0.6 : 0.08),
            0,
          ),
        );
        b[n].quaternion.copy(q);
        wq[n].copy(wq[this.par[n]]).multiply(q);
      }
  }

  /** Where the arm starts in pose `p`: before the collarbone reaches, or after it has gone for a `hand` wanted there. */
  shoulder(p, s, hand) {
    if (!hand) return this.follow(p, ["spine", "chest", "arm" + s]);
    const c = "clav" + s,
      from = this.follow(p, ["spine", "chest", c]),
      chest = this.rot(p, "hipR").multiply(this.rot(p, "spine")).multiply(this.rot(p, "chest"));
    return this.rest["arm" + s]
      .clone()
      .sub(this.rest[c])
      .applyQuaternion(this.collar(p, s, hand, from, chest))
      .add(from);
  }

  /** The same for any joint at the end of a `chain` from the hips, or for a `point` of the rest stance that moves with that joint. */
  follow(p, chain, point, out = new V3()) {
    const R = this.rest,
      q = this.rot(p, "hipR");
    this.get(p, "hip", out);
    let from = R.hips;
    for (const n of chain) {
      out.add(R[n].clone().sub(from).applyQuaternion(q));
      from = R[n];
      if (OFF[n] !== undefined) q.multiply(this.rot(p, n));
    }
    return point ? out.add(point.clone().sub(from).applyQuaternion(q)) : out;
  }

  /** From the wrist to where the hand holds things, in the rest stance: the middle of the fist, or where two claws meet. */
  palm(s) {
    const rh = this.limb["arm" + s].lo.clone().normalize(),
      up = new V3(0, 0, 1).cross(rh);
    if (up.y < 0) up.negate();
    const [along, back, side] = this.meta.hold ?? [
      0.085 * this.meta.hand,
      -0.042 * this.meta.hand,
      0,
    ];
    return rh
      .multiplyScalar(along)
      .addScaledVector(up, back)
      .add(new V3(0, 0, side));
  }

  /** Wrist position and hand frame that put the closed fist around `at`, with the bar along `axis` and knuckles towards `dir`. */
  grip(pose, side, at, axis, dir) {
    const rh = this.limb["arm" + side].lo.clone().normalize(),
      g = new V3(...axis).normalize(),
      d = new V3(...dir).normalize(),
      o = this.palm(side).applyQuaternion(between(new V3(0, 0, 1), rh, g, d));
    pose.set([at[0] - o.x, at[1] - o.y, at[2] - o.z], OFF["h" + side]);
    pose.set(g.toArray(), OFF["g" + side]);
    pose.set(d.toArray(), OFF["d" + side]);
    pose[OFF.ex + 1] = 1;
    pose[OFF.curl + (side === "L" ? 0 : 1)] = 1;
    return pose;
  }

  /** Centre of the closed fist in character space, where a bar would sit. */
  fist(s, out = new V3()) {
    return out
      .copy(this.palm(s))
      .applyQuaternion(this.wq["hand" + s])
      .add(this.wp["hand" + s]);
  }
}
