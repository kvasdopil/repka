// Under the turnip: roots, candles, tea and somebody who holds the whole thing with two claws.
import * as THREE from "three/webgpu";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import * as T from "three/tsl";
import { texture } from "../engine/textures.js";
import * as P from "../game/poses.js";
import { G } from "../materials/globals.js";
import { cyl, mesh } from "../kit/shapes.js";
import { MAT } from "../kit/mats.js";
import { v } from "../kit/random.js";

const AT = v(0, -200, 0),
  /** From the middle of his grip into the ring that the two claws make, close to where they meet. */
  PINCH = v(0.14, -0.026, 0.05),
  /** Where his claws hold the root while nobody pulls: no further than his arm goes. */
  ROOT = v(0.46, 3.48, 0.46);

/** The painted wall, mirrored past its edges and fading there, with flames that flicker. */
function wallMaterial() {
  const { smoothstep, vec2 } = T,
    m = new THREE.MeshBasicNodeMaterial();
  m.colorNode = T.Fn(() => {
    const q = T.uv().sub(0.5).mul(2).add(0.5).toConst(),
      mirrored = q.mod(2).oneMinus().abs().oneMinus(),
      c = T.texture(texture("lair", { repeat: false }), mirrored).rgb.toVar(),
      e = q.sub(0.5).abs().sub(0.42).max(vec2(0)).toConst();
    c.mulAssign(e.dot(e).mul(-14).exp());
    const flame = smoothstep(0.55, 0.95, c.r).mul(T.step(c.b, 0.75)),
      flicker = G.time
        .mul(9)
        .add(q.x.mul(60))
        .sin()
        .mul(G.time.mul(5.3).add(q.y.mul(40)).sin());
    c.mulAssign(flame.mul(flicker.mul(0.35).add(0.5)).add(1));
    return c.mul(c).mul(0.9).add(c.mul(0.35));
  })();
  return m;
}

/** Oxblood leather, a round tufted back with a rolled edge, and arms that end in gilded scrolls. */
function armchair() {
  const g = new THREE.Group(),
    leather = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(0.1, 0.005, 0.004),
      roughness: 0.3,
      clearcoat: 0.5,
      clearcoatRoughness: 0.25,
    }),
    [x0, y0, z0] = [0, 2.25, -1.75];
  g.add(
    mesh(new THREE.BoxGeometry(2.7, 0.9, 1.6), leather, [0, 0.45, -1.0]),
    mesh(new THREE.SphereGeometry(1, 48, 32).scale(1.7, 1.7, 0.26), leather, [x0, y0, z0]),
    mesh(new THREE.TorusGeometry(1.68, 0.17, 20, 72), leather, [x0, y0, z0 + 0.06]),
  );
  const studs = [];
  for (let row = -2; row <= 2; row++)
    for (let k = -2; k <= 2; k++) {
      const x = (k + (row % 2 ? 0.5 : 0)) * 0.62,
        y = row * 0.54,
        r = (x * x + y * y) / (1.7 * 1.7);
      if (r < 0.75)
        studs.push(
          new THREE.SphereGeometry(0.045, 12, 8).translate(
            x0 + x,
            y0 + y,
            z0 + 0.26 * Math.sqrt(1 - r),
          ),
        );
    }
  g.add(mesh(mergeGeometries(studs), MAT.gold));
  for (const x of [-1.62, 1.62]) {
    g.add(
      mesh(new THREE.BoxGeometry(0.46, 1.0, 1.7), leather, [x, 0.55, -0.9]),
      cyl(v(x, 1.12, -1.7), v(x, 1.12, 0.0), 0.32, leather),
      mesh(new THREE.SphereGeometry(0.13, 20, 14), MAT.gold, [x, 0.1, -0.12]),
    );
    for (const [r, tube] of [
      [0.3, 0.05],
      [0.18, 0.045],
      [0.06, 0.05],
    ])
      g.add(mesh(new THREE.TorusGeometry(r, tube, 12, 40), MAT.gold, [x, 1.12, 0.02]));
  }
  return g;
}

