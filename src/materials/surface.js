import * as THREE from "three";
import { texture } from "../engine/textures.js";
import { patch } from "./patch.js";

const TRIPLANAR = `uniform sampler2D tTex; uniform vec3 uTex; varying vec3 vT;
vec3 triTex(vec3 p, vec3 n){ vec3 w=pow(abs(n),vec3(5.)); w/=w.x+w.y+w.z; return texture2D(tTex,p.zy).rgb*w.x+texture2D(tTex,p.xz).rgb*w.y+texture2D(tTex,p.xy).rgb*w.z; }`;

/**
 * Stone, bark, wood, thatch and soil for the yard: procedural noise, optionally over a painted texture.
 * `tex` is a name in art.js, `tiles` how many of them fit in a metre, `gain` its brightness.
 */
export function surfaceMaterial({
  a,
  b,
  scale = 1,
  stretch = [1, 1, 1],
  bump = 0.02,
  rough = 0.85,
  metal = 0,
  moss = 0,
  env = 1,
  object = true,
  emissive,
  tex,
  tiles = [1, 1, 1],
  gain = 1,
}) {
  const U = {
    cA: { value: new THREE.Color(...a) },
    cB: { value: new THREE.Color(...b) },
    uScale: { value: new THREE.Vector3(...stretch).multiplyScalar(scale) },
    uMoss: { value: moss },
  };
  if (tex)
    Object.assign(U, {
      tTex: { value: texture(tex) },
      uTex: { value: new THREE.Vector3(...tiles) },
    });
  const m = new THREE.MeshStandardMaterial({
    roughness: rough,
    metalness: metal,
    envMapIntensity: env,
  });
  if (emissive) m.emissive.setRGB(...emissive);
  const painted = `vec3 tx=triTex(vT,vPN)*${gain.toFixed(3)}; float lum=dot(tx,vec3(.3,.5,.2)); c=tx*(.62+.75*v)*mix(vec3(1.),cB/max(max(cB.r,cB.g),cB.b),.35); hgt=pow(max(lum,0.),.5)*2.2+n1.a*.12;`;
  patch(m, {
    key: `surf${object ? 1 : 0}${tex ? `t${gain}` : ""}${bump}`,
    uniforms: U,
    vhead: `varying vec3 vP,vPN,vWN; uniform vec3 uScale; ${tex ? "uniform vec3 uTex; varying vec3 vT;" : ""}`,
    vert: `{ vec4 q=vec4(transformed,1.); vec3 nn=objectNormal; float jit=0.;
      #ifdef USE_INSTANCING
        ${object ? "jit=fract(dot(instanceMatrix[3].xyz,vec3(3.17,5.91,7.33)))*9.; q.xyz*=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));" : "q=instanceMatrix*q; nn=mat3(instanceMatrix)*nn;"}
        vWN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*objectNormal);
      #else
        vWN=normalize(mat3(modelMatrix)*objectNormal);
      #endif
      vP=q.xyz*uScale+jit; vPN=normalize(nn); ${tex ? "vT=q.xyz*uTex+jit;" : ""} }`,
    fhead: `varying vec3 vP,vPN,vWN; uniform vec3 cA,cB; uniform float uMoss; float hgt; ${tex ? TRIPLANAR : ""}`,
    surf: `vec4 n1=tri(vP*.22,vPN), n2=tri(vP*.9+.37,vPN);
      float v=n1.r*.62+n2.r*.38; hgt=v*.7+n2.g*.30+n2.b*.16+n1.a*.25;
      vec3 c=mix(cA,cB,smoothstep(.30,.70,v)); c*=.55+.55*n2.g+.35*n2.b; c*=.6+.55*smoothstep(0.,.5,n1.a);
      ${tex ? painted : ""}
      float up=smoothstep(.25,.85,vWN.y+n1.r*.6-.35)*uMoss; c=mix(c,vec3(.055,.085,.018)*(.5+1.1*n2.b),up);
      diffuseColor.rgb*=c; roughnessFactor=clamp(roughnessFactor*(.75+.4*n2.b),.05,1.);`,
    norm: `normal=bumpN(normal,-vViewPosition,hgt,${bump.toFixed(4)});`,
    lit: `float bk=max(dot(-V,L),0.); reflectedLight.directDiffuse += S*diffuseColor.rgb*pow(max(1.-NV,0.),3.)*bk*.5;`,
  });
  m.userData.U = U;
  return m;
}
