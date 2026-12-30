// He rolled away from everybody, and now he rolls through the yard on cardio.
import * as THREE from "three";
import * as P from "../game/poses.js";

/** Fists on his sides: nothing reaches further from the axle than the crust does. */
const tucked = (r) =>
  r.over(P.stand(r), {
    hip: r.rest.hips.toArray(), // the axle
    hB: [0.6, r.rest.hips.y - 0.04, 0.05],
    eB: [1, 0.35, -0.25],
    palms: 1,
    fist: 1,
  });

/** On his knuckles, the arms close to the ball. */
const planted = (r) =>
  r.over(P.stand(r), {
    hB: [0.6, 0.27, 0.12],
    eB: [1, 0.1, -0.5],
    chest: [-0.1, 0, 0],
    palms: 1,
    fist: 0.7,
  });

export function kolobok(g) {
  const a = g.cast.kolobok,
    Z = 4.9,
    middle = a.rig.rest.hips.y * a.scale, // of the ball, over the ground when he stands
    radius = 0.45 * a.scale,
    spot = new THREE.Vector3(),
    up = new THREE.Vector3();
  let wait = 55,
    x = 0,
    on = false,
    stop = false;
  /** The ground as a ball feels it: a clod shorter than he is would make him hop. */
  const under = () => [-0.4, -0.2, 0, 0.2, 0.4].reduce((s, q) => s + g.h(x + q, Z), 0) / 5;
  const start = () => {
    on = true;
    x = 19;
    g.cast.enter("kolobok", { x, z: Z, face: -Math.PI / 2, pose: planted });
    a.script = true;
    a.snap(tucked(a.rig));
  };
  g.tick.add((dt) => {
    if (!on) {
      if (g.mode === "play" && (wait -= dt) < 0) start();
      return;
    }
    if (stop) return;
    x -= dt * 3.1;
    spot.set(x, under(), Z);
    a.group.rotation.set(0, -Math.PI / 2, 0);
    a.group.rotateX(-x / radius);
    // the group turns round the ground under him, he round his middle
    a.group.position.copy(spot).sub(up.set(0, middle, 0).applyQuaternion(a.group.quaternion));
    a.group.position.y += radius;
    if (Math.random() < 0.3) g.particles.dust(spot, 1, 0.4);
    if (x < -18) {
      on = false;
      wait = 70;
      g.cast.hide("kolobok");
      a.script = false;
    }
  });
  g.input.add({
    id: "kolobok",
    egg: "kolobok",
    label: "Колобок",
    kind: "talk",
    at: () => spot,
    h: 0.9,
    r: 0.8,
    when: () => on,
    act: async () => {
      stop = true;
      a.group.rotation.set(0, 0.2, 0);
      a.heading = 0.2;
      a.snap(planted(a.rig));
      a.group.position.copy(spot);
      g.sound.thud(0.8);
      a.script = false;
      g.cast.w.kolobok.place(x, Z, 0.2);
      g.ded.look3 = a.headAt();
      await g.ui.say("kolobok", "Я от бабушки ушёл, я от дедушки ушёл!");
      await g.ui.say("ded", "От углеводов не уйдёшь. Ты сам углевод.");
      await g.ui.say("kolobok", "…Зато сложный!");
      g.egg("kolobok", "сложный углевод на кардио");
      g.ded.look3 = null;
      a.script = true;
      a.snap(tucked(a.rig));
      stop = false;
    },
  });
}
