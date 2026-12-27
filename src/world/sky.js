// The painted backdrop wrapped around the horizon, melting into a procedural sky above it.
import * as THREE from "three";
import { texture } from "../engine/textures.js";
import { G } from "../materials/globals.js";

const VERT =
  "varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }";
const FRAG = `varying vec3 p; uniform vec3 d; uniform float t; uniform sampler2D tex;
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
void main(){
  vec3 r=normalize(p); float m=max(dot(r,d),0.);
  float az=atan(r.x,-r.z), el=asin(clamp(r.y,-1.,1.));
  vec2 uv=vec2(.5+az/2.5+.008, (el+.13)/.84);
  vec3 pic=texture2D(tex,vec2(uv.x,clamp(uv.y,.004,.996))).rgb;
  vec2 q=r.xz/(abs(r.y)+.22)*1.5+t*.012; float c=n(q)*.5+n(q*2.3)*.28+n(q*5.1)*.15;
  vec3 k=mix(vec3(.17,.17,.175),vec3(.08,.11,.17),smoothstep(.2,1.,r.y)); k=mix(k,vec3(.25,.22,.20),smoothstep(.45,.8,c)*.6);
  vec3 col=mix(pic*pic*.85+pic*.26,k,smoothstep(.72,1.02,uv.y+(c-.5)*.12));
  col+=vec3(1.,.66,.34)*(pow(m,6.)*.07+pow(m,90.)*.35);
  gl_FragColor=vec4(col,1.);
}`;

export function buildSky(scene, sunDir) {
  const uniforms = { d: { value: sunDir }, t: G.time, tex: { value: texture("backdrop") } };
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(190, 48, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader: VERT,
      fragmentShader: FRAG,
    }),
  );
  sky.frustumCulled = false;
  scene.add(sky);
  return sky;
}
