// He rolled away from everybody, and now he rolls through the yard on cardio.
import * as P from "../game/poses.js";

export function kolobok(g) {
  const a = g.cast.kolobok,
    Z = 4.9;
  let wait = 55,
    x = 0,
    on = false,
    stop = false;
  const start = () => {
    on = true;
    x = 19;
    g.cast.enter("kolobok", { x, z: Z, face: -Math.PI / 2 });
    a.script = true;
    a.snap(P.sit(a.rig, { y: 0.5 }));
  };
  g.tick.add((dt) => {
    if (!on) {
      if (g.mode === "play" && (wait -= dt) < 0) start();
      return;
    }
    if (stop) return;
    x -= dt * 3.1;
    a.group.position.set(x, g.h(x, Z) + 0.12 + Math.abs(Math.sin(x * 2)) * 0.06, Z);
    a.group.rotation.set(0, -Math.PI / 2, 0);
    a.group.rotateX(-x * 1.9);
    if (Math.random() < 0.3) g.particles.dust(a.group.position, 1, 0.4);
    if (x < -18) {
      on = false;
      wait = 70;
      g.cast.hide("kolobok");
      a.script = false;
    }
  });
  g.input.add({
    id: "kolobok",
    label: "Колобок",
    kind: "talk",
    at: () => a.group.position,
    h: 0.9,
    r: 0.8,
    when: () => on,
    act: async () => {
      stop = true;
      a.group.rotation.set(0, 0.2, 0);
      a.heading = 0.2;
      a.snap(P.lats(a.rig));
      a.group.position.y = g.h(x, Z);
      g.sound.thud(0.8);
      a.script = false;
      g.cast.w.kolobok.place(x, Z, 0.2);
      g.ded.look3 = a.headAt();
      await g.ui.say("kolobok", "Я от бабушки ушёл, я от дедушки ушёл!");
      await g.ui.say("ded", "От углеводов не уйдёшь. Ты сам углевод.");
      await g.ui.say("kolobok", "…Я на сложных!");
      g.egg("kolobok", "сложный углевод на кардио");
      g.ded.look3 = null;
      a.script = true;
      a.snap(P.sit(a.rig, { y: 0.5 }));
      stop = false;
    },
  });
}
