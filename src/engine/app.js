import * as THREE from "three/webgpu";
import * as T from "three/tsl";
import { Cinema } from "./cinema.js";
import { Lamps } from "./lamps.js";
import { LAST, Pace } from "./pace.js";
import { G } from "../materials/globals.js";

/** The sun of the present hour (world/daytime.js); an ordinary evening to begin with. */
export const DAYLIGHT = [7.6, 5.7, 3.7];

/** True when there is no graphics card at work and the processor draws: a frame of the full picture would take it ten seconds. */
function cardless({ backend }) {
  if (backend.isWebGPUBackend) return !!backend.device.adapterInfo?.isFallbackAdapter;
  const { gl } = backend,
    told = gl.getExtension("WEBGL_debug_renderer_info");
  return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(
    gl.getParameter(told ? told.UNMASKED_RENDERER_WEBGL : gl.RENDERER),
  );
}

/** Renderer, sun and frame loop, shared by the game and the studio. */
export class App {
  /**
   * The graphics card answers later, so an app is opened and not made. `ease` spares it from the start: 1 keeps the look,
   * 2 gives up pixels too. `webgl` spares its memory.
   */
  static async open(canvas, ease = 0, webgl = false) {
    const renderer = new THREE.WebGPURenderer({
      canvas,
      antialias: false,
      alpha: false,
      powerPreference: "high-performance",
      stencil: false,
      // a browser without WebGPU falls back to WebGL 2 by itself; WebGL draws the same picture in less memory
      forceWebGL: webgl || /[?&]webgl\b/.test(location.search),
    });
    await renderer.init();
    return new App(renderer, ease);
  }

