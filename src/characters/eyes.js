// Ordinary wet eyes that catch fire under load.
import * as THREE from "three/webgpu";
import * as T from "three/tsl";
import { G } from "../materials/globals.js";
import { KEY } from "../materials/keylight.js";
import { LitMaterial } from "../materials/lit.js";
import { value2 } from "../materials/noise.js";

const V3 = THREE.Vector3;

const { mix, smoothstep, uniform, vec2, vec3, vec4 } = T;

/** What the colour of an eye is multiplied by while it smoulders, what it turns to at full heat, and the heart of its flame. */
const FIRE = {
  warm: { low: [1, 0.6, 0.4], high: [1, 0.62, 0.22], heart: [1, 0.6, 0.18] },
  cold: { low: [1.5, 1.5, 1.5], high: [0.6, 0.68, 0.76], heart: [0.4, 0.5, 0.6] },
};
const tint = (c) => uniform(new V3(...c));

/** A flame with a halo that stands on the eye and trails behind a moving head. */
function eyeGlow({ heart }) {
  const U = {
    uHeart: tint(heart),
    uCol: uniform(new THREE.Color(1, 0.55, 0.2)),
    uPow: uniform(1),
    uS: uniform(1),
    uVel: uniform(new V3()),
    uSeed: uniform(Math.random() * 9),
  };
  const m = new THREE.NodeMaterial();
  Object.assign(m, {
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    forceSinglePass: true,
    // adds light but leaves alpha alone: alpha carries the occlusion mask of the hair and face behind
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
  });
  const q = T.positionGeometry.xy;
  m.vertexNode = T.Fn(() => {
    const at = T.modelViewMatrix.mul(vec4(0, 0, 0, 1)).toVar(),
      lift = T.cameraViewMatrix.mul(vec4(U.uVel.mul(-0.1).add(vec3(0, 1, 0)), 0)).xy.toConst(),
      up = lift.add(vec2(0, 1e-4)).normalize().toConst(),
      side = vec2(up.y, up.x.negate());
    at.xy.addAssign(
      side
        .mul(q.x)
        .add(up.mul(q.y.add(0.62)))
        .mul(U.uS),
    );
    at.z.addAssign(U.uS.mul(0.35));
    return T.cameraProjectionMatrix.mul(at);
  })();
  m.fragmentNode = T.Fn(() => {
    const seed = U.uSeed,
      p = q.add(vec2(0, 0.62)).toConst(),
      t = G.time.mul(2.6).add(seed).toConst();
    const sway = value2(vec2(p.y.mul(2.2).sub(t), seed))
        .sub(0.5)
        .mul(0.55)
        .mul(smoothstep(0, 1.4, p.y)),
      w = mix(0.3, 0.02, smoothstep(-0.1, 1.55, p.y)).toConst(),
      f = value2(vec2(p.x.mul(5), p.y.mul(2.6).sub(t.mul(1.7))))
        .mul(0.6)
        .add(value2(vec2(p.x.mul(11), p.y.mul(6).sub(t.mul(3)))).mul(0.4))
        .toConst(),
      wide = p.x
        .add(sway)
        .abs()
        .add(
          f
            .sub(0.35)
            .mul(0.3)
            .mul(smoothstep(-0.05, 0.7, p.y)),
        ),
      flame = smoothstep(w.mul(0.15), w, wide)
        .oneMinus()
        .mul(smoothstep(0.3, 1.6, p.y.add(f.mul(0.7))).oneMinus())
        .mul(smoothstep(-0.32, -0.02, p.y))
        .toConst();
    const d = p.mul(vec2(0.62, 1.15)).length().toConst(),
      halo = d.mul(d).mul(-5).exp().mul(0.55).add(d.mul(-2.6).exp().mul(0.2)),
      streak = p.y.abs().mul(-22).exp().mul(p.x.abs().mul(-1.9).exp()).mul(0.5),
      edge = smoothstep(1, 1.6, q.length()).oneMinus();
    const c = mix(U.uCol, U.uHeart, flame.mul(flame).mul(0.75))
      .mul(flame.mul(2))
      .add(U.uCol.mul(halo.add(streak).mul(0.95)));
    return vec4(c.mul(U.uPow).mul(edge), 1);
  })();
  m.userData.U = U;
  return m;
}

