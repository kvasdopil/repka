// Draws every set and every actor once behind the title, so that shaders and buffers are ready before the first cut.
import { buildPlanet } from "../exercises/planet.js";
import { Crater } from "../story/crater.js";
import { Lair, teacup } from "../story/lair.js";
import { thing } from "../world/thing.js";

const LENS = 0.5,
  PINHOLE = 0;

/** The scene with everything in `all`, wherever the camera looks. */
function prepare(app, all, aperture) {
  const culled = [];
  for (const root of all)
    root.traverse((o) => {
      if (o.frustumCulled) culled.push(o);
    });
  for (const o of culled) o.frustumCulled = false;
  app.cinema.look.aperture = aperture;
  const ready = app.cinema.prepare();
  for (const o of culled) o.frustumCulled = true;
  return ready;
}

export async function warm(g, names) {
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
  const yard = prepare(app, [scene], LENS);
  scene.remove(...yardSets);
  // the burrow brings lamps of its own, and whoever they shine on needs shaders for that many
  const { krot } = g.cast,
    home = krot.group.position.clone(),
    eye = camera.position.clone();
  scene.add(lair.group);
  krot.group.position.copy(here);
  camera.position.set(here.x, here.y + 2, here.z + 10);
  camera.updateMatrixWorld();
  const burrow = prepare(app, [lair.group, krot.group], PINHOLE);
  scene.remove(lair.group);
  krot.group.position.copy(home);
  camera.position.copy(eye);
  shown.forEach((o, i) => {
    o.visible = before[i];
  });
  await Promise.all([yard, burrow]);
}
