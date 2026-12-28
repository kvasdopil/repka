// Uniforms every material shares.
import { Vector4 } from "three";
import { uniform } from "three/tsl";

export const G = {
  time: uniform(0),
  wind: uniform(1),
  /** What tramples the grass: a place and, in `w`, a radius. */
  push: Array.from({ length: 6 }, () => new Vector4(0, -99, 0, 1)),
};
