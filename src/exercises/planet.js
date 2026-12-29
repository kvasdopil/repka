// A small Earth in the dark, with one very large grandfather doing push-ups on it.
import * as THREE from "three/webgpu";
import * as T from "three/tsl";
import { ease } from "../engine/rig.js";
import * as P from "../game/poses.js";
import { texture } from "../engine/textures.js";
import { G } from "../materials/globals.js";
import { tri } from "../materials/noise.js";
import { EVENING } from "../world/daytime.js";

const AT = new THREE.Vector3(0, -300, 0),
  R = 5;

/** Land, ice and clouds under a blue rim; `hot` opens glowing cracks. */
function earthMaterial(hot) {
  const { mix, smoothstep, vec3 } = T,
    m = new THREE.MeshBasicNodeMaterial();
  m.colorNode = T.Fn(() => {
    const N = T.positionGeometry.normalize().toConst(),
      a = tri(N.mul(0.42).add(0.13), N),
      b = tri(N.mul(1.7), N).toConst(),
      h = a.r.mul(0.75).add(b.r.mul(0.25)).toConst(),
      ground = mix(vec3(0.05, 0.09, 0.02), vec3(0.22, 0.13, 0.05), smoothstep(0.52, 0.68, h)),
      c = mix(vec3(0.008, 0.035, 0.075), ground, smoothstep(0.485, 0.515, h)).toVar();
    c.assign(mix(c, vec3(0.75), smoothstep(0.8, 0.93, N.y.abs().add(b.r.mul(0.12)))));
    const drift = tri(N.mul(0.9).add(vec3(G.time.mul(0.004), 0, 0)), N).r;
    c.assign(mix(c, vec3(0.8), smoothstep(0.52, 0.72, drift.mul(0.7).add(b.b.mul(0.3))).mul(0.7)));
    const sun = new THREE.Vector3(-0.5, 0.55, 0.35).normalize(),
      V = T.cameraPosition.sub(T.positionWorld).normalize(),
      d = N.dot(vec3(sun)).max(0).toConst(),
      rim = N.dot(V).max(0).oneMinus().pow(3),
      crack = smoothstep(0, 0.1, tri(N.mul(1.1).add(0.4), N).a)
        .oneMinus()
        .mul(hot);
    return c
      .mul(vec3(3.4, 2.7, 2.0).mul(d).add(0.05))
      .add(vec3(0.12, 0.3, 0.75).mul(rim.mul(d.add(0.25)).mul(1.6)))
      .add(vec3(5, 1.1, 0.12).mul(crack.mul(G.time.mul(8).sin().mul(0.4).add(0.6))));
  })();
  return m;
}

export function buildPlanet() {
  const g = new THREE.Group(),
    hot = T.uniform(0);
  g.position.copy(AT);
  const earth = new THREE.Mesh(new THREE.SphereGeometry(R, 96, 64), earthMaterial(hot));
  g.add(earth);
  const N = 2600,
    p = new Float32Array(N * 3),
    c = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    new THREE.Vector3()
      .randomDirection()
      .multiplyScalar(90)
      .toArray(p, i * 3);
    const k = 0.4 + Math.random() ** 6 * 5;
    c.set([k, k * 0.9, k * 0.8], i * 3);
  }
  const stars = new THREE.Sprite(
    new THREE.PointsNodeMaterial({ size: 1.6, sizeAttenuation: false }),
  );
  stars.material.positionNode = T.instancedBufferAttribute(
    new THREE.InstancedBufferAttribute(p, 3),
  );
  stars.material.colorNode = T.instancedBufferAttribute(new THREE.InstancedBufferAttribute(c, 3));
  stars.count = N;
  stars.frustumCulled = false;
  g.add(stars);
  const dark = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide }),
    r = T.positionGeometry.normalize();
  dark.colorNode = T.vec3(0.05, 0.022, 0.03)
    .mul(r.y.mul(2).add(r.x.mul(0.8)).pow2().mul(-3).exp())
    .add(T.vec3(0.006, 0.006, 0.012));
  g.add(new THREE.Mesh(new THREE.SphereGeometry(110, 24, 12), dark));
  g.userData = { earth, hot };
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
    g.day.stage(EVENING);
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
      from: { turn: -0.5, back: 1.5, up: 1.5 }, // the operator is in orbit
      over: 12,
    });
    g.cam.shot.focus = d.group.position;
    g.cam.shot.shadow = 6;
  });
  st.hell(5);
  g.ui.weight("5,97 секстиллиона тонн");
  g.ui.shout("Отожми Землю!");
  await mash(g, "Отожми Землю", "Долби! Луна уже нервничает", {
    need: 28,
    decay: 0.12,
    tick: (k, push) => {
      k0 = 0.15 + 0.8 * ease(Math.abs(Math.sin(k * Math.PI * 3))) * 0.6 + push * 0.4;
      off = k * 0.5 + push * 0.22;
      set.userData.hot.value = k;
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
    g.day.stage();
    st.each = null;
    d.group.position.copy(home);
    d.group.position.y = old.y;
    d.group.rotation.y = st.yaw;
    g.ui.weight(null);
  });
}
