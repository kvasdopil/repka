// Short thick fur: the skin drawn again and again, each time a little further out and with fewer hairs left on it.
import * as THREE from "three";
import * as T from "three/tsl";
import { comb, embers, move } from "./body.js";
import { G } from "./globals.js";
import { keyOnSkin } from "./keylight.js";
import { LitMaterial } from "./lit.js";
import { hash2, noise } from "./noise.js";

const { mix, smoothstep, uniform, vec2, vec3 } = T;
/** Hairs across the picture of a body. */
const HAIRS = 620;
/** The pile is the undercoat, this much of the length of the hair; the locks over it (tuft.js) are the coat one sees. */
const UNDER = 0.4;

/** Where the painted skin is black: claws, teeth, cloth and iron are lighter and grow nothing. */
const hairy = (rgb) => smoothstep(0.03, 0.05, rgb.r.max(rgb.g).max(rgb.b)).oneMinus();

/** `U` are the uniforms of the body underneath, `layers` how many times it is drawn. */
export function furMaterial({ U, paint, layers, root, tip }) {
  const uLayers = uniform(layers),
    uRoot = uniform(new THREE.Color(...root)),
    uTip = uniform(new THREE.Color(...tip)),
    // the outermost layer comes first, and the card skips what lies behind it
    h = T.float(T.instanceIndex).div(uLayers).oneMinus().toVarying("furHeight"),
    strand = T.property("float", "furStrand"),
    lean = T.property("vec2", "furLean"),
    shade = T.attribute("acol", "vec4").a.clamp();
  const m = new LitMaterial({
    metalness: 0,
    roughness: 0.55,
    mask: 0.3, // contact occlusion takes the steps between the layers for creases
    move: move(U, paint, () => {
      const up = T.float(T.instanceIndex).div(uLayers).oneMinus().toConst(),
        sway = T.positionGeometry.y.mul(6).add(G.time.mul(1.9)).sin().mul(G.wind).mul(0.06);
      // it stands up at the root and lies down towards the tip
      return T.normalGeometry
        .mul(up.sub(up.mul(up).mul(0.35)))
        .add(comb.xyz.mul(up.mul(up).mul(sway.add(0.85))))
        .mul(comb.w.mul(UNDER));
    }),
    paint() {
      const uv = T.uv(),
        skin = T.texture(paint.color).rgb.toConst(),
        size = vec2(T.textureSize(T.texture(paint.color), 0)).toConst(),
        flat = uv.mul(vec2(1, size.y.div(size.x))).toConst(),
        tuft = noise(flat.mul(5.5)).toConst(),
        bend = noise(flat.mul(11).add(0.37)).rg.sub(0.5).mul(h.mul(h).mul(3.2)),
        at = flat.mul(HAIRS).add(bend).toConst(),
        cell = at.floor().toConst(),
        r = hash2(cell).toConst(),
        aside = vec2(r, hash2(cell.add(7.7)))
          .sub(0.5)
          .toConst(),
        off = at.fract().sub(0.5).add(aside.mul(0.4)),
        px = T.fwidth(flat.x).max(T.fwidth(flat.y)).mul(HAIRS),
        far = smoothstep(0.6, 1.6, px).toConst(), // hairs thinner than a pixel would only glitter
        long = mix(0.35, 1, r)
          .mul(tuft.r.mul(0.9).add(tuft.g.mul(0.25)).add(0.42))
          .min(1),
        reach = mix(long, long.mul(0.4).add(0.42), far).toConst(),
        thick = mix(off.length().mul(2), 0.55, far);
      T.Discard(
        thick
          .greaterThan(h.div(reach).oneMinus().mul(1.35))
          .or(comb.w.lessThan(0.0012))
          .or(hairy(skin).lessThan(0.5)),
      );
      strand.assign(mix(r, 0.5, far.mul(0.75)));
      lean.assign(aside.add(tuft.rg.sub(0.5)).mul(far.mul(-0.75).add(1)));
      T.diffuseColor.rgb.assign(
        mix(uRoot, uTip, h.mul(h)).mul(strand.mul(0.8).add(0.6)).mul(tuft.r.mul(0.7).add(0.65)),
      );
    },
    lit(sun) {
      const { out, L, S, V, N, NL, NV } = sun;
      keyOnSkin(sun, { shine: U.uShine, skin: T.float(0), ao: shade });
      const back = V.negate().dot(L).max(0).toConst(),
        edge = NV.oneMinus().max(0).mul(shade.mul(shade)).toConst(), // not in the creases
        tips = h.mul(strand.mul(0.8).add(0.4)).toConst(),
        sky = N.dot(T.cameraViewMatrix.mul(T.vec4(0, 1, 0, 0)).xyz).toConst();
      // black hair in a low sun turns brown, soot does not
      out.directSpecular.assign(
        mix(vec3(out.directSpecular.dot(vec3(0.3, 0.5, 0.2))), out.directSpecular, 0.45)
          .mul(vec3(0.96, 0.98, 1.1))
          .mul(tips),
      );
      // a pile is brightest where it is seen from the side: that keeps the muscles readable without a wet shine
      out.directDiffuse.addAssign(
        mix(vec3(0.5, 0.34, 0.22), vec3(0.5, 0.56, 0.74), smoothstep(-0.5, 0.8, sky))
          .mul(T.diffuseColor.rgb)
          .mul(
            edge
              .pow(1.5)
              .mul(smoothstep(-0.7, 0.9, sky))
              .mul(tips)
              .mul(2.2),
          ),
      );
      // the low sun gets caught between the tips
      out.directDiffuse.addAssign(
        S.mul(T.diffuseColor.rgb.add(0.02))
          .mul(tips)
          .mul(
            edge
              .pow(2)
              .mul(back.mul(back).mul(1.6).add(0.3))
              .add(smoothstep(-0.4, 0.8, NL).mul(0.15)),
          ),
      );
      out.directDiffuse.addAssign(
        vec3(1.6, 0.28, 0.08).mul(edge.pow(2.2).mul(U.uHell).mul(tips).mul(0.09)),
      );
    },
    dim({ out }) {
      const a = shade.mul(h.mul(0.75).add(0.25)).toConst(); // dark between the roots
      out.indirectDiffuse.mulAssign(a);
      out.indirectSpecular.mulAssign(a.mul(0.7));
      out.directDiffuse.mulAssign(mix(0.35, 1, a));
      out.directSpecular.mulAssign(a);
    },
  });
  // the relief of the skin shows through, and every hair leans its own way, so that no highlight stays in one piece
  m.normalNode = T.normalMap(T.texture(paint.normal)).add(vec3(lean, 0).mul(0.4)).normalize();
  m.emissiveNode = embers(U).mul(h.oneMinus().mul(0.8).add(0.2)); // the glow comes from the skin
  m.userData.uLayers = uLayers;
  return m;
}
