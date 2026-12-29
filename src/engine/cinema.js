// The film look: HDR scene, contact occlusion, sun shafts through the shadow map, bokeh, bloom, grade.
// Occlusion, shafts, bokeh (but for two passes, lens.js) and bloom are three's own; the air between them and the grade at the end are ours.
import * as THREE from "three/webgpu";
import * as T from "three/tsl";
import { ao } from "three/addons/tsl/display/GTAONode.js";
import { bloom } from "three/addons/tsl/display/BloomNode.js";
import { godrays } from "three/addons/tsl/display/GodraysNode.js";
import { lens } from "./lens.js";
import { mist } from "./mist.js";

const { float, vec2, vec3, vec4, mix, smoothstep } = T;
/** For how long shaders are written before the page may draw itself, in ms. */
const SLICE = 100;
/** Lets the page draw itself. A hidden one draws nothing and is not waited for. */
const breath = () =>
  new Promise((done) => {
    requestAnimationFrame(() => setTimeout(done));
    setTimeout(done, 50);
  });
/** Radius of the widest blur, in heights of the picture. */
const BOKEH = 1 / 62;
/** How far away dust in the sun still counts, and how much light a metre of it gives. */
const DUSTY = 60,
  GLOW = 0.8;

/** Occlusion and shafts are drawn at half size and dithered: average them over the dither, but not across an edge. */
const soften = T.Fn(([ao, rays, z, near, far]) => {
  const px = float(1)
    .div(vec2(T.textureSize(rays, 0)))
    .toConst();
  const sum = vec2(0).toVar(),
    weight = float(0).toVar();
  T.Loop({ start: -2, end: 2, type: "int", condition: "<=", name: "y" }, ({ y }) => {
    T.Loop({ start: -2, end: 2, type: "int", condition: "<=", name: "x" }, ({ x }) => {
      const at = T.uv()
          .add(vec2(float(x), float(y)).mul(px))
          .toConst(),
        ray = rays.sample(at).level(0).toConst(),
        gap = T.perspectiveDepthToViewZ(ray.a, near, far).add(z).abs().div(z),
        w = float(1).div(gap.mul(8).add(0.02)).toConst();
      sum.addAssign(vec2(ao.sample(at).level(0).r, ray.r).mul(w));
      weight.addAssign(w);
    });
  });
  return sum.div(weight);
});

/** Which way a surface looks, by the depth around: of two neighbours, the one that lies on it. */
const facing = (depth, inverse) =>
  T.sample((uv) => {
    const px = float(1).div(vec2(T.textureSize(depth, 0))),
      at = (x, y) => {
        const q = uv.add(px.mul(vec2(x, y)));
        return T.getViewPosition(q, depth.sample(q).r, inverse).toConst();
      },
      here = at(0, 0),
      along = (from, to) => {
        const a = here.sub(from).toConst(),
          b = to.sub(here).toConst();
        return a.z.abs().lessThan(b.z.abs()).select(a, b);
      };
    return along(at(-1, 0), at(1, 0))
      .cross(along(at(0, 1), at(0, -1)))
      .normalize();
  });

/** The mean of a haze that thins out e times over `q` of the way. */
const thinning = T.Fn(([q]) =>
  q.abs().lessThan(1e-3).select(1, q.negate().exp().oneMinus().div(q)),
);

const grain = T.Fn(([p]) => {
  const q = vec3(p.x, p.y, p.x).mul(0.1031).fract().toVar();
  q.addAssign(q.dot(q.yzx.add(33.33)));
  return q.x.add(q.y).mul(q.z).fract();
});

