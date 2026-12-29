// At the left edge of the yard the lens sits down and looks past Ded at the sun. From anywhere else it is outside the
// frame, and what nobody can see nobody clicks.
import { sstep } from "../world/terrain.js";

const DEG = Math.PI / 180,
  /** Where the lens looks, on which side of the axis Ded stands and how far away, in degrees and metres. */
  LYING = { yaw: -21, pitch: 7.5, ded: -14, back: 8.6 },
  /** Held upright the frame is narrow and the goal hangs lower. Further round, Myshka would stand in front of Ded. */
  UPRIGHT = { yaw: -28, pitch: 9, ded: -23, back: 10.8 },
  HIGH = 1.25;

/** Bends the lens of the yard, `pos` and `at`, towards the sun as `p` comes to the fence. */
export function sunward(p, upright, pos, at) {
  const k = sstep(15.2, 17.2, -p.x);
  if (!k) return;
  const { yaw, pitch, ded, back } = upright ? UPRIGHT : LYING,
    z = p.z * 0.6 + back, // as in the rest of the yard: he comes closer, the lens gives way
    x = p.x - Math.tan(ded * DEG) * (z - p.z),
    far = z - p.z;
  const mix = (v, a, b, c) => v.set(v.x + (a - v.x) * k, v.y + (b - v.y) * k, v.z + (c - v.z) * k);
  mix(pos, x, HIGH, z);
  mix(
    at,
    x + Math.tan(yaw * DEG) * far,
    HIGH + (Math.tan(pitch * DEG) * far) / Math.cos(yaw * DEG),
    p.z,
  );
}
