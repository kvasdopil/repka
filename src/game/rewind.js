// Picks a scene up in the middle: plays it again behind the poster, muted and in a hurry, up to the set where the player left.
import { checkpoint } from "./save.js";

const HURRY = 12;

export async function rewind(g, at) {
  const { app, ui, sound } = g,
    h = g.input.hots.find((x) => x.id === at.id);
  if (!h?.when()) return;
  checkpoint(g, at); // should this be interrupted as well
  g.rewinding = true;
  sound.hush(true);
  ui.auto = 1;
  ui.hurry = true;
  app.speed = HURRY;
  // the tale may have run on into the next scene, and that is far enough as well
  const there = () => !!g.at && (g.at.id !== at.id || g.at.reps >= at.reps);
  await Promise.race([
    g.use(h),
    g.clock.until(() => {
      if (there()) return true;
      if (g.at) ui.progress(g.at.reps / at.reps);
      return false;
    }),
  ]);
  app.speed = 1;
  ui.hurry = false;
  ui.auto = 0;
  g.rewinding = false;
  sound.hush(false);
}