  constructor(renderer, ease) {
    this.renderer = renderer;
    this.ease = ease;
    const { onDeviceLost } = renderer;
    renderer.onDeviceLost = (info) => {
      onDeviceLost.call(renderer, info);
      this.lost = true;
      this.onLost?.();
    };
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(35, 1, 0.08, 400);
    this.sun = new THREE.DirectionalLight(0xffffff, 1);
    this.cinema = new Cinema(this.renderer, this.scene, this.camera, this.sun);
    this.sunDir = this.cinema.look.sunDir.set(-0.52, 0.5, -0.7).normalize();
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.setScalar(ease ? 2048 : 4096);
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.02;
    this.sun.shadow.radius = 2.2;
    const c = this.sun.shadow.camera;
    c.near = 1;
    c.far = 160;
    this.scene.add(this.sun, this.sun.target);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1);
    this.scene.add(this.hemi);
    this.fill = new THREE.PointLight(0xffffff, 1, 0, 0);
    this.fill.color.setRGB(0.9, 0.8, 0.74);
    this.fill.intensity = 1.15;
    this.scene.add(this.fill);
    this.lamps = new Lamps(renderer);
    this.scene.add(this.lamps);
    this.setSun(DAYLIGHT);
    // shade is blue and what grass throws back is green: with a warm sky everything was one brown
    this.hemi.color.setRGB(0.5, 0.62, 0.86);
    this.hemi.groundColor.setRGB(0.24, 0.22, 0.12);
    this.hemi.intensity = 1.25;
    this.buildEnv();
    this.t = 0;
    this.update = () => {};
    this.cardless = cardless(renderer);
    this.pace = new Pace(this.cardless ? LAST : [0, 1, 3][ease], (look) => this.wear(look));
    this.shots = 0;
    this.timeScale = 1;
    this.paused = false; // the last picture stays, nothing moves
    addEventListener("resize", () => {
      this.resize();
      if (this.paused) this.draw(); // a canvas of a new size is empty until something is drawn
    });
    this.wear(this.pace.look);
  }

  setSun(rgb) {
    this.sun.color.setRGB(...rgb);
    this.sun.intensity = 1;
    this.cinema.look.sunCol.setRGB(...rgb.map((x) => x * 0.42));
  }

  /** What the sky lights and what shines back from wet skin: a dome with a hot spot where the sun is. */
  buildEnv() {
    const { mix, pow, smoothstep, vec3 } = T,
      r = T.positionGeometry.normalize(),
      m = r.dot(T.uniform(this.sunDir)).max(0),
      low = T.uniform(new THREE.Color(0.19, 0.17, 0.15)),
      high = T.uniform(new THREE.Color(0.22, 0.26, 0.36)),
      spot = T.uniform(new THREE.Color(1, 0.72, 0.42)),
      sky = mix(low, high, smoothstep(0, 0.8, r.y)),
      dome = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide });
    dome.colorNode = mix(vec3(0.03, 0.022, 0.014), sky, smoothstep(-0.12, 0.12, r.y)).add(
      spot.mul(pow(m, 6).mul(0.55).add(pow(m, 60).mul(5))),
    );
    const s = new THREE.Scene();
    s.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), dome));
    const maker = new THREE.PMREMGenerator(this.renderer);
    let kept;
    const paint = () => {
      kept = maker.fromScene(s, 0.03, 0.1, 100, { renderTarget: kept });
      this.scene.environment = kept.texture; // always the same one: another would make every shader anew
    };
    paint();
    this.scene.environmentIntensity = 0.75;
    /** Another sky for the lights and the wet skin; the sun in it stands where `sunDir` says. */
    this.dome = (a, b, c) => {
      low.value.setRGB(...a);
      high.value.setRGB(...b);
      spot.value.setRGB(...c.slice(0, 3)).multiplyScalar(c[3]);
      paint();
    };
  }

  resize() {
    const w = innerWidth,
      h = innerHeight,
      dpr = Math.min(devicePixelRatio || 1, 2),
      px = Math.min(1, 2100 / (w * dpr)) * this.quality;
    this.cinema.setSize(w * dpr * px, h * dpr * px);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  /** Keep the shadow map tight around what the shot is about. */
  focusShadow(p, r) {
    const s = this.sun,
      c = s.shadow.camera,
      k = (r * 2) / s.shadow.mapSize.x;
    const f = new THREE.Vector3(Math.round(p.x / k) * k, 0, Math.round(p.z / k) * k);
    // after a cut the old map lies somewhere else, and nobody would have a shadow
    if (c.right !== r || f.distanceTo(s.target.position) > 0.5) this.shots = 0;
    s.target.position.copy(f);
    s.position.copy(f).addScaledVector(this.sunDir, 80);
    if (c.right !== r) {
      c.left = c.bottom = -r;
      c.right = c.top = r;
      c.updateProjectionMatrix();
      s.shadow.bias = -0.00025 - r * 0.00001;
    }
    s.target.updateMatrixWorld();
    s.updateMatrixWorld();
  }

  /** The system may have taken the card away. Safari tells nobody, it only refuses the next order. */
  get gone() {
    try {
      this.renderer.backend.device?.createCommandEncoder();
    } catch {
      return true;
    }
    return !!this.lost;
  }

  draw() {
    try {
      this.cinema.render(this.t);
    } catch (e) {
      if (this.gone) this.onLost?.();
      throw e;
    }
  }

  frame(dt) {
    const t0 = performance.now();
    dt = Math.min(dt, 0.05) * this.timeScale * (this.speed ?? 1);
    this.t += dt;
    G.time.value = this.t;
    this.update(dt, this.t);
    this.camera.updateMatrixWorld();
    this.fill.position.set(-2.5, 1.5, 0).applyMatrix4(this.camera.matrixWorld);
    // everything that casts a shadow is drawn once more for it, which is nearly half of the processor's work
    this.sun.shadow.autoUpdate = this.shots++ % this.shade === 0;
    this.draw();
    this.cpu = (this.cpu ?? 0) * 0.95 + (performance.now() - t0) * 0.05;
  }

  /** The picture gets lighter (pace.js); `onLook` takes its share of it from the yard and the people. */
  wear(look) {
    this.quality = look.pixels;
    this.shade = look.shade;
    this.cinema.rays.raymarchSteps.value = look.rays;
    this.onLook?.(look);
    this.resize(); // the shadow map keeps its size: three goes on using the old one and the picture turns black
  }

  start() {
    let last = performance.now();
    const loop = (now) => {
      requestAnimationFrame(loop);
      if (globalThis.MANUAL || this.paused) return this.pace.rest();
      const ms = now - last;
      last = now;
      if (this.pace.next(ms)) this.frame(ms / 1000);
    };
    requestAnimationFrame(loop);
  }
}
