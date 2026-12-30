import { Music } from "./music.js";

const N = (m) => 440 * 2 ** ((m - 69) / 12),
  /** All effects together against the music, which leads. */
  EFFECTS = 0.4;

export class Sound extends Music {
  on = true;
  frozen = false;

  /** Everything that sounds stops where it is and goes on from the same beat, with whatever is timed by it. */
  freeze(on) {
    this.frozen = on;
    this.run();
  }
  run() {
    const c = this.c,
      still = document.hidden || this.frozen; // no gym noise from a tab nobody is looking at
    if (c) void (still ? c.suspend() : c.resume()).catch(() => {});
  }

  unlock() {
    if (this.c) {
      if (this.c.state !== "running") this.run(); // after a call an iPhone has a state of its own
      return;
    }
    const C = globalThis.AudioContext ?? globalThis.webkitAudioContext;
    if (!C) return;
    const c = (this.c = new C()),
      m = (this.master = c.createGain()),
      k = c.createDynamicsCompressor();
    m.gain.value = this.volume;
    k.threshold.value = -16;
    k.ratio.value = 7;
    // the compressor lets the first milliseconds of a boom through; the shaper rounds them off below full scale
    const trim = c.createGain(),
      cap = (this.out = c.createWaveShaper()),
      curve = new Float32Array(2049);
    trim.gain.value = 0.36;
    for (let i = 0; i < curve.length; i++) curve[i] = 0.92 * Math.tanh((i / 1024 - 1) * 2.3);
    cap.curve = curve;
    m.connect(k).connect(trim).connect(cap).connect(c.destination);
    this.effects = c.createGain();
    this.effects.gain.value = EFFECTS;
    this.effects.connect(m);
    const len = c.sampleRate * 2,
      b = (this.noise = c.createBuffer(1, len, c.sampleRate)),
      d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const ir = c.createBuffer(2, c.sampleRate * 1.8, c.sampleRate);
    for (let q = 0; q < 2; q++) {
      const x = ir.getChannelData(q);
      for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / x.length) ** 3.2;
    }
    this.rev = c.createConvolver();
    this.rev.buffer = ir;
    const rg = c.createGain();
    rg.gain.value = 0.32;
    this.rev.connect(rg).connect(this.effects);
    this.loadClips();
    // wind
    const w = c.createBufferSource();
    w.buffer = b;
    w.loop = true;
    const f = c.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = 380;
    f.Q.value = 0.7;
    const g = c.createGain();
    g.gain.value = 0.035;
    const l = c.createOscillator(),
      lg = c.createGain();
    l.frequency.value = 0.09;
    lg.gain.value = 180;
    l.connect(lg).connect(f.frequency);
    l.start();
    w.connect(f).connect(g).connect(m);
    w.start();
    document.addEventListener("visibilitychange", () => this.run());
    if (this.frozen) this.run();
  }
  /** Silence that does not touch the player's own switch. */
  hush(quiet) {
    this.quiet = quiet;
    if (this.master) this.master.gain.value = this.volume;
  }
  get volume() {
    return this.on && !this.quiet ? 0.8 : 0;
  }
  toggle() {
    this.on = !this.on;
    this.hush(this.quiet);
    return this.on;
  }

  env(g, t, a, peak, d) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }
  tone(type, f0, f1, dur, vol, { t = 0, a = 0.004, rev = 0 } = {}) {
    const c = this.c;
    if (!c || !this.volume) return;
    const s = c.currentTime + t,
      o = c.createOscillator(),
      g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, s);
    o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), s + dur);
    this.env(g, s, a, vol, dur);
    o.connect(g).connect(this.effects);
    if (rev) g.connect(this.rev);
    o.start(s);
    o.stop(s + dur + a + 0.05);
  }
  hiss(type, f, q, dur, vol, { t = 0, f1 = f, a = 0.003, rev = 0 } = {}) {
    const c = this.c;
    if (!c || !this.volume) return;
    const s = c.currentTime + t,
      n = c.createBufferSource(),
      b = c.createBiquadFilter(),
      g = c.createGain();
    n.buffer = this.noise;
    b.type = type;
    b.frequency.setValueAtTime(f, s);
    b.frequency.exponentialRampToValueAtTime(Math.max(20, f1), s + dur);
    b.Q.value = q;
    this.env(g, s, a, vol, dur);
    n.connect(b).connect(g).connect(this.effects);
    if (rev) g.connect(this.rev);
    n.start(s, Math.random());
    n.stop(s + dur + a + 0.05);
  }

  thud(k = 1) {
    if (this.playClip("step", 0.66 * k, 0.94 + Math.random() * 0.12)) return;
    this.tone("sine", 95, 28, 0.32 + k * 0.25, 0.5 * k, { rev: 1 });
    this.hiss("lowpass", 420, 0.6, 0.22, 0.32 * k, { f1: 90 });
  }
  boom(k = 1) {
    if (this.playClip("slam", 0.78 * k)) return;
    this.tone("sine", 70, 18, 1.5, 0.9 * k, { rev: 1 });
    this.hiss("lowpass", 900, 0.5, 1.1, 0.55 * k, { f1: 50, rev: 1 });
    this.tone("triangle", 48, 22, 0.9, 0.5 * k);
  }
  clank(k = 1, p = 1) {
    if (this.playClip("iron", 0.95 * k, p)) return;
    for (const [r, v] of [
      [1, 0.13],
      [2.76, 0.1],
      [5.4, 0.07],
      [8.9, 0.04],
    ])
      this.tone("square", 210 * p * r, 206 * p * r, 0.5 / Math.sqrt(r), v * k * 0.5, { rev: 1 });
    this.hiss("highpass", 3200, 0.8, 0.07, 0.22 * k);
    this.thud(0.45 * k);
  }
  crack(k = 1) {
    if (this.playClip("snap", 0.55 * k)) return;
    for (let i = 0; i < 5; i++)
      this.hiss("bandpass", 900 + Math.random() * 1500, 1.4, 0.05 + Math.random() * 0.07, 0.4 * k, {
        t: i * 0.04 * Math.random() * 3,
        rev: 1,
      });
  }
  /** A key of a tape player, or a switch: it goes in, and something behind it falls into place. It is heard in silence. */
  click(k = 1, p = 1) {
    this.hiss("highpass", 2400 * p, 0.8, 0.03, k);
    this.tone("square", 170 * p, 80 * p, 0.05, 0.4 * k);
    this.hiss("bandpass", 1500 * p, 1.2, 0.04, 0.75 * k, { t: 0.05 });
  }
  accent(miss) {
    if (!this.c || !this.volume || this.c.currentTime < this.nextAccent) return;
    this.nextAccent = this.c.currentTime + 0.3;
    if (miss) this.skid(0.65);
    else this.playClip("punch", 0.74, 0.78);
  }
  tap(progress) {
    // At high tap rates the hits would blur together and cover the beat.
    if (!this.c || !this.volume || this.c.currentTime < this.nextTap) return;
    this.nextTap = this.c.currentTime + 0.13;
    this.playClip("punch", 0.45, 1 + progress * 0.45);
  }
  clap() {
    this.playClip("clap", 0.8, 0.93 + Math.random() * 0.14);
  }
  whoosh(k = 1) {
    if (this.playClip("whoosh", 0.65 * k, 0.94 + Math.random() * 0.12)) return;
    this.hiss("bandpass", 260, 1.1, 0.42, 0.4 * k, { f1: 1500, a: 0.14 });
  }
  skid(k = 1) {
    this.playClip("grit", 0.46 * k, 1.24 + Math.random() * 0.23);
    this.hiss("bandpass", 620, 0.6, 0.55, 0.31 * k, { f1: 170, a: 0.03 });
    this.hiss("lowpass", 240, 0.7, 0.6, 0.4 * k, { f1: 60 });
  }
  creak() {
    if (!this.c || !this.volume || this.c.currentTime < this.nextCreak) return;
    this.nextCreak = this.c.currentTime + 0.8;
    if (this.playClip("creak", 0.47, 1.3)) return;
    this.tone("sawtooth", 82, 122, 0.55, 0.05, { a: 0.1, rev: 1 });
  }
  ding(p = 1) {
    [0, 4, 7, 12].forEach((s, i) =>
      this.tone("triangle", N(64 + s) * p, N(64 + s) * p, 0.6, 0.12, { t: i * 0.06, rev: 1 }),
    );
  }
  fire() {
    this.hiss("lowpass", 300, 0.7, 1.4, 0.7, { f1: 2400, a: 0.25, rev: 1 });
    this.playClip("grit", 0.26, 0.86);
  }
}
