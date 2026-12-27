// Named surfaces used by the yard and the iron.
import * as THREE from "three";
import { texture } from "../engine/textures.js";
import { surfaceMaterial } from "../materials/surface.js";

export const MAT = {};
export function materials() {
  Object.assign(MAT, {
    log: surfaceMaterial({
      a: [0.095, 0.052, 0.028],
      b: [0.24, 0.145, 0.08],
      scale: 2.6,
      stretch: [1, 0.16, 1],
      bump: 0.016,
      tex: "wood",
      tiles: [1.1, 0.55, 1.1],
      gain: 2.3,
    }),
    old: surfaceMaterial({
      a: [0.04, 0.027, 0.02],
      b: [0.11, 0.076, 0.052],
      scale: 2.6,
      stretch: [1, 0.14, 1],
      bump: 0.016,
      tex: "wood",
      tiles: [1.0, 0.5, 1.0],
      gain: 1.1,
    }),
    end: surfaceMaterial({ a: [0.26, 0.15, 0.075], b: [0.42, 0.27, 0.14], scale: 5, bump: 0.008 }),
    straw: surfaceMaterial({
      a: [0.17, 0.105, 0.045],
      b: [0.42, 0.29, 0.13],
      scale: 3,
      stretch: [1, 0.2, 1],
      bump: 0.01,
    }),
    stone: surfaceMaterial({
      a: [0.085, 0.08, 0.075],
      b: [0.21, 0.195, 0.175],
      scale: 1.2,
      bump: 0.02,
      moss: 0.8,
      tex: "rock",
      tiles: [0.8, 0.8, 0.8],
      gain: 0.75,
    }),
    cliff: surfaceMaterial({
      a: [0.045, 0.045, 0.038],
      b: [0.13, 0.125, 0.1],
      scale: 0.11,
      bump: 0.35,
      moss: 0.9,
    }),
    bark: surfaceMaterial({
      a: [0.03, 0.022, 0.018],
      b: [0.095, 0.07, 0.048],
      scale: 1.0,
      bump: 0.035,
      rough: 0.98,
      moss: 0.5,
      tex: "bark",
      tiles: [0.33, 0.33, 0.33],
      gain: 0.5,
    }),
    clod: surfaceMaterial({
      a: [0.018, 0.0115, 0.0085],
      b: [0.06, 0.038, 0.025],
      scale: 4,
      bump: 0.006,
      tex: "soil",
      tiles: [1.7, 1.7, 1.7],
      gain: 1.1,
    }),
    iron: surfaceMaterial({
      a: [0.1, 0.095, 0.095],
      b: [0.22, 0.2, 0.19],
      scale: 2.5,
      bump: 0.006,
      rough: 0.48,
      metal: 0.9,
    }),
    rust: surfaceMaterial({
      a: [0.13, 0.045, 0.018],
      b: [0.2, 0.13, 0.1],
      scale: 2.2,
      bump: 0.012,
      rough: 0.7,
      metal: 0.55,
    }),
    steel: surfaceMaterial({
      a: [0.42, 0.41, 0.4],
      b: [0.6, 0.58, 0.55],
      scale: 5,
      bump: 0.002,
      rough: 0.28,
      metal: 1,
    }),
    gold: surfaceMaterial({
      a: [0.85, 0.52, 0.12],
      b: [1.0, 0.72, 0.24],
      scale: 3,
      bump: 0.003,
      rough: 0.25,
      metal: 1,
    }),
    blin: surfaceMaterial({
      a: [0.42, 0.2, 0.05],
      b: [0.8, 0.52, 0.19],
      scale: 2.2,
      bump: 0.012,
      rough: 0.42,
    }),
    red: surfaceMaterial({
      a: [0.24, 0.012, 0.012],
      b: [0.4, 0.03, 0.025],
      scale: 4,
      bump: 0.008,
      rough: 0.8,
    }),
    bone: surfaceMaterial({
      a: [0.42, 0.35, 0.24],
      b: [0.68, 0.6, 0.46],
      scale: 3,
      bump: 0.006,
      rough: 0.5,
    }),
    glow: new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 2.0, 0.55) }),
  });
  MAT.pancake = new THREE.MeshPhysicalMaterial({
    map: texture("blin", { repeat: false }),
    roughness: 0.42,
    clearcoat: 0.5,
    clearcoatRoughness: 0.35,
  });
  MAT.straw.side = THREE.DoubleSide;
}
