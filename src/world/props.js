// Everything lying around. Household things are built for people half this size; the iron is not.
import * as THREE from "three";
import { MAT } from "../kit/mats.js";
import { rnd, v } from "../kit/random.js";
import { cyl, mesh } from "../kit/shapes.js";
import { barbell, bucket, castKettlebells, kettlebell } from "./iron.js";
import { groundH, SPOT } from "./terrain.js";
import { thing } from "./thing.js";
import { onLang, tr } from "../lang/index.js";

const put = (scene, o, x, z, y = 0, yaw = 0) => {
  o.position.set(x, groundH(x, z) + y, z);
  o.rotation.y = yaw;
  scene.add(o);
  return o;
};
const lathe = (pts, mat, seg = 28) =>
  mesh(
    new THREE.LatheGeometry(
      pts.map(([x, y]) => new THREE.Vector2(x, y)),
      seg,
    ),
    mat,
  );
const group = (...m) => {
  const g = new THREE.Group();
  g.add(...m);
  return g;
};
const box = (w, h, d, mat, p, r) => mesh(new THREE.BoxGeometry(w, h, d), mat, p, 1, r);

/** A pancake cast like an Olympic plate, axis along x. */
export function blinPlate(r = 0.7, t = 0.05) {
  const g = new THREE.LatheGeometry(
    [
      [0.001, -t],
      [r * 0.6, -t * 1.1],
      [r * 0.93, -t],
      [r, -t * 0.35],
      [r, t * 0.35],
      [r * 0.93, t],
      [r * 0.6, t * 1.1],
      [0.001, t],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
    56,
  );
  const p = g.attributes.position,
    uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i),
      a = Math.atan2(z, x),
      k = 1 + 0.018 * Math.sin(a * 5) + 0.012 * Math.sin(a * 9 + 1);
    p.setX(i, x * k);
    p.setZ(i, z * k);
    uv.setXY(i, 0.5 + (x / r) * 0.475, 0.5 + (z / r) * 0.475);
  }
  g.computeVertexNormals();
  const m = new THREE.Mesh(g.rotateZ(Math.PI / 2), MAT.pancake);
  m.castShadow = m.receiveShadow = true;
  return m;
}

export const bench = (w = 0.9, h = 0.34, d = 0.26) => {
  const g = group(box(w, 0.05, d, MAT.old, [0, h, 0]));
  for (const x of [-1, 1])
    g.add(box(0.06, h, d * 0.8, MAT.old, [x * w * 0.38, h / 2, 0], [0, 0, x * 0.1]));
  return g;
};

/** Its zero is in the middle: it stands in the ground up to the waist. The generator painted it as dark as the soil, and Zhuchka asks for a white one. */
export async function bone(h) {
  const m = await thing("kost", { color: new THREE.Color(1.8, 1.9, 2.1) });
  m.scale.setScalar(h);
  m.position.y = -h / 2;
  return group(m);
}
export const pot = () =>
  group(
    lathe(
      [
        [0.001, 0],
        [0.1, 0],
        [0.17, 0.08],
        [0.18, 0.15],
        [0.13, 0.23],
        [0.145, 0.26],
        [0.12, 0.25],
        [0.12, 0.22],
      ],
      MAT.clay,
    ),
    mesh(
      new THREE.SphereGeometry(0.12, 20, 8, 0, 6.3, 0, 1.2),
      MAT.cream,
      [0, 0.19, 0],
      [1, 0.5, 1],
    ),
  );
/** A wedge on its broad side, the tip to -x. It has to shine out of the grass, and in the red light of the last three per cent. */
export async function cheese(h) {
  const m = await thing("syr", { color: new THREE.Color(1.7, 1.75, 1.5) });
  m.scale.setScalar(h);
  return m;
}
export const chalkBag = () =>
  group(
    lathe(
      [
        [0.001, 0],
        [0.13, 0.01],
        [0.16, 0.1],
        [0.1, 0.2],
        [0.06, 0.23],
        [0.1, 0.28],
      ],
      MAT.red,
    ),
    mesh(new THREE.SphereGeometry(0.075, 14, 8), MAT.cream, [0, 0.24, 0], [1, 0.5, 1]),
  );
const cup = () =>
  group(
    lathe(
      [
        [0.001, 0],
        [0.03, 0],
        [0.045, 0.07],
        [0.04, 0.07],
      ],
      MAT.cream,
      16,
    ),
  );

