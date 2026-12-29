// Mist that lies on the meadow behind the fence and drifts. None of it comes into the yard, so faces and the finale stay clear.
import * as T from "three/tsl";
import { G } from "../materials/globals.js";
import { noiseTexture } from "../materials/noise.js";

const { float, smoothstep, vec2 } = T;
/** Samples along a ray, how far away it still counts and how high it can reach, in metres. */
const STEPS = 12,
  FAR = 52,
  TOP = 8,
  /** The fence, near enough: a box this far to either side and this far back (world/index.js). */
  SIDE = 20.5,
  BACK = 10;

const spots = (at) => T.texture(noiseTexture(), at).level(1).r;

/** Metres beyond the fence, less than nothing in the yard. */
const beyond = (p) => p.x.abs().sub(SIDE).max(p.z.add(BACK).negate());
/** The hills behind it, as in `groundH` (world/terrain.js) but without the bumps. */
const hill = (p) =>
  smoothstep(12, 26, p.z.negate())
    .mul(3.2)
    .add(smoothstep(20, 34, p.x.abs()).mul(3));

/** x: how much of it lies between the lens and a surface, 0 to 1. y: how much of that is near the torches. `high` is where it has thinned out e times. */
export const mist = T.Fn(([eye, dir, dist, density, high]) => {
  const veil = vec2(0).toVar();
  T.If(density.greaterThan(0.001), () => {
    const slope = dir.y.abs().max(1e-4).mul(dir.y.lessThan(0).select(-1, 1)).toConst(),
      edge = float(TOP).sub(eye.y).div(slope).toConst(), // where the ray meets the upper side
      under = eye.y.lessThan(TOP).toConst(),
      // out of the yard there is nothing before the fence, and the samples are worth more behind it
      side = float(SIDE).sub(eye.x.mul(dir.x.sign())).div(dir.x.abs().max(1e-4)),
      back = dir.z.lessThan(0).select(eye.z.add(BACK).div(dir.z.negate().max(1e-4)), FAR),
      fence = beyond(eye).lessThan(0).select(side.min(back).sub(1).max(0), 0),
      from = under.select(0, edge.lessThan(0).select(FAR, edge)).max(fence).toConst(),
      to = dist
        .min(FAR)
        .min(under.and(dir.y.greaterThan(0)).select(edge, FAR))
        .toConst(),
      step = to.sub(from).max(0).div(STEPS).toConst(),
      // every pixel starts somewhere else, or the steps would show as sheets of glass
      start = T.interleavedGradientNoise(T.screenCoordinate.xy).toConst(),
      sum = float(0).toVar(),
      near = float(0).toVar();
    T.Loop(STEPS, ({ i }) => {
      const p = eye.add(dir.mul(from.add(step.mul(float(i).add(start))))).toConst(),
        wind = G.time.toConst(),
        torn = spots(p.xz.mul(0.021).add(vec2(wind.mul(0.0032), wind.mul(0.0011))))
          .mul(0.68)
          .add(
            spots(
              p.xz.mul(0.083).add(vec2(p.y.mul(0.05).sub(wind.mul(0.005)), wind.mul(0.004))),
            ).mul(0.32),
          )
          .toConst(),
        out = beyond(p).toConst(),
        // a layer with a torn upper side: it fills the hollow and the tops of the hills look out of it
        up = p.y
          .sub(hill(p).mul(0.6))
          .max(0)
          .div(high.mul(torn.sub(0.3).mul(3).clamp(0.12, 1.5)))
          .toConst(),
        thick = up
          .mul(up)
          .negate()
          .exp()
          .mul(smoothstep(0.3, 0.55, torn).mul(0.9).add(0.1))
          .mul(smoothstep(-1, 3, out))
          .mul(smoothstep(9, 24, out).mul(-0.85).add(1))
          .toConst();
      sum.addAssign(thick);
      near.addAssign(thick.mul(out.mul(out).mul(-0.05).exp()));
    });
    veil.assign(
      vec2(sum.mul(step).mul(density).negate().exp().oneMinus(), near.div(sum.max(1e-4))),
    );
  });
  return veil;
});
