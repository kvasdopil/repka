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
    egg: "disco",
    label: "Магнитофон",
    kind: "use",
    at: () => g.W.props.boombox.position,
    h: 0.5,
    r: 0.45,
    // a step behind it: the sun of the morning is low, and from the front he would stand in its light
    go: [S.x - 1.19, S.z - 0.43, Math.PI / 2 - 0.37],
    act: async () => {
      if (!n++ && !g.eggs?.has("disco")) return chewed(g);
      await thump(g);
      if (!(await dance(g))) return;
      await g.ui.say("ded", "Вот и запел. Техника как мышца: без стресса не растёт.");
    },
  });
}

/** The first try: a few bars that run down like a tired lifter. */
async function chewed(g) {
  const box = g.W.props.boombox,
    y = box.position.y + 0.28,
    up = g.cam.portrait();
  g.cam.frame([S.x + 0.7, y + 0.2, S.z + 1.9], [S.x - 0.05, y, S.z], up ? 62 : 36, {
    cut: true,
    aperture: 0.7,
    from: { back: 1.25 },
    over: 2.4,
  });
  await g.sound.unpack("disco");
  g.sound.clank(0.4, 1.6);
  g.sound.chew("disco");
  g.sound.pack("disco"); // what plays already plays on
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

/** The second one: he bends down to it, and his fist comes down on the lid. */
async function thump(g) {
  const box = g.W.props.boombox,
    d = g.ded,
    r = d.rig,
    lid = box.localToWorld(new THREE.Vector3(-0.24, 0.48, 0.02)),
    up = g.cam.portrait();
  g.cam.frame([S.x + 2, lid.y + 0.3, S.z + 5.2], [S.x - 0.6, lid.y + 0.95, S.z], up ? 68 : 46, {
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
      hip: [0, r.rest.hips.y - 0.26, -0.06],
      spine: [0.5, 0, 0],
      chest: [0.36, 0.2, 0],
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
  g.sound.rundown(1.1); // the whole village feels it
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
