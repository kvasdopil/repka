import * as THREE from "three";
import { MAT } from "../kit/mats.js";
import { reseed, rnd, v } from "../kit/random.js";
import { Batch } from "../kit/shapes.js";
import { texture } from "../engine/textures.js";
import { patch } from "../materials/patch.js";
import { groundH, hash, path, soil } from "./terrain.js";

function groundMaterial() {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.96 });
  return patch(m, {
    key: "ground",
    uniforms: { tSoil: { value: texture("soil") } },
    vhead: "attribute float soil; varying vec3 vW; varying float vS;",
    vert: "vW=(modelMatrix*vec4(position,1.)).xyz; vS=soil;",
    fhead: "uniform sampler2D tSoil; varying vec3 vW; varying float vS; float hgt;",
    surf: `vec4 n0=texture2D(tNoise,vW.xz*.035), n1=texture2D(tNoise,vW.xz*.21), n2=texture2D(tNoise,vW.xz*.93), n3=texture2D(tNoise,vW.xz*3.1);
      vec3 t1=texture2D(tSoil,vW.xz*.42).rgb, t2=texture2D(tSoil,vW.zx*.17+.3).rgb; vec3 tx=mix(t1,t2,smoothstep(.35,.65,n1.r)); float lum=pow(dot(tx,vec3(.33)),.5);
      vec3 dirt=tx*vec3(1.25,1.0,.82)*(.5+1.0*n1.r+.4*n2.g);
      vec3 turf=mix(vec3(.030,.040,.010),vec3(.115,.070,.022),smoothstep(.36,.62,n0.r))*(.4+.8*n2.r+.4*n3.b);
      float s=smoothstep(.35,.65,vS+(n2.r-.5)*.5+(n3.g-.5)*.2);
      diffuseColor.rgb=mix(turf,dirt,s); hgt=mix((n2.r*.5+n2.g*.45+n3.g*.22+n3.b*.1)*.55,lum*2.6+n2.r*.25,s); roughnessFactor=mix(.95,.72+.25*n2.b,s);`,
    norm: "normal=bumpN(normal,-vViewPosition,hgt,.085);",
    lit: "",
  });
}

export function buildGround(scene) {
  // ground
  const NX = 260,
    NZ = 150,
    gp = new THREE.PlaneGeometry(1, 1, NX, NZ),
    P = gp.attributes.position,
    so = new Float32Array(P.count);
  for (let i = 0; i < P.count; i++) {
    const u = P.getX(i) * 2,
      w = P.getY(i) * 2,
      x = Math.sign(u) * (Math.abs(u) * 22 + Math.abs(u) ** 5 * 40),
      z = -w * 13 - Math.sign(w) * Math.abs(w) ** 5 * 22 - 1;
    P.setXYZ(i, x, groundH(x, z), z);
    so[i] = Math.max(soil(x, z), path(x, z) * 0.8);
  }
  gp.setAttribute("soil", new THREE.BufferAttribute(so, 1));
  gp.computeVertexNormals();
  {
    const n = gp.attributes.normal;
    let flip = 0;
    for (let i = 0; i < n.count; i += 97) flip += n.getY(i);
    if (flip < 0) {
      const ix = gp.index.array;
      for (let i = 0; i < ix.length; i += 3) {
        const t = ix[i];
        ix[i] = ix[i + 1];
        ix[i + 1] = t;
      }
      gp.computeVertexNormals();
    }
  }
  const ground = new THREE.Mesh(gp, groundMaterial());
  ground.receiveShadow = true;
  ground.name = "ground";
  ground.frustumCulled = false;
  scene.add(ground);
  return ground;
}

/** Clods in the bed, stones in the grass. */
export function scatterStones(scene) {
  // clods
  const ico = new THREE.IcosahedronGeometry(1, 1),
    ip = ico.attributes.position;
  for (let i = 0; i < ip.count; i++) {
    const x = ip.getX(i),
      y = ip.getY(i),
      z = ip.getZ(i),
      k = 1 + 0.32 * (hash(Math.round(x * 50), Math.round(y * 50 + z * 90)) - 0.5);
    ip.setXYZ(i, x * k, y * k * 0.8, z * k);
  }
  ico.computeVertexNormals();
  const cl = new Batch(ico, MAT.clod);
  reseed(3);
  for (let i = 0; i < 9000; i++) {
    const x = rnd(-10, 14),
      z = rnd(-2.5, 6),
      s = soil(x, z);
    if (rnd() > s) continue;
    const r = 0.012 + 0.075 * rnd() ** 4;
    cl.add(
      v(x, groundH(x, z) + r * 0.3, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd(0, 6), rnd(0, 6), rnd(0, 6))),
      v(r, r, r),
    );
  }
  cl.build(scene);
  const st = new Batch(ico, MAT.stone);
  for (let i = 0; i < 150; i++) {
    const x = rnd(-24, 24),
      z = rnd(-14, 8),
      r = 0.05 + 0.32 * rnd() ** 5;
    if (soil(x, z) > 0.4) continue;
    st.add(
      v(x, groundH(x, z) + r * 0.2, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd(0, 6), rnd(0, 6), 0)),
      v(r, r * 0.8, r),
    );
  }
  st.build(scene);
}
