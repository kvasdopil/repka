// The village disco. The boombox by the hut has chewed its tape, and a fist on the lid helps.
// Up, up, down, down, left, right, left, right, B, A starts it from anywhere.
import * as THREE from "three";
import * as P from "../game/poses.js";
import { SPOT } from "../world/terrain.js";
import { dance } from "./dance.js";

const CODE = [
    "ArrowUp",
    "ArrowUp",
    "ArrowDown",
    "ArrowDown",
    "ArrowLeft",
    "ArrowRight",
    "ArrowLeft",
    "ArrowRight",
    "KeyB",
    "KeyA",
  ],
  S = SPOT.tape;

export function disco(g) {
  let i = 0,
    n = 0;
  g.onKey = (code) => {
    i = code === CODE[i] ? i + 1 : code === CODE[0] ? 1 : 0;
    if (i === CODE.length) {
      i = 0;
      if (g.mode === "play") void g.scene(() => dance(g));
    }
  };
  g.input.add({
    id: "tape",
    label: "Магнитофон",
    kind: "use",
    at: () => g.W.props.boombox.position,
    h: 1.5,
    r: 0.9,
    go: [S.x + 2.15, S.z + 0.15, -1.64],
    act: async () => {
      if (!n++ && !g.eggs?.has("disco")) return chewed(g);
      await thump(g);
      await dance(g);
      await g.ui.say("ded", "Вот и запел. Техника как мышца: без стресса не растёт.");
    },
  });
}

/** The first try: a few bars that run down like a tired lifter. */
async function chewed(g) {
  const box = g.W.props.boombox,
    y = box.position.y + 0.75,
    up = g.cam.portrait();
  g.cam.frame([S.x - 1.1, y + 0.25, S.z + 4], [S.x + 0.2, y, S.z], up ? 62 : 36, {
    cut: true,
    aperture: 0.7,
    from: { back: 1.25 },
    over: 2.4,
  });
  g.sound.clank(0.4, 1.6);
  g.sound.chew("disco");
  await g.clock.loop((dt, t) => {
    const k = Math.max(0, 1 - t / 2.4);
    box.scale.y = 1 + 0.03 * k * Math.abs(Math.sin(t * 13 * k));
    return t > 2.6;
  });
  box.scale.y = 1;
  g.sound.creak();
  await g.ui.say(
    "ded",
    "Зажевал плёнку. Раньше её карандашом мотали. А у меня карандаш в кулаке пропадает.",
  );
  g.sound.set("calm");
}

/** The second one: his fist comes down on the corner that is dented already. */
async function thump(g) {
  const box = g.W.props.boombox,
    d = g.ded,
    r = d.rig,
    lid = new THREE.Vector3(S.x + 0.98, box.position.y + 1.42, S.z + 0.05),
    up = g.cam.portrait();
  g.cam.frame([S.x - 2.4, lid.y + 0.1, S.z + 5.6], [S.x + 1, lid.y + 0.35, S.z], up ? 66 : 40, {
    cut: true,
    aperture: 0.5,
  });
  d.script = true;
  d.group.updateMatrixWorld(true);
  const raised = r.over(P.stand(r), {
      hR: [-0.34, r.rest.armR.y + 0.42, 0.02],
      eR: [-1, 0.1, -0.3],
      chest: [-0.18, -0.25, 0],
      fist: 1,
    }),
    struck = r.over(P.stand(r), {
      hip: [0, r.rest.hips.y - 0.1, 0.08],
      spine: [0.28, 0, 0],
      chest: [0.24, 0.2, 0],
      hR: d.group.worldToLocal(lid.clone()).toArray(),
      eR: [-1, 0.25, -0.2],
      fist: 1,
    });
  d.strain = 0.6;
  await g.clock.loop((dt, t) => (d.to(raised, 8, dt), t > 0.6));
  g.sound.whoosh(0.8);
  await g.clock.loop((dt, t) => (d.to(struck, 26, dt), t > 0.14));
  g.sound.clank(1, 0.7);
  g.sound.thud(1);
  g.cam.shake(0.7);
  g.particles.dust(lid, 16, 0.8);
  g.fx.hop(box.position, 1.2);
  await g.clock.loop((dt, t) => {
    d.to(struck, 20, dt);
    box.scale.y = 1 - 0.09 * Math.exp(-t * 7) * Math.cos(t * 30);
    return t > 0.55;
  });
  box.scale.y = 1;
  d.strain = 0;
  d.script = false;
}
