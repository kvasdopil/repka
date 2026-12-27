// Everything is synthesised: thuds, iron, grunts and gibberish voices.
import { Music, N } from "./music.js";

export class Sound extends Music {
  constructor() {
    super();
    this.on = true;
    this.level = 0;
    this.step = 0;
    this.mode = "calm";
  }

  unlock() {
    if (this.c) {
      if (this.c.state === "suspended") void this.c.resume().catch(() => {});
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
    this.rev.connect(rg).connect(m);
    this.music = c.createGain();
    this.music.gain.value = 0.42;
    this.music.connect(m);
    this.dist = c.createWaveShaper();
    const cv = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) {
      const x = i / 512 - 1;
      cv[i] = Math.tanh(x * 6);
    }
    this.dist.curve = cv;
    this.dist.connect(this.music);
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
    this.next = c.currentTime + 0.1;
    setInterval(() => {
      if (!document.hidden) this.schedule();
    }, 60);
    // no gym noise from a tab nobody is looking at
    document.addEventListener("visibilitychange", () => {
      void (document.hidden ? c.suspend() : c.resume()).catch(() => {});
    });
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
  tone(type, f0, f1, dur, vol, { t = 0, to, a = 0.004, rev = 0 } = {}) {
    const c = this.c;
    if (!c) return;
    const s = c.currentTime + t,
      o = c.createOscillator(),
      g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, s);
    o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), s + dur);
    this.env(g, s, a, vol, dur);
    o.connect(g).connect(to ?? this.master);
    if (rev) g.connect(this.rev);
    o.start(s);
    o.stop(s + dur + a + 0.05);
  }
  hiss(type, f, q, dur, vol, { t = 0, f1 = f, a = 0.003, rev = 0, to } = {}) {
    const c = this.c;
    if (!c) return;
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
    n.connect(b)
      .connect(g)
      .connect(to ?? this.master);
    if (rev) g.connect(this.rev);
    n.start(s, Math.random());
    n.stop(s + dur + a + 0.05);
  }

  thud(k = 1) {
    this.tone("sine", 95, 28, 0.32 + k * 0.25, 0.5 * k, { rev: 1 });
    this.hiss("lowpass", 420, 0.6, 0.22, 0.32 * k, { f1: 90 });
  }
  boom(k = 1) {
    this.tone("sine", 70, 18, 1.5, 0.9 * k, { rev: 1 });
    this.hiss("lowpass", 900, 0.5, 1.1, 0.55 * k, { f1: 50, rev: 1 });
    this.tone("triangle", 48, 22, 0.9, 0.5 * k);
  }
  clank(k = 1, p = 1) {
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
    for (let i = 0; i < 5; i++)
      this.hiss("bandpass", 900 + Math.random() * 1500, 1.4, 0.05 + Math.random() * 0.07, 0.4 * k, {
        t: i * 0.04 * Math.random() * 3,
        rev: 1,
      });
  }
  whoosh(k = 1) {
    this.hiss("bandpass", 260, 1.1, 0.42, 0.4 * k, { f1: 1500, a: 0.14 });
  }
  skid(k = 1) {
    this.hiss("bandpass", 620, 0.6, 0.55, 0.42 * k, { f1: 170, a: 0.03 });
    this.hiss("lowpass", 240, 0.7, 0.6, 0.4 * k, { f1: 60 });
  }
  creak() {
    this.tone("sawtooth", 82, 122, 0.55, 0.05, { a: 0.1, rev: 1 });
  }
  ding(p = 1) {
    [0, 4, 7, 12].forEach((s, i) =>
      this.tone("triangle", N(64 + s) * p, N(64 + s) * p, 0.6, 0.12, { t: i * 0.06, rev: 1 }),
    );
  }
  fire() {
    this.hiss("lowpass", 300, 0.7, 1.4, 0.7, { f1: 2400, a: 0.25, rev: 1 });
    this.tone("sawtooth", 38, 88, 1.3, 0.22, { a: 0.3, to: this.dist, rev: 1 });
  }
  honk() {
    this.tone("sawtooth", 390, 270, 0.28, 0.22, { rev: 1 });
    this.tone("square", 395, 262, 0.28, 0.08);
  }

  /** A throat: buzzy source through three moving formants. */
  growl(f = 62, dur = 0.7, vol = 0.5, open = 0.5, t = 0) {
    const c = this.c;
    if (!c) return;
    const s = c.currentTime + t,
      o = c.createOscillator(),
      o2 = c.createOscillator(),
      g = c.createGain(),
      l = c.createOscillator(),
      lg = c.createGain();
    o.type = "sawtooth";
    o2.type = "square";
    o.frequency.setValueAtTime(f * 0.9, s);
    o.frequency.linearRampToValueAtTime(f * (1.1 + open * 0.3), s + dur * 0.4);
    o.frequency.linearRampToValueAtTime(f * 0.75, s + dur);
    o2.frequency.value = f * 0.503;
    l.frequency.value = 27;
    lg.gain.value = f * 0.16;
    l.connect(lg).connect(o.frequency);
    this.env(g, s, 0.05, vol, dur);
    for (const [q, v, w] of [
      [340 + open * 380, 1, 5],
      [880 + open * 420, 0.6, 7],
      [2300, 0.22, 8],
    ]) {
      const b = c.createBiquadFilter(),
        v2 = c.createGain();
      b.type = "bandpass";
      b.frequency.value = q;
      b.Q.value = w;
      v2.gain.value = v * 2.4;
      o.connect(b);
      o2.connect(b);
      b.connect(v2).connect(g);
    }
    g.connect(this.master);
    g.connect(this.rev);
    for (const x of [o, o2, l]) {
      x.start(s);
      x.stop(s + dur + 0.1);
    }
  }
  /** One syllable of nobody's language, pitched per character. */
  syllable(who) {
    const p =
      {
        ded: 74,
        babka: 104,
        vnuchka: 158,
        zhuchka: 60,
        koshka: 118,
        myshka: 43,
        krot: 52,
        repka: 40,
        gus: 230,
        kolobok: 190,
        narrator: 66,
      }[who] ?? 80;
    this.growl(p * (0.88 + Math.random() * 0.28), 0.1 + Math.random() * 0.05, 0.2, Math.random());
  }
}
