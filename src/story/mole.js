// The neighbour from below comes up after his ceiling. The cup is still in his fist.
import * as P from "../game/poses.js";
import { v } from "../kit/random.js";
import { SPOT } from "../world/terrain.js";
import { teacup } from "./lair.js";

const SEAT = [-11.2, 6.2];

/** Out of the hole in a high arc, onto his backside, and back to his tea. */
export async function mole(g) {
  const { cam, cast, fx, particles, sound } = g,
    k = cast.enter("krot", { x: SPOT.turnip.x - 4, z: SPOT.turnip.z + 2.6, face: 0.55 }),
    r = k.rig,
    from = k.group.position.clone(),
    [x, z] = SEAT,
    to = v(x, g.h(x, z), z),
    cup = teacup();
  let sip = 0,
    flying = true;
  k.script = true;
  k.fire = 0;
  k.strain = 0;
  cup.scale.setScalar(1.3);
  g.app.scene.add(cup);
  g.tick.add((dt, t) => {
    sip = flying ? 0 : Math.max(0, Math.sin(t * 0.8)) ** 4;
    const p = r.over(P.sit(r, { y: 0.3 }), {
      hL: [0.62, 0.62, 0.34],
      head: [-0.1 - sip * 0.15, 0.1, 0],
      fist: 1,
    });
    r.grip(
      p,
      "R",
      [-0.2 + sip * 0.06, r.rest.armL.y - 0.61 + sip * 0.2, 0.62 - sip * 0.17],
      [0, 1, 0],
      [1, 0.1, 0.35],
    );
    k.to(p, 9, dt);
    const f = k.group.localToWorld(r.fist("R"));
    cup.position.copy(f);
    cup.quaternion.copy(k.group.quaternion);
    cup.translateX(-0.1).rotateZ(-sip * 0.3); // by the ear
    if (Math.random() < 0.1) particles.steam({ x: f.x, y: f.y + 0.8, z: f.z }, 1);
  });
  sound.whoosh(0.8);
  particles.dust(from, 14, 1.2);
  await g.tween(
    1.15,
    (_, u) => {
      k.group.position.lerpVectors(from, to, u);
      k.group.position.y += Math.sin(u * Math.PI) * 5.5;
      k.group.rotation.set(-u * Math.PI * 2, 0.55, 0);
    },
    (u) => u,
  );
  k.group.rotation.set(0, 0.55, 0);
  flying = false;
  fx.impact(to, 0.9, 2);
  cam.shake(0.3);
  return k;
}
