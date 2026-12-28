// Manes, beards, braids, whiskers and torn cloth, character by character.
import * as THREE from "three";
import { addSpareBeard } from "./berserk.js";
import { fuzzGeometry, fuzzMaterial } from "./fuzz.js";
import { lin, rnd, strand } from "./ribbons.js";

const V3 = THREE.Vector3;
export const BEARD_SWAY = 0.7;

export function addHair(actor) {
  const n = actor.name,
    R = actor.rig.rest,
    c = new V3(...actor.meta.headc),
    hs = actor.meta.heads,
    body = actor.meshes[0].geometry;
  const at = (x, y, z) => c.clone().add(new V3(x, y, z).multiplyScalar(hs));
  const fuzz = (count, len, lift, glow, cond, on) => {
    const m = new THREE.SkinnedMesh(
      fuzzGeometry(on ?? body, count, len, cond, !!on),
      fuzzMaterial(lift, glow),
    );
    m.receiveShadow = true;
    m.frustumCulled = false;
    m.bind(actor.rig.skeleton, new THREE.Matrix4());
    actor.group.add(m);
  };
  const solidHead = { c: at(0, 0.03, -0.01), r: new V3(0.086, 0.1, 0.105).multiplyScalar(hs) };
  if (n === "ded" && actor.look.paint) {
    addSpareBeard(actor, BEARD_SWAY);
    const pelt = actor.meshes.find((m) => m.name === "pelt").geometry;
    fuzz(20000, 0.045, [0.1, 0.064, 0.038], 0.5, null, pelt);
    fuzz(9000, 0.016, [0.16, 0.13, 0.11], 0.35);
  } else if (n === "ded") {
    const torso = [
      solidHead,
      { c: R.chest.clone().add(new V3(0, 0.1, 0.02)), r: new V3(0.6, 0.33, 0.345) },
      { c: R.neck.clone().add(new V3(0, 0.03, -0.07)), r: new V3(0.5, 0.17, 0.18) },
    ];
    const mane = [],
      beard = [],
      fine = [];
    for (let i = 0; i < 10500; i++) {
      const a = rnd(-Math.PI, Math.PI),
        el = rnd(-0.35, 1.5),
        d = new V3(Math.sin(a) * Math.cos(el), Math.sin(el), Math.cos(a) * Math.cos(el));
      if (d.z > 0.3 + Math.max(0, d.y) * 0.45 || (d.z > 0 && d.y < 0.1)) continue;
      const r = d.clone().multiply(solidHead.r).multiplyScalar(0.98).add(solidHead.c);
      mane.push(
        strand(r, d.clone().add(new V3(rnd(-0.3, 0.3), 0.1, rnd(-1.1, -0.3))), rnd(0.2, 0.44), {
          seg: 13,
          grav: 1.5,
          curl: 0.9,
          solids: torso,
          stiff: 0.35,
          c,
          face: at(0, 0, 0),
        }),
      );
    }
    for (let i = 0; i < 7200; i++) {
      const u = rnd(-1, 1),
        v = Math.pow(rnd(), 0.8),
        r = at(
          u * (0.072 - v * 0.03),
          -0.03 - v * 0.066 + Math.abs(u) * 0.022,
          0.03 + (1 - u * u) * 0.052 - v * 0.006,
        );
      const d = new V3(u * 0.65, -0.35, 1.0 - Math.abs(u) * 0.4);
      beard.push(
        strand(r, d, rnd(0.16, 0.4) * (1 - Math.abs(u) * 0.35), {
          seg: 12,
          grav: 0.95,
          curl: 1.0,
          solids: torso.slice(1),
          stiff: 0.35,
          c: at(0, 0, -0.1),
        }),
      );
    }
    for (let i = 0; i < 520; i++) {
      const s = i % 2 ? 1 : -1,
        u = rnd();
      fine.push(
        strand(
          at(s * (0.006 + u * 0.032), -0.036 - u * 0.006, 0.1 - u * 0.018),
          new V3(s * 1.2, -0.2, 0.7),
          rnd(0.07, 0.14),
          { seg: 6, grav: 0.8, curl: 0.5, c: at(0, 0, 0) },
        ),
      );
    }
    for (let i = 0; i < 300; i++) {
      const s = i % 2 ? 1 : -1,
        u = rnd();
      fine.push(
        strand(
          at(s * (0.012 + u * 0.044), 0.036 + u * 0.011, 0.096 - u * 0.022),
          new V3(s * 1.1, 0.5, 0.6),
          rnd(0.02, 0.05),
          { seg: 4, grav: 0.4, curl: 0.4, c: at(0, 0, 0) },
        ),
      );
    }
    const o = { color: lin(0.7, 0.58, 0.52), tip: lin(0.9, 0.81, 0.77), width: 0.0012, back: 0.95 };
    actor.addStrands(mane, { ...o, sway: 1 });
    actor.addStrands(beard, { ...o, sway: BEARD_SWAY, hang: "beard" });
    actor.beardTip = beard
      .reduce((sum, l) => sum.add(l.p.at(-1)), new V3())
      .divideScalar(beard.length);
    actor.addStrands(fine, { ...o, width: 0.0011, sway: 0.2 });
    addTatters(
      actor,
      "hips",
      26,
      0.3,
      R.hips.y - 0.1,
      [0.36, 0.26],
      lin(0.055, 0.048, 0.05),
      0.018,
      0.2,
    );
    addTatters(
      actor,
      "hips",
      5,
      0.12,
      R.hips.y + 0.1,
      [0.23, 0.2],
      lin(0.52, 0.03, 0.03),
      0.024,
      0.36,
      0.5,
    );
    fuzz(15000, 0.022, [0.16, 0.13, 0.11], 0.5);
  } else if (n === "babka") {
    for (const s of [1, -1]) {
      const lines = [],
        root = at(s * 0.072, -0.055, 0.035),
        solids = [{ c: R.chest.clone().add(new V3(0, 0.12, 0.02)), r: new V3(0.36, 0.26, 0.245) }],
        spine = strand(root, new V3(s * 0.8, -0.2, 0.9), 0.62, {
          seg: 22,
          grav: 0.9,
          curl: 0,
          solids,
          stiff: 0.3,
          c,
        }).p;
      for (let k = 0; k < 420; k++) {
        const lobe = (k % 3) * 2.094,
          ox = rnd(-1, 1) * 0.01,
          oz = rnd(-1, 1) * 0.01;
        const p = spine.map((q, i) => {
          const f = i * 0.85 + lobe,
            r = 0.017 * (1 - 0.35 * (i / 22));
          return q.clone().add(new V3(Math.sin(f) * r + ox, 0, Math.sin(f * 2) * r * 0.55 + oz));
        });
        lines.push({
          p,
          n: p.map((q, i) =>
            q
              .clone()
              .sub(spine[i])
              .add(new V3(0, 0, 0.012))
              .normalize(),
          ),
        });
      }
      actor.addStrands(lines, {
        color: lin(0.62, 0.55, 0.52),
        tip: lin(0.88, 0.81, 0.78),
        width: 0.0026,
        sway: 0.8,
      });
    }
    addTatters(
      actor,
      "hips",
      20,
      0.2,
      R.hips.y - 0.1,
      [0.3, 0.24],
      lin(0.1, 0.07, 0.07),
      0.02,
      0.16,
    );
    fuzz(5000, 0.014, [0.08, 0.065, 0.07], 0.35);
  } else if (n === "vnuchka") {
    const solids = [
        solidHead,
        { c: R.chest.clone().add(new V3(0, 0.08, 0)), r: new V3(0.31, 0.27, 0.225) },
        { c: R.hips.clone().add(new V3(0, 0.02, -0.03)), r: new V3(0.23, 0.2, 0.2) },
      ],
      lines = [];
    for (let i = 0; i < 8000; i++) {
      const front = i % 4 === 0,
        s = rnd() < 0.5 ? 1 : -1,
        a = front ? rnd(0.2, 0.75) * s : Math.PI + rnd(-1.65, 1.65),
        el = rnd(0.05, 1.45);
      const d = new V3(Math.sin(a) * Math.cos(el), Math.sin(el), Math.cos(a) * Math.cos(el)),
        r = d.clone().multiply(solidHead.r).multiplyScalar(1.0).add(solidHead.c);
      if (!front && r.z > c.z + 0.04) continue;
      lines.push(
        strand(
          r,
          front ? new V3(s * 0.75, 0.3, 0.5) : d.clone().add(new V3(d.x * 0.5, 0.2, -0.3)),
          rnd(0.7, 0.96),
          {
            seg: 16,
            grav: 2.2,
            curl: 0.1,
            solids,
            stiff: 0.2,
            c,
            face: front ? at(0, 0, 0) : null,
          },
        ),
      );
    }
    actor.addStrands(lines, {
      color: lin(0.72, 0.65, 0.62),
      tip: lin(0.92, 0.86, 0.84),
      width: 0.0014,
      sway: 1.6,
      back: 0.9,
    });
    addTatters(
      actor,
      "hips",
      6,
      0.14,
      R.hips.y + 0.05,
      [0.165, 0.155],
      lin(0.52, 0.03, 0.05),
      0.02,
      0.5,
      0.4,
    );
  } else if (n === "koshka" || n === "myshka") {
    const w = [],
      k = n === "koshka" ? 1 : 0.72;
    for (let i = 0; i < 22; i++) {
      const s = i % 2 ? 1 : -1,
        j = Math.floor(i / 2);
      w.push({
        ...strand(
          c
            .clone()
            .add(new V3(s * 0.034 * k, -0.022 - (j % 4) * 0.005, n === "koshka" ? 0.092 : 0.112)),
          new V3(s, 0.15 - (j % 5) * 0.11, 0.35),
          rnd(0.13, 0.22) * k,
          { seg: 7, grav: 0.18, curl: 0, c },
        ),
        r: 0.8,
      });
    }
    actor.addStrands(
      w,
      {
        color: lin(0.75, 0.7, 0.62),
        tip: lin(0.98, 0.95, 0.9),
        width: 0.0014,
        sway: 0.15,
        back: 2.4,
      },
      "head",
      false,
    );
    fuzz(
      n === "koshka" ? 16000 : 15000,
      n === "koshka" ? 0.02 : 0.021,
      n === "koshka" ? [0.012, 0.01, 0.012] : [0.12, 0.1, 0.1],
      n === "koshka" ? 0.5 : 0.55,
      (p) => p.y > 0.12,
    );
    if (n === "koshka")
      addTatters(
        actor,
        "hips",
        4,
        0.1,
        R.hips.y + 0.04,
        [0.19, 0.17],
        lin(0.46, 0.025, 0.03),
        0.024,
        0.34,
        0.5,
      );
  } else if (n === "zhuchka") fuzz(17000, 0.024, [0.1, 0.085, 0.075], 0.5);
  else if (n === "krot") fuzz(9000, 0.022, [0.03, 0.03, 0.04], 0.8, (p) => p.y > 0.2);
  else if (n === "gus") fuzz(9000, 0.03, [0.12, 0.12, 0.11], 0.5, (p) => p.y > 0.5);
  else if (n === "repka") actor.leaves(new V3(0, R.hips.y + 0.9, 0), "chest", 1.0);
}

/** Torn cloth hanging from a belt line. */
export function addTatters(actor, bone, n, spread, y, [rx, rz], color, width, len, k = 0.22) {
  const lines = [];
  for (let i = 0; i < n; i++) {
    const a =
        spread < 0.15
          ? rnd(-0.6, 0.6) + (i % 2 ? 0.9 : 2.2)
          : (i / n) * Math.PI * 2 + rnd(-0.1, 0.1),
      r = new V3(Math.cos(a) * rx, y, Math.sin(a) * rz - 0.02),
      d = new V3(Math.cos(a) * k, -1, Math.sin(a) * k);
    const L = len * rnd(0.5, 1.2),
      p = Array.from({ length: 6 }, (_, j) => r.clone().addScaledVector(d, (L * j) / 5));
    lines.push({ p, n0: new V3(Math.cos(a), 0.1, Math.sin(a)), r: rnd(0.3, 1) });
  }
  actor.addStrands(
    lines,
    { color, tip: color, width, rough: 0.95, back: 0.25, sway: 0.8, hang: "cloth" },
    bone,
  );
}
