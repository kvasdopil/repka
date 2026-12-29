// Skin, fur and cloth of the characters: shadowed sun, reddish terminator, veins that run like lava.
import * as THREE from "three";
import * as T from "three/tsl";
import { G } from "./globals.js";
import { keyOnSkin, soothe } from "./keylight.js";
import { LitMaterial } from "./lit.js";
import { bumpN, tri } from "./noise.js";

const { float, mix, smoothstep, uniform, vec3 } = T;
const rest = T.positionGeometry,
  restN = T.normalGeometry,
  /** Painted colour and baked occlusion. */
  acol = T.attribute("acol", "vec4"),
  /** How much a vertex swells, its roughness, whether it is skin, and its veins; on a painted body the last is what goes down the throat, or what is thin. */
  aux = T.attribute("aux", "vec4"),
  /** On a body with a coat: which way the hair is combed, and in `w` how long it is. */
  comb = T.attribute("comb", "vec4");
export { comb };
// what the paint finds out and the light needs
const height = T.property("float", "bodyHeight"),
  wet = T.property("float", "bodyWet"),
  rough = T.property("float", "bodyRough"),
  pores = T.property("float", "bodyPores");
/** How deep the pores of skin and the grain of leather are: the pictures are too coarse for them. Four times as much and skin turns to sandpaper. */
const PORES = 0.22;
const skin = aux.z.clamp(),
  shade = acol.a.clamp(),
  veins = aux.w.clamp();

/** Muscles swell before the bones move them, and flesh arrives after. `lift` is what stands off the skin. */
export const move = (U, paint, lift) => (builder) => {
  const p = vec3(rest).toVar(),
    swell = aux.x.mul(U.uPump).mul(0.03);
  p.addAssign(restN.mul(paint ? swell : swell.add(aux.w.mul(U.uHell).mul(0.01))));
  // the last mask of a painted body is not its veins but its sculpted beard, which goes down his throat while `uTuck` is 1
  if (paint) p.assign(mix(p, U.uThroat, aux.w.mul(U.uTuck)));
  const near = (side) => {
    const d = rest.sub(U.uPecC.mul(vec3(side, 1, 1))).toConst();
    return d.dot(d).div(-0.018).exp();
  };
  p.addAssign(
    restN
      .mul(0.035)
      .add(vec3(0, 0.03, 0))
      .mul(U.uPecs.x.mul(near(1)).add(U.uPecs.y.mul(near(-1)))),
  );
  if (lift) p.addAssign(lift());
  T.positionLocal.assign(p);
  if (builder.object.isSkinnedMesh) {
    T.normalLocal.assign(restN); // three has bent both already, from where they were without the muscles
    T.skinning(builder.object);
  }
  return T.positionLocal.add(U.uJig.mul(aux.x));
};

/** At full strain the creases glow and the cracks between them run like lava. */
export function embers(U) {
  const crack = smoothstep(0.02, 0.16, tri(rest.mul(1.5).add(0.3), restN).a)
    .oneMinus()
    .mul(shade.mul(-0.6).add(1));
  return vec3(1.5, 0.16, 0.02)
    .mul(shade.oneMinus().pow(2.2).mul(0.8).mul(U.uHell))
    .add(vec3(2.2, 0.3, 0.03).mul(crack.mul(U.uHell.sub(0.55).max(0)).mul(1.6)))
    .mul(skin.mul(U.uHell));
}