/** A wet human eye with drawn iris and veins; `slit` is a cat's pupil. */
function eyeMaterial(U, { slit }) {
  const at = T.positionGeometry,
    white = T.property("vec3", "eyeWhite");
  const m = new LitMaterial({
    roughness: 0.12,
    clearcoat: 1,
    clearcoatRoughness: 0.05,
    mask: 0.2, // contact occlusion would fill a deep socket with ink
    paint() {
      const e = at.xy.mul(vec2(1.5, 0.85)).sub(U.uLook).div(U.uZoom).toConst(),
        r = e.length().toConst(),
        a = T.atan(e.y, e.x).toConst();
      const vein = smoothstep(
        0.55,
        1,
        a.mul(13).add(r.mul(19).sin().mul(1.6)).sin().mul(0.5).add(0.5),
      )
        .mul(smoothstep(0.45, 1.15, r))
        .mul(0.55);
      const c = mix(vec3(0.66, 0.6, 0.52), vec3(0.55, 0.05, 0.03), vein).toVar(),
        fibre = a.mul(31).sin().mul(a.mul(17).add(2).sin()).mul(0.4).add(0.6),
        ring = U.uIris.mul(
          fibre
            .mul(smoothstep(0.1, 0.45, r))
            .mul(1.2)
            .add(0.55),
        );
      c.assign(mix(ring, c, smoothstep(0.44, 0.5, r)));
      c.mulAssign(mix(0.25, 1, smoothstep(0, 0.05, r.sub(0.47).abs())));
      const pupil = slit ? e.mul(vec2(3.4, 0.95)).length() : r.mul(1.25);
      c.mulAssign(smoothstep(0.2, 0.27, pupil));
      c.addAssign(
        smoothstep(0.05, 0.11, e.sub(vec2(-0.15, 0.17)).length())
          .oneMinus()
          .mul(0.9),
      );
      const lid = U.uLid.mul(1.2);
      c.mulAssign(
        smoothstep(lid.negate().add(0.72), lid.negate().add(1.02), at.y)
          .oneMinus()
          .mul(0.85)
          .add(0.15),
      );
      white.assign(c);
      T.diffuseColor.rgb.assign(c.mul(smoothstep(0, 1, U.uFire).oneMinus()));
    },
  });
  const hot = mix(U.uCol.mul(U.uLow), mix(U.uCol, U.uHigh, 0.5), smoothstep(0.2, 1, U.uFire));
  m.emissiveNode = white
    .mul(KEY.uKeyC)
    .mul(U.uShine.mul(0.11)) // the brow would keep the key out
    .add(
      hot
        .mul(U.uFire.mul(7).add(U.uFire.mul(U.uFire).mul(3)))
        .mul(G.time.mul(31).sin().mul(0.15).add(0.85)),
    );
  return m;
}

/** Ordinary eyes that ignite: uFire 0 is a wet human eye, 1 and up is a furnace. */
export function addEyes(actor) {
  const c = actor.look.eye,
    fire = FIRE[actor.look.fire ?? "warm"],
    geo = new THREE.SphereGeometry(1, 28, 20);
  actor.glow = [];
  if (actor.name === "krot") return addGlasses(actor);
  actor.eyeU = {
    uFire: uniform(0),
    uLook: uniform(new THREE.Vector2()),
    uLid: uniform(0),
    uCol: uniform(new THREE.Color(...c)),
    uLow: tint(fire.low),
    uHigh: tint(fire.high),
    uIris: uniform(new THREE.Color(...(actor.look.iris ?? [0.1, 0.22, 0.34]))),
    uZoom: uniform(actor.look.pupil ?? 1),
    uShine: uniform(actor.look.shine ?? 0),
  };
  actor.eyeM = eyeMaterial(actor.eyeU, { slit: actor.name === "koshka" });
  actor.balls = [];
  const F = new THREE.PlaneGeometry(3.4, 3.4),
    hb = actor.name === "repka" || actor.name === "kolobok" ? "chest" : "head";
  for (const e of actor.meta.eyes) {
    const m = new THREE.Mesh(geo, actor.eyeM);
    m.scale.set(...e.r);
    m.rotation.set(0, e.turn ?? 0, e.tilt);
    const h = new THREE.Group();
    h.add(m);
    const g = new THREE.Mesh(F, eyeGlow(fire));
    g.material.userData.U.uCol.value.setRGB(...c);
    g.material.userData.U.uS.value = e.r[0] * 5.2 * actor.scale;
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
    [l, r] = actor.meta.eyes.map((e) => ({ at: new V3(...e.c), r: e.r[0] })),
    wire = new THREE.MeshStandardMaterial({
      color: 0xc08a38,
      metalness: 1,
      roughness: 0.25,
      emissive: 0x6a3a08,
      emissiveIntensity: 0.4,
    }),
    rod = (a, b) => {
      const m = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0022, 0.0022, a.distanceTo(b), 8),
        wire,
      );
      m.position.copy(a).lerp(b, 0.5);
      m.quaternion.setFromUnitVectors(new V3(0, 1, 0), b.clone().sub(a).normalize());
      g.add(m);
    };
  // black glass; what burns behind it shows only under load
  const heat = (actor.lens = uniform(0)),
    glass = new THREE.MeshPhysicalNodeMaterial({ color: 0x020203, roughness: 0.12, clearcoat: 1 }),
    out = T.positionLocal.xy.length().div(l.r);
  glass.envMapIntensity = 0.5;
  glass.emissiveNode = vec3(...actor.look.eye)
    .mul(smoothstep(0.85, 0.1, out).pow(2))
    .mul(heat);
  for (const { at, r: size } of [l, r]) {
    const side = Math.sign(at.x),
      disc = new THREE.Mesh(new THREE.SphereGeometry(size, 28, 16).scale(1, 1, 0.3), glass),
      ring = new THREE.Mesh(new THREE.TorusGeometry(size, 0.0034, 10, 40), wire);
    for (const m of [disc, ring]) {
      m.position.copy(at);
      m.rotation.y = side * 0.22;
      g.add(m);
    }
    const hinge = at.clone().add(new V3(side * size, size * 0.2, -size * 0.2));
    rod(hinge, hinge.clone().add(new V3(side * 0.012, 0.004, -0.13)));
  }
  const inner = (e) => e.at.clone().add(new V3(-Math.sign(e.at.x) * e.r * 0.9, e.r * 0.45, 0.004));
  rod(inner(l), inner(r));
  actor.onBone("head", g);
}
