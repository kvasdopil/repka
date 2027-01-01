// Finds out how much picture a machine can carry. What makes a frame slow is not the same everywhere: a weak processor chokes on the
// number of things, most of all on those that are drawn once more for the shadow map, and a weak card on pixels.

/**
 * Each step is lighter than the one before. `pixels` is the scale of the picture, `shade` how many frames share one shadow map, `rays`
 * how finely the sun's shafts are followed, `grass` the share of blades. `fur`, `blur` and `locks` (the shadows of hair) are there or not.
 */
const STEPS = [
  { pixels: 1, shade: 1, rays: 24, grass: 1, fur: true, blur: true, locks: true },
  { pixels: 1, shade: 2, rays: 16, grass: 0.55, fur: false, blur: true, locks: true },
  { pixels: 0.8, shade: 2, rays: 16, grass: 0.55, fur: false, blur: true, locks: true },
  { pixels: 0.6, shade: 2, rays: 12, grass: 0.4, fur: false, blur: false, locks: false },
  { pixels: 0.5, shade: 3, rays: 8, grass: 0.25, fur: false, blur: false, locks: false },
  { pixels: 0.4, shade: 4, rays: 6, grass: 0.15, fur: false, blur: false, locks: false },
];
export const LAST = STEPS.length - 1;
const PIXELS = 2; // the step that takes nothing else

const SLOW = 24, // ms; a frame that takes longer on the average is too slow
  CRAWL = [45, 120], // ms; from here on two steps at once, and four
  WINDOW = 1200, // ms to judge by, and no fewer frames than
  LEAST = 4,
  SETTLE = 500, // ms after a step: new buffers cost a frame or two
  HELP = 0.93, // the share of a frame that is left when fewer pixels are worth it
  LISTEN = 10, // frames without a picture, to hear how fast the display is
  TRUST = 30000; // ms for which that is believed: somebody may pull the plug, and a laptop then shows 30 frames

const median = (list) => list.toSorted((a, b) => a - b)[list.length >> 1];

export class Pace {
  /** `first` is the step to begin with, `changed` hears what is left at every step. */
  constructor(first, changed) {
    this.step = this.first = first;
    this.changed = changed;
    this.slow = this.display = 0;
    this.heardAt = -Infinity;
    this.rest();
    document.addEventListener("visibilitychange", () => this.rest());
  }

  /** What is left of the picture. */
  get look() {
    const s = STEPS[this.step];
    return this.dry ? { ...s, pixels: STEPS[this.first].pixels } : s;
  }

  /** Begins to count anew, `wait` ms from now. */
  rest(wait = SETTLE) {
    this.wait = wait;
    this.gaps = [];
    this.listening = false;
  }

  /** `ms` have gone by since the last frame. Answers whether to draw the next one. */
  next(ms) {
    if (this.fixed || document.hidden) return true;
    if (this.listening) return this.listen(ms);
    if (this.wait > 0) {
      this.wait -= ms;
      return true;
    }
    this.gaps.push(ms);
    const { gaps } = this,
      sum = gaps.reduce((a, b) => a + b);
    if (sum < WINDOW || gaps.length < LEAST) return true;
    this.mean = sum / gaps.length;
    this.gaps = [];
    this.slow = this.mean > SLOW ? this.slow + 1 : 0;
    if (!this.slow && this.before) {
      this.before = 0; // it did help
      this.settled = this.step === LAST;
    }
    // once is a stumble: something was unpacked or a shader was built
    if (this.slow < 2) return true;
    // a display that is slow itself is heard once, and not in the middle of the game again and again
    if (this.settled || this.mean * 0.8 <= this.display) return true;
    if (performance.now() - this.heardAt > TRUST) {
      this.listening = true;
      return false;
    }
    this.lighten();
    return true;
  }

  /** With nothing to draw the frames come as fast as the display lets them: when that is no faster, the picture is not to blame. */
  listen(ms) {
    this.gaps.push(ms);
    if (this.gaps.length < LISTEN) return false;
    this.display = median(this.gaps.slice(LISTEN / 2)); // the first ones still wait for the card
    this.heardAt = performance.now();
    this.rest();
    if (this.mean * 0.8 > this.display) this.lighten();
    return true;
  }

  lighten() {
    const { before, mean } = this,
      far = mean > CRAWL[1] ? 4 : mean > CRAWL[0] ? 2 : 1;
    this.before = 0;
    if (this.step < LAST) {
      // fewer pixels changed nothing: it is not the card that is slow, so they come back
      if (before) this.dry = mean > before * HELP;
      this.step = Math.min(LAST, this.step + far);
      if (this.step === PIXELS && far === 1) this.before = mean;
    } else if (!before) {
      // nothing else is left to take: see once whether the pixels matter here
      this.before = mean;
      this.dry = !this.dry;
    } else {
      this.dry = this.dry ? before > mean * HELP : mean > before * HELP;
      this.settled = true;
    }
    this.slow = 0;
    this.rest();
    this.changed(this.look);
  }
}
