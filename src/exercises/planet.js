// A small Earth in the dark, with one very large grandfather doing push-ups on it.
import * as THREE from "three";
import { ease } from "../engine/rig.js";
import * as P from "../game/poses.js";
import { texture } from "../engine/textures.js";
import { G } from "../materials/globals.js";
import { GLSL_NOISE, noiseTexture } from "../materials/noise.js";

const AT = new THREE.Vector3(0, -300, 0),
  R = 5;

export function buildPlanet() {
  const g = new THREE.Group();
  g.position.copy(AT);
  const earth = new THREE.Mesh(
    new THREE.SphereGeometry(R, 96, 64),
    new THREE.ShaderMaterial({
      uniforms: {
        tNoise: { value: noiseTexture() },
        t: G.time,
        L: { value: new THREE.Vector3(-0.5, 0.55, 0.35).normalize() },
        hot: { value: 0 },
      },
      vertexShader:
        "varying vec3 n,p,w; void main(){ n=normalize(position); p=position; w=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
      fragmentShader: `varying vec3 n,p,w; uniform vec3 L; uniform float t,hot; ${GLSL_NOISE}
      void main(){ vec3 N=normalize(n); vec4 a=tri(N*.42+.13,N), b=tri(N*1.7,N); float h=a.r*.75+b.r*.25; float land=smoothstep(.485,.515,h);
        vec3 c=mix(vec3(.008,.035,.075),mix(vec3(.05,.09,.02),vec3(.22,.13,.05),smoothstep(.52,.68,h)),land); c=mix(c,vec3(.75),smoothstep(.80,.93,abs(N.y)+b.r*.12));
        float cl=smoothstep(.52,.72,tri(N*.9+vec3(t*.004,0.,0.),N).r*.7+b.b*.3); c=mix(c,vec3(.8),cl*.7);
        vec3 V=normalize(cameraPosition-w); float d=max(dot(N,L),0.), f=pow(1.-max(dot(N,V),0.),3.); vec4 k=tri(N*1.1+.4,N); float crack=smoothstep(.10,.0,k.a)*hot;
        gl_FragColor=vec4(c*(d*vec3(3.4,2.7,2.0)+.05)+vec3(.12,.30,.75)*f*(.25+d)*1.6+vec3(5.,1.1,.12)*crack*(.6+.4*sin(t*8.)),1.); }`,
    }),
  );
  g.add(earth);
  const p = [],
    c = [];
  for (let i = 0; i < 2600; i++) {
    const a = new THREE.Vector3().randomDirection().multiplyScalar(90);
    p.push(a.x, a.y, a.z);
    const k = 0.4 + Math.random() ** 6 * 5;
    c.push(k, k * 0.9, k * 0.8);
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  sg.setAttribute("color", new THREE.Float32BufferAttribute(c, 3));
  const stars = new THREE.Points(
    sg,
    new THREE.PointsMaterial({ size: 1.6, sizeAttenuation: false, vertexColors: true }),
  );
  g.add(stars);
  const night = new THREE.Mesh(
    new THREE.SphereGeometry(110, 24, 12),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader:
        "varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
      fragmentShader:
        "varying vec3 p; void main(){ vec3 r=normalize(p); float b=exp(-pow(r.y*2.+r.x*.8,2.)*3.); gl_FragColor=vec4(vec3(.006,.006,.012)+vec3(.05,.022,.030)*b,1.); }",
    }),
  );
  g.add(night);
  g.userData = { earth, stars };
  return g;
}

export async function planet(g, st, { mash }) {
  const { d, r } = st,
    { scene, cinema } = g.app,
    L = cinema.look,
    old = { fog: L.fogDen, dust: L.dust, y: d.group.position.y },
    home = d.group.position.clone();
  let set,
    k0 = 1,
    off = 0;
  void texture;
  await g.cut(() => {
    set = g.sets.planet;
    scene.add(set);
    L.fogDen = 0;
    L.dust = 0;
    st.follow = 16;
    st.each = () => {
      const e = set.userData.earth;
      e.rotation.z += 0.0008;
      e.position.y = -off;
    };
    d.group.position.set(AT.x, AT.y + R - 0.08, AT.z);
    d.group.rotation.y = -1.25;
    st.pose = P.pushup(r, 1);
    d.snap(st.pose);
    g.cam.frame([AT.x + 1.2, AT.y + R + 1.9, AT.z + 13.5], [AT.x, AT.y + 4.3, AT.z], 42, {
      cut: true,
      aperture: 0,
    });
    g.cam.shot.focus = d.group.position;
    g.cam.shot.shadow = 6;
  });
  st.hell(5);
  g.ui.weight("5,97 секстиллиона тонн");
  g.ui.shout("Отожми Землю!");
  const U = set.userData.earth.material.uniforms;
  await mash(g, "Отожми Землю", "Долби! Луна уже нервничает", {
    need: 28,
    decay: 0.12,
    tick: (k, push) => {
      k0 = 0.15 + 0.8 * ease(Math.abs(Math.sin(k * Math.PI * 3))) * 0.6 + push * 0.4;
      off = k * 0.5 + push * 0.22;
      U.hot.value = k;
      d.strain = 1;
      d.jaw = 0.4 + push * 0.6;
      st.pose = P.pushup(r, Math.min(1, k0));
    },
  });
  g.sound.boom(1.4);
  cinema.flash = 0.7;
  g.cam.shake(1.2);
  await g.tween(
    0.9,
    (k) => {
      off = 0.5 + k * 9;
      k0 = 1;
      st.pose = P.pushup(r, 1);
    },
    (u) => u * u,
  );
  await g.wait(0.35);
  await g.cut(() => {
    scene.remove(set);
    L.fogDen = old.fog;
    L.dust = old.dust;
    st.each = null;
    d.group.position.copy(home);
    d.group.position.y = old.y;
    d.group.rotation.y = st.yaw;
    g.ui.weight(null);
  });
}