export class Cinema {
  constructor(renderer, scene, camera, sun) {
    this.r = renderer;
    renderer.toneMapping = THREE.NoToneMapping; // the grade maps the tones itself
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.look = {
      sunDir: new THREE.Vector3(0, 1, 0),
      sunCol: new THREE.Color(1, 0.8, 0.55),
      fogCol: new THREE.Color(0.1, 0.12, 0.12),
      fogDen: 0.02,
      dust: 0.0032, // twice as much of it lies on the yard as a brown veil
      mist: 0, // on the meadow at night, `mistTop` metres deep, with the light of the moon and of the torches (mist.js)
      mistTop: 1.5,
      mistCol: new THREE.Color(0.13, 0.2, 0.36),
      mistFire: new THREE.Color(0.4, 0.16, 0.03),
      ao: 1,
      aoRadius: 0.55,
      focus: 8,
      aperture: 0,
      exposure: 1.08,
      bloom: 0.5,
      vig: 0.45,
      grain: 0.018,
      sat: 1.12,
      lift: new THREE.Color(0, 0.006, 0.014),
      tint: new THREE.Color(1.01, 1.0, 0.99),
    };
    this.fade = 1;
    this.rage = 0;
    this.flash = 0;
    this.bars = 0;
    this.time = 0;
    this.scene = T.pass(scene, camera, { samples: 4 });
    // drawn before either film: three keeps shaders apart by how deep a pass is nested, and both have to find the same ones
    this.air = new THREE.QuadMesh(new THREE.NodeMaterial());
    this.air.material.fragmentNode = this.haze(camera, sun);
    this.aired = new THREE.RenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
    const air = T.texture(this.aired.texture);
    this.maxR = T.uniform(1);
    /** One film for a shot with depth, another for a camera with a pinhole, which does not pay for the blur. */
    this.films = {
      lens: this.film(lens(air, this.maxR)),
      pinhole: this.film(air),
    };
  }

  /** A field of the look, followed by the shader. */
  knob(name, type = "float") {
    return T.reference(name, type, this.look);
  }

  /**
   * How far out of focus something `z` metres away is, from 0 to the aperture, below zero in front of the focus.
   * A thin lens: the circle grows with the distance from the focus and stops growing far behind it.
   */
  circle(z) {
    return this.knob("aperture").mul(float(1).sub(this.knob("focus").div(z)));
  }

