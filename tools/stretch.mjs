// node tools/stretch.mjs [name...] [--from=<commit>]: how much of the skin of a body is pulled or squeezed to double or half its size, pose by pose, now and in that commit (HEAD unless it is named).
// A share says nothing alone: baggy trousers in the splits have the largest one and look right. It compares two fits of one body, and the bones next to it say where to look.
// The measure comes from scan_skin.py of github.com/gokayfem/conceptual-smooth-rigging.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import * as THREE from "three";
import { LOOKS } from "../src/characters/looks.js";
import { Hands } from "../src/engine/hands.js";
import { loadModel } from "../src/engine/loader.js";
import { OFF, Rig } from "../src/engine/rig.js";
import { quadruped } from "../src/game/gait.js";
import * as P from "../src/game/poses.js";

const root = path.resolve(import.meta.dirname, ".."),
  LIMIT = 2, // times longer or shorter
  // what pulls hardest at the places where a fit goes wrong: armpits, shoulders, belt, groin, knees
  PEOPLE = {
    stand: P.stand,
    "arms up": P.doubleBiceps,
    press: (r) => P.press(r, 1),
    "arms folded": P.armsFolded,
    "hands on hips": P.handsOnHips,
    "push-up": (r) => P.pushup(r, 0),
    deadlift: (r) => P.deadlift(r, 0),
    squat: (r) => P.squat(r, 1),
    splits: (r) => P.split(r, 1),
    sit: P.sit,
  },
  BEASTS = {
    stand: P.stand,
    walk: (r) => quadruped(r, r.base(), 0.25),
    haunches: (r) => P.haunches(r, 1),
  };

/** The skin of a packed body on our skeleton. The game holds some heads back (`nape`, `neckless` in looks.js), here they go as far as a pose asks. */
async function body(name, file) {
  globalThis.REPKA_MODELS = { [name]: file.toString("base64") };
  globalThis.REPKA_COME = { [`models/${name}`]: Promise.resolve() };
  const { meta, parts } = await loadModel(name),
    { shrugs, spread = 1 } = LOOKS[name],
    rig = new Rig(meta);
  if (shrugs) rig.shrugs = shrugs;
  rig.spread = spread;
  const skins = parts.map(({ g }) => {
    const m = new THREE.SkinnedMesh(g);
    m.bind(rig.skeleton, new THREE.Matrix4());
    return m;
  });
  return { rig, skins, hands: Hands.has(rig) && new Hands(rig) };
}

/** Where a pose takes every point of a skin. */
function posed(m) {
  const { position } = m.geometry.attributes,
    out = new Float32Array(position.count * 3),
    v = new THREE.Vector3();
  for (let i = 0; i < position.count; i++)
    m.applyBoneTransform(i, v.fromBufferAttribute(position, i)).toArray(out, i * 3);
  return out;
}

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const edge = (p, a, b) => [0, 1, 2].map((k) => p[b * 3 + k] - p[a * 3 + k]);

/** How long the shortest and the longest line of length one on triangle `a`, `b`, `c` of `from` is in `to`, and the area it had. */
function strain(from, to, a, b, c) {
  const u = edge(from, a, b),
    v = edge(from, a, c),
    long = Math.sqrt(dot(u, u)),
    along = dot(u, v) / long,
    high = Math.sqrt(Math.max(0, dot(v, v) - along * along));
  if (!(high > long * 1e-6)) return null; // a sliver has no shape to lose
  // where two lines of length one, along the first edge and square to it, went
  const x = edge(to, a, b).map((q) => q / long),
    y = edge(to, a, c).map((q, k) => (q - along * x[k]) / high),
    [xx, yy, xy] = [dot(x, x), dot(y, y), dot(x, y)],
    max = Math.sqrt((xx + yy + Math.hypot(xx - yy, 2 * xy)) / 2);
  return {
    max,
    min: max && Math.sqrt(Math.max(0, xx * yy - xy * xy)) / max,
    area: (long * high) / 2,
  };
}

/** The bone that holds most of a triangle. */
function owner({ skinIndex, skinWeight }, corners) {
  const held = new Map();
  for (const i of corners)
    for (let k = 0; k < 4; k++) {
      const b = skinIndex.getComponent(i, k);
      held.set(b, (held.get(b) ?? 0) + skinWeight.getComponent(i, k));
    }
  return [...held].reduce((a, b) => (b[1] > a[1] ? b : a))[0];
}

/** For every pose the share of the skin that is out of shape, and the share of the whole skin that lies so at each bone. */
async function measure(name, file) {
  const { rig, skins, hands } = await body(name, file),
    out = {};
  for (const [pose, make] of Object.entries(rig.quad ? BEASTS : PEOPLE)) {
    const p = make(rig),
      at = {};
    let all = 0,
      bad = 0;
    rig.apply(p);
    if (hands) hands.update(p[OFF.curl], p[OFF.curl + 1], null, 9);
    rig.root.updateMatrixWorld(true);
    for (const m of skins) {
      const g = m.geometry,
        from = g.attributes.position.array,
        to = posed(m);
      for (let t = 0; t < g.index.count; t += 3) {
        const corners = g.index.array.subarray(t, t + 3),
          s = strain(from, to, ...corners);
        if (!s) continue;
        all += s.area;
        if (s.max <= LIMIT && s.min >= 1 / LIMIT) continue;
        bad += s.area;
        const bone = rig.bones[owner(g.attributes, corners)].name;
        at[bone] = (at[bone] ?? 0) + s.area;
      }
    }
    for (const b in at) at[b] /= all;
    out[pose] = { share: bad / all, at };
  }
  return out;
}

const percent = (x) => (x * 100).toFixed(1);
const top = (at) =>
  Object.entries(at)
    .filter(([, x]) => Math.abs(x) >= 0.0005)
    .toSorted((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
    .slice(0, 4);

/** The file as it was in a commit, or nothing for a body that is newer. */
function before(commit, file) {
  const git = (...args) => execFileSync("git", args, { cwd: root, maxBuffer: 1 << 28 });
  return git("ls-tree", "--name-only", commit, "--", file).length
    ? git("show", `${commit}:${file}`)
    : null;
}

function report(name, note, now, was) {
  console.log(`\n${name}, ${note}`);
  for (const [pose, { share, at }] of Object.entries(now)) {
    const old = was?.[pose],
      change = {};
    if (old)
      for (const b of new Set([...Object.keys(at), ...Object.keys(old.at)]))
        change[b] = (at[b] ?? 0) - (old.at[b] ?? 0);
    const where = old
      ? top(change).map(([b, x]) => `${b} ${x > 0 ? "+" : ""}${percent(x)}`)
      : top(at).map(([b, x]) => `${b} ${percent(x)}`);
    console.log(
      `  ${pose.padEnd(14)}${old ? `${percent(old.share).padStart(5)} -> ` : ""}${percent(share).padStart(5)} %   ${where.join(", ")}`,
    );
  }
}

const args = process.argv.slice(2),
  commit = args.find((a) => a.startsWith("--from="))?.slice(7) ?? "HEAD",
  names = args.filter((a) => !a.startsWith("--"));
for (const name of names.length ? names : Object.keys(LOOKS)) {
  const file = `models/${name}.bin.gz`,
    now = fs.readFileSync(path.join(root, file)),
    was = before(commit, file),
    same = was?.equals(now),
    note = same ? `the same as in ${commit}` : was ? `${commit} -> now` : `not in ${commit}`;
  report(name, note, await measure(name, now), was && !same && (await measure(name, was)));
}
