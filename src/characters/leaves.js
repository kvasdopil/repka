import * as THREE from "three";
import { rnd } from "./ribbons.js";

export function turnipLeaves(k = 1) {
  const g = new THREE.Group(),
    m = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color().setRGB(0.045, 0.16, 0.028),
      roughness: 0.38,
      side: THREE.DoubleSide,
      clearcoat: 0.4,
    });
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      "#include <lights_fragment_begin>",
      `#include <lights_fragment_begin>\n#if NUM_DIR_LIGHTS>0\n{ float b=max(dot(-geometryViewDir,directLight.direction),0.); reflectedLight.directDiffuse+=directLight.color*vec3(.055,.13,.012)*(.10+b*b*.8); }\n#endif`,
    );
  };
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4,
      L = k * rnd(0.55, 0.95),
      tilt = 0.18 + (i / 13) * 0.75,
      W = L * 0.24,
      S = 22,
      T = 10,
      pos = [],
      idx = [];
    for (let j = 0; j <= S; j++)
      for (let q = 0; q <= T; q++) {
        const u = j / S,
          w = (q / T) * 2 - 1,
          blade =
            u < 0.35
              ? 0.1
              : 0.1 + 0.95 * Math.pow(Math.sin(((u - 0.35) / 0.65) * Math.PI * 0.93), 0.7),
          r = L * u,
          bend = tilt + u * u * 0.9;
        const x =
            w *
            W *
            blade *
            (1 + 0.13 * Math.sin(u * 34 + Math.abs(w) * 3) + 0.05 * Math.sin(u * 71)),
          y = Math.cos(bend) * r,
          z =
            Math.sin(bend) * r +
            (Math.abs(w) * 0.1 - 0.04 + 0.03 * Math.sin(u * 23 + w * 6)) * L * blade;
        pos.push(x * Math.cos(a) + z * Math.sin(a), y, -x * Math.sin(a) + z * Math.cos(a));
        if (j < S && q < T) {
          const o = j * (T + 1) + q;
          idx.push(o, o + 1, o + T + 1, o + 1, o + T + 2, o + T + 1);
        }
      }
    const b = new THREE.BufferGeometry();
    b.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    b.setIndex(idx);
    b.computeVertexNormals();
    const mesh = new THREE.Mesh(b, m);
    mesh.castShadow = mesh.receiveShadow = true;
    g.add(mesh);
  }
  return g;
}