function well() {
  const g = new THREE.Group();
  for (let i = 0; i < 4; i++)
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2,
        m = cyl(v(-0.52, 0, 0), v(0.52, 0, 0), 0.075, MAT.log);
      const h = group(m);
      h.position.set(Math.sin(a) * 0.42, 0.08 + i * 0.14 + (k % 2) * 0.07, Math.cos(a) * 0.42);
      h.rotation.y = a;
      g.add(h);
    }
  g.add(
    mesh(
      new THREE.CircleGeometry(0.4, 20).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x05080a, roughness: 0.06, metalness: 0.3 }),
      [0, 0.42, 0],
    ),
  );
  for (const x of [-1, 1]) g.add(cyl(v(x * 0.5, 0, 0), v(x * 0.5, 1.35, 0), 0.05, MAT.old));
  g.add(cyl(v(-0.62, 1.1, 0), v(0.7, 1.1, 0), 0.06, MAT.old));
  for (const s of [1, -1])
    g.add(box(1.4, 0.04, 0.55, MAT.old, [0, 1.45, s * 0.22], [s * 0.6, 0, 0]));
  return g;
}

function kennel() {
  const g = group(
    box(0.95, 0.62, 0.05, MAT.old, [0, 0.31, -0.5]),
    box(0.05, 0.62, 1.0, MAT.old, [-0.46, 0.31, 0]),
    box(0.05, 0.62, 1.0, MAT.old, [0.46, 0.31, 0]),
    box(0.24, 0.62, 0.05, MAT.old, [-0.35, 0.31, 0.5]),
    box(0.24, 0.62, 0.05, MAT.old, [0.35, 0.31, 0.5]),
    box(0.95, 0.2, 0.05, MAT.old, [0, 0.62, 0.5]),
  );
  for (const s of [1, -1])
    g.add(box(0.72, 0.05, 1.2, MAT.old, [s * 0.27, 0.86, 0], [0, 0, -s * 0.72]));
  g.add(box(0.86, 0.6, 0.9, MAT.hole, [0, 0.3, 0]));
  return g;
}

function sign(lines) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const x = c.getContext("2d"),
    t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const paint = () => {
    x.fillStyle = "#3a2616";
    x.fillRect(0, 0, 512, 256);
    x.strokeStyle = "#1c1009";
    x.lineWidth = 3;
    for (let i = 0; i < 26; i++) {
      x.beginPath();
      x.moveTo(0, i * 11);
      x.bezierCurveTo(170, i * 11 + 9, 340, i * 11 - 9, 512, i * 11 + 3);
      x.stroke();
    }
    x.fillStyle = "#e6cfa2";
    x.textAlign = "center";
    x.font = "900 58px 'Sofia Sans Extra Condensed', 'Arial Narrow', sans-serif";
    lines.forEach((s, i) => x.fillText(tr(s), 256, 74 + i * 62));
    t.needsUpdate = true;
  };
  paint();
  onLang(paint);
  return group(
    cyl(v(0, -0.2, 0), v(0, 1.0, 0), 0.04, MAT.old),
    mesh(
      new THREE.BoxGeometry(0.95, 0.48, 0.04),
      [
        MAT.old,
        MAT.old,
        MAT.old,
        MAT.old,
        new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 }),
        MAT.old,
      ],
      [0, 0.98, 0.04],
      1,
      [0, 0, 0.05],
    ),
  );
}

/** A shelf between two posts for the pancake plates. */
function rack() {
  const g = new THREE.Group();
  for (const x of [-0.8, 0.8]) g.add(cyl(v(x, 0, 0), v(x, 0.85, 0), 0.06, MAT.iron));
  for (const y of [0.18, 0.8]) g.add(cyl(v(-0.8, y, 0), v(0.8, y, 0), 0.035, MAT.iron));
  return g;
}

/** A block to chop on, `h` high. */
const stump = (h, r) =>
  group(
    cyl(v(0, -0.1, 0), v(0, h, 0), r, MAT.bark, r * 0.86),
    mesh(new THREE.CylinderGeometry(r * 0.845, r * 0.845, 0.02, 28), MAT.end, [0, h + 0.005, 0]),
  );

