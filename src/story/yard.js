// Things to touch: quest items, the turnip and everything that deserves a remark.
import { SPOT } from "../world/terrain.js";
import { finale } from "./finale.js";
import { firstPull } from "./intro.js";

const one = (list) => {
  let i = 0;
  return () => list[i++ % list.length];
};

export function yard(g) {
  const { ui, input } = g,
    W = g.W,
    P = W.props,
    at =
      (o, dy = 0) =>
      () => {
        const p = o.position.clone();
        p.y += dy;
        return p;
      };
  const ded = (t) => ui.say("ded", t);

  // the turnip
  const turnip = one([
    "Ещё не всех собрал. Одному её не взять, проверено спиной.",
    "Репка смотрит на меня. Я на неё. Напряжение, как в день ног.",
    "Не время. Сначала люди. Потом овощи.",
  ]);
  input.add({
    id: "turnip",
    label: "Репка",
    kind: "use",
    at: at(W.turnip),
    h: 1.1,
    r: 0.8,
    go: [-1.7, 2.1, -1.0],
    act: async () => {
      const q = g.flags.quest;
      if (!q) return firstPull(g);
      if (q === "final") return finale(g);
      await ded(turnip());
    },
  });

  /** What he bends over, from the grass, and he himself behind it. */
  const close = (o) => {
    const p = o.position,
      h = g.ded.headAt(),
      d = p.clone().sub(h).setY(0).normalize(),
      up = g.cam.portrait(),
      far = up ? 2.6 : 2.1,
      side = [0.5, -0.5, 1, -1, 1.5, -1.5].find((k) => !g.cam.walls(...spot(k))) ?? 0.5;
    function spot(k) {
      const a = Math.atan2(d.x, d.z) + k;
      return [p.x + Math.sin(a) * far, p.z + Math.cos(a) * far];
    }
    const [x, z] = spot(side);
    g.cam.frame([x, g.h(x, z) + 0.4, z], [p.x, p.y + 0.35, p.z], up ? 58 : 38, {
      cut: true,
      aperture: 1,
      from: { back: 1.5, turn: 0.4 * side, zoom: 1.1 },
      over: 1.3,
    });
    Object.assign(g.cam.shot, { key: 1.2, shadow: 6 });
  };

  // things people ask for
  const item = (id, label, o, go, hint, take, ready, next) =>
    input.add({
      id,
      label,
      kind: "use",
      at: at(o),
      h: 0.4,
      r: 0.45,
      when: () => o.visible,
      go,
      act: async () => {
        if (!ready()) return ded(hint);
        close(o);
        await g.wait(1.1);
        await take();
        o.visible = false;
        g.sound.whoosh(0.6);
        ui.give(id);
        ui.goal(next);
      },
    });
  item(
    "bone",
    "Кость",
    P.bone,
    [9.2, 4.4, 2.4],
    "Кость какая-то. Чья — неясно. Пусть лежит, пока хозяин не объявится.",
    async () => {
      g.sound.creak();
      const y = P.bone.position.y;
      await g.tween(0.8, (k) => {
        P.bone.position.y = y + k * 0.35;
        P.bone.rotation.y += 0.02;
      });
      g.fx.impact(P.bone.position.clone().setY(y), 0.4, 0.8);
      g.sound.crack(0.7);
      await ded("Мамонт. Вот кто сушился правильно: десять тысяч лет и ни грамма жира.");
    },
    () => g.flags.boneAsked,
    "Отнеси кость Жучке",
  );
  item(
    "cream",
    "Крынка сметаны",
    P.cream,
    [SPOT.izba.x + 1.9, -3.6, 2.6], // on the other side Babka stands at her press
    "Бабкина сметана. Без уважительной причины не трогаю. Рука дорога.",
    async () => {
      await ded("Крынка с напёрсток. Скажу Бабке, что мыши. Лишь бы мышь не услышала.");
    },
    () => g.flags.creamAsked,
    "Отнеси сметану Кошке",
  );
  item(
    "chalk",
    "Мешочек магнезии",
    P.chalk,
    [SPOT.sword.x - 2.0, SPOT.sword.z + 1.8, 2.3],
    "Мешочек. Белый, без подписи. Чихнёшь — и ты на соревнованиях по гимнастике.",
    async () => {
      await ded("Магнезия. Хлопнул — и сразу верится в себя.");
      g.particles.dust(P.chalk.position, 22, 0.8, [0.8, 0.78, 0.74]);
    },
    () => g.flags.chalkAsked,
    "Верни магнезию Внучке",
  );
  item(
    "cheese",
    "Сыр",
    P.cheese,
    [SPOT.barn.x - 1.2, -4.6, 2.9],
    "Бесплатный сыр. А мышеловки нет. Видимо, мышь её отжала.",
    async () => {
      await ded("Маасдам. Весь в дырках: вес сгонял перед взвешиванием.");
    },
    () => g.flags.cheeseAsked,
    "Сыр при тебе. Вызови Мышку на реванш",
  );

  // remarks
  const look = (id, label, pos, h, r, go, lines, extra) => {
    const next = one(lines);
    input.add({
      id,
      label,
      kind: "look",
      at: pos,
      h,
      r,
      go,
      back: 0.15,
      act: async () => {
        extra?.();
        await ded(next());
      },
    });
  };
  const S = SPOT,
    ground = (x, z, y = 0) => {
      const p = S.turnip.clone();
      p.set(x, g.h(x, z) + y, z);
      return () => p;
    };
  look(
    "door",
    "Дверь избы",
    ground(S.izba.x + 0.35, S.izba.z + 1.8),
    1.3,
    0.5,
    [S.izba.x + 1.2, -3.6, 3.0],
    [
      "Дверь для обычных людей. Мы заходим через крышу.",
      "Последний раз проходил боком. В семнадцатом веке.",
    ],
  );
  look(
    "barn",
    "Амбар",
    ground(S.barn.x - 0.4, S.barn.z + 2.0),
    2.0,
    0.9,
    [S.barn.x - 1.0, -5.0, 3.1],
    [
      "Амбар. Тут у нас сушка. В смысле, сено.",
      "По амбару помели, по сусекам поскребли. Кто-то круглый и дерзкий получился.",
    ],
  );
  look(
    "bench",
    "Лавка",
    () => P.bench.position,
    0.4,
    0.7,
    [S.bench.x - 0.7, -3.7, 1.75], // between the guests' barbell and Vnuchka
    [
      "Лавка. Держит до сорока кило. Я на неё смотрю, а она уже скрипит.",
      "Сел разок. Теперь это две лавки.",
    ],
    () => g.sound.creak(),
  );
  look(
    "spare",
    "Штанга для гостей",
    () => W.spare.position,
    0.8,
    0.9,
    [6.0, -0.4, 2.6],
    ["Гостевая. Гости после неё обычно лежат.", "Сто сорок. Бабка ею тесто раскатывает."],
  );
  look(
    "kennel",
    "Будка",
    () => P.kennel.position,
    0.8,
    0.7,
    [S.kennel.x + 1.3, -2.2, -2.9], // on the other side stands Zhuchka
    ["Будка Жучки. Она в неё кладёт одну лапу. Символически."],
  );
  look(
    "stump",
    "Пень",
    () => P.stump.position,
    0.6,
    0.6,
    [S.stump.x + 1.9, S.stump.z + 1.2, -2.2],
    ["Пень. Стол для серьёзных разговоров.", "Годовых колец двести. Жим лёжа двести. Совпадение?"],
  );
}
