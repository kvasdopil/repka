// The neighbour from below comes up after his ceiling. The cup is still in his fist.
import { OFF } from "../engine/rig.js";
import { leap } from "../game/leap.js";
import * as P from "../game/poses.js";
import { v } from "../kit/random.js";
import { SPOT } from "../world/terrain.js";
import { teacup } from "./lair.js";

const SEAT = [-11.2, 6.2],
  /** How high his hips are when he sits on the grass. */
  SOFA = 0.3;

/** Legs and the free arm look for something to hold on to. */
function paddle(r, p, t) {
  const { armL, footL } = r.rest,
    row = (k) => Math.sin(t * 14 + k);
  p.set([armL.x + 0.5, armL.y + 0.1 + 0.25 * row(0), 0.1 + 0.3 * row(1.6)], OFF.hL);
  for (const [k, x] of [
    ["fL", 1],
    ["fR", -1],
  ])
    p.set([x * (footL.x + 0.16), 0.24 + 0.14 * x * row(1), 0.5 + 0.14 * x * row(2.6)], OFF[k]);
}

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
    sunk = 0,
    flying = true;
  k.script = true;
  k.fire = 0;
  k.strain = 0;
  cup.scale.setScalar(1.3);
  g.app.scene.add(cup);
  g.tick.add((dt, t) => {
    sip = flying ? 0 : Math.max(0, Math.sin(t * 0.8)) ** 4;
    const p = r.over(P.sit(r, { y: SOFA - sunk * 0.1 }), {
      hL: [0.62, 0.62, 0.34],
      head: [-0.1 - sip * 0.15 + sunk * 0.3, 0.1, 0],
      fist: 1,
    });
    if (flying) paddle(r, p, t); // everything but the arm with the cup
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
  await leap(g, k, {
    to,
    time: 1.25,
    high: 2.5,
    spin: -1,
    pose: () => P.sit(r, { y: SOFA }),
    act: () => {}, // the tea sees to that
  });
  flying = false;
  void g.tween(0.7, (_, u) => {
    sunk = Math.exp(-u * 5) * Math.cos(u * 11);
  });
  fx.impact(to, 0.9, 2);
  cam.shake(0.3);
  return k;
}
