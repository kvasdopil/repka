// Somebody worth a drum roll comes in: the lens climbs from the boots to the face, and iron letters say who it is.
import { groundH } from "../world/terrain.js";
import { SHAPE } from "../game/travel.js";

/** What the announcer of a tournament would say. */
const CARD = {
  babka: ["Бабка", "Категория: тяжелее избы"],
  vnuchka: ["Внучка", "Третий курс, пятый подход"],
  zhuchka: ["Жучка", "Сто десять кило верности"],
  koshka: ["Кошка", "Гуляет сама по себе. С весом"],
  myshka: ["Мышка", "Вес мухи, хват медвежий"],
  krot: ["Крот", "Сосед снизу"],
};

/** The words of a card, for whoever has a picture of his own already. */
export async function card(g, name, hold = 1.5) {
  const { ui, sound, app } = g,
    a = g.cast[name],
    [who, title] = CARD[name],
    fire = a.fire;
  ui.hush();
  ui.shout(who, "low");
  ui.weight(title);
  sound.boom(1.1);
  sound.clank(0.8, 0.7);
  app.cinema.flash = 0.25;
  a.fire = Math.max(fire, 0.5);
  a.pecT = 0.7;
  g.cam.shake(0.5);
  await g.wait(hold);
  a.fire = fire;
  ui.weight(null);
}

/** Shown once for everybody, the first time Ded has business with them. The talk that follows has music of its own. */
export async function present(g, name) {
  g.sound.set("talk");
  const met = (g.flags.met ??= []);
  if (met.includes(name)) return;
  met.push(name);
  const { cam, film } = g,
    a = g.cast[name],
    s = a.scale,
    up = cam.portrait(),
    h = a.headAt(),
    y = a.group.position.y,
    top = h.y - y,
    far = (a.rig.quad ? 3.9 : 3.5) * s * (up ? 1.35 : 1),
    lens = (turn) => {
      const x = h.x + Math.sin(a.heading + turn) * far,
        z = h.z + Math.cos(a.heading + turn) * far;
      return [x, groundH(x, z) + 0.42 * top, z];
    },
    // from the side of his nose where nothing stands in the way
    turn =
      [0.55, -0.55, 0.85, -0.85, 1.2, -1.2, 0.3, -0.3].find((k) => film.sees(a, lens(k))) ?? 0.55,
    side = Math.sign(turn),
    from = lens(turn),
    look = a.look3;
  g.ui.hush();
  cam.frame(from, [h.x, y + top * 0.72, h.z], up ? 46 : 34, {
    cut: true,
    aperture: 0.8,
    from: {
      look: [0, -0.58 * top, 0],
      up: 0.38 * top, // the lens starts in the grass
      turn: 0.5 * side,
      back: 0.72,
      zoom: 0.8,
      roll: 0.09 * side,
    },
    over: 1.5,
    shape: SHAPE.glide,
    roll: -0.035 * side,
  });
  film.light(a, 1.7);
  g.sound.whoosh(0.7);
  await g.wait(0.5);
  a.look3 = cam.shot.pos.clone(); // eye to eye with whoever watches
  await g.wait(0.65);
  await card(g, name);
  a.look3 = look;
}