  /** The scene seen through dusty air; the alpha says how far out of focus it is. */
  haze(camera, sun) {
    const colour = this.scene.getTextureNode(),
      depth = this.scene.getTextureNode("depth"),
      near = T.reference("near", "float", camera),
      far = T.reference("far", "float", camera),
      inverse = T.uniform(camera.projectionMatrixInverse),
      world = T.uniform(camera.matrixWorld);
    // occlusion and shafts cannot read the depth of an antialiased picture, and half of it is enough for them
    const half = T.rtt(depth.sample(T.uv()), null, null, {
      depthBuffer: false,
      type: THREE.FloatType,
      format: THREE.RedFormat,
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
    }).setResolutionScale(0.5);
    half.updateBeforeType = THREE.NodeUpdateType.FRAME; // several passes read it, and one drawing is enough for all
    this.ao = ao(half, facing(half, inverse), camera);
    this.ao.resolutionScale = 0.5;
    this.ao.scale.value = 1.7;
    this.rays = godrays(half, camera, sun);
    this.rays.raymarchSteps.value = 24;
    this.rays.maxDensity.value = 1;
    this.rays.distanceAttenuation.value = 0;
    return T.Fn(() => {
      const c = colour.sample(T.uv()).toConst(),
        raw = depth.sample(T.uv()).r.toConst(),
        view = T.getViewPosition(T.uv(), raw, inverse).toConst(),
        eye = world.mul(vec4(0, 0, 0, 1)).xyz.toConst(),
        ray = world.mul(vec4(view, 1)).xyz.sub(eye).toConst(),
        dist = ray.length().toConst(),
        dir = ray.div(dist).toConst(),
        sunCol = this.knob("sunCol", "color"),
        mu = dir.dot(this.knob("sunDir", "vec3")).toConst(),
        soft = soften(
          this.ao.getTextureNode(),
          this.rays.getTextureNode(),
          view.z.negate(),
          near,
          far,
        ).toConst();
      // alpha is how much of the contact occlusion a surface takes: hair and eyes next to none
      const open = mix(1, soft.x, this.knob("ao").mul(c.a.clamp())).toConst();
      const lit = c.rgb.mul(
        mix(vec3(open.mul(open).mul(0.9).add(open.mul(0.1)), open, open), open, 0.5),
      );
      // height fog, warmer towards the sun
      const thick = thinning(dir.y.mul(0.05).mul(dist).clamp(-3, 40)),
        den = this.knob("fogDen").mul(thick).mul(eye.y.max(0).mul(-0.05).exp()),
        fog = dist.sub(4).max(0).mul(den).negate().exp().oneMinus().clamp(),
        glow = mu.max(0).toConst(),
        haze = this.knob("fogCol", "color").add(
          sunCol.mul(glow.pow(3).mul(0.03).add(glow.pow(18).mul(0.085))),
        );
      const g = 0.62,
        phase = float((1 - g * g) * 0.25)
          .div(
            float(1 + g * g)
              .sub(mu.mul(2 * g))
              .pow(1.5),
          )
          .add(0.1),
        // three follows a ray through the shadow map only; past its edges the sun shines on everything
        plain = this.beyond(sun, eye, ray, dist).mul(this.knob("dust")).mul(-GLOW).exp(),
        dust = soft.y
          .oneMinus()
          .mul(plain)
          .oneMinus()
          .mul(phase)
          .mul(thinning(dir.y.max(0).mul(0.13).mul(dist.min(DUSTY)))); // it hangs low
      // a whisker covers a part of a pixel and the depth misses it: next to something sharp everything counts as sharp
      const px = vec2(1)
          .div(vec2(T.textureSize(colour, 0)))
          .toConst(),
        blur = this.circle(view.z.negate()).toVar();
      for (const o of [vec2(1, 0), vec2(-1, 0), vec2(0, 1), vec2(0, -1)]) {
        const z = T.perspectiveDepthToViewZ(depth.sample(T.uv().add(px.mul(o))).r, near, far),
          c = this.circle(z.negate()).toConst();
        blur.assign(c.abs().lessThan(blur.abs()).select(c, blur));
      }
      const veil = mist(eye, dir, dist, this.knob("mist"), this.knob("mistTop")).toConst(),
        white = this.knob("mistCol", "color")
          .add(this.knob("mistFire", "color").mul(veil.y))
          .add(sunCol.mul(glow.pow(4).mul(0.1).add(0.03))),
        seen = mix(lit, haze, raw.lessThan(1).select(fog, 0)).toConst(),
        // fire writes no depth, and the mist behind it would put it out: whatever burns shines through
        burns = smoothstep(0.35, 1.4, seen.r.max(seen.g));
      return vec4(mix(seen, white, veil.x.mul(burns.oneMinus())).add(sunCol.mul(dust)), blur);
    })();
  }

  /** How many metres of a ray lie outside the box that the shadow map covers. */
  beyond(sun, eye, ray, dist) {
    const box = T.lightShadowMatrix(sun),
      from = box.mul(vec4(eye, 1)).xyz.toConst(),
      along = box.mul(vec4(ray, 0)).xyz.toConst(),
      a = from.negate().div(along).toConst(),
      b = from.oneMinus().div(along).toConst(),
      near = a.min(b).toConst(),
      far = a.max(b).toConst(),
      end = float(DUSTY).div(dist).min(1).toConst(),
      enter = near.x.max(near.y).max(near.z).max(0),
      leave = far.x.min(far.y).min(far.z).min(end);
    return end.sub(leave.sub(enter).max(0)).mul(dist);
  }

