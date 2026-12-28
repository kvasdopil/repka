// Short body hair that catches the backlight.
import * as THREE from "three";
import { rnd } from "./ribbons.js";

const V3 = THREE.Vector3;

/** Short hairs scattered over the skin (or, with `all`, over everything), one triangle each, skinned with the body. */
export function fuzzGeometry(g, count, len, cond, all = false) {
  const P = g.attributes.position,
    N = g.attributes.normal,
    A = g.attributes.aux,
    C = g.attributes.acol,
    SI = g.attributes.skinIndex,
    SW = g.attributes.skinWeight;
  const pos = [],
    nor = [],
    col = [],
    si = [],
    sw = [],
    tip = [],
    n = new V3(),
    p = new V3(),
    a = new V3(),
    dir = new V3();
  let guard = count * 12;
  while (pos.length < count * 9 && guard-- > 0) {
    const i = Math.floor(rnd(0, P.count));
    if (!all && A.getZ(i) < 0.15) continue;
    p.fromBufferAttribute(P, i);
    n.fromBufferAttribute(N, i);
    if (cond && !cond(p, n)) continue;
    dir.set(rnd(-1, 1), rnd(-1.4, 0.4), rnd(-1, 1)).multiplyScalar(0.55).add(n).normalize();
    a.crossVectors(dir, new V3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)))
      .normalize()
      .multiplyScalar(len * 0.03);
    p.x += rnd(-1, 1) * 0.006;
    p.y += rnd(-1, 1) * 0.006;
    p.z += rnd(-1, 1) * 0.006;
    const L = len * rnd(0.5, 1.25);
    for (const [s, k] of [
      [-1, -0.15],
      [1, -0.15],
      [0, 1],
    ]) {
      pos.push(
        p.x + a.x * s + dir.x * L * k,
        p.y + a.y * s + dir.y * L * k,
        p.z + a.z * s + dir.z * L * k,
      );
      nor.push(n.x, n.y, n.z);
      tip.push(k > 0 ? 1 : 0);
      col.push(C.getX(i), C.getY(i), C.getZ(i));
      for (let q = 0; q < 4; q++) {
        si.push(SI.getComponent(i, q));
        sw.push(SW.getComponent(i, q));
      }
    }
  }
  const o = new THREE.BufferGeometry();
  o.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  o.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  o.setAttribute("fcol", new THREE.Float32BufferAttribute(col, 3));
  o.setAttribute("ftip", new THREE.Float32BufferAttribute(tip, 1));
  o.setAttribute("skinIndex", new THREE.Uint8BufferAttribute(si, 4));
  o.setAttribute("skinWeight", new THREE.Float32BufferAttribute(sw, 4));
  return o;
}
export function fuzzMaterial(lift, glow) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.6, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nattribute vec3 fcol; attribute float ftip; varying vec4 vF;",
      )
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvF=vec4(fcol,ftip);");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec4 vF;")
      .replace(
        "#include <color_fragment>",
        `diffuseColor.rgb=pow(vF.rgb,vec3(2.2))*${(1).toFixed(1)}+vec3(${lift.map((x) => x.toFixed(4)).join(",")});`,
      )
      .replace("#include <normal_fragment_maps>", "normal=normalize(vNormal);")
      .replace(
        "#include <lights_fragment_begin>",
        `#include <lights_fragment_begin>\n#if NUM_DIR_LIGHTS>0\n{ float b=max(dot(-geometryViewDir,directLight.direction),0.); float far=mix(1.,.22,smoothstep(3.,10.,length(vViewPosition))); // from afar a hair is one bright pixel, and a man looks covered in lint
          reflectedLight.directDiffuse+=far*directLight.color*(diffuseColor.rgb+.06)*(.05+b*b*${glow.toFixed(2)})*(.4+.6*vF.w); }\n#endif`,
      );
  };
  m.customProgramCacheKey = () => "fuzz" + lift.join() + glow;
  return m;
}
