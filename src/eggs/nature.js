// Sun, mountain and pike.
import { SUN } from "../world/sky.js";
import { SPOT } from "../world/terrain.js";
import { EVENING } from "../world/daytime.js";

export function nature(g) {
  const { ui, input } = g,
    gora = g.W.hot.gora,
    s0 = gora.scale.x,
    S = SPOT,
    moon = () => g.day.hour > EVENING + 0.6; // it hangs where the sun has set
  input.add({
    id: "sun",
    egg: "sun",
    label: () => (moon() ? "Луна" : "Солнце"),
    kind: "look",
    back: 0.5,
    at: SUN,
    h: 0,
    r: 19, // of which `back` leaves half, and that is the painted disc
    act: async () => {
      g.app.cinema.flash = 0.7;
      g.sound.ding(1);
      await ui.say(
        "ded",
        moon()
          ? "Лунный загар. Ложится ровно, рельеф не прячет."
          : "Витамин D пошёл. Прямо в дельту.",
      );
      if (g.egg("sun", "витамин D усвоен")) await g.grow(100);
    },
  });
  input.add({
    id: "gora",
    egg: "gora",
    label: "Гора",
    kind: "look",
    back: 0.35,
    at: () => gora.position.clone().setY(8),
    h: 14,
    r: 7,
    act: async () => {
      g.sound.boom(1);
      g.cam.shake(0.8);
      g.fx.hop(g.ded.group.position, 1.6);
      await g.tween(1.6, (_, u) => {
        const k = Math.sin(u * Math.PI * 4) ** 2 * (1 - u);
        gora.scale.set(s0 * (1 + k * 0.06), s0 * (1 + k * 0.1), s0 * (1 + k * 0.05));
      });
      gora.scale.setScalar(s0);
      await ui.say("gora", "Кхрррр. (Перевод: видал? Складка местности.)");
      await ui.say(
        "ded",
        "Гора опять бицепс показывает. Молодая, полмиллиона лет. Пусть радуется.",
      );
      g.egg("gora", "у горы тоже день рук");
    },
  });
  let n = 0;
  input.add({
    id: "well",
    egg: "pike",
    label: "Колодец",
    kind: "look",
    at: () => g.W.props.well.position,
    h: 1.3,
    r: 0.6,
    go: [S.well.x + 0.6, S.well.z + 3.4, 3.3],
    act: async () => {
      if (!n++)
        return ui.say(
          "ded",
          "Колодец. Глубокий. Почти как мой присед. Кажется, оттуда кто-то считает.",
        );
      g.sound.whoosh(0.7);
      const p = g.W.props.well.position;
      for (let i = 0; i < 24; i++)
        g.particles.emit({
          x: p.x,
          y: p.y + 0.6,
          z: p.z,
          vx: (Math.random() - 0.5) * 3,
          vy: 3 + Math.random() * 3,
          vz: (Math.random() - 0.5) * 3,
          g: 10,
          size: 0.05,
          life: 1,
          r: 0.4,
          gC: 0.5,
          bC: 0.55,
          al: 0.7,
        });
      await ui.say("pike", "По щучьему веленью, по твоему хотенью — ещё подход! Спину ровно!");
      await ui.say("ded", "По моему хотенью я бы прилёг. Но со щукой не спорят: у неё база.");
      if (g.egg("pike", "по щучьему веленью — плюс подход")) await g.grow(100);
    },
  });
}
