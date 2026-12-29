// three's depth of field with one change: a point joins the blur only as far as it is out of focus itself.
// three averages everything around and then spreads the brightest of it, so a sharp face leaked into the soft background and wore a halo, and a whisker became a fan.
import * as T from "three/tsl";
import DepthOfFieldNode from "three/addons/tsl/display/DepthOfFieldNode.js";

const { float, vec3, vec4 } = T;
/** From this share of the widest blur on a point counts in full; a sharp one next to nothing, but not zero. */
const SOFT = 0.25,
  SHARP = 0.001,
  /** How softly the blur of a point ends. */
  EDGE = 0.08;

/** Whether a point with a blur of `own` reaches another one, `far` away. */
const reaches = (own, far) => own.sub(far).div(EDGE).add(1);

class Lens extends DepthOfFieldNode {
  setup(builder) {
    const out = super.setup(builder),
      { points64, points16 } = this._generateKernels(),
      disc = T.uniformArray(points64),
      ring = T.uniformArray(points16);
    this._blur64Material.fragmentNode = T.Fn(() => {
      const uv = T.uv(),
        wide = this._CoCTextureNode.sample(uv).r.toConst(),
        step = this._invSize.mul(this.bokehScaleNode).mul(wide).toConst(),
        sum = vec3(0).toVar(),
        weight = float(0).toVar();
      T.Loop(64, ({ i }) => {
        const way = disc.element(i).toConst(),
          tap = this.textureNode.sample(uv.add(step.mul(way))).toConst(),
          own = tap.a.abs().toConst(),
          w = own
            .div(SOFT)
            .min(reaches(own, way.length().mul(wide)))
            .clamp(SHARP, 1)
            .toConst();
        sum.addAssign(tap.rgb.mul(w));
        weight.addAssign(w);
      });
      return vec4(sum.div(weight), wide);
    })().context(builder.getSharedContext());
    this._blur64Material.needsUpdate = true;
    // fills the gaps between the 64 points with the brightest around
    this._blur16Material.fragmentNode = T.Fn(() => {
      const uv = T.uv(),
        here = this._blur64TextureNode.sample(uv).toConst(),
        step = this._invSize.mul(this.bokehScaleNode).mul(here.a).toConst(),
        most = here.rgb.toVar();
      T.Loop(16, ({ i }) => {
        const way = ring.element(i).toConst(),
          tap = this._blur64TextureNode.sample(uv.add(step.mul(way))).toConst(),
          w = reaches(tap.a, way.length().mul(here.a)).clamp();
        most.assign(T.mix(most, tap.rgb.max(most), w));
      });
      return vec4(most, here.a);
    })().context(builder.getSharedContext());
    this._blur16Material.needsUpdate = true;
    return out;
  }
}

/**
 * `picture` is a texture that carries in its alpha how far out of focus a point is: below zero in front of the focus,
 * above it behind. `radius` of the widest blur is in pixels.
 */
export const lens = (picture, radius) =>
  new Lens(picture, picture.a.negate(), float(0), float(1), radius);