/** Porcelain with a gilded rim and roses. It is held by the ear, which is where its zero is. */
export function teacup() {
  const g = new THREE.Group(),
    china = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(0.78, 0.72, 0.62),
      roughness: 0.22,
      clearcoat: 1,
      side: THREE.DoubleSide,
    }),
    X = 0.26; // from the ear to the middle of the cup
  const wall = [
    [0.001, 0],
    [0.075, 0],
    [0.08, 0.025],
    [0.13, 0.06],
    [0.18, 0.13],
    [0.205, 0.21],
    [0.215, 0.235],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  g.add(
    mesh(new THREE.LatheGeometry(wall, 40), china, [X, -0.13, 0]),
    mesh(new THREE.TorusGeometry(0.215, 0.007, 8, 48).rotateX(Math.PI / 2), MAT.gold, [
      X,
      0.105,
      0,
    ]),
    mesh(
      new THREE.CircleGeometry(0.2, 32).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x401405, roughness: 0.1 }),
      [X, 0.07, 0],
    ),
    mesh(new THREE.TorusGeometry(0.06, 0.014, 10, 28), MAT.gold, [0.03, 0.02, 0]),
  );
  // flowers lie on the wall: a turn round the cup, a height and a size
  const paint = (color, spots) => {
    const parts = spots.map(([turn, up, size, long = 1, lean = 0]) => {
      const r = 0.176 + up * 0.36;
      return new THREE.SphereGeometry(size, 10, 8)
        .scale(long, 0.8, 0.2)
        .rotateZ(lean)
        .rotateX(-0.42)
        .rotateY(turn)
        .translate(X + Math.sin(turn) * r, up, Math.cos(turn) * r);
    });
    g.add(
      mesh(
        mergeGeometries(parts),
        new THREE.MeshPhysicalMaterial({ color, roughness: 0.3, clearcoat: 1 }),
      ),
    );
  };
  const roses = [
      [0, 0.03, 1],
      [0.4, 0.052, 0.6],
      [-0.42, 0.012, 0.55],
    ],
    ring = (n, far, size) =>
      roses.flatMap(([turn, up, k]) =>
        Array.from({ length: n }, (_, i) => {
          const a = (i / n) * Math.PI * 2 + n;
          return [turn + Math.cos(a) * far * k * 5, up + Math.sin(a) * far * k, size * k];
        }),
      );
  paint(0xa8322c, ring(6, 0.03, 0.021));
  paint(0x7c1210, ring(4, 0.014, 0.019));
  paint(0x3a0504, ring(1, 0, 0.011));
  paint(0x47682c, [
    [0.2, -0.004, 0.02, 1.9, -0.5],
    [0.27, 0.078, 0.017, 1.9, 0.6],
    [-0.24, 0.06, 0.019, 1.9, 2.4],
    [-0.2, -0.026, 0.017, 1.9, 0.5],
    [0.56, 0.02, 0.014, 1.9, -0.7],
    [-0.62, 0.04, 0.013, 1.9, 2.4],
  ]);
  return g;
}

