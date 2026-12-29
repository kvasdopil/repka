// Locks of fur: a handful of flat hairs that stand apart at the root and meet at the tip, lie the way they are combed and shine across, as hair does, not in spots, as wet skin.
import * as THREE from "three";
import * as T from "three/tsl";
import { embers, move } from "./body.js";
import { G } from "./globals.js";
import { KEY, keyOnSkin, soothe } from "./keylight.js";
import { LitMaterial } from "./lit.js";
import { hash2 } from "./noise.js";

const { float, mix, smoothstep, uniform, vec2, vec3 } = T;
/** Of one hair in a lock: where it stands in it, how far along it this corner is, and on which edge. */
const blade = T.attribute("blade", "vec4"),
  t = blade.z,
  /** Which way the lock is combed and, in `w`, how long it is. */
  way = T.attribute("tangent", "vec4"),
  acol = T.attribute("acol", "vec4"),
  shade = acol.a.clamp().mul(0.75).add(0.25); // hairs reach out of the crease they grow in

/** How bright a hair along `T` gets under a lamp from `L`: a band across the hairs, never a spot. */
const across = (along, L, V, sharp) => {
  const c = along.dot(L.add(V).add(1e-3).normalize()).toConst(); // a sun right behind has no half way to the lens
  return c.mul(c).oneMinus().max(0).pow(sharp);
};

/**
 * `U` are the uniforms of the body underneath. Without `root` and `tip` the hair takes the colour of the skin it grows on.
 * `deep` is how much light is left at the roots, `mild` keeps white hair from burning out in the sun.
 * `wide` is the radius of a lock, `thick` the width of a hair, `lift` how far it stands up, `gloss` how much it shines.
 */
