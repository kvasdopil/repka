// A silly goose behind the fence. Not that silly; look at the wings.
import * as P from "../game/poses.js";

export function goose(g) {
  const a = g.cast.enter("gus", { x: 7.7, z: -7.1, face: -0.2 }),
    w = g.cast.w.gus;
  let n = 0;
  w.idle = P.lats(a.rig);
  g.input.add({
    id: "gus",
    egg: "goose",
    label: "Гусь",
    kind: "talk",
    at: () => a.group.position,
    h: 1.7 * a.scale,
    r: 0.5,
    go: [6.2, -5.2, 2.5],
    act: async () => {
      g.meet(g.ded, a);
      g.sound.whoosh(0.6);
      a.jaw = 1;
      w.idle = P.doubleBiceps(a.rig);
      a.pecT = 1.2;
      if (!n++) {
        await g.ui.say("gus", "Га.");
        await g.ui.say("ded", "Глупый гусь.");
        await g.ui.say("gus", "Га-га. (Перевод: глупый, зато жму два своих. А ты?)");
        g.egg("goose", "глупый гусь с умной программой");
      } else
        await g.ui.say(
          "gus",
          [
            "Га. (Перевод: спина — это крылья для тех, кто не гусь.)",
            "Га! (Перевод: лапки перепончатые, хват железный.)",
          ][n % 2],
        );
      w.idle = P.lats(a.rig);
      g.part(g.ded, a);
    },
  });
}
