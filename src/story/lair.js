// Under the turnip: roots, candles, tea and somebody who holds the whole thing with two claws.
import * as THREE from "three/webgpu";
import * as T from "three/tsl";
import { texture } from "../engine/textures.js";
import * as P from "../game/poses.js";
import { G } from "../materials/globals.js";
import { cyl, mesh } from "../kit/shapes.js";
import { MAT } from "../kit/mats.js";
import { v } from "../kit/random.js";

const AT = v(0, -200, 0);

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

/** For a fist, and yet a toy in it. */
export function teacup() {
  const cup = new THREE.Group();
  const china = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0.75, 0.7, 0.62),
    roughness: 0.25,
    clearcoat: 1,
  });
  cup.add(
    mesh(
      new THREE.LatheGeometry(
        [
          [0.001, 0],
          [0.05, 0],
          [0.09, 0.05],
          [0.105, 0.13],
          [0.095, 0.13],
          [0.08, 0.05],
        ].map(([x, y]) => new THREE.Vector2(x, y)),
        24,
      ),
      china,
    ),
    mesh(
      new THREE.CircleGeometry(0.09, 20).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x401405, roughness: 0.1 }),
      [0, 0.105, 0],
    ),
    mesh(new THREE.TorusGeometry(0.035, 0.01, 8, 16), china, [0.12, 0.07, 0]),
  );
  cup.traverse((o) => {
    if (o.isMesh) o.material.side = THREE.DoubleSide;
  });
  return cup;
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
    s.add(mesh(new THREE.BoxGeometry(2.3, 0.9, 1.5), MAT.red, [0, 0.45, -1.0]));
    for (const x of [-1.45, 1.45])
      s.add(cyl(v(x, 0, -0.6), v(x * 1.02, 1.75, -0.9), 0.22, MAT.bark, 0.3));
    // the taproot, coming down from the light
    const pts = [v(1.4, 9, -0.6), v(1.25, 6.4, 0.1), v(1.75, 4.6, 0.5), v(1.5, 3.4, 0.62)],
      root = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.2, 12),
      p = root.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const row = Math.floor(i / 13) / 40,
        c = new THREE.CatmullRomCurve3(pts).getPoint(row),
        k = 1.7 - row * 1.45 + 0.12 * Math.sin(row * 40);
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
    s.add(this.cup);
    this.light = new THREE.PointLight(new THREE.Color(1, 0.5, 0.2), 26, 20, 2);
    this.light.position.set(-2.6, 3.4, 3.0);
    s.add(this.light);
    this.face = new THREE.PointLight(new THREE.Color(1, 0.72, 0.45), 9, 7, 2);
    this.face.position.set(0.7, 3.5, 2.6);
    s.add(this.face);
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
    this.root.position.y = root;
    this.light.intensity = 26 + Math.sin(t * 11) * 2 + Math.sin(t * 17) * 1.5;
    const tip = v(1.52, 3.55 + root, 0.6).add(AT);
    k.group.updateMatrixWorld(true);
    const q = k.group.worldToLocal(tip);
    const p = r.over(sit, {
      fB: [r.rest.footL.x + 0.14, r.rest.footL.y, 0.42],
      head: [this.calm === false ? -0.35 : 0.05 - this.sip * 0.15, 0.1, 0],
      eB: [1, -0.4, 0.1],
    });
    r.grip(p, "L", [Math.min(q.x, 0.86), q.y, q.z], [0, 1, 0.1], [0.2, 0.3, 1]);
    r.grip(
      p,
      "R",
      [-0.42 + this.sip * 0.26, r.rest.armL.y - 0.42 + this.sip * 0.42, 0.5 - this.sip * 0.06],
      [0, 1, 0],
      [0.3, 0.2, 1],
    );
    k.to(p, 9, dt);
    const f = k.group.localToWorld(r.fist("R")).sub(AT);
    this.cup.position.set(f.x, f.y + 0.1 * s, f.z + 0.05);
    this.cup.rotation.z = Math.sin(t * 29) * 0.1 * this.pull - this.sip * 0.3;
    if (Math.random() < 0.12)
      this.g.particles.steam({ x: AT.x + f.x, y: AT.y + f.y + 0.35 * s, z: AT.z + f.z }, 1);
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
