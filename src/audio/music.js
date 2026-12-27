// The sequencer: a calm yard, a slow pull, and phonk built on a public-domain folk tune.
export const N = (m) => 440 * 2 ** ((m - 69) / 12);

export class Music {
  set(mode, level = 0) {
    this.mode = mode;
    this.level = level;
  }
  bell(f, t, v) {
    const c = this.c,
      g = c.createGain(),
      b = c.createBiquadFilter();
    b.type = "bandpass";
    b.frequency.value = f * 2;
    b.Q.value = 1.4;
    this.env(g, t, 0.002, v, 0.22);
    for (const r of [1, 1.483]) {
      const o = c.createOscillator();
      o.type = "square";
      o.frequency.value = f * r;
      o.connect(b);
      o.start(t);
      o.stop(t + 0.3);
    }
    b.connect(g);
    g.connect(this.music);
    g.connect(this.rev);
  }
  schedule() {
    const c = this.c;
    if (!c || document.hidden) {
      if (c) this.next = Math.max(this.next, c.currentTime + 0.05);
      return;
    }
    const bpm = this.mode === "phonk" ? 132 : 66,
      s16 = 60 / bpm / 4;
    if (this.next < c.currentTime - 0.5) this.next = c.currentTime + 0.05;
    while (this.next < c.currentTime + 0.2) {
      this.play(this.step, this.next, s16);
      this.step = (this.step + 1) % 128;
      this.next += s16;
    }
  }
  play(i, t, d) {
    const c = this.c,
      at = t - c.currentTime,
      L = this.level;
    if (this.mode === "phonk") {
      // "Korobeiniki", 1861, on cowbells
      const mel = [
          76, 0, 71, 72, 74, 0, 72, 71, 69, 0, 69, 72, 76, 0, 74, 72, 71, 0, 71, 72, 74, 0, 76, 0,
          72, 0, 69, 0, 69, 0, 0, 0, 0, 74, 0, 77, 81, 0, 79, 77, 76, 0, 0, 72, 76, 0, 74, 72, 71,
          0, 71, 72, 74, 0, 76, 0, 72, 0, 69, 0, 69, 0, 0, 0,
        ],
        bass = [28, 28, 33, 33, 32, 32, 33, 33, 26, 26, 24, 24, 32, 32, 33, 33];
      const q = i % 128,
        b = q % 16,
        n = mel[Math.floor(q / 2)];
      if (b === 0 || b === 6 || b === 10 || (L > 0.6 && b === 13)) {
        this.tone("sine", 150, 40, 0.26, 0.9, { t: at, to: this.dist });
      }
      if (b === 4 || b === 12)
        this.hiss("bandpass", 1700, 0.8, 0.16, 0.7, { t: at, to: this.music, rev: L > 0.4 });
      if (b % 2 === 0 || L > 0.5)
        this.hiss("highpass", 7500, 0.7, 0.03, b % 4 === 2 ? 0.28 : 0.13, {
          t: at,
          to: this.music,
        });
      if (q % 2 === 0 && n) this.bell(N(n - (L > 0.75 ? 0 : 12)), t, 0.34 + L * 0.2);
      if (b % 4 === 0 || b === 6 || b === 14)
        this.tone(
          "sawtooth",
          N(bass[Math.floor(q / 8)] + 12),
          N(bass[Math.floor(q / 8)] + 12) * 0.985,
          d * 3,
          0.34 + L * 0.3,
          { t: at, to: this.dist },
        );
    } else if (this.mode === "pull") {
      const b = i % 16;
      if (b === 0 || b === 3 || b === 8)
        this.tone("sine", 92, 34, 0.7, 0.9, { t: at, to: this.music, rev: 1 });
      if (b === 8) this.hiss("lowpass", 700, 0.7, 0.3, 0.5, { t: at, to: this.music, rev: 1 });
      if (b === 0)
        for (const k of [33, 40, 45])
          this.tone(
            "sawtooth",
            N(k + (i >= 64 ? -2 : 0)),
            N(k + (i >= 64 ? -2 : 0)),
            d * 15,
            0.09,
            { t: at, to: this.music, a: 0.5 },
          );
    } else if (this.mode !== "none") {
      if (i % 32 === 0)
        for (const k of [33, 40, 45, 52])
          this.tone(
            "sawtooth",
            N(k + [0, -4, -2, 0][Math.floor(i / 32)]),
            N(k + [0, -4, -2, 0][Math.floor(i / 32)]) * 1.002,
            d * 30,
            0.028,
            { t: at, to: this.music, a: 1.4, rev: 1 },
          );
      const m = {
        0: 57,
        6: 60,
        10: 64,
        16: 62,
        22: 60,
        28: 57,
        40: 55,
        46: 57,
        64: 64,
        70: 65,
        74: 64,
        80: 62,
        86: 60,
        96: 57,
        104: 52,
      }[i];
      if (m) {
        this.tone("triangle", N(m), N(m), 1.6, 0.1, { t: at, to: this.music, a: 0.01, rev: 1 });
        this.tone("sine", N(m + 12), N(m + 12), 0.5, 0.03, { t: at, to: this.music, rev: 1 });
      }
      if (i % 64 === 0) this.tone("sine", 62, 30, 1.2, 0.35, { t: at, to: this.music, rev: 1 });
    }
  }
}
