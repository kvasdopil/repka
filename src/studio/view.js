// Studio for checking one character: index.html#view-ded
import * as THREE from "three";
import { Actor } from "../characters/actor.js";
import * as POSES from "../game/poses.js";
import * as STRETCH from "../game/stretch.js";
import { biped, quadruped } from "../game/gait.js";
import { DANCE } from "../eggs/solo.js";
import { surfaceMaterial } from "../materials/surface.js";

export async function studio(app, names) {
  const { scene, camera } = app;
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2),
    surfaceMaterial({ a: [0.05, 0.035, 0.025], b: [0.1, 0.08, 0.045], scale: 0.8, bump: 0.03 }),
  );
  floor.receiveShadow = true;
  scene.add(floor);
  scene.background = new THREE.Color(0.1, 0.125, 0.14);
  const list = [];
  let x = 0;
  for (const n of names) {
    const a = await Actor.load(n);
    a.group.position.x = x;
    x += 3.4;
    scene.add(a.group);
    list.push(a);
  }
  globalThis.POSES = { ...POSES, ...STRETCH, biped, quadruped, DANCE };
  const V = (globalThis.VIEW = {
    list,
    yaw: 0,
    dist: 7,
    h: 1.6,
    at: [((names.length - 1) * 3.4) / 2, 1.6, 0],
    fov: 32,
    pose: null,
  });
  app.update = (dt, t) => {
    for (const a of list) {
      a.fire = V.fire ?? 0;
      a.strain = V.strain ?? 0;
      if (V.fn) a.pose.set(V.fn(a.rig, t));
      if (V.pose) a.pose.set(a.rig.base(V.pose));
      a.update(dt, t);
    }
    camera.fov = V.fov;
    camera.position.set(
      V.at[0] + Math.sin(V.yaw) * V.dist,
      V.h,
      V.at[2] + Math.cos(V.yaw) * V.dist,
    );
    camera.lookAt(...V.at);
    camera.updateProjectionMatrix();
    app.focusShadow(new THREE.Vector3(...V.at), 8);
  };
}
