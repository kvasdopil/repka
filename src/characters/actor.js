// A character: skinned sculpt, rig, secondary motion, strain and inner fire.
import * as THREE from "three";
import { damp, OFF, poseLerp, Rig } from "../engine/rig.js";
import { loadModel } from "../engine/loader.js";
import { bodyMaterial } from "../materials/body.js";
import { strandMaterial } from "../materials/strands.js";
import { addEyes } from "./eyes.js";
import { addHair } from "./hair.js";
import { turnipLeaves } from "./leaves.js";
import { LOOKS } from "./looks.js";
import { ribbons, rnd } from "./ribbons.js";

const V3 = THREE.Vector3;

export class Actor {
  static async load(name) {
    return new Actor(name, await loadModel(name));
  }

  constructor(name, { meta, parts }) {
    this.name = name;
    this.meta = meta;
    const L = (this.look = LOOKS[name]);
    this.group = new THREE.Group();
    this.group.name = name;
    this.group.scale.setScalar(L.scale);
    this.scale = L.scale;
    this.rig = new Rig(meta);
    this.group.add(this.rig.root);
    this.mat = bodyMaterial({ sweat: L.sweat, fuzz: L.fuzz, bump: name === "zhuchka" ? 1.5 : 1 });
    this.U = this.mat.userData.U;
    // faces sit deep between shoulders and hair, so they get a material with gentler occlusion
    this.faceMat = bodyMaterial({ U: this.U, face: true, bump: name === "zhuchka" ? 1.5 : 1 });
    this.U.uPecC.value.set(this.rig.rest.armL.x * 0.45, this.rig.rest.chest.y + 0.1, 0.19);
    this.meshes = parts.map(({ tag, g }) => {
      const m = new THREE.SkinnedMesh(g, tag === "head" ? this.faceMat : this.mat);
      m.name = tag;
      m.castShadow = m.receiveShadow = true;
      m.frustumCulled = false;
      m.customDepthMaterial = this.mat.userData.depth;
      m.bind(this.rig.skeleton, new THREE.Matrix4());
      this.group.add(m);
      m.userData.actor = this;
      return m;
    });
    this.strands = [];
    addEyes(this);
    addHair(this);
    this.base = this.rig.base();
    this.pose = Float32Array.from(this.base);
    this.vel = new V3();
    this.last = new V3();
    this.sway = new V3();
    this.swayV = new V3();
    this.phase = rnd(0, 9);
    this.jaw = 0;
    this.strain = 0;
    this.pump = 0;
    this.look3 = null;
    this.pec = [0, 0];
    this.pecT = 0;
    this.fire = 0;
    this.breath = 1;
    this.heading = 0;
    this.time = 0;
  }

  onBone(bone, mesh) {
    mesh.position.copy(this.rig.rest[bone]).negate();
    this.rig.b[bone].add(mesh);
    return mesh;
  }

  addStrands(lines, opt, bone = "head", shadow = true) {
    const m = strandMaterial(opt),
      mesh = new THREE.Mesh(ribbons(lines), m);
    mesh.castShadow = shadow;
    mesh.receiveShadow = false;
    mesh.frustumCulled = false;
    this.onBone(bone, mesh);
    this.strands.push(m.userData.U);
    return mesh;
  }

  leaves(at, bone, k = 1) {
    const g = turnipLeaves(k);
    g.position.copy(at).sub(this.rig.rest[bone]);
    this.rig.b[bone].add(g);
  }

  /** Blend towards a pose; k is speed, 0 snaps. */
  to(p, k, dt) {
    if (!k) this.pose.set(p);
    else poseLerp(this.pose, p, 1 - Math.exp(-k * dt), this.pose);
  }

