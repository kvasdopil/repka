import * as THREE from "three";
import { KEY, KEY_HAIR, KEY_HEAD } from "./keylight.js";
import { patch } from "./patch.js";

/** Ribbon strands that always face the lens. geometry: position, tang, side(x)/t(y)/rand(z), normal */
export function strandMaterial({
  color,
  tip = color,
  width = 0.004,
  rough = 0.5,
  back = 1.6,
  sway = 1,
  shine = 0,
}) {
  const U = {
    cA: { value: new THREE.Color(...color) },
    cB: { value: new THREE.Color(...tip) },
    uW: { value: width },
    uSway: { value: new THREE.Vector3() },
    uSwayK: { value: sway },
    uLit: { value: 1 },
    uShine: { value: shine },
    ...KEY,
  };
  const m = new THREE.MeshStandardMaterial({ roughness: rough, side: THREE.DoubleSide });
  const vhead = `attribute vec3 tang, st; varying vec3 vSt; uniform float uW,uSwayK; uniform vec3 uSway;`;
  const vert = `vSt=st; { float k=st.y*st.y*uSwayK; transformed += uSway*k + .035*k*vec3(sin(uTime*1.7+st.z*9.+position.y*5.),.3*sin(uTime*2.3+st.z*17.),cos(uTime*1.3+st.z*13.))*uWind; }`;
  const vproj = `{ vec3 T=(modelViewMatrix*vec4(tang,0.)).xyz; vec3 D=normalize(cross(T,mvPosition.xyz)+vec3(1e-5)); float w=uW*(1.-.75*st.y*st.y)*(.6+.8*st.z)*length(modelMatrix[0].xyz); mvPosition.xyz+=D*st.x*w; gl_Position=projectionMatrix*mvPosition; }`;
  patch(m, {
    key: "strand",
    uniforms: U,
    vhead,
    vert,
    vproj,
    fhead: `varying vec3 vSt; uniform vec3 cA,cB; uniform float uLit; ${KEY_HEAD}`,
    surf: `diffuseColor.rgb = mix(cA,cB,vSt.y)*(.55+.75*vSt.z)*(.45+.55*smoothstep(0.,.35,vSt.y)); `,
    norm: `normal=normalize(vNormal);`,
    end: "gl_FragColor.a=.25;", // contact occlusion turns single hairs into noise
    lit: `float bk=max(dot(-V,L),0.); vec3 W=mix(S,vec3(dot(S,vec3(.4,.4,.2))),.5)*vec3(1.04,.92,.98)*uLit; reflectedLight.directDiffuse*=.30; reflectedLight.directDiffuse += W*diffuseColor.rgb*(.035+.30*pow(bk,1.5)*${back.toFixed(2)}*(.06+.94*pow(1.-NV,2.))+.14*smoothstep(-.2,.7,NL)); reflectedLight.directSpecular*=.6; ${KEY_HAIR}`,
  });
  m.userData.U = U;
  return m;
}
