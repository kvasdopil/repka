import { G } from "./globals.js";
import { GLSL_NOISE, noiseTexture } from "./noise.js";

/** Patch a standard material: `vert` runs after begin_vertex, `surf` sets albedo/rough/normal, `lit` adds sun terms. */
export function patch(
  m,
  {
    uniforms = {},
    vhead = "",
    vnorm = "",
    vert = "",
    vproj = "",
    fhead = "",
    surf = "",
    norm = "",
    lit = "",
    end = "",
    key = "",
  },
) {
  m.onBeforeCompile = (s) => {
    Object.assign(
      s.uniforms,
      { tNoise: { value: noiseTexture() }, uTime: G.time, uWind: G.wind },
      uniforms,
    );
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>\nuniform float uTime,uWind; ${vhead}`)
      .replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>\n${vnorm}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>\n${vert}`)
      .replace("#include <project_vertex>", `#include <project_vertex>\n${vproj}`);
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>\nuniform float uTime; ${GLSL_NOISE} ${fhead}`,
      )
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>\n${surf}`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n${norm}`)
      .replace(
        "#include <lights_fragment_begin>",
        `#include <lights_fragment_begin>\n#if NUM_DIR_LIGHTS > 0\n{ vec3 L=directLight.direction, S=directLight.color, V=geometryViewDir; float NL=dot(normal,L), NV=saturate(dot(normal,V)); ${lit} }\n#endif`,
      )
      .replace("#include <dithering_fragment>", `#include <dithering_fragment>\n${end}`);
  };
  m.customProgramCacheKey = () => key;
  return m;
}
