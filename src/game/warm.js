// Draws every set and every actor once behind the title, so that shaders and buffers are ready before the first cut.
import { buildPlanet } from "../exercises/planet.js";
import { Crater } from "../story/crater.js";
import { Lair, teacup } from "../story/lair.js";
import { thing } from "../world/thing.js";

const LENS = 0.5,
  PINHOLE = 0;

/** What part of all the shaders the yard needs; the rest is for the burrow. */
const YARD = 0.65;

/** The scene with everything in `all`, wherever the camera looks. */
export async function prepare(app, all, aperture, jobs, tick) {
  const culled = [];
  for (const root of all)
    root.traverse((o) => {
      if (o.frustumCulled) culled.push(o);
    });
  for (const o of culled) o.frustumCulled = false;
  app.cinema.look.aperture = aperture;
  app.sun.shadow.autoUpdate = true; // in the middle of the game this may be a frame without, and the shaders of shadows would be missed
  await app.cinema.prepare(jobs, tick);
  for (const o of culled) o.frustumCulled = true;
}

/** `tick` hears how far it is, from 0 to 1. */
export async function warm(g, names, tick) {
  const { app } = g,
    { scene, camera } = app;
  const planet = buildPlanet(),
    lair = new Lair(g, await thing("kreslo", { clearcoat: 0.45, clearcoatRoughness: 0.3 })),
    crater = new Crater(g),
    cup = teacup(), // the mole brings his into the yard
    yardSets = [planet, crater.group, cup];
  g.sets = { planet, lair, crater };
  const people = names.map((n) => g.cast[n]),
    shown = people.flatMap((a) => [a.group, ...(a.glow ?? [])]),
    before = shown.map((o) => o.visible),
    here = lair.group.position.clone();
  g.particles.dust(here, 2);
  g.particles.sparks(here, 2);
  g.particles.update(0);
  g.decals.put(here, 0.1, 1, 0.1, 0);
  for (const o of shown) o.visible = true;
  scene.add(...yardSets);
  // half of the work is to write a shader, the other half is what the card makes of it, and that goes on at the same time
  const jobs = [];
  let written = 0,
    heard = 0,
    built = 0,
    far = 0;
  const tell = () => {
    far = Math.max(far, (written * (1 + built / (jobs.length || 1))) / 2);
    tick(far);
  };
  const wrote = (k) => {
    written = k;
    for (; heard < jobs.length; heard++)
      jobs[heard].then(
        () => {
          built++;
          tell();
        },
        () => {}, // whoever waits for all of them below will hear it
      );
    tell();
  };
  await prepare(app, [scene], LENS, jobs, (k) => wrote(k * YARD));
  scene.remove(...yardSets);
  // the burrow brings lamps of its own, and whoever they shine on needs shaders for that many
  const { krot } = g.cast,
    home = krot.group.position.clone(),
    eye = camera.position.clone();
  scene.add(lair.group);
  krot.group.position.copy(here);
  camera.position.set(here.x, here.y + 2, here.z + 10);
  camera.updateMatrixWorld();
  await prepare(app, [lair.group, krot.group], PINHOLE, jobs, (k) => wrote(YARD + k * (1 - YARD)));
  scene.remove(lair.group);
  krot.group.position.copy(home);
  camera.position.copy(eye);
  shown.forEach((o, i) => {
    o.visible = before[i];
  });
  await Promise.all(jobs);
}