export function bodyMaterial(o = {}) {
  const U = o.U ?? {
    uPump: uniform(0),
    uPecs: uniform(new THREE.Vector4()),
    uPecC: uniform(new THREE.Vector3(0.18, 1.35, 0.2)),
    uSweat: uniform(o.sweat ?? 0.35),
    uFuzz: uniform(o.fuzz ?? 0.5),
    uFlush: uniform(0),
    uHell: uniform(0),
    uJig: uniform(new THREE.Vector3()),
    uShine: uniform(o.shine ?? 0),
    uTuck: uniform(0),
    uThroat: uniform(new THREE.Vector3()),
  };
  const cloth = skin.oneMinus(),
    /** Skin under a coat has no shine of its own. */
    grown = smoothstep(0.001, 0.006, comb.w),
    // faces sit deep between shoulders and hair
    softer = (k) => (o.face ? mix(shade, 1, k) : shade);
  const m = new LitMaterial({
    metalness: 0,
    clearcoatRoughness: 0.28,
    move: move(U, o.paint),
    mask: uniform(o.face ? 0.35 : (o.contact ?? 1)),
    paint() {
      const n1 = tri(rest.mul(2.6), restN).toConst(),
        n2 = tri(rest.mul(9), restN).toConst(),
        c = o.paint // a painted skin has its own spots and threads
          ? mix(T.texture(o.paint.color).rgb, vec3(0.2, 0.085, 0.055), veins.mul(U.uTuck)).mul(
              n1.r.mul(0.28).add(0.86),
            )
          : acol.rgb
              .clamp()
              .pow(2.2)
              .mul(mix(n1.r.mul(0.42).add(0.8), n2.r.mul(0.75).add(0.62), cloth)),
        base = c.toVar();
      base.assign(
        mix(base, base.mul(vec3(1.25, 0.72, 0.68)), U.uFlush.mul(skin).mul(n1.r.add(0.5)).mul(0.8)),
      );
      base.mulAssign(mix(vec3(1), vec3(1.05, 0.92, 0.9), skin.mul(shade.oneMinus())));
      base.assign(
        mix(
          base,
          base.mul(vec3(0.8, 0.86, 1.12)),
          skin.mul(smoothstep(0.25, 0.55, n1.r).oneMinus()).mul(0.7),
        ),
      );
      if (o.paint) {
        const n3 = tri(rest.mul(34), restN).toConst();
        pores.assign(n3.b.mul(0.6).add(n3.g.mul(0.5)).add(n3.a.mul(0.35)));
        base.mulAssign(mix(1, pores.mul(0.55).add(0.62), PORES * 0.6));
      }
      T.diffuseColor.rgb.assign(base);
      height.assign(
        mix(
          n2.b.mul(0.5).add(n2.g.mul(0.35).add(n1.g.mul(0.25)).mul(skin)),
          n2.b.mul(0.9).add(n2.g.mul(0.8)).add(n1.r.mul(0.8)),
          cloth,
        ),
      );
      wet.assign(skin.mul(U.uSweat).mul(smoothstep(0.4, 0.62, n1.r.add(n2.b.mul(0.25)))));
      if (o.coat) wet.mulAssign(grown.oneMinus());
      rough.assign(
        aux.y
          .clamp()
          .mul(n2.b.mul(0.35).add(0.86))
          .sub(wet.mul(0.18))
          .sub(o.paint ? pores.sub(0.7).mul(PORES * 0.35) : 0)
          .clamp(0.08, 1),
      );
      if (o.coat) rough.assign(mix(rough, 1, grown));
    },
    lit(sun) {
      const { out, L, S, V, NL, NV, bare } = sun,
        alb = T.diffuseColor.rgb;
      const wrap = smoothstep(-0.55, 0.25, NL).mul(smoothstep(-0.05, 0.55, NL).oneMinus());
      out.directDiffuse.addAssign(
        S.mul(alb)
          .mul(vec3(1, 0.42, 0.26))
          .mul(wrap.mul(0.24).mul(skin)),
      );
      const back = V.negate().dot(L).max(0).toConst(),
        rim = NV.oneMinus().max(0).pow(3.2);
      out.directDiffuse.addAssign(
        S.mul(alb.mul(0.7).add(0.1)).mul(
          rim.mul(back.mul(back).mul(0.95).add(0.12)).mul(U.uFuzz).mul(skin.mul(0.6).add(0.4)),
        ),
      );
      if (o.thin) {
        const veined = alb.g.mul(1.7).add(0.15), // blood lets less of it through
          through = aux.w.mul(smoothstep(0, 0.7, NL.negate()));
        out.directDiffuse.addAssign(bare.mul(vec3(...o.thin)).mul(veined.mul(through)));
      }
      out.directSpecular.mulAssign(mix(0.55, 1, skin));
      if (o.coat) out.directSpecular.mulAssign(grown.mul(-0.85).add(1));
      if (o.shine || o.U) keyOnSkin(sun, { shine: U.uShine, skin, ao: softer(0.6) });
      out.directDiffuse.addAssign(
        alb.mul(vec3(1.6, 0.28, 0.08)).mul(NV.oneMinus().max(0).pow(2.2).mul(U.uHell).mul(1.4)),
      );
      if (o.mild) soothe(out, o.mild);
    },
    // baked occlusion dims the sky fully and the lamps partly
    dim({ out, coat }) {
      const a = softer(0.45).toConst(),
        sky = a.mul(a).toConst();
      out.indirectDiffuse.mulAssign(sky);
      out.indirectSpecular.mulAssign(sky);
      out.directDiffuse.mulAssign(mix(0.45, 1, a));
      out.directSpecular.mulAssign(mix(0.3, 1, a));
      coat.mulAssign(sky);
    },
  });
  m.roughnessNode = rough;
  const film = wet.mul(0.45).add(skin.mul(U.uSweat).mul(0.06)).clamp();
  m.clearcoatNode = o.coat ? film.mul(grown.oneMinus()) : film;
  m.normalNode = bumpN(
    o.paint
      ? bumpN(T.normalMap(T.texture(o.paint.normal)), T.positionView, pores, float(PORES * 0.0032))
      : T.normalView,
    T.positionView,
    height,
    mix(0.0026, 0.005, cloth).mul(uniform(o.bump ?? 1)),
  );
  // on a painted body the last mask is not its veins
  const pulse = G.time.mul(9).sub(rest.y.mul(7)).sin().mul(0.35).add(0.65),
    lava = embers(U);
  m.emissiveNode = o.paint
    ? lava
    : lava.add(
        vec3(2.6, 0.42, 0.05).mul(veins.pow(1.6).mul(pulse).mul(1.3)).mul(skin.mul(U.uHell)),
      );
  m.userData.U = U;
  return m;
}
