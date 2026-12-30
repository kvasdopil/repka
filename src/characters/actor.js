// A character: skinned sculpt, rig, secondary motion, strain and inner fire.
import * as THREE from "three";
import { clamp, damp, OFF, poseLerp, Rig } from "../engine/rig.js";
import { Hands } from "../engine/hands.js";
import { loadModel } from "../engine/loader.js";
import { loadMoves } from "../engine/moves.js";
import { texture } from "../engine/textures.js";
import { bodyMaterial } from "../materials/body.js";
import { strandMaterial } from "../materials/strands.js";
import { addEyes, sinkEyes } from "./eyes.js";
import { addCoat, combed } from "./coat.js";
import { Follow } from "./follow.js";
import { addHair, BEARD_SWAY } from "./hair.js";
import { addHat } from "./hat.js";
import { Heft } from "./heft.js";
import { turnipLeaves } from "./leaves.js";
import { LOOKS } from "./looks.js";
import { ribbons, rnd } from "./ribbons.js";
import { Sway } from "./sway.js";
import { coatTufts, peltTufts } from "./tufts.js";

const V3 = THREE.Vector3,
  SOLES = ["fL", "fR", "tL", "tR"],
  PAWS = [...SOLES, "hL", "hR", "gL", "gR"];

export class Actor {
  static async load(name) {
    const { moves, hat } = LOOKS[name],
      actor = new Actor(name, await loadModel(name));
    if (moves) actor.moves = await loadMoves(moves);
    if (hat) await addHat(actor, hat);
    return actor;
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
    if (L.shrugs) this.rig.shrugs = L.shrugs;
    this.rig.spread = L.spread ?? 1;
    this.group.add(this.rig.root);
    if (Hands.has(this.rig)) this.hands = new Hands(this.rig);
    const paint = L.paint && {
        color: texture(`${L.paint}-color`, { repeat: false }),
        normal: texture(`${L.paint}-normal`, { repeat: false, srgb: false }),
      },
      bump = paint ? 0.12 : 1;
    this.mat = bodyMaterial({
      sweat: L.sweat,
      fuzz: L.fuzz,
      shine: L.shine,
      contact: L.contact,
      thin: L.thin,
      coat: !!L.coat,
      mild: L.mild,
      bump,
      paint,
    });
    this.U = this.mat.userData.U;
    // faces sit deep between shoulders and hair, so they get a material with gentler occlusion
    this.faceMat = bodyMaterial({ U: this.U, face: true, bump, paint, mild: L.mild });
    this.U.uPecC.value.set(this.rig.rest.armL.x * 0.45, this.rig.rest.chest.y + 0.1, 0.19);
    const hair = L.coat ?? L.down;
    if (hair) combed(parts[0].g, meta, hair);
    this.meshes = parts.map(({ tag, g }) => {
      const m = new THREE.SkinnedMesh(g, tag === "head" ? this.faceMat : this.mat);
      m.name = tag;
      m.castShadow = m.receiveShadow = true;
      m.frustumCulled = false;
      m.bind(this.rig.skeleton, new THREE.Matrix4());
      this.group.add(m);
      m.userData.actor = this;
      return m;
    });
    this.strands = [];
    this.sways = { headhair: new Sway(this.rig.b.head, "hair") }; // the flames in the eyes trail the head too
    addEyes(this);
    addHair(this);
    if (L.coat) addCoat(this, paint);
    if (L.tufts) coatTufts(this, L.tufts);
    for (const pelt of L.pelts ?? []) peltTufts(this, pelt);
    this.base = this.rig.base();
    this.pose = Float32Array.from(this.base);
    this.phase = rnd(0, 9);
    this.air = this.phase;
    if (L.heft) {
      this.follow = new Follow();
      this.heft = new Heft(this);
    }
    this.jaw = 0;
    this.strain = 0;
    this.pump = 0;
    this.look3 = null;
    this.last = null; // the last word on the pose of a frame, after breath and trembling
    this.pec = [0, 0];
    this.pecT = 0;
    this.fire = 0;
    this.breath = 1;
    this.heading = 0;
    this.time = 0;
  }

  /** Another size for the same body, the flames in the eyes included. */
  sizeTo(s) {
    for (const q of this.glow) q.material.userData.U.uS.value *= s / this.scale;
    this.scale = s;
    this.group.scale.setScalar(s);
  }

  /** For slower machines: less fur. */
  thinCoat() {
    this.thinPile?.();
    for (const m of this.tufts ?? []) m.userData.share = 0.6;
  }

  onBone(bone, mesh) {
    mesh.position.copy(this.rig.rest[bone]).negate();
    this.rig.b[bone].add(mesh);
    return mesh;
  }

  /** `hang` names what it is: hair, a beard or cloth. */
  addStrands(lines, { hang = "hair", ...opt }, bone = "head", shadow = true) {
    const m = strandMaterial({ shine: this.look.shine, ...opt }),
      mesh = new THREE.Mesh(ribbons(lines), m);
    mesh.castShadow = shadow;
    mesh.receiveShadow = false;
    mesh.frustumCulled = false;
    this.onBone(bone, mesh);
    const sway = (this.sways[bone + hang] ??= new Sway(this.rig.b[bone], hang));
    this.strands.push({ u: m.userData.U, sway, hang, mesh });
    return mesh;
  }

  leaves(at, bone, k = 1) {
    const g = turnipLeaves(k);
    g.position.copy(at).sub(this.rig.rest[bone]);
    this.rig.b[bone].add(g);
    this.tuft = g;
  }

