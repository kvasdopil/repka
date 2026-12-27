// Up, up, down, down, left, right, left, right, B, A.
import * as P from "../game/poses.js";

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
];

export function disco(g) {
  let i = 0;
  g.onKey = (code) => {
    i = code === CODE[i] ? i + 1 : code === CODE[0] ? 1 : 0;
    if (i === CODE.length) {
      i = 0;
      if (g.mode === "play") void g.scene(() => dance(g));
    }
  };
}

export async function dance(g) {
  g.egg("disco", "сельская дискотека");
  g.sound.set("disco");
  const L = g.app.cinema.look,
    people = g.cast.list.filter((a) => !a.rig.quad),
    tint = L.tint.clone();
  for (const a of people) {
    a.script = true;
    a.fire = 1;
  }
  g.cam.frame([0, 2.6, 15], [0, 2.2, -2], 46, { cut: true, aperture: 0.1 });
  g.shadow = 20;
  await g.clock.loop((dt, t) => {
    const b = Math.floor((t * 128) / 60);
    L.tint.setHSL((b * 0.21) % 1, 0.9, 0.62);
    people.forEach((a, k) => {
      const r = a.rig,
        p = (b + k) % 4 < 2 ? P.doubleBiceps(r) : P.mostMuscular(r);
      a.to(
        r.over(p, {
          hip: [Math.sin(t * 7) * 0.08, r.rest.hips.y - 0.08 - Math.abs(Math.sin(t * 7)) * 0.06, 0],
        }),
        9,
        dt,
      );
      a.pecT = 0.2;
    });
    if (Math.random() < 0.1) g.cam.shake(0.2);
    return t > 9;
  });
  L.tint.copy(tint);
  g.shadow = 13;
  for (const a of people) {
    a.script = false;
    a.fire = 0;
  }
  g.sound.set("calm");
}
