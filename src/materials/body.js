// Skin, fur and cloth of the characters: shadowed sun, reddish terminator, veins that run like lava.
import * as THREE from "three";
import { KEY, KEY_HEAD, KEY_SKIN } from "./keylight.js";
import { patch } from "./patch.js";

const BODY_V = `attribute vec4 acol, aux; varying vec4 vCol, vAux; varying vec3 vRest, vRestN; uniform float uPump,uHell,uTuck; uniform vec4 uPecs; uniform vec3 uPecC,uJig,uThroat;`;
// the last mask of a painted body is not its veins but its sculpted beard, which goes down his throat while `uTuck` is 1
const bodyMove = (paint) => `
 transformed += objectNormal*(aux.x*uPump*.030${paint ? "" : "+aux.w*uHell*.010"});
 ${paint ? "transformed = mix(transformed,uThroat,aux.w*uTuck);" : ""}
 { vec3 l=position-uPecC, r=position-uPecC*vec3(-1.,1.,1.); float kl=exp(-dot(l,l)/.018), kr=exp(-dot(r,r)/.018);
   transformed += (objectNormal*.035+vec3(0.,.03,0.))*(uPecs.x*kl+uPecs.y*kr); }`;

export function bodyMaterial(o = {}) {
  const U = o.U ?? {
    uPump: { value: 0 },
    uPecs: { value: new THREE.Vector4() },
    uPecC: { value: new THREE.Vector3(0.18, 1.35, 0.2) },
    uSweat: { value: o.sweat ?? 0.35 },
    uFuzz: { value: o.fuzz ?? 0.5 },
    uFlush: { value: 0 },
    uHell: { value: 0 },
    uInv: { value: o.inv ?? 1 },
    uJig: { value: new THREE.Vector3() },
    uShine: { value: o.shine ?? 0 },
    uTuck: { value: 0 },
    uThroat: { value: new THREE.Vector3() },
    ...KEY,
  };
  const m = new THREE.MeshPhysicalMaterial({
    roughness: 1,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.28,
    ...(o.paint && { map: o.paint.color, normalMap: o.paint.normal }),
  });
  patch(m, {
    key: `body${o.bump ?? 1}${o.face ? "face" : ""}${o.paint ? "paint" : ""}${o.contact ?? 1}`,
    end: `gl_FragColor.a=${(o.face ? 0.35 : (o.contact ?? 1)).toFixed(2)};`,
    uniforms: U,
    vhead: BODY_V,
    vert: `vCol=acol; vAux=aux; vRest=position; vRestN=objectNormal; ${bodyMove(o.paint)}`,
    vproj: "transformed+=uJig*aux.x;", // flesh arrives after the bones
    fhead: `varying vec4 vCol, vAux; varying vec3 vRest, vRestN; uniform float uSweat,uFuzz,uFlush,uHell,uTuck; ${KEY_HEAD} float hgt, wet; vec4 cC_, cA_;`,
    surf: `
      cC_=clamp(vCol,0.,1.); cA_=clamp(vAux,0.,1.);
      vec4 n1=tri(vRest*2.6,vRestN), n2=tri(vRest*9.,vRestN);
      float skin=cA_.z, cloth=1.-skin;
      ${
        o.paint // a painted skin has its own spots and threads
          ? `vec3 base=mix(diffuseColor.rgb,vec3(.20,.085,.055),cA_.w*uTuck)*(.86+.28*n1.r);`
          : `vec3 base=pow(cC_.rgb,vec3(2.2)); base*=mix(.80+.42*n1.r, .62+.75*n2.r, cloth);`
      }
      base=mix(base, base*vec3(1.25,.72,.68), uFlush*skin*(.5+n1.r)*.8);
      base*=mix(vec3(1.),vec3(1.05,.92,.90),skin*(1.-cC_.a)); base=mix(base,base*vec3(.80,.86,1.12),skin*smoothstep(.55,.25,n1.r)*.7);
      diffuseColor.rgb=base;
      hgt = mix(n2.b*.5+n2.g*.35*skin+n1.g*.25*skin, n2.b*.9+n2.g*.8+n1.r*.8, cloth);
      wet = skin*uSweat*smoothstep(.40,.62,n1.r+n2.b*.25);
      roughnessFactor = clamp(cA_.y*(.86+.35*n2.b)-wet*.18,.08,1.);`,
    norm: `normal=bumpN(normal,-vViewPosition,hgt,mix(.0026,.0050,cloth)*${(o.bump ?? 1).toFixed(2)});`,
    lit: `
      float skin=cA_.z; vec3 alb=diffuseColor.rgb;
      float wrap=smoothstep(-.55,.25,NL)*(1.-smoothstep(-.05,.55,NL));
      reflectedLight.directDiffuse += S*alb*vec3(1.,.42,.26)*wrap*.24*skin;
      float back=max(dot(-V,L),0.);
      float rim=pow(max(1.-NV,0.),3.2);
      reflectedLight.directDiffuse += S*(alb*.7+.10)*rim*(.12+.95*back*back)*uFuzz*(.4+.6*skin);
      reflectedLight.directSpecular *= mix(.55,1.,skin);
      { float ao=${o.face ? "mix(cC_.a,1.,.6)" : "cC_.a"}; ${KEY_SKIN} }
      // at full strain the veins run like lava and the creases glow
      float pulse=.65+.35*sin(uTime*9.-vRest.y*7.); float crack=smoothstep(.16,.02,tri(vRest*1.5+.3,vRestN).a)*(1.-cC_.a*.6);
      totalEmissiveRadiance += skin*uHell*(vec3(2.6,.42,.05)*${o.paint ? "0." : "pow(cA_.w,1.6)"}*pulse*1.3+vec3(1.5,.16,.02)*pow(1.-cC_.a,2.2)*.8*uHell+vec3(2.2,.30,.03)*crack*max(uHell-.55,0.)*1.6);
      reflectedLight.directDiffuse += alb*vec3(1.6,.28,.08)*pow(max(1.-NV,0.),2.2)*uHell*1.4;`,
  });
  // sun-shadowed occlusion: baked AO dims ambient fully and direct partly
  const inner = m.onBeforeCompile;
  m.onBeforeCompile = (s) => {
    inner(s);
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <aomap_fragment>",
        `{ float a=${o.face ? "mix(cC_.a,1.,.45)" : "cC_.a"}; reflectedLight.indirectDiffuse*=a*a; reflectedLight.indirectSpecular*=a*a; reflectedLight.directDiffuse*=mix(.45,1.,a); reflectedLight.directSpecular*=mix(.3,1.,a);\n#ifdef USE_CLEARCOAT\nclearcoatSpecularIndirect*=a*a;\n#endif\n}`,
      )
      .replace(
        "#include <lights_physical_fragment>",
        `#include <lights_physical_fragment>\nmaterial.clearcoat = saturate(wet*.45+cA_.z*uSweat*.06);`,
      );
  };
  m.userData.U = U;
  const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  d.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader
      .replace(
        "#include <common>",
        `#include <common>\nattribute vec4 aux; uniform float uPump; uniform vec3 uJig;`,
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>\n transformed += normal*aux.x*uPump*.030;`,
      )
      .replace("#include <project_vertex>", "transformed+=uJig*aux.x;\n#include <project_vertex>");
  };
  m.userData.depth = d;
  return m;
}
