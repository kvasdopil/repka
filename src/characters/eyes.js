// Ordinary wet eyes that catch fire under load.
import * as THREE from "three";
import { G } from "../materials/globals.js";
import { KEY, KEY_HEAD } from "../materials/keylight.js";

const V3 = THREE.Vector3;

function eyeGlow() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    // adds light but leaves alpha alone: alpha carries the occlusion mask of the hair and face behind
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
    uniforms: {
      uTime: G.time,
      uCol: { value: new THREE.Color(1, 0.55, 0.2) },
      uPow: { value: 1 },
      uS: { value: 1 },
      uSeed: { value: Math.random() * 9 },
      uVel: { value: new V3() },
    },
    vertexShader: `varying vec2 q; uniform float uS; uniform vec3 uVel; void main(){ q=position.xy; vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.); vec3 up=normalize((viewMatrix*vec4(-uVel*.10+vec3(0.,1.,0.),0.)).xyz); up=normalize(vec3(up.xy,0.)+vec3(0.,1e-4,0.)); vec3 rt=vec3(up.y,-up.x,0.); c.xyz+=(rt*position.x+up*(position.y+.62))*uS; c.z+=uS*.35; gl_Position=projectionMatrix*c; }`,
    fragmentShader: `varying vec2 q; uniform float uTime,uPow,uSeed; uniform vec3 uCol;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){ vec2 p=q+vec2(0.,.62); float t=uTime*2.6+uSeed;
        float sway=(n(vec2(p.y*2.2-t,uSeed))-.5)*.55*smoothstep(0.,1.4,p.y);
        float w=mix(.30,.02,smoothstep(-.1,1.55,p.y)); float f=n(vec2(p.x*5.,p.y*2.6-t*1.7))*.6+n(vec2(p.x*11.,p.y*6.-t*3.))*.4;
        float flame=smoothstep(w,w*.15,abs(p.x+sway)+ (f-.35)*.30*smoothstep(-.05,.7,p.y))*smoothstep(1.6,.3,p.y+f*.7)*smoothstep(-.32,-.02,p.y);
        float d=length(p*vec2(.62,1.15)); float halo=exp(-d*d*5.)*.55+exp(-d*2.6)*.20; float streak=exp(-abs(p.y)*22.)*exp(-abs(p.x)*1.9)*.5;
        float edge=smoothstep(1.6,1.0,length(q));
        vec3 c=mix(uCol,vec3(1.,.60,.18),flame*flame*.75)*flame*2.0+uCol*(halo+streak)*.95;
        gl_FragColor=vec4(c*uPow*edge,1.); }`,
  });
}

