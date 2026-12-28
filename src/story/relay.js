// The strength goes up the chain, from the mouse to the old man: a close-up, a beat and a flame for each.
import { damp } from "../engine/rig.js";
import { timing } from "../exercises/minigames.js";

/** The refrain of the tale is the order of the lifts, last one first. */
const LINKS = [
  ["myshka", "Мышка за кошку!", "Жми в раскалённой дуге. Сорок один килограмм, и все решают"],
  ["koshka", "Кошка за Жучку!", "Она не с вами. Она за вас"],
  ["zhuchka", "Жучка за внучку!", "Гав. (Перевод: держу зубами, говорить не могу)"],
  ["vnuchka", "Внучка за бабку!", "Поясница нейтральная. Лицо тоже"],
  ["babka", "Бабка за дедку!", "Сковородки звенят — значит, лопатки вместе"],
  ["ded", "Дедка за репку!", "День спины. Последний повтор"],
];

/** Half a face is under the gauge if it sits in the middle, so he goes to the upper half of the picture. */
export function look(g, a, cut) {
  const upright = g.cam.portrait();
  // the mouse has a face only from the front and over her fists, and that is where the cat stands: she steps out for one shot
  const mouse = a.name === "myshka",
    o = mouse
      ? { dist: 3.2, up: 1.5, chest: 0.3 }
      : { dist: a.rig.quad ? 3.1 : 3, up: -0.2, chest: 0.32 };
  g.cast.koshka.group.visible = !mouse;
  // along the front of the chain only: a camera that changes sides flies through somebody
  g.cam.face(a, { cut, side: 1, stay: true, ...o, ...(upright && { chest: 0.2 }) });
  g.cam.speed = 7;
  // each of them leans the horizon the other way
  const i = LINKS.findIndex(([n]) => n === a.name);
  g.cam.shot.roll = (i % 2 ? 1 : -1) * (0.02 + i * 0.006);
}

export async function relay(g, c) {
  const { cast, fx, particles, sound, cam } = g,
    waist = (a) => a.at("hips");
  c.k = 0.2;
  for (const [i, [n, title, tip]] of LINKS.entries()) {
    const a = cast[n],
      next = LINKS[i + 1]?.[0];
    look(g, a, !i);
    a.fire = 0.5;
    sound.set("workout", (i + 1) / LINKS.length);
    await timing(g, title, tip, {
      hits: 1,
      of: [i, LINKS.length],
      speed: 2.3 + i * 0.2,
      width: 0.85,
      tick: (_, kick, dt) => {
        c.jolt[n] = damp(c.jolt[n] ?? 0, 0.25 + kick * 0.5, 9, dt);
      },
      onHit: () => {
        sound.clank(0.8, 0.8 + i * 0.09);
        sound.boom(0.45 + i * 0.1);
      },
    });
    // he gives everything he has, and it runs on along the belt of whoever is in front
    a.fire = 1.25;
    a.pecT = 0.5;
    fx.rage(0.2 + i * 0.13);
    cam.shake(0.45 + i * 0.09);
    fx.hop(a.group.position, 1 + i * 0.25);
    particles.dust(a.group.position, 12, 0.7);
    const from = waist(a),
      to = next ? waist(cast[next]) : g.W.turnip.position.clone();
    const k0 = c.k,
      lift0 = c.lift;
    await g.tween(0.5, (k, u) => {
      c.jolt[n] = 0.7 - 0.35 * u;
      c.k = k0 + 0.09 * k;
      c.lift = lift0 + 0.04 * k;
    });
    if (next) look(g, cast[next], !i);
    await g.tween(0.32, (k) => {
      const p = from.clone().lerp(to, k);
      particles.sparks(p, 5, 0.35);
      particles.ember(p, 0.25, 2);
    });
    c.jolt[n] = 0.12;
  }
}