  /** Bloom and grade over a finished picture. */
  film(picture) {
    const src = picture.getTextureNode?.() ?? picture;
    const shine = bloom(picture, 1.5, 0.6, 0.75);
    shine.smoothWidth.value = 1.45;
    const own = (name) => T.reference(name, "float", this);
    const grade = T.Fn(() => {
      const uv = T.uv(),
        px = float(1)
          .div(vec2(T.textureSize(src, 0)))
          .toConst(),
        q = uv.sub(0.5).toConst(),
        r2 = q.dot(q).toConst(),
        rage = own("rage"),
        split = q.mul(r2).mul(rage.mul(0.03).add(0.006)).toConst();
      const at = (o) => src.sample(uv.add(o)).rgb;
      const c = vec3(at(split).r, at(vec2(0)).g, at(split.negate()).b).toVar();
      const around = at(vec2(px.x, 0))
        .add(at(vec2(px.x.negate(), 0)))
        .add(at(vec2(0, px.y)))
        .add(at(vec2(0, px.y.negate())))
        .mul(0.25);
      c.assign(c.add(c.sub(around).mul(0.28)).max(0));
      c.addAssign(shine.rgb.mul(this.knob("bloom")).mul(vec3(1.08, 0.95, 0.86)));
      c.mulAssign(
        this.knob("exposure").mul(smoothstep(0.1, 0.62, r2).mul(this.knob("vig")).oneMinus()),
      );
      c.assign(T.acesFilmicToneMapping(c, float(0.63)).pow(1 / 2.2));
      const l = c.dot(vec3(0.299, 0.587, 0.114)).toConst();
      c.assign(mix(vec3(l), c, this.knob("sat")));
      c.assign(mix(c, smoothstep(0, 1, c), 0.3));
      c.addAssign(this.knob("lift", "color").mul(l.oneMinus().pow(2)));
      c.mulAssign(mix(vec3(1), this.knob("tint", "color"), l.mul(0.4).add(0.6)));
      c.assign(
        mix(c, vec3(1.25, 0.18, 0.1).mul(l), rage.mul(0.45).mul(smoothstep(0.02, 0.35, r2))),
      );
      const seed = T.screenCoordinate.xy.add(own("time").fract().mul(991));
      c.addAssign(grain(seed).sub(0.5).mul(this.knob("grain")).mul(l.negate().add(1.15)));
      c.assign(mix(c, vec3(1, 0.96, 0.88), own("flash")));
      const bar = uv.y.sub(0.5).abs().greaterThan(own("bars").oneMinus().sub(0.5));
      return vec4(bar.select(vec3(0), c.mul(own("fade"))), 1);
    })();
    const film = new THREE.RenderPipeline(this.r, grade);
    film.outputColorTransform = false;
    return film;
  }

  setSize(w, h) {
    this.r.setPixelRatio(1);
    this.r.setSize(Math.max(2, Math.round(w)), Math.max(2, Math.round(h)), false);
    this.aired.setSize(this.r.domElement.width, this.r.domElement.height);
    this.maxR.value = h * BOKEH;
  }

  render(time) {
    this.time = time;
    this.ao.radius.value = this.look.aoRadius;
    this.rays.density.value = this.look.dust * GLOW * 100;
    // three counts frames by the display; a frame drawn by hand has to count too, or its passes are skipped
    this.r._nodes.nodeFrame.update();
    this.r.setRenderTarget(this.aired);
    this.air.render(this.r);
    this.r.setRenderTarget(null);
    this.films[this.look.aperture > 0.001 ? "lens" : "pinhole"].render();
  }

  /**
   * Renders for the sake of the shaders: the card builds all the missing ones at once instead of one after another,
   * and what waits for them is not drawn. Resolves when all are written; `jobs` gets what the card still works on.
   * Writing them takes seconds, so it goes in slices and the page breathes in between. Nothing is drawn meanwhile:
   * the same frame is walked through many times. `tick` hears how far it is.
   */
  async prepare(jobs, tick) {
    const { r } = this,
      { backend } = r,
      p = r._pipelines;
    let known = 0, // so many objects of the frame are ready: they cost next to nothing and do not count
      i,
      until,
      left,
      more;
    p.getForRender = (o) => Object.getPrototypeOf(p).getForRender.call(p, o, jobs);
    backend.draw = () => {};
    r.renderObject = (...a) => {
      if (i === known) until = performance.now() + SLICE;
      if (i > known && performance.now() > until) left++;
      else {
        i++;
        Object.getPrototypeOf(r).renderObject.apply(r, a);
      }
    };
    try {
      do {
        i = left = 0;
        this.render(0);
        known = i;
        more = left; // the game may draw a frame of its own meanwhile, and that would count as well
        tick(known / (known + left));
        await breath();
      } while (more);
    } finally {
      delete p.getForRender;
      delete r.renderObject;
      delete backend.draw;
    }
  }
}
