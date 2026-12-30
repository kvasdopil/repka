import * as THREE from "three";
import * as T from "three/tsl";
import { texture } from "../engine/textures.js";
import { LitMaterial } from "./lit.js";
import { bumpN, planes, tri } from "./noise.js";

const { mix, smoothstep, uniform, vec3 } = T;
const height = T.property("float", "surfaceHeight"),
  rough = T.property("float", "surfaceRough");

/** A painted texture laid from three sides, `soft` levels coarser than the eye could see. */
const wrap = (tex, p, n, soft = 0) => {
  const w = planes(n, 5).toConst(),
    at = (q) => (soft ? T.texture(tex, q).bias(soft) : T.texture(tex, q)).rgb;
  return at(p.zy).mul(w.x).add(at(p.xz).mul(w.y)).add(at(p.xy).mul(w.z));
};

/**
 * Stone, bark, wood, thatch and soil for the yard: procedural noise, optionally over a painted texture.
 * `tex` is a name in art/src, `tiles` how many of them fit in a metre, `gain` its brightness.
 * A mesh with `limb` and `limbNormal` is crooked wood: they say where a point would be on a straight upright post.
 */
export function surfaceMaterial({
  a,
  b,
  scale = 1,
  stretch = [1, 1, 1],
  bump = 0.02,
  rough: dull = 0.85,
  metal = 0,
  moss = 0,
  tex,
  tiles = [1, 1, 1],
  gain = 1,
}) {
  // numbers go in as uniforms: written into the shader, they would make a program of their own for every material
  const cA = uniform(new THREE.Color(...a)),
    cB = uniform(new THREE.Color(...b)),
    grain = uniform(new THREE.Vector3(...stretch).multiplyScalar(scale)),
    tile = uniform(new THREE.Vector3(...tiles)),
    more = uniform(new THREE.Vector4(bump, dull, moss, gain));
  const m = new LitMaterial({
    metalness: metal,
    paint({ geometry }) {
      // one log of a batch has its own size and its own place in the noise
      const own = geometry.hasAttribute("own") ? T.attribute("own", "vec4") : T.vec4(1, 1, 1, 0),
        bent = geometry.hasAttribute("limb"),
        n = (bent ? T.attribute("limbNormal", "vec3") : T.normalGeometry).normalize().toConst(),
        q = (bent ? T.attribute("limb", "vec3") : T.positionGeometry).mul(own.xyz),
        p = q.mul(grain).add(own.w);
      const n1 = tri(p.mul(0.22), n).toConst(),
        n2 = tri(p.mul(0.9).add(0.37), n).toConst(),
        v = n1.r.mul(0.62).add(n2.r.mul(0.38)).toConst(),
        c = vec3(0).toVar();
      if (tex) {
        const at = q.mul(tile).add(own.w).toConst(),
          tx = wrap(texture(tex), at, n).mul(more.w).toConst(),
          // the relief is measured from pixel to pixel: the finest specks would break it into squares
          low = wrap(texture(tex), at, n, 1.6).mul(more.w);
        c.assign(
          tx.mul(v.mul(0.75).add(0.62)).mul(mix(vec3(1), cB.div(cB.r.max(cB.g).max(cB.b)), 0.35)),
        );
        height.assign(
          low
            .dot(vec3(0.3, 0.5, 0.2))
            .max(0)
            .sqrt()
            .mul(2.2)
            .add(n1.a.mul(0.12)),
        );
      } else {
        c.assign(
          mix(cA, cB, smoothstep(0.3, 0.7, v))
            .mul(n2.g.mul(0.55).add(n2.b.mul(0.35)).add(0.55))
            .mul(smoothstep(0, 0.5, n1.a).mul(0.55).add(0.6)),
        );
        height.assign(v.mul(0.7).add(n2.g.mul(0.3)).add(n2.b.mul(0.16)).add(n1.a.mul(0.25)));
      }
      if (moss)
        c.assign(
          mix(
            c,
            vec3(0.055, 0.085, 0.018).mul(n2.b.mul(1.1).add(0.5)),
            smoothstep(0.25, 0.85, T.normalWorldGeometry.y.add(n1.r.mul(0.6)).sub(0.35)).mul(
              more.z,
            ),
          ),
        );
      T.diffuseColor.rgb.assign(c);
      rough.assign(n2.b.mul(0.4).add(0.75).mul(more.y).clamp(0.05, 1));
    },
    lit({ out, L, S, V, NV }) {
      out.directDiffuse.addAssign(
        S.mul(T.diffuseColor.rgb).mul(
          NV.oneMinus().max(0).pow(3).mul(V.negate().dot(L).max(0)).mul(0.5),
        ),
      );
    },
  });
  m.roughnessNode = rough;
  m.normalNode = bumpN(T.normalView, T.positionView, height, more.x);
  return m;
}
