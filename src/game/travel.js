// How a camera travels while a shot lasts. A shot is composed for its end, where the player has to read it;
// `from` says how the lens comes there, so that a move never spoils a frame that has been tried.
import { calm } from "../engine/calm.js";

const mix = (a, b, k) => a + (b - a) * k,
  tan = (fov) => Math.tan((fov * Math.PI) / 360);

/** Shapes of a move: comes to rest, starts and ends at rest, hits at once, never stops. */
export const SHAPE = {
  settle: (u) => 1 - (1 - u) ** 3,
  glide: (u) => u * u * (3 - 2 * u),
  whip: (u) => 1 - (1 - u) ** 6,
  even: (u) => u,
};

/** Where a lens stands, as an angle, a distance and a height around what it looks at. */
const polar = (pos, at) => ({
  a: Math.atan2(pos.x - at.x, pos.z - at.z),
  r: Math.hypot(pos.x - at.x, pos.z - at.z),
  y: pos.y - at.y,
});

/**
 * Puts the camera of `shot` into `pos` and `at`, `s` seconds after it began; returns [fov, roll].
 * `from` counts from the end of the move: `back` times the distance, `turn` radians around, `up` metres higher,
 * `look` metres beside what it ends on, `zoom` times the angle of the lens, `roll` radians of tilt. `vertigo` keeps
 * the size of what it looks at while the distance changes. `pos` and `at` in it are places in the yard instead.
 */
export function travel(shot, s, pos, at) {
  const { from, over = 4, shape = SHAPE.settle, roll = 0 } = shot;
  pos.copy(shot.pos);
  at.copy(shot.at);
  if (!from) return [shot.fov, calm.matches ? 0 : roll];
  // people who asked for less motion see the last quarter of every move, and nothing tilts
  const left = (1 - shape(Math.min(1, s / over))) * (calm.matches ? 0.25 : 1);
  const end = polar(shot.pos, shot.at),
    look = from.at ?? shot.at.toArray().map((v, i) => v + (from.look?.[i] ?? 0)),
    start = from.pos
      ? polar(
          { x: from.pos[0], y: from.pos[1], z: from.pos[2] },
          { x: look[0], y: look[1], z: look[2] },
        )
      : { a: end.a + (from.turn ?? 0), r: end.r * (from.back ?? 1), y: end.y + (from.up ?? 0) };
  at.set(...shot.at.toArray().map((v, i) => mix(v, look[i], left)));
  const a = end.a + Math.atan2(Math.sin(start.a - end.a), Math.cos(start.a - end.a)) * left, // the short way round
    r = mix(end.r, start.r, left);
  pos.set(at.x + Math.sin(a) * r, at.y + mix(end.y, start.y, left), at.z + Math.cos(a) * r);
  const fov = from.vertigo
    ? (Math.atan((tan(shot.fov) * shot.pos.distanceTo(shot.at)) / pos.distanceTo(at)) * 360) /
      Math.PI
    : shot.fov * mix(1, from.zoom ?? 1, left);
  return [fov, calm.matches ? 0 : mix(roll, from.roll ?? roll, left)];
}
