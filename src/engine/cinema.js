// The film look: HDR scene, contact occlusion, sun shafts through the shadow map, bokeh, bloom, grade.
import * as THREE from "three";
import { AO, COMBINE, DOF, DOWN, FINAL, UP, VERT, VOL } from "./shaders.js";

const mat = (fragmentShader, uniforms) =>
  new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader,
    uniforms,
    depthTest: false,
    depthWrite: false,
  });
const u = (value) => ({ value });

export class Cinema {
  constructor(renderer) {
    this.r = renderer;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.scale = 1;
    this.look = {
      sunDir: new THREE.Vector3(0, 1, 0),
      sunCol: new THREE.Color(1, 0.8, 0.55),
      fogCol: new THREE.Color(0.1, 0.12, 0.12),
      fogDen: 0.02,
      dust: 0.0062,
      maxDist: 60,
      ao: 1,
      aoRadius: 0.55,
      focus: 8,
      aperture: 0,
      exposure: 1,
      bloom: 0.5,
      vig: 0.75,
      grain: 0.055,
      sat: 0.92,
      lift: new THREE.Color(0.03, 0.026, 0.04),
      tint: new THREE.Color(1.02, 1.0, 0.95),
      floorY: 0,
    };
    this.fade = 1;
    this.rage = 0;
    this.flash = 0;
    this.bars = 0;
    const g = new THREE.BufferGeometry();
    g.setAttribute(
      "position",
      new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3),
    );
    this.quad = new THREE.Mesh(g);
    this.quad.frustumCulled = false;
    this.cam = new THREE.Camera();
    const base = () => ({
      tDepth: u(null),
      iProj: u(new THREE.Matrix4()),
      iView: u(new THREE.Matrix4()),
      px: u(new THREE.Vector2()),
      time: u(0),
    });
    this.mAO = mat(AO, { ...base(), radius: u(0.5), projScale: u(500) });
    this.mVol = mat(VOL, {
      ...base(),
      tShadow: u(null),
      mShadow: u(new THREE.Matrix4()),
      camPos: u(new THREE.Vector3()),
      sunDir: u(this.look.sunDir),
      maxDist: u(60),
      dust: u(0.05),
      hasShadow: u(0),
      floorY: u(0),
    });
    this.mComb = mat(COMBINE, {
      ...base(),
      tColor: u(null),
      tAO: u(null),
      tVol: u(null),
      camPos: u(new THREE.Vector3()),
      sunDir: u(this.look.sunDir),
      sunCol: u(this.look.sunCol),
      fogCol: u(this.look.fogCol),
      fogDen: u(0),
      aoAmt: u(1),
      hpx: u(new THREE.Vector2()),
    });
    this.mDof = mat(DOF, { ...base(), tColor: u(null), focus: u(8), aperture: u(0), maxR: u(14) });
    this.mDown = mat(DOWN, { t: u(null), px: u(new THREE.Vector2()), first: u(0) });
    this.mUp = mat(UP, { t: u(null), t2: u(null), px: u(new THREE.Vector2()), mixk: u(1) });
    this.mFinal = mat(FINAL, {
      tColor: u(null),
      tBloom: u(null),
      px: u(new THREE.Vector2()),
      time: u(0),
      exposure: u(1),
      bloom: u(0.5),
      vig: u(0.7),
      grain: u(0.05),
      fade: u(1),
      rage: u(0),
      flash: u(0),
      sat: u(1),
      bars: u(0),
      lift: u(this.look.lift),
      tint: u(this.look.tint),
    });
  }

  setSize(w, h) {
    this.r.setPixelRatio(1);
    this.r.setSize(Math.round(w), Math.round(h), false);
    this.w = Math.max(2, Math.round(w * this.scale));
    this.h = Math.max(2, Math.round(h * this.scale));
    for (const t of this.all ?? []) t.dispose();
    const HF = THREE.HalfFloatType;
    const rt = (W, H, o = {}) =>
      new THREE.WebGLRenderTarget(Math.max(1, Math.round(W)), Math.max(1, Math.round(H)), {
        type: HF,
        depthBuffer: false,
        ...o,
      });
    this.main = rt(this.w, this.h, {
      samples: this.samples ?? 4,
      depthBuffer: true,
      depthTexture: new THREE.DepthTexture(this.w, this.h, THREE.FloatType),
    });
    this.a = rt(this.w, this.h);
    this.b = rt(this.w, this.h);
    this.ao = rt(this.w / 2, this.h / 2);
    this.vol = rt(this.w / 2, this.h / 2);
    this.mips = [0, 1, 2, 3, 4, 5].map((i) => rt(this.w / 2 ** (i + 1), this.h / 2 ** (i + 1)));
    this.ups = [0, 1, 2, 3, 4].map((i) => rt(this.w / 2 ** (i + 1), this.h / 2 ** (i + 1)));
    this.all = [this.main, this.a, this.b, this.ao, this.vol, ...this.mips, ...this.ups];
  }

  pass(m, target) {
    this.quad.material = m;
    this.r.setRenderTarget(target);
    this.r.render(this.quad, this.cam);
  }

  render(scene, camera, sun, time) {
    const L = this.look,
      r = this.r;
    r.setRenderTarget(this.main);
    r.clear();
    r.render(scene, camera);
    const depth = this.main.depthTexture;
    for (const m of [this.mAO, this.mVol, this.mComb, this.mDof]) {
      const k = m.uniforms;
      k.tDepth.value = depth;
      k.iProj.value.copy(camera.projectionMatrixInverse);
      k.iView.value.copy(camera.matrixWorld);
      k.time.value = time;
    }
    const hx = 1 / this.ao.width,
      hy = 1 / this.ao.height;
    let k = this.mAO.uniforms;
    k.px.value.set(hx, hy);
    k.radius.value = L.aoRadius;
    k.projScale.value = this.ao.height * camera.projectionMatrix.elements[5] * 0.5;
    this.pass(this.mAO, this.ao);
    k = this.mVol.uniforms;
    k.px.value.set(hx, hy);
    k.camPos.value.setFromMatrixPosition(camera.matrixWorld);
    k.maxDist.value = L.maxDist;
    k.dust.value = L.dust;
    k.floorY.value = L.floorY;
    const map = sun?.shadow?.map?.depthTexture ?? null;
    k.tShadow.value = map;
    k.hasShadow.value = map ? 1 : 0;
    if (map) k.mShadow.value.copy(sun.shadow.matrix);
    if (map) this.pass(this.mVol, this.vol);
    else {
      r.setRenderTarget(this.vol);
      r.clear();
    }
    k = this.mComb.uniforms;
    k.tColor.value = this.main.texture;
    k.tAO.value = this.ao.texture;
    k.tVol.value = this.vol.texture;
    k.camPos.value.setFromMatrixPosition(camera.matrixWorld);
    k.fogDen.value = L.fogDen;
    k.aoAmt.value = L.ao;
    k.hpx.value.set(hx, hy);
    this.pass(this.mComb, this.a);
    let src = this.a;
    if (L.aperture > 0.001) {
      k = this.mDof.uniforms;
      k.tColor.value = src.texture;
      k.px.value.set(1 / this.w, 1 / this.h);
      k.focus.value = L.focus;
      k.aperture.value = L.aperture;
      k.maxR.value = this.h / 62;
      this.pass(this.mDof, this.b);
      src = this.b;
    }
    let t = src;
    this.mips.forEach((m, i) => {
      const q = this.mDown.uniforms;
      q.t.value = t.texture;
      q.px.value.set(1 / t.width, 1 / t.height);
      q.first.value = i === 0 ? 1 : 0;
      this.pass(this.mDown, m);
      t = m;
    });
    for (let i = 4; i >= 0; i--) {
      const q = this.mUp.uniforms;
      q.t.value = t.texture;
      q.t2.value = this.mips[i].texture;
      q.px.value.set(1 / t.width, 1 / t.height);
      q.mixk.value = 0.95;
      this.pass(this.mUp, this.ups[i]);
      t = this.ups[i];
    }
    k = this.mFinal.uniforms;
    k.tColor.value = src.texture;
    k.tBloom.value = t.texture;
    k.px.value.set(1 / this.w, 1 / this.h);
    k.time.value = time;
    for (const n of ["exposure", "bloom", "vig", "grain", "sat"]) k[n].value = L[n];
    k.fade.value = this.fade;
    k.rage.value = this.rage;
    k.flash.value = this.flash;
    k.bars.value = this.bars;
    this.pass(this.mFinal, null);
  }
}
