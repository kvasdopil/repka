import * as THREE from "three";
import { Cinema } from "./cinema.js";
import { G } from "../materials/globals.js";

/** Renderer, sun and frame loop, shared by the game and the studio. */
export class App {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      powerPreference: "high-performance",
      stencil: false,
    });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(35, 1, 0.08, 400);
    this.cinema = new Cinema(this.renderer);
    this.sunDir = this.cinema.look.sunDir.set(-0.52, 0.5, -0.7).normalize();
    this.sun = new THREE.DirectionalLight(0xffffff, 1);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(4096, 4096);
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
    this.setSun([6.6, 4.7, 3.0]);
    this.hemi.color.setRGB(0.42, 0.43, 0.52);
    this.hemi.groundColor.setRGB(0.26, 0.17, 0.12);
    this.hemi.intensity = 1.0;
    this.buildEnv();
    this.t = 0;
    this.update = () => {};
    this.quality = 1;
    this.slow = 0;
    this.timeScale = 1;
    this.ft = 16;
    addEventListener("resize", () => this.resize());
    this.resize();
  }

  setSun(rgb) {
    this.sun.color.setRGB(...rgb);
    this.sun.intensity = 1;
    this.cinema.look.sunCol.setRGB(...rgb.map((x) => x * 0.42));
  }

  buildEnv() {
    const s = new THREE.Scene(),
      sky = new THREE.Mesh(
        new THREE.SphereGeometry(10, 32, 16),
        new THREE.ShaderMaterial({
          side: THREE.BackSide,
          uniforms: { d: { value: this.sunDir } },
          vertexShader:
            "varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
          fragmentShader:
            "varying vec3 p; uniform vec3 d; void main(){ vec3 r=normalize(p); float m=max(dot(r,d),0.); vec3 c=mix(vec3(.030,.022,.014),mix(vec3(.19,.17,.15),vec3(.22,.26,.36),smoothstep(0.,.8,r.y)),smoothstep(-.12,.12,r.y)); c+=vec3(1.,.72,.42)*(pow(m,6.)*.55+pow(m,60.)*5.); gl_FragColor=vec4(c,1.); }",
        }),
      );
    s.add(sky);
    const p = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = p.fromScene(s, 0.03).texture;
    this.scene.environmentIntensity = 0.75;
  }

  resize() {
    const w = innerWidth,
      h = innerHeight,
      dpr = Math.min(devicePixelRatio || 1, 2),
      px = Math.min(1, 2100 / (w * dpr));
    this.cinema.scale = this.quality;
    this.cinema.setSize(w * dpr * px, h * dpr * px);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  /** Keep the shadow map tight around what the shot is about. */
  focusShadow(p, r) {
    const s = this.sun,
      c = s.shadow.camera,
      k = (r * 2) / 4096;
    const f = new THREE.Vector3(Math.round(p.x / k) * k, 0, Math.round(p.z / k) * k);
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

  frame(dt) {
    const t0 = performance.now();
    dt = Math.min(dt, 0.05) * this.timeScale * (this.speed ?? 1);
    this.t += dt;
    G.time.value = this.t;
    this.update(dt, this.t);
    this.camera.updateMatrixWorld();
    this.fill.position.set(-2.5, 1.5, 0).applyMatrix4(this.camera.matrixWorld);
    this.cinema.render(this.scene, this.camera, this.sun, this.t);
    this.cpu = (this.cpu ?? 0) * 0.95 + (performance.now() - t0) * 0.05;
  }

  /**
   * One step down for slower machines: fewer pixels first, then cheaper shadows, grass and hair.
   * When a step does not help, the display itself is slow (a 30 Hz cap, battery saving), so the picture comes back.
   */
  lighten() {
    const n = (this.tier = (this.tier ?? 0) + 1),
      was = this.ftWas;
    this.slow = 0;
    this.ftWas = this.ft;
    if (n > 5) return;
    if (was && this.ft > was * 0.9) {
      this.tier = 9;
      this.quality = 1;
      this.resize();
      return;
    }
    this.quality = [1, 0.8, 0.68, 0.6, 0.52, 0.45][n];
    if (n === 3) {
      this.cinema.samples = 2;
      this.sun.shadow.map?.dispose();
      this.sun.shadow.map = null;
      this.sun.shadow.mapSize.set(2048, 2048);
      this.onLighten?.();
    }
    this.resize();
  }

  start() {
    let last = performance.now();
    const loop = (now) => {
      requestAnimationFrame(loop);
      if (globalThis.MANUAL) return;
      const dt = (now - last) / 1000;
      last = now;
      this.frame(dt);
      if (!document.hidden && dt < 0.2) {
        this.ft += (dt * 1000 - this.ft) * 0.03;
        this.slow = this.ft > 24 ? this.slow + dt : 0;
        if (this.slow > 2.5) this.lighten();
      }
    };
    requestAnimationFrame(loop);
  }
}
