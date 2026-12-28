// A physically lit surface with places for our own shader code, which runs on WebGPU and on WebGL 2 alike.
import { MeshPhysicalNodeMaterial, PhysicalLightingModel } from "three/webgpu";
import * as T from "three/tsl";

class Light extends PhysicalLightingModel {
  constructor(material) {
    super(material.useClearcoat);
    this.material = material;
  }

  direct(ray, builder) {
    super.direct(ray, builder);
    if (ray.lightNode.light?.isDirectionalLight) this.sun = ray;
  }

  /** Runs once every lamp has been added up, so what the sun does beyond the book goes in front of it. */
  indirect(builder) {
    const { lit, dim } = this.material.hooks,
      out = builder.context.reflectedLight,
      V = T.positionViewDirection,
      N = T.normalView,
      NV = N.dot(V).clamp().toConst();
    if (this.sun && lit) {
      const L = T.vec3(this.sun.lightDirection).toConst();
      lit({
        out,
        L,
        V,
        N,
        NV,
        S: T.vec3(this.sun.lightColor).toConst(),
        NL: N.dot(L).toConst(),
        /** The sun with nothing in its way, for what it shines through. */
        bare: T.vec3(this.sun.lightNode.baseColorNode ?? this.sun.lightNode.colorNode),
        /** One more lamp that nothing shades. */
        lamp: (lightDirection, lightColor) =>
          super.direct({ lightDirection, lightColor, reflectedLight: out }, builder),
      });
    }
    super.indirect(builder);
    dim?.({ out, coat: this.clearcoatSpecularIndirect });
  }
}

/**
 * `move` returns the vertex in its own space, bones included.
 * `paint` sets `diffuseColor` and whatever the other hooks read; it runs first.
 * `lit` adds light of its own under the sun, `dim` takes some away at the very end.
 * `mask` is how much contact occlusion the surface takes, and travels in the alpha of the picture.
 */
export class LitMaterial extends MeshPhysicalNodeMaterial {
  constructor({ move, paint, lit, dim, mask, ...parameters }) {
    super(parameters);
    this.hooks = { paint, lit, dim };
    if (move) this.positionNode = T.Fn(move)();
    if (mask !== undefined) this.outputNode = T.vec4(T.output.rgb, mask);
  }

  setupDiffuseColor(builder) {
    super.setupDiffuseColor(builder);
    this.hooks.paint?.(builder);
  }

  setupLightingModel() {
    return new Light(this);
  }

  /** three tells programs apart by their nodes and cannot see into the hooks. */
  customProgramCacheKey() {
    return super.customProgramCacheKey() + this.id;
  }
}
