// The painted backdrop wrapped around the horizon, melting into a procedural sky above it.
import * as THREE from "three/webgpu";
import * as T from "three/tsl";
import { texture } from "../engine/textures.js";
import { G } from "../materials/globals.js";
import { value2 } from "../materials/noise.js";

const { mix, smoothstep, vec2, vec3 } = T;

const R = 190,
  /** How the painting hangs: radians across and up it, and where straight ahead and the horizon are in it. */
  WIDE = 2.5,
  AHEAD = 0.508,
  TALL = 0.84,
  BELOW = 0.13;

/** Where a spot of the painting hangs in the world; `u` and `v` count from its lower left corner. */
function hung(u, v) {
  const a = (u - AHEAD) * WIDE,
    e = v * TALL - BELOW;
  return new THREE.Vector3(
    Math.sin(a) * Math.cos(e),
    Math.sin(e),
    -Math.cos(a) * Math.cos(e),
  ).multiplyScalar(R);
}
/** The painted sun. The sky does not travel with the lens, so this is a place and not a direction. */
export const SUN = hung(0.247, 0.544);

const colour = (...c) => T.uniform(new THREE.Color(...c));
/** What another hour changes (daytime.js). `painted` 1 is the evening as it was painted, and then the rest does not matter. */
export const SKY = {
  painted: T.uniform(1),
  low: colour(1, 1, 1),
  high: colour(1, 1, 1),
  cloud: colour(1, 1, 1),
  shade: colour(1, 1, 1),
  land: colour(1, 1, 1),
  air: colour(1, 1, 1),
  disc: colour(0, 0, 0),
  glow: colour(0, 0, 0),
  cloudy: T.uniform(0.6),
  cool: T.uniform(0),
  stars: T.uniform(0),
};
/** The sun of the day and the moon take the place of the painted sun, so that a click finds them. */
const DISC = SUN.clone().normalize();

/** The painting at another hour: its sky is cut out and drawn anew, its crags keep their shapes and lose their sunset. */
function otherHour({ r, m, uv, pic, clouds, q }) {
  const grey = vec3(0.3, 0.59, 0.11),
    l = pic.dot(grey).toConst(),
    wide = T.texture(texture("backdrop"), vec2(uv.x, uv.y.clamp(0.02, 0.98)))
      .level(6)
      .rgb.dot(grey),
    inside = smoothstep(0.86, 1, uv.y).oneMinus().toConst(),
    cut = T.texture(
      texture("backdrop-sky", { srgb: false }),
      vec2(uv.x, uv.y.clamp(0.004, 0.996)),
    ).r,
    open = mix(1, cut, inside).toConst(),
    // the painted clouds stay where they are, new ones drift over them
    puffs = clouds
      .add(
        l
          .div(wide.add(0.02))
          .sub(1)
          .clamp(-0.6, 0.6)
          .mul(smoothstep(0.93, 0.985, r.dot(T.uniform(DISC))).oneMinus())
          .mul(inside)
          .mul(0.5),
      )
      .add(value2(q.mul(9)).sub(0.5).mul(0.12))
      .toConst(),
    up = r.y.max(0).toConst(),
    moon = r.dot(T.uniform(DISC)).max(0).toConst(),
    blue = mix(SKY.low, SKY.high, smoothstep(0, 0.62, up.pow(0.75))),
    body = smoothstep(0.42, 0.72, puffs.add(SKY.cloudy.sub(0.6))).toConst(),
    lit = mix(SKY.shade, SKY.cloud, smoothstep(0.46, 0.9, puffs)),
    // one star to a cell, somewhere in it, some brighter than others
    cell = vec2(T.atan(r.x, r.z.negate()), r.y.clamp(-1, 1).asin()).mul(46).toConst(),
    id = cell.floor().toConst(),
    luck = (a, b, c) => id.dot(vec2(a, b)).sin().mul(c).fract(),
    away = cell
      .fract()
      .sub(
        vec2(luck(12.98, 78.23, 43758.5), luck(39.34, 11.13, 24634.6))
          .mul(0.7)
          .add(0.15),
      )
      .length(),
    star = smoothstep(0, 0.075, away)
      .oneMinus()
      .mul(luck(63.7, 27.1, 15731.7).pow(7).mul(3).add(0.12))
      .mul(SKY.stars),
    face = smoothstep(0.99925, 0.99935, moon).toConst(),
    seas = mix(1, value2(r.xy.mul(34)).mul(0.6).add(0.55), SKY.stars), // only the moon has any
    sky = mix(blue.add(star.mul(face.oneMinus())), lit, body.mul(0.85))
      .add(SKY.disc.mul(face).mul(seas).mul(body.mul(0.55).oneMinus()))
      .add(SKY.glow.mul(moon.pow(14).mul(0.5).add(moon.pow(220).mul(1.1)))),
    // sunset is bright and red at once; what is dark is moss and rock and keeps its colour
    still = mix(
      pic,
      vec3(l),
      SKY.cool.mul(smoothstep(0.02, 0.22, l).mul(0.75).add(0.25)),
    ).toConst(),
    crag = still
      .mul(SKY.land)
      .mul(1.25)
      .add(SKY.air.mul(smoothstep(0.03, 0.5, wide)).mul(0.55))
      .toConst(),
    foot = smoothstep(0.08, 0.34, uv.y).oneMinus();
  return mix(mix(crag, SKY.air.mul(0.62), foot.mul(0.55)), sky, open).add(m.mul(0));
}

function skyColour(sunDir) {
  const r = T.positionGeometry.normalize().toConst(),
    m = r.dot(T.uniform(sunDir)).max(0).toConst(),
    uv = vec2(
      T.atan(r.x, r.z.negate()).div(WIDE).add(AHEAD),
      r.y.clamp(-1, 1).asin().add(BELOW).div(TALL),
    ).toConst(),
    // the painting is warm all over; away from the sun its air is cooled
    air = mix(vec3(0.7, 0.96, 1.4), vec3(1.12, 1, 0.88), smoothstep(0.55, 0.97, m)),
    bare = T.texture(texture("backdrop"), vec2(uv.x, uv.y.clamp(0.004, 0.996))).rgb.toConst(),
    pic = bare.mul(air).toConst(),
    q = r.xz.div(r.y.abs().add(0.22)).mul(1.5).add(G.time.mul(0.012)).toConst(),
    clouds = value2(q)
      .mul(0.5)
      .add(value2(q.mul(2.3)).mul(0.28))
      .add(value2(q.mul(5.1)).mul(0.15))
      .toConst(),
    high = mix(
      mix(vec3(0.17, 0.17, 0.175), vec3(0.08, 0.11, 0.17), smoothstep(0.2, 1, r.y)),
      vec3(0.25, 0.22, 0.2),
      smoothstep(0.45, 0.8, clouds).mul(0.6),
    );
  const evening = mix(
    pic.mul(pic).mul(0.85).add(pic.mul(0.26)),
    high,
    smoothstep(0.72, 1.02, uv.y.add(clouds.sub(0.5).mul(0.12))),
  ).add(vec3(1, 0.66, 0.34).mul(m.pow(6).mul(0.07).add(m.pow(90).mul(0.35))));
  return mix(otherHour({ r, m, uv, pic: bare, clouds, q }), evening, SKY.painted);
}

export function buildSky(scene, sunDir) {
  const m = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false });
  m.colorNode = T.Fn(() => skyColour(sunDir))();
  const sky = new THREE.Mesh(new THREE.SphereGeometry(R, 48, 24), m);
  sky.frustumCulled = false;
  scene.add(sky);
  return sky;
}