  /**
   * Blend towards a pose; k is speed, 0 snaps. Feet that walk may need to be quicker: a late foot slides. In a jump the
   * hips do as well: late ones hang in the air for a moment after the feet are down.
   */
  to(p, k, dt, feet = 0, hips = 0) {
    if (!k) this.snap(p);
    else if (this.follow) this.follow.step(this.pose, p, k, dt);
    else poseLerp(this.pose, p, 1 - Math.exp(-k * dt), this.pose);
    if (feet)
      for (const s of this.rig.quad ? PAWS : SOLES)
        for (let i = OFF[s]; i < OFF[s] + 3; i++)
          this.pose[i] += (p[i] - this.pose[i]) * (1 - Math.exp(-feet * dt));
    if (hips)
      for (let i = OFF.hip; i < OFF.hip + 3; i++)
        this.pose[i] += (p[i] - this.pose[i]) * (1 - Math.exp(-hips * dt));
  }

  update(dt, t) {
    this.time = t;
    const p = Float32Array.from(this.pose),
      s = this.strain,
      h = this.group;
    this.air += dt * (1.5 + s * 3.5);
    const br =
      (this.heft?.apply(p, dt, t) ?? Math.sin(this.air)) * this.breath * (this.rig.quad ? 0.5 : 1);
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
      const all = this.heft && !this.script ? 0.24 : 0; // a neck like that turns with the shoulders
      p[OFF.chest + 1] += this.lk[0] * all;
      p[OFF.head + 1] += this.lk[0] * (0.55 - all * 0.6);
      p[OFF.neck + 1] += this.lk[0] * (0.35 - all * 0.4);
      p[OFF.head] += this.lk[1] * 0.8;
    }
    p[OFF.ex] = Math.max(p[OFF.ex], this.jaw);
    if (this.look.stoop) {
      // a back that was modelled hollow is bent the other way; whoever bends already needs no more of it
      const bend = p[OFF.hipR] + p[OFF.spine] + p[OFF.chest],
        by = this.look.stoop * clamp(1 - bend / 0.4);
      p[OFF.spine] += by * 0.6;
      p[OFF.chest] += by * 0.4;
      p[OFF.head] -= by;
    }
    p[OFF.head] += this.look.chin ?? 0;
    // a pelt behind the neck: the head does not go as far back as a pose asks
    if (this.look.nape) for (const f of [OFF.neck, OFF.head]) if (p[f] < 0) p[f] *= this.look.nape;
    if (this.look.neckless)
      for (const f of [OFF.neck, OFF.head])
        for (let i = 0; i < 3; i++) p[f + i] *= this.look.neckless;
    this.last?.(p);
    this.rig.apply(p, dt, t);
    this.hands?.update(p[OFF.curl], p[OFF.curl + 1], this.finger, dt);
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
    if (this.heft) this.U.uJig.value.copy(this.heft.settle(dt));
    for (const s of Object.values(this.sways)) s.update(dt);
    for (const { u, sway } of this.strands) u.uSway.value.copy(sway.off);
    // the beard is wound round something: its tips stay there whatever the head does
    const beard = this.beardTip && this.strands.find((s) => s.hang === "beard");
    if (beard && this.beardSpare) {
      beard.mesh.visible = !!this.beardAt;
      this.U.uTuck.value = this.beardAt ? 1 : 0;
    }
    if (beard && this.beardAt)
      beard.u.uSway.value
        .copy(this.rig.b.head.worldToLocal(this.beardAt.clone()))
        .add(this.rig.rest.head)
        .sub(this.beardTip)
        .divideScalar(BEARD_SWAY);
    const f =
      (this.fireNow = damp(this.fireNow ?? 0, this.fire, 4, dt)) *
      (0.9 + 0.12 * Math.sin(t * 13 + this.phase) * Math.sin(t * 7.3));
    this.U.uHell.value = Math.max(0, f - 0.12);
    const ember = this.look.ember ?? 0, // eyes that never go out
      glow = Math.max(f, ember);
    if (this.eyeU) {
      this.eyeU.uFire.value = glow;
      const bl = (t * 0.27 + this.phase) % 1;
      this.eyeU.uLid.value = glow < 0.1 && bl < 0.035 ? 1 : 0;
      this.eyeU.uLook.value.set(
        (this.lk?.[0] ?? 0) * 0.25 + Math.sin(t * 0.7 + this.phase) * Math.sin(t * 0.31) * 0.1,
        -0.02,
      );
    }
    if (this.lens) this.lens.value = Math.max(0, f) * 1.6;
    if (this.look.drawnEyes) sinkEyes(this, f);
    for (const q of this.glow) {
      q.visible = glow > 0.03;
      q.material.userData.U.uPow.value = Math.min(1.7, Math.max(f * 1.25, ember * 0.18)); // a slit has to stay a slit
      q.material.userData.U.uVel.value.lerp(this.sways.headhair.vel, 0.2);
    }
  }

  snap(p) {
    this.pose.set(p);
    this.follow?.stop();
  }

  /** World position of a joint; the head's is raised to the middle of the face. */
  at(bone, out = new V3()) {
    return this.rig.b[bone].getWorldPosition(out);
  }
  /** Which way the face points in the yard. */
  gaze() {
    const f = new V3(0, 0, 1).applyQuaternion(
      this.rig.b.head.getWorldQuaternion(new THREE.Quaternion()),
    );
    return Math.atan2(f.x, f.z);
  }
  headAt() {
    const h = this.at("head");
    h.y += 0.06 * this.scale;
    return h;
  }
}