/** Ordinary eyes that ignite: uFire 0 is a wet human eye, 1 and up is a furnace. */
export function addEyes(actor) {
  const c = actor.look.eye,
    geo = new THREE.SphereGeometry(1, 28, 20);
  actor.glow = [];
  if (actor.name === "krot") return addGlasses(actor);
  const iris = actor.look.iris ?? [0.1, 0.22, 0.34],
    slit = actor.name === "koshka" ? 1 : 0;
  actor.eyeU = {
    uFire: { value: 0 },
    uLook: { value: new THREE.Vector2() },
    uLid: { value: 0 },
    uCol: { value: new THREE.Color(...c) },
    uIris: { value: new THREE.Color(...iris) },
    uSlit: { value: slit },
    uZoom: { value: actor.look.pupil ?? 1 },
    uShine: { value: actor.look.shine ?? 0 },
  };
  actor.eyeM = new THREE.MeshPhysicalMaterial({
    roughness: 0.12,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
  });
  actor.eyeM.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, actor.eyeU, KEY, { uTime: G.time });
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vE;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvE=position;");
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>\nvarying vec3 vE; uniform float uFire,uLid,uSlit,uTime,uZoom; uniform vec2 uLook; uniform vec3 uCol,uIris; ${KEY_HEAD}`,
      )
      .replace(
        "#include <color_fragment>",
        `{ vec2 e=(vE.xy*vec2(1.5,.85)-uLook)/uZoom; float r=length(e), a=atan(e.y,e.x);
        float vein=smoothstep(.55,1.,sin(a*13.+sin(r*19.)*1.6)*.5+.5)*smoothstep(.45,1.15,r)*.55;
        vec3 c=mix(vec3(.66,.60,.52),vec3(.55,.05,.03),vein);
        float fib=.6+.4*sin(a*31.)*sin(a*17.+2.); vec3 ir=uIris*(.55+1.2*fib*smoothstep(.1,.45,r)); c=mix(ir,c,smoothstep(.44,.50,r)); c*=mix(.25,1.,smoothstep(.0,.05,abs(r-.47)));
        float pr=uSlit>.5?length(e*vec2(3.4,.95)):r*1.25; c*=smoothstep(.20,.27,pr); c+=vec3(.9)*smoothstep(.11,.05,length(e-vec2(-.15,.17)));
        c*=smoothstep(1.02-uLid*1.2,.72-uLid*1.2,vE.y)*.85+.15; diffuseColor.rgb=c; }`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        `totalEmissiveRadiance+=diffuseColor.rgb*uKeyC*uShine*.11; // the brow would keep the key out
        { float f=smoothstep(0.,1.,uFire); vec3 hot=mix(uCol*vec3(1.,.6,.4),mix(uCol,vec3(1.,.62,.22),.5),smoothstep(.2,1.,uFire)); diffuseColor.rgb*=1.-f; totalEmissiveRadiance+=hot*(uFire*7.+uFire*uFire*3.)*(.85+.15*sin(uTime*31.)); }`,
      )
      .replace(
        "#include <dithering_fragment>",
        "#include <dithering_fragment>\ngl_FragColor.a=.2;", // contact occlusion would fill a deep socket with ink
      );
  };
  actor.eyeM.customProgramCacheKey = () => "eye";
  actor.balls = [];
  const F = new THREE.PlaneGeometry(3.4, 3.4),
    hb = actor.name === "repka" || actor.name === "kolobok" ? "chest" : "head";
  for (const e of actor.meta.eyes) {
    const m = new THREE.Mesh(geo, actor.eyeM);
    m.scale.set(...e.r);
    m.rotation.z = e.tilt;
    const h = new THREE.Group();
    h.add(m);
    const g = new THREE.Mesh(F, eyeGlow());
    g.material.uniforms.uCol.value.setRGB(...c);
    g.material.uniforms.uS.value = e.r[0] * 5.2 * actor.scale;
    g.frustumCulled = false;
    g.renderOrder = 5;
    g.position.z = e.r[2];
    g.visible = false;
    h.add(g);
    actor.glow.push(g);
    h.position.set(...e.c).sub(actor.rig.rest[hb]);
    actor.rig.b[hb].add(h);
    actor.balls.push({ h, z: h.position.z });
  }
}

/** Eyes that are drawn on the skin well enough need no balls, until the fire pushes these out. */
export function sinkEyes(actor, fire) {
  const out = Math.min(1, Math.max(0, (fire - 0.02) / 0.25));
  for (const { h, z } of actor.balls) {
    h.visible = out > 0;
    h.position.z = z - (1 - out) * 0.006;
  }
}

export function addGlasses(actor) {
  const g = new THREE.Group(),
    glass = new THREE.MeshPhysicalMaterial({
      color: 0x16110a,
      roughness: 0.04,
      clearcoat: 1,
      envMapIntensity: 5,
      emissive: 0x5a2606,
      emissiveIntensity: 0.9,
    }),
    wire = new THREE.MeshStandardMaterial({
      color: 0xe0b050,
      metalness: 1,
      roughness: 0.22,
      emissive: 0x6a3a08,
      emissiveIntensity: 0.6,
    });
  for (const e of actor.meta.eyes) {
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.036, 24, 14).scale(1, 1, 0.35), glass),
      r = new THREE.Mesh(new THREE.TorusGeometry(0.037, 0.0045, 10, 36), wire);
    l.position.set(...e.c);
    l.position.z += 0.012;
    r.position.copy(l.position);
    g.add(l, r);
  }
  const b = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0028, 0.0028, 0.03).rotateZ(Math.PI / 2),
    wire,
  );
  b.position.set(0, actor.meta.eyes[0].c[1] + 0.006, actor.meta.eyes[0].c[2] + 0.018);
  g.add(b);
  actor.onBone("head", g);
}
