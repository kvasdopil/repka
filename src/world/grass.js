import * as THREE from "three";
import { reseed, rnd } from "../kit/random.js";
import { G } from "../materials/globals.js";
import { patch } from "../materials/patch.js";
import { fbm2, groundH, path, soil, SPOT, sstep } from "./terrain.js";

export function grass(scene, count) {
  const S = 4,
    pos = [],
    idx = [];
  for (let i = 0; i <= S; i++) {
    const t = i / S,
      w = (1 - t * t) * 0.5;
    pos.push(-w, t, 0, w, t, 0);
    if (i < S) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute(
    "normal",
    new THREE.Float32BufferAttribute(
      pos.map((_, i) => (i % 3 === 1 ? 1 : 0)),
      3,
    ),
  );
  g.setIndex(idx);
  const A = [],
    B = [];
  let n = 0,
    guard = count * 5;
  reseed(9);
  while (n < count && guard-- > 0) {
    const near = rnd() < 0.62,
      x = near ? rnd(-20, 21) : rnd(-34, 34),
      z = near ? rnd(-8, 8.8) : rnd(-20, 10),
      s = soil(x, z),
      p = path(x, z);
    if (rnd() < s * 1.02 || rnd() < p) continue;
    if (Math.abs(x - SPOT.izba.x) < 3 && Math.abs(z - SPOT.izba.z) < 2.3) continue;
    if (Math.abs(x - SPOT.barn.x) < 3.4 && Math.abs(z - SPOT.barn.z) < 2.6) continue;
    const c = fbm2(x * 0.22 + 7, z * 0.22, 3),
      tall = sstep(0.42, 0.62, fbm2(x * 0.31, z * 0.31 + 9, 3)),
      burrow = Math.exp(-((x - SPOT.stump.x) ** 2 + (z - SPOT.stump.z - 0.6) ** 2) * 0.1);
    A.push(
      x,
      groundH(x, z) - 0.02,
      z,
      rnd(0.1, 0.22) * (1 + tall * 1.5 + burrow * 1.3) * (z > 5.5 ? 1.35 : 1),
    );
    B.push(
      rnd(0, 6.28),
      rnd(0.1, 0.6),
      Math.min(1, Math.max(0, sstep(0.4, 0.6, c) + rnd(-0.25, 0.25))),
      rnd(),
    );
    n++;
  }
  g.setAttribute("ga", new THREE.InstancedBufferAttribute(new Float32Array(A), 4));
  g.setAttribute("gb", new THREE.InstancedBufferAttribute(new Float32Array(B), 4));
  g.instanceCount = n;
  const U = (G.push = G.push ?? {
      value: Array.from({ length: 6 }, () => new THREE.Vector4(0, -99, 0, 1)),
    }),
    m = new THREE.MeshStandardMaterial({ roughness: 0.55, side: THREE.DoubleSide });
  patch(m, {
    key: "grass",
    uniforms: { uPush: U },
    vhead: "attribute vec4 ga,gb; uniform vec4 uPush[6]; varying vec2 vG; varying float vT;",
    vnorm: "objectNormal=normalize(vec3(sin(gb.x)*.5,1.,cos(gb.x)*.5));",
    vert: `{ float t=position.y; vT=t; vG=gb.zw; vec2 d=vec2(cos(gb.x),sin(gb.x)); float h=ga.w; vec3 q=vec3(-d.y*position.x*.016*(1.+h*1.2),0.,d.x*position.x*.016*(1.+h*1.2));
      float w=sin(uTime*1.5+ga.x*.55+ga.z*.35)*.5+sin(uTime*3.7+ga.x*1.7-ga.z)*.22; vec2 b=d*gb.y*t*t*h+vec2(.8,.25)*w*uWind*.16*t*t*h*2.; q.xz+=b; q.y=t*h*(1.-.35*gb.y*t);
      vec3 W=ga.xyz; for(int i=0;i<6;i++){ vec2 o=W.xz-uPush[i].xz; float l=length(o), r=uPush[i].w; float k=smoothstep(r,r*.35,l)*step(abs(uPush[i].y-W.y),1.5); q.xz+=o/(l+.01)*k*t*h*.9; q.y*=1.-k*.78; }
      transformed=W+q; }`,
    fhead: "varying vec2 vG; varying float vT;",
    surf: "diffuseColor.rgb=mix(mix(vec3(.028,.060,.010),vec3(.075,.105,.020),vG.y),mix(vec3(.17,.075,.018),vec3(.30,.17,.050),vG.y),vG.x)*(.25+.95*vT);",
    norm: "normal=normalize(vNormal);",
    lit: "float bk=max(dot(-V,L),0.); reflectedLight.directDiffuse += S*diffuseColor.rgb*(.10+.75*pow(bk,1.5))*vT; reflectedLight.directSpecular*=.35;",
  });
  const mm = new THREE.Mesh(g, m);
  mm.frustumCulled = false;
  mm.receiveShadow = true;
  scene.add(mm);
  return mm;
}