export async function props(W, scene, rock) {
  MAT.clay = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0.24, 0.085, 0.035),
    roughness: 0.6,
  });
  MAT.cream = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0.82, 0.76, 0.64),
    roughness: 0.5,
  });
  MAT.hole = new THREE.MeshStandardMaterial({
    color: new THREE.Color(0.02, 0.012, 0.008),
    roughness: 1,
  });
  const P = (W.props = {}),
    loose = (W.loose = []),
    S = SPOT;

  P.bench = put(scene, bench(1.5, 0.34, 0.3), S.bench.x + 1.1, S.bench.z + 0.6, 0, 0.25);
  P.stump = put(scene, stump(0.62, 0.42), S.stump.x, S.stump.z);
  P.well = put(scene, well(), S.well.x, S.well.z + 1.4, 0, 0.3);
  P.kennel = put(scene, kennel(), S.kennel.x + 0.9, S.kennel.z - 0.3, 0, -0.5);
  P.rack = put(scene, rack(), S.press.x + 2.35, S.press.z - 1.3, 0, 0.1);
  P.bar = put(scene, barbell([], 3.4, 0.042), S.press.x + 1.5, S.press.z + 0.8, 0.06, 0.06);

  // the kettlebell in the stone
  P.stone = await rock("kamen", MAT.stone);
  P.stone.scale.setScalar(1.35);
  put(scene, P.stone, S.sword.x, S.sword.z, 0.32);
  P.sword = await thing("girya", { color: new THREE.Color(1.9, 1.5, 0.95), roughness: 0.62 });
  P.sword.scale.setScalar(1.35);
  P.sword.rotation.set(0.04, -0.3, -0.1);
  P.sword.position.set(S.sword.x, P.stone.position.y + 0.2, S.sword.z);
  scene.add(P.sword);

  // the music of the yard does not catch the eye: small, in the shade of the eaves, on a block that keeps it above the grass.
  // It looks a little to the left, or the low sun of the morning leaves its face black.
  const tape = await thing("magnitofon");
  tape.scale.setScalar(0.55);
  put(scene, stump(0.4, 0.36), S.tape.x, S.tape.z);
  P.boombox = put(scene, group(tape), S.tape.x, S.tape.z, 0.41, -0.15);

  // quest things
  P.bone = put(scene, await bone(1.3), 10.2, 2.9, 0.3, -0.15);
  P.bone.rotation.z = 0.3;
  P.cream = put(scene, pot(), S.izba.x + 2.6, S.izba.z + 2.9);
  P.chalk = put(scene, chalkBag(), S.sword.x - 1.1, S.sword.z + 0.5);
  P.cheese = put(scene, await cheese(0.25), S.barn.x - 0.9, S.barn.z + 2.7, 0.02, 0.3);

  // iron that fits its owners
  await castKettlebells();
  for (const [x, z, r, m] of [
    [-9.6, -2.3, 0.42, "iron"],
    [-8.9, -2.0, 0.3, "rust"],
    [6.9, -4.2, 0.36, "iron"],
    [13.3, -3.9, 0.46, "iron"],
    [3.6, -6.9, 0.34, "rust"],
  ])
    put(scene, kettlebell(r, m), x, z, 0, rnd(0, 3));
  P.goldBell = put(scene, kettlebell(0.24, "gold"), S.barn.x + 2.3, S.barn.z + 2.8);
  P.goldBell.scale.y *= 1.25; // it was laid, not cast
  const spare = put(
    scene,
    barbell([0.62, 0.5], 2.6, 0.04, await thing("disk")),
    7.6,
    -2.2,
    0.62,
    0.5,
  );
  W.spare = spare;

  // crockery, all of it too small
  for (const [o, x, z] of [
    [bucket(0.16), -4.0 + 1.0, -7.0],
    [bucket(0.14), -10.4, -4.0],
    [bucket(0.15), 11.9, -5.9],
    [cup(), 9.5, -4.0],
    [cup(), 9.8, -4.1],
    [pot(), 12.6, -6.1],
  ])
    loose.push(
      put(scene, o, x, z, o.children.length < 2 && x < 9.9 && x > 9.4 ? 0.37 : 0, rnd(0, 3)),
    );
  P.sign = put(
    scene,
    sign(["ЛЕЖАЛ НА ПЕЧИ", "33 ГОДА.", "ПОТОМ — БАЗА."]),
    S.izba.x + 4.0,
    S.izba.z + 2.6,
    0,
    0.2,
  );

  // a proper bar hung in the crooked tree
  const y = 4.15,
    g = (P.pull = new THREE.Group());
  g.position.set(S.bar.x, groundH(S.bar.x, S.bar.z), S.bar.z);
  g.add(cyl(v(-1.6, y, 0), v(1.6, y, 0), 0.045, MAT.steel));
  for (const x of [-1.45, 1.45])
    for (let i = 0; i < 9; i++)
      g.add(
        mesh(
          new THREE.TorusGeometry(0.075, 0.02, 6, 14),
          MAT.iron,
          [x, y + 0.08 + i * 0.115, 0],
          [0.75, 1, 1],
          [0, i % 2 ? Math.PI / 2 : 0, 0],
        ),
      );
  scene.add(g);
  P.pullY = y;
  return P;
}
