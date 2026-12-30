// The kettlebell in the stone, the golden egg and the sign by the hut.
import { SPOT } from "../world/terrain.js";

export function iron(g) {
  const { ui, input } = g,
    P = g.W.props,
    S = SPOT;
  let tries = 0;
  input.add({
    id: "sword",
    egg: "sword",
    label: "Гиря в камне",
    kind: "use",
    at: () => P.stone.position,
    h: 1.3,
    r: 0.6,
    back: 0.1,
    go: [S.sword.x - 1.5, S.sword.z + 1.9, 2.4],
    act: async () => {
      if (g.eggs?.has("sword"))
        return ui.say("ded", "Уже достал. Теперь она моя, а я, выходит, король.");
      if (ui.test < 4500) {
        g.sound.creak();
        g.ded.strain = 1;
        await g.wait(0.9);
        g.ded.strain = 0;
        return ui.say(
          "ded",
          [
            "Сидит крепко. «Кто достанет — тому и грядка». Рано мне.",
            "Не идёт. Тестостерона маловато. Надо четыре с половиной тысячи.",
            "Артур, говорят, одной рукой вытащил. Про лямки почему-то молчат.",
          ][tries++ % 3],
        );
      }
      const y = P.sword.position.y;
      g.ded.strain = 1;
      g.ded.fire = 1;
      g.sound.creak();
      await g.tween(1.2, (k) => {
        P.sword.position.y = y + k * 1.5;
      });
      g.fx.impact(P.stone.position.clone(), 1, 2);
      g.sound.ding(1);
      g.ded.strain = 0;
      g.ded.fire = 0;
      await ui.say("ded", "Ого. Лёгкая. Значит, я теперь законный король этой грядки.");
      g.egg("sword", "Экскалибур, четыре пуда, цельнолитой");
    },
  });
  input.add({
    id: "ryaba",
    egg: "ryaba",
    label: "Золотая гиря",
    kind: "look",
    at: () => P.goldBell.position,
    h: 0.6,
    r: 0.4,
    go: [S.barn.x + 1.2, -4.6, 2.5],
    act: async () => {
      g.sound.ding(1.2);
      await ui.say(
        "ded",
        "Снесла Ряба гирю. Не простую, а золотую. Дед бил — не разбил. Баба била — не разбила. Мышка бежала, хвостиком — на сорок повторений.",
      );
      g.egg("ryaba", "курочка Ряба на массе");
    },
  });
  input.add({
    id: "sign",
    egg: "ilya",
    label: "Табличка",
    kind: "look",
    at: () => P.sign.position,
    h: 1.1,
    r: 0.5,
    go: [S.izba.x + 5.0, -4.8, -1.67],
    act: async () => {
      // the writing itself: from the side, because Grandma stands right in front of it
      const { x, y, z } = P.sign.position,
        upright = g.cam.portrait();
      g.ded.group.visible = false;
      g.cam.frame([x + 1.2, y + 0.95, z + 1.05], [x, y + 0.72, z], upright ? 74 : 42, {
        cut: true,
        aperture: 0.2,
      });
      await ui
        .say(
          "ded",
          "«Тридцать три года на печи — и сразу рабочий вес». Илья писал, из Мурома. Вот что значит не пропускать восстановление.",
        )
        .finally(() => (g.ded.group.visible = true));
      g.egg("ilya", "Илья Муромец, восстановление 33 года");
    },
  });
}