export function tuftMaterial({
  U,
  root,
  tip,
  wide,
  thick,
  lift,
  gloss,
  count,
  deep = 0.3,
  mild = 0,
}) {
  const own = uniform(new THREE.Vector4(wide, thick, lift, gloss)),
    /** How many locks are drawn, and how much wider the hairs are for those that are not. */
    uShown = uniform(new THREE.Vector2(count, 1)),
    uRoot = uniform(new THREE.Color(...(root ?? [0, 0, 0]))),
    uTip = uniform(new THREE.Color(...(tip ?? [0, 0, 0]))),
    lock = hash2(T.positionGeometry.xy.add(T.positionGeometry.z).mul(91)).toConst(),
    hair = hash2(blade.xy.mul(7).add(lock)).toConst(),
    toned = T.varyingProperty("vec3", "vTuftTone"),
    tone = toned.clamp(), // of the lock, of the hair, and the way along it; past the edge of a thin hair it runs out of its bounds
    along = T.varyingProperty("vec3", "vTuftAlong"),
    facing = T.varyingProperty("vec3", "vTuftNormal"),
    flesh = move(U, true, () => {
      const n = T.normalGeometry,
        a = lock.mul(6.28).toConst(),
        c = a.cos(),
        s = a.sin(),
        at = vec2(blade.x.mul(c).sub(blade.y.mul(s)), blade.x.mul(s).add(blade.y.mul(c))).toConst(),
        side = n.cross(way.xyz).toConst(),
        // the last ones shown grow out of the skin, so that none pops up when the camera comes near
        grown = uShown.x.sub(float(T.instanceIndex)).div(uShown.x.mul(0.15).add(1)).clamp(),
        long = way.w
          .mul(mix(0.62, 1.12, hair))
          .mul(mix(0.75, 1.2, lock))
          .mul(grown)
          .toConst(),
        spread = way.xyz
          .mul(at.x)
          .add(side.mul(at.y))
          .mul(own.x.min(way.w.mul(0.75)))
          .toConst(),
        sway = T.positionGeometry.y
          .mul(6)
          .add(G.time.mul(1.9))
          .add(lock.mul(2))
          .sin()
          .mul(G.wind)
          .mul(0.07),
        turn = side.mul(lock.sub(0.5).mul(0.7).add(hair.sub(0.5).mul(0.35)).add(sway)).toConst(),
        t2 = t.mul(t).toConst();
      T.tangentLocal.assign(
        way.xyz
          .mul(t.mul(0.8).add(0.6))
          .add(n.mul(own.z.mul(t.mul(-1.3).add(1))))
          .add(turn.mul(t.mul(2)))
          .normalize(),
      );
      return spread
        .mul(t.mul(t.sqrt()).mul(-0.82).add(1))
        .add(way.xyz.mul(t.mul(0.6).add(t2.mul(0.4)).mul(long)))
        .add(turn.mul(t2.mul(long)))
        .add(n.mul(t.sub(t2.mul(0.65)).mul(own.z).sub(0.02).mul(long)));
    });
  const m = new LitMaterial({
    metalness: 0,
    roughness: 1,
    side: THREE.DoubleSide,
    mask: 0.3, // contact occlusion takes single hairs for creases
    move(builder) {
      const p = flesh(builder).toConst(),
        dir = T.tangentLocal.normalize().toConst(),
        n = T.normalLocal.normalize().toConst(),
        eye = T.modelWorldMatrixInverse.mul(T.vec4(T.cameraPosition, 1)).xyz,
        look = p.sub(eye).toConst(),
        edge = dir.cross(look).add(1e-6).normalize(),
        // a hair thinner than a pixel would only glitter
        pixel = look.length().mul(2).div(T.cameraProjectionMatrix.element(1).y.mul(T.screenSize.y)),
        w = own.y
          .mul(hair.mul(0.8).add(0.6))
          .mul(uShown.y)
          .max(pixel.mul(0.8))
          .mul(t.mul(t).mul(-0.85).add(1));
      toned.assign(vec3(lock, hair, t));
      along.assign(T.modelViewMatrix.mul(T.vec4(dir, 0)).xyz);
      // a lock is round: its sides look aside
      const round = n
        .cross(dir)
        .mul(blade.y.mul(lock.mul(6.28).cos()).mul(0.55))
        .add(n);
      facing.assign(T.modelViewMatrix.mul(T.vec4(round, 0)).xyz);
      return p.add(edge.mul(blade.w).mul(w).mul(0.5));
    },
    paint() {
      const up = tone.z,
        own = root
          ? mix(uRoot, uTip, up.mul(up))
          : acol.rgb
              .max(0.2)
              .pow(2.2)
              .mul(mix(deep, 1.25, up))
              .add(vec3(0.012, 0.01, 0.008).mul(up));
      T.diffuseColor.rgb.assign(own.mul(tone.x.mul(0.7).add(0.65)).mul(tone.y.mul(0.8).add(0.6)));
    },
    lit(sun) {
      const { out, L, S, V, N, NL, NV } = sun,
        { uKeyD, uKeyC, uRimC, uRimD } = KEY,
        T1 = along
          .normalize()
          .add(N.mul(tone.y.mul(0.35).sub(0.05)))
          .normalize()
          .toConst(),
        tips = tone.z.mul(tone.y.mul(0.7).add(0.5)).toConst(),
        alb = T.diffuseColor.rgb,
        ao = shade.mul(shade).toConst(),
        back = V.negate().dot(L).max(0).toConst(),
        edge = NV.oneMinus().max(0).toConst();
      keyOnSkin(sun, { shine: U.uShine, skin: float(0), ao: shade });
      out.directSpecular.mulAssign(tips.mul(0.6));
      const band = (dir, colour, lit) =>
        colour
          .mul(
            across(T1, dir, V, 22)
              .mul(0.05)
              .add(across(T1, dir, V, 5).mul(alb).mul(0.5)),
          )
          .mul(lit);
      out.directSpecular.addAssign(
        band(uKeyD, uKeyC, smoothstep(-0.2, 0.7, N.dot(uKeyD)).mul(U.uShine))
          .add(band(uRimD, uRimC, smoothstep(-0.1, 0.8, N.dot(uRimD)).mul(U.uShine)))
          .add(band(L, S, smoothstep(-0.3, 0.6, NL).mul(0.5)))
          .mul(tips.mul(0.85).add(0.15))
          .mul(ao)
          .mul(own.w),
      );
      // the low sun gets caught between the tips
      out.directDiffuse.addAssign(
        S.mul(alb.add(0.02))
          .mul(tips)
          .mul(
            edge.pow(2).mul(
              back
                .mul(back)
                .mul(root ? 1.6 : 0.5)
                .add(0.2),
            ),
          )
          .mul(ao),
      );
      out.directDiffuse.addAssign(
        vec3(1.6, 0.28, 0.08).mul(edge.pow(2.2).mul(U.uHell).mul(tips).mul(0.12)),
      );
      if (mild) soothe(out, mild);
    },
    dim({ out }) {
      const a = shade.mul(mix(deep, 1, tone.z)).toConst(); // dark between the roots
      out.indirectDiffuse.mulAssign(a);
      out.indirectSpecular.mulAssign(a.mul(0.5));
      out.directDiffuse.mulAssign(mix(0.3, 1, a));
      out.directSpecular.mulAssign(a);
    },
  });
  m.normalNode = facing.normalize(); // both sides of a hair are the same hair
  m.emissiveNode = embers(U).mul(tone.z.oneMinus().mul(0.8).add(0.1));
  m.userData.uShown = uShown;
  return m;
}
