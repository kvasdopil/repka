import * as THREE from "three";
import { v } from "./random.js";

const Q = THREE.Quaternion,
  UP = new THREE.Vector3(0, 1, 0),
  M = new THREE.Matrix4();

/** Dents and cracks pressed into the ground by heavy things. */
export class Decals {
  constructor(scene, max = 160) {
    this.i = 0;
    this.max = max;
    const g = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
    this.k = new THREE.InstancedBufferAttribute(new Float32Array(max), 1);
    g.setAttribute("kind", this.k);
    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
      blending: THREE.MultiplyBlending,
      premultipliedAlpha: true,
      vertexShader:
        "attribute float kind; varying vec2 q; varying float k; void main(){ q=position.xz; k=kind; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }",
      fragmentShader:
        "varying vec2 q; varying float k; float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); } float n(float x){ float i=floor(x); return mix(h(vec2(i,1.)),h(vec2(i+1.,1.)),smoothstep(0.,1.,fract(x))); } void main(){ float d=length(q); if(d>1.) discard; float s; if(k<.5){ s=mix(.28,1.,smoothstep(.55,.98,d)); s=mix(s,1.25,smoothstep(.72,.86,d)*smoothstep(1.,.88,d)*.0); } else { float a=atan(q.y,q.x); float N=7.+floor(k); float c=(a+ (n(d*9.+k*7.)-.5)*.75/(d+.4))/6.28318*N; float w=abs(fract(c)-.5); float t=.5-w; float line=smoothstep(.10*(1.-d)+.004,.0,t*(d*.9+.08)); float ring=smoothstep(.02,.0,abs(d-.45-(n(a*5.)-.5)*.12)); s=1.-max(line,ring*.6)*.85*smoothstep(1.,.6,d); s*=mix(.45,1.,smoothstep(0.,.32,d)); } gl_FragColor=vec4(vec3(min(s,1.)),1.); }",
    });
    this.mesh = new THREE.InstancedMesh(g, m, max);
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1;
    scene.add(this.mesh);
  }
  put(p, r, kind = 0, rz = r, yaw = 0) {
    const i = this.i++ % this.max;
    this.k.array[i] = kind;
    this.k.needsUpdate = true;
    this.mesh.setMatrixAt(
      i,
      M.compose(
        v(p.x, p.y + 0.012 + i * 0.00004, p.z),
        new Q().setFromAxisAngle(UP, yaw),
        v(r, 1, rz),
      ),
    );
    this.mesh.count = Math.min(this.i, this.max);
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
