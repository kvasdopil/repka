// The physics of not falling over: an upside-down pendulum that wants out, and a thumb that pushes it back.
const FALL = 1.6, // how eagerly it tips
  GUSTS = 1.12, // how much the wind and the pride push
  THUMB = 3.1,
  DRAG = 1.4,
  CATCH = 0.7; // seconds he can spend saving himself after a slip

export const swaying = () => ({ x: 0, v: 0.12, saved: 0, slips: 0 });

/**
 * One step; `f` is −1, 0 or 1. Returns true when he slips.
 * Every slip makes the rest of the hold calmer and thicker, so a late or heavy thumb stops overshooting.
 */
export function sway(s, f, t, dt, wild = 1) {
  const learnt = Math.min(1, s.slips / 6),
    calm = wild * (1 - learnt * 0.35),
    start = Math.min(1, 0.4 + t * 0.6); // the first second is for finding the buttons
  let a = s.x * FALL * calm + f * THUMB * (1 - learnt * 0.2);
  a += (Math.sin(t * 1.7) * 0.5 + Math.sin(t * 3.1 + 1) * 0.35) * GUSTS * calm * start;
  if (s.saved > 0) {
    s.saved -= dt;
    a -= s.x * 5;
    if (Math.abs(s.x) < 0.6) {
      // back on his feet, but the rest of the way is the player's
      s.saved = 0;
      s.v *= 0.15;
    }
  }
  s.v = (s.v + a * dt) * Math.exp(-(DRAG + learnt * 2.4) * dt);
  s.x += s.v * dt;
  if (Math.abs(s.x) <= 1) return false;
  s.x = Math.sign(s.x);
  s.v = -s.x * 0.5;
  s.saved = CATCH;
  s.slips++;
  return true;
}
