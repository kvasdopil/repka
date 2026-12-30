// Walking up to somebody and talking, plus who says what before their turn comes.
import { clamp } from "../engine/rig.js";

const LABEL = {
  babka: "Бабка",
  vnuchka: "Внучка",
  zhuchka: "Жучка",
  koshka: "Кошка",
  myshka: "Мышка",
};

/** A comfortable distance in front of someone, on their open side. */
function before(g, a) {
  const p = a.group.position,
    d = 1.15 + a.scale * 0.75 + g.ded.scale * 0.3 + (a.rig.quad ? 1.3 : 0),
    inChain = Math.abs(a.heading + Math.PI / 2) < 0.05 && Math.abs(p.z - 1) < 0.05;
  const h = inChain ? 0 : a.heading,
    x = clamp(p.x + Math.sin(h) * d, -17.5, 19.5),
    z = clamp(p.z + Math.cos(h) * d, -6.8, 6.0);
  return [x, z, Math.atan2(p.x - x, p.z - z)];
}

export function person(g, name, act) {
  const a = g.cast[name];
  g.input.add({
    id: name,
    label: LABEL[name],
    kind: "talk",
    at: () => a.group.position,
    h: a.rig.quad ? 1.5 : 1.75 * a.scale,
    r: 0.55 * a.scale,
    when: () => a.group.visible,
    awaited: () => !g.ui.team.includes(name),
    go: () => before(g, a),
    act: async () => {
      g.meet(g.ded, a);
      a.busy = true;
      await act(a);
      a.busy = false;
      g.part(g.ded, a);
    },
  });
}

/** Small talk for those already in the chain. */
export const CHAIN_TALK = {
  babka: [
    "Я держу. Ты не отвлекайся.",
    "Опара за час выросла вдвое. Вот у кого прогрессия, учись.",
    "Дед, шапку надень. Протеин выдует.",
  ],
  vnuchka: [
    "Я тут постою. В напряжении. Статика — тоже нагрузка.",
    "Магнезию не трогай. Она именная.",
    "Из академа не звонили? Скажи, что я на массе.",
  ],
  zhuchka: [
    "Гав. (Перевод: погладь широчайшую.)",
    "Гав-гав. (Перевод: кость была так себе. Но спасибо.)",
  ],
  koshka: ["Я не с вами. Я рядом.", "Девять жизней. И все — день ног."],
  myshka: ["Сыр был хороший. Вспоминаю его каждый подход.", "Тяните. Я подстрахую."],
};
