// The boombox comes alive while the disco is on: a key goes down, a red light burns, the reels turn and the cones jump.
// All of it but the reels and the light is in the mesh already, so its own points are moved.
import * as THREE from "three";
import { clamp } from "../engine/rig.js";

/** In the units of the mesh, which is one unit high. */
const CONE = { x: 0.42, y: 0.392, r: 0.17, jump: 0.055 },
  REEL = { x: 0.0615, y: 0.385, z: 0.19, r: 0.031 },
  KEY = { x: [0.1, 0.17], y: [0.53, 0.68], z: 0.19, deep: 0.045 },
  LIGHT = [0.196, 0.6, 0.222];

/** A hub with teeth inside, as a pencil fits into it. */
function reel(mat) {
  const s = new THREE.Shape().absarc(0, 0, REEL.r, 0, Math.PI * 2),
    hole = new THREE.Path(),
    n = 6;
  for (let i = 0; i <= n * 4; i++) {
    const a = (i / (n * 4)) * Math.PI * 2,
      r = REEL.r * (i % 4 < 2 ? 0.68 : 0.42);
    hole[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r);
  }
  s.holes.push(hole);
  return new THREE.Mesh(
    new THREE.ExtrudeGeometry(s, { depth: 0.01, bevelEnabled: false, curveSegments: 20 }),
    mat,
  );
}

export class Tape {
  constructor(box) {
    const body = (this.body = box.children[0]),
      p = (this.points = body.geometry.attributes.position);
    this.still = p.array.slice();
    this.cones = [];
    this.key = [];
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
      if (z < 0) continue;
      const far = Math.hypot(Math.abs(x) - CONE.x, y - CONE.y) / CONE.r;
      if (far < 1) this.cones.push([i, z, CONE.jump * (1 - far * far)]);
      if (z > KEY.z && x > KEY.x[0] && x < KEY.x[1] && y > KEY.y[0] && y < KEY.y[1])
        this.key.push([i, z]);
    }
    this.group = new THREE.Group();
    const bone = new THREE.MeshStandardMaterial({ color: 0xb08a55, roughness: 0.75 });
    this.reels = [-1, 1].map((s) => {
      const o = reel(bone);
      o.position.set(s * REEL.x, REEL.y, REEL.z);
      return o;
    });
    this.light = new THREE.Mesh(
      new THREE.SphereGeometry(0.014, 14, 10),
      new THREE.MeshBasicMaterial(),
    );
    this.light.position.set(...LIGHT);
    this.group.add(...this.reels, this.light);
    body.add(this.group);
    this.update(0, false);
  }

  /** `on` is whether the key is down, `kick` how hard the drum hits, 0 to 1. */
  update(dt, on, kick = 0) {
    this.down = on ? Math.min(1, (this.down ?? 0) + dt * 16) : 0; // it jumps out at once
    for (const [i, z] of this.key) this.points.setZ(i, z - KEY.deep * this.down);
    for (const [i, z, k] of this.cones) this.points.setZ(i, z + k * kick);
    this.points.needsUpdate = true;
    if (on) for (const o of this.reels) o.rotation.z -= dt * 3.4;
    this.light.material.color.setRGB(...(on ? [9, 0.5, 0.25] : [0.05, 0.004, 0.003]));
  }

  remove() {
    this.points.array.set(this.still);
    this.points.needsUpdate = true;
    this.body.remove(this.group);
    for (const o of this.group.children) o.geometry.dispose();
  }
}

/** The dark after a blow: the lights blink twice and are gone. How bright they are `t` seconds after it. */
export const blackout = (t, still) =>
  still
    ? clamp(1 - t / 0.35)
    : t < 0.06
      ? 0.25
      : t < 0.17
        ? 0.95
        : t < 0.26
          ? 0.12
          : t < 0.36
            ? 0.55
            : 0;