  update(dt, t) {
    this.time = t;
    const p = Float32Array.from(this.pose),
      s = this.strain,
      h = this.group;
    const br = Math.sin(t * (1.5 + s * 3.5) + this.phase) * this.breath * (this.rig.quad ? 0.5 : 1);
    p[OFF.chest] -= br * 0.022;
    p[OFF.ex + 2] += br * 0.12;
    p[OFF.head] += br * 0.015;
    p[OFF.hL + 1] += br * 0.006 * (1 - p[OFF.ex + 1]);
    p[OFF.hR + 1] += br * 0.006 * (1 - p[OFF.ex + 1]);
    if (s > 0.01) {
      const j = (k, a) => {
        p[k] += (Math.sin(t * 61 + k * 1.7) * 0.6 + Math.sin(t * 43 + k * 3.1) * 0.4) * a * s;
      };
      for (let i = 0; i < 3; i++) {
        j(OFF.chest + i, 0.012);
        j(OFF.head + i, 0.03);
        j(OFF.hip + i, 0.003);
      }
    }
    if (this.look3) {
      // turn the head to a world point
      const l = h.worldToLocal(this.look3.clone()).sub(this.rig.wp.head),
        yaw = Math.max(-1.1, Math.min(1.1, Math.atan2(l.x, l.z))),
        pitch = Math.max(-0.5, Math.min(0.6, -Math.atan2(l.y, Math.hypot(l.x, l.z))));
      this.lk ??= [0, 0];
      this.lk[0] = damp(this.lk[0], yaw, 5, dt);
      this.lk[1] = damp(this.lk[1], pitch, 5, dt);
    } else if (this.lk) {
      this.lk[0] = damp(this.lk[0], 0, 5, dt);
      this.lk[1] = damp(this.lk[1], 0, 5, dt);
    }
    if (this.lk) {
      p[OFF.head + 1] += this.lk[0] * 0.55;
      p[OFF.neck + 1] += this.lk[0] * 0.35;
      p[OFF.head] += this.lk[1] * 0.8;
    }
    p[OFF.ex] = Math.max(p[OFF.ex], this.jaw);
    this.rig.apply(p, dt, t);
    this.U.uPump.value = this.pump + s * 0.35 + br * 0.05;
    this.U.uFlush.value = damp(this.U.uFlush.value, s, 2, dt);
    this.U.uSweat.value = this.look.sweat + s * 0.5;
    this.pecT = Math.max(0, this.pecT - dt);
    const pb = this.pecT > 0 ? 1 : 0;
    this.U.uPecs.value.set(
      pb * Math.max(0, Math.sin(t * 16)),
      pb * Math.max(0, -Math.sin(t * 16)),
      0,
      0,
    );
    h.updateMatrixWorld(true);
    // hair lags behind the head
    const hp = this.rig.b.head.getWorldPosition(new V3());
    if (!this.last.lengthSq()) this.last.copy(hp);
    const v = hp.clone().sub(this.last).divideScalar(Math.max(dt, 1e-3));
    this.last.copy(hp);
    if (v.lengthSq() > 900) v.set(0, 0, 0);
    this.swayV
      .addScaledVector(this.sway, -60 * dt)
      .addScaledVector(v, -5.5 * dt)
      .multiplyScalar(Math.exp(-5 * dt));
    this.sway.addScaledVector(this.swayV, dt).clampLength(0, 0.4);
    const inv = this.rig.b.head.getWorldQuaternion(new THREE.Quaternion()).invert(),
      g = new V3(0, -1, 0)
        .applyQuaternion(inv)
        .add(new V3(0, 1, 0))
        .multiplyScalar(0.34);
    const loc = this.sway.clone().applyQuaternion(inv).add(g);
    for (const u of this.strands) u.uSway.value.copy(loc);
    if (this.beard) this.strands[1].uSway.value.copy(this.beard);
    const f =
      (this.fireNow = damp(this.fireNow ?? 0, this.fire, 4, dt)) *
      (0.9 + 0.12 * Math.sin(t * 13 + this.phase) * Math.sin(t * 7.3));
    this.U.uHell.value = Math.max(0, f - 0.12);
    if (this.eyeU) {
      this.eyeU.uFire.value = f;
      const bl = (t * 0.27 + this.phase) % 1;
      this.eyeU.uLid.value = f < 0.1 && bl < 0.035 ? 1 : 0;
      this.eyeU.uLook.value.set(
        (this.lk?.[0] ?? 0) * 0.25 + Math.sin(t * 0.7 + this.phase) * Math.sin(t * 0.31) * 0.1,
        -0.02,
      );
    }
    for (const q of this.glow) {
      q.visible = f > 0.03;
      q.material.uniforms.uPow.value = Math.min(1.7, f * 1.25);
      q.material.uniforms.uVel.value.lerp(v, 0.2);
    }
  }

  snap(p) {
    this.pose.set(p);
  }

  /** World position of a joint; the head's is raised to the middle of the face. */
  at(bone, out = new V3()) {
    return this.rig.b[bone].getWorldPosition(out);
  }
  /** Which way the face points in the yard. */
  gaze() {
    const f = new V3(0, 0, 1).applyQuaternion(
      this.rig.b[this.faceBone].getWorldQuaternion(new THREE.Quaternion()),
    );
    return Math.atan2(f.x, f.z);
  }
  /** A turnip and a bun wear the face on the chest. */
  get faceBone() {
    return this.name === "repka" || this.name === "kolobok" ? "chest" : "head";
  }
  headAt() {
    if (this.faceBone === "head") {
      const h = this.at("head");
      h.y += 0.06 * this.scale;
      return h;
    }
    const e = this.meta.eyes[0].c,
      r = this.rig.rest.chest,
      b = this.rig.b.chest;
    return b.localToWorld(new V3(0, e[1] - r.y, e[2] - r.z));
  }
}