export class Lair {
  constructor(g) {
    this.g = g;
    const s = (this.group = new THREE.Group());
    s.position.copy(AT);
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(32.4, 21.6), wallMaterial());
    wall.position.set(0, 3.9, -2.4);
    s.add(wall);
    const floor = mesh(
      new THREE.PlaneGeometry(40, 16).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x0b0604, roughness: 0.75 }),
      [0, 0, 4.0],
    );
    s.add(floor);
    s.add(armchair());
    // the taproot, coming down from the light
    const curve = new THREE.CatmullRomCurve3([
        v(0.8, 13.5, -1.5),
        v(0.5, 5.5, -0.9),
        v(0.25, 2.9, -0.4),
        v(0.12, 1.1, -0.08),
        v(0, 0, 0), // in his claws
        v(-0.04, -0.25, 0.03),
        v(0.0, -0.5, 0.0),
      ]),
      steps = 72,
      root = new THREE.TubeGeometry(curve, steps, 1, 12),
      p = root.attributes.position,
      // a thread in his claws, wider and wider towards the turnip
      thick = (h) =>
        h > 0 ? Math.min(0.9, 0.045 + 0.012 * h + 0.011 * h * h) : 0.045 * Math.max(0.1, 1 + h);
    for (let i = 0; i < p.count; i++) {
      const c = curve.getPointAt(Math.floor(i / 13) / steps),
        k = thick(c.y);
      p.setXYZ(
        i,
        c.x + (p.getX(i) - c.x) * k,
        c.y + (p.getY(i) - c.y) * k,
        c.z + (p.getZ(i) - c.z) * k,
      );
    }
    root.computeVertexNormals();
    this.root = mesh(
      root,
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(0.62, 0.36, 0.07),
        roughness: 0.5,
        clearcoat: 0.3,
      }),
    );
    s.add(this.root);
    this.cup = teacup();
    this.cup.scale.setScalar(1.25);
    s.add(this.cup);
    this.light = new THREE.PointLight(new THREE.Color(1, 0.5, 0.2), 26, 20, 2);
    this.light.position.set(-2.6, 3.4, 3.0);
    s.add(this.light);
    this.face = new THREE.PointLight(new THREE.Color(1, 0.72, 0.45), 9, 7, 2);
    this.face.position.set(0.7, 3.5, 2.6);
    s.add(this.face);
    // cold light from somewhere above: black fur is all highlights
    const cold = new THREE.PointLight(new THREE.Color(0.55, 0.78, 1), 34, 12, 2);
    cold.position.set(3.0, 5.4, 0.6);
    s.add(cold);
  }

  enter() {
    const { g } = this,
      k = (this.krot = g.cast.krot),
      L = g.app.cinema.look;
    g.app.scene.add(this.group);
    k.group.visible = true;
    g.cast.list.push(k);
    k.script = true;
    k.group.position.set(AT.x, AT.y, AT.z - 0.55);
    k.group.rotation.y = k.heading = 0;
    this.old = { fog: L.fogDen, dust: L.dust };
    L.fogDen = 0.0;
    L.dust = 0.004;
    g.fx.sun = 0.35;
    g.focus = k.group.position;
    this.pull = 0;
    this.sip = 0;
    this.tick = (dt, t) => this.update(dt, t);
    g.tick.add(this.tick);
    return this;
  }

  /** Two claws up on the root, tea in the other fist. */
  update(dt, t) {
    const k = this.krot,
      r = k.rig,
      s = k.scale,
      sit = P.sit(r, { y: 0.9 / s + 0.1 });
    this.sip = Math.max(0, Math.sin(t * 0.6)) ** 6 * (this.calm === false ? 0 : 1);
    const root = this.pull * 0.55 + Math.sin(t * 37) * 0.012 * this.pull;
    k.group.position.y = AT.y + Math.max(0, root - 1.3); // he does not let go, so he leaves with it
    this.light.intensity = 26 + Math.sin(t * 11) * 2 + Math.sin(t * 17) * 1.5;
    const up = v(ROOT.x, ROOT.y + root, ROOT.z).add(AT);
    k.group.updateMatrixWorld(true);
    const q = k.group.worldToLocal(up);
    const p = r.over(sit, {
      fB: [r.rest.footL.x + 0.14, r.rest.footL.y, 0.42],
      head: [this.calm === false ? -0.35 : 0.05 - this.sip * 0.15, 0.1, 0],
      eB: [1, -0.4, 0.1],
      eL: [1, 0.6, -0.1],
    });
    r.grip(p, "L", [q.x, q.y, q.z], [-0.45, 0.85, 0.2], [-0.85, -0.5, 0.2]);
    r.grip(
      p,
      "R",
      [-0.2 + this.sip * 0.06, r.rest.armL.y - 0.42 + this.sip * 0.2, 0.62 - this.sip * 0.17],
      [0, 1, 0],
      [1, 0.1, 0.35],
    );
    k.to(p, 9, dt);
    // the root goes where his claws are, not the other way round: an arm ends sooner than a turnip
    this.root.position.copy(k.group.localToWorld(r.fist("L")).sub(AT)).add(PINCH);
    const f = k.group.localToWorld(r.fist("R")).sub(AT);
    this.cup.position.copy(f).x -= 0.1;
    this.cup.rotation.z = Math.sin(t * 29) * 0.1 * this.pull - this.sip * 0.3;
    if (Math.random() < 0.04)
      this.g.particles.steam({ x: AT.x + f.x + 0.27, y: AT.y + f.y + 0.3, z: AT.z + f.z }, 1);
  }

  shot(from, at, fov = 34, o = {}) {
    const upright = this.g.cam.portrait(),
      tall = upright ? 2.1 : 1;
    this.g.cam.frame(
      [AT.x + from[0], AT.y + from[1], AT.z + from[2] * tall],
      [AT.x + at[0], AT.y + at[1], AT.z + at[2]],
      upright ? fov * 1.35 : fov,
      { cut: true, aperture: 0.5, ...o },
    );
    Object.assign(this.g.cam.shot, { shadow: 7, focus: this.krot.group.position });
  }

  leave() {
    const { g } = this,
      L = g.app.cinema.look;
    g.tick.delete(this.tick);
    g.app.scene.remove(this.group);
    g.cast.hide("krot");
    L.fogDen = this.old.fog;
    L.dust = this.old.dust;
    g.fx.sun = 1;
    g.focus = null;
  }
}
