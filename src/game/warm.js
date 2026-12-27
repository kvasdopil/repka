// Draws every set and every actor once behind the title, so that shaders and buffers are ready before the first cut.
import * as THREE from "three";
import { buildPlanet } from "../exercises/planet.js";
import { Lair } from "../story/lair.js";

export function warm(g, names) {
  const { scene, camera, cinema, sun } = g.app;
  const planet = buildPlanet(),
    lair = new Lair(g);
  g.sets = { planet, lair };
  const people = names.map((n) => g.cast[n]),
    shown = people.flatMap((a) => [a.group, ...(a.glow ?? [])]),
    before = shown.map((o) => o.visible),
    culled = [];
  const here = new THREE.Vector3();
  g.particles.dust(here, 2);
  g.particles.sparks(here, 2);
  g.particles.update(0);
  g.decals.put(here.set(0, -40, 0), 0.1, 1, 0.1, 0);
  for (const o of shown) o.visible = true;
  // the burrow brings its own lamps, and every material needs a version for that many lights
  for (const sets of [[planet, lair.group], [planet], []]) {
    if (sets.length) scene.add(...sets);
    scene.traverse((o) => {
      if (o.frustumCulled) {
        o.frustumCulled = false;
        culled.push(o);
      }
    });
    cinema.render(scene, camera, sun, 0);
    for (const s of sets) scene.remove(s);
  }
  for (const o of culled) o.frustumCulled = true;
  shown.forEach((o, i) => {
    o.visible = before[i];
  });
}
