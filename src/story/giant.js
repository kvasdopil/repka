// Whose head it was in the bed: the ground opens, and the turnip stands up over the roofs.
import * as THREE from "three";
import { AWAY } from "../characters/nape.js";
import { slowmo } from "../exercises/stage.js";
import { SLOT_FACE } from "../game/cast.js";
import { thrown } from "../game/leap.js";
import * as P from "../game/poses.js";
import { kicked } from "../game/toss.js";
import { SHAPE } from "../game/travel.js";
import { rnd, v } from "../kit/random.js";
import { SPOT } from "../world/terrain.js";
import { astride, climbOut } from "./climb.js";

/** Twice the hut to the crown, three times to the tips of the leaves. */
const SIZE = 5,
  { x: X, z: Z } = SPOT.turnip,
  /** How deep the soles are: head and shoulders out, from behind; then two eyes over the edge. */
  NAPE = -6.5,
  PEEP = -6.9;
/** The leaves that were pulled, in shares of the ones that spring out of them. */
const YOUNG = 0.32;
/** Where each of them comes down. */
const FALL = {
  ded: [2.9, 3.6],
  babka: [4.4, 0.7],
  vnuchka: [6.2, 3.1],
  zhuchka: [7.6, 0.6],
  koshka: [9.4, 2.7],
  myshka: [11.4, 3.7],
};
/** Turns in the air, backwards: the lighter, the more. */
const TURNS = { ded: 0, babka: -1, vnuchka: -1, zhuchka: -1, koshka: -2, myshka: -2 };

/**
 * A shot of something this tall. A phone held upright steps back `far` times, or, where that leaves half of the picture
 * to the sand, stands where `upright` says: [from, at, fov]. The lens creeps in unless it is told otherwise.
 */
export function tall(g, from, at, fov, { far = 1.45, upright, ...o } = {}) {
  if (g.cam.portrait()) {
    if (upright) [from, at, fov] = upright;
    else {
      const [x, y, z] = at.map((a, i) => a + (from[i] - a) * (i === 1 ? Math.min(far, 1.15) : far));
      from = [x, Math.max(0.45, y), z];
      fov *= 1.3;
    }
  }
  g.cam.frame(from, at, fov, { cut: true, aperture: 0.25, from: { back: 1.08 }, over: 7, ...o });
  Object.assign(g.cam.shot, { shadow: 17, focus: v(X + 3, 0, Z), key: o.key ?? 0.5 });
}

/** The hut sits down again a little crooked every time the ground kicks it. */
function hop(g, house, k) {
  const y = house.position.y,
    r = house.rotation.z,
    tilt = rnd(-0.03, 0.03);
  return g
    .tween(
      0.34 + k * 0.25,
      (_, u) => {
        house.position.y = y + Math.sin(u * Math.PI) * k;
        house.rotation.z = r + Math.sin(u * Math.PI) * tilt * 2 + tilt * u * 0.4;
      },
      (u) => u,
    )
    .then(() => {
      g.sound.thud(0.6);
      g.particles.dust(house.position, Math.round(10 + k * 14), 1.6);
    });
}

/** Skittles. Everybody lands on his back with his boots to the bed. */
function scatter(g, people) {
  return Promise.all(
    people.map(async (a, i) => {
      const [x, z] = FALL[a.name],
        to = v(x, g.h(x, z), z);
      await g.wait(i * 0.07);
      a.busy = true;
      a.group.rotation.set(0, SLOT_FACE, 0);
      await thrown(g, a, {
        to,
        time: 1.15 + i * 0.06,
        high: 3.4 - i * 0.35,
        spin: TURNS[a.name],
        hit: () => {
          g.sound.thud(0.9);
          g.cam.shake(0.22);
          g.particles.dust(to, 16, 0.9);
          g.fx.hop(to, 1.2);
        },
      });
    }),
  );
}

/** `c` is the chain that has just won. Resolves when the giant stands and has had its say without words. */
export async function giant(g, c, people) {
  const { cam, cast, fx, particles, sound, ui } = g,
    bed = g.sets.crater.enter(),
    T = g.W.turnip,
    spot = v(X, g.h(X, Z), Z),
    y0 = people.map((a) => a.group.position.y),
    small = T.scale.x;
  fx.at = spot;

  // it came off somebody's fingers, and nothing happens
  tall(g, [X - 1.2, 0.9, Z + 6.4], [X + 1.7, 1.25, Z], 38, {
    far: 1.25,
    key: 1,
    from: { back: 1.3 },
    over: 2.2,
  });
  await g.wait(0.25);
  await g.tween(
    0.22,
    (u) => {
      c.k = 1 - 0.8 * u;
      c.lift = 0.33 - 0.36 * u;
      for (const a of people) a.fire = 1.3 * (1 - u);
    },
    (u) => u * u,
  );
  sound.thud(1);
  cam.shake(0.3);
  particles.dust(spot, 14, 0.8);
  sound.set("none");
  fx.rage(0);
  await g.wait(1.15);

  // the ground has other plans
  tall(g, [X + 1.6, 2.5, Z + 17.4], [X + 1.4, 2.7, Z], 42, {
    upright: [[X - 5.5, 4.0, Z + 14.5], [X + 1.1, 3.6, Z], 56],
    from: { back: 0.72, up: -1.6, look: [0, -0.9, 0] }, // the ground swells, and the lens backs off
    over: 2.7,
    shape: SHAPE.even,
    roll: 0.05,
  });
  sound.creak();
  sound.boom(0.7);
  void hop(g, g.W.izba, 0.25);
  let beat = 0;
  await g.tween(
    2.7,
    (_, u) => {
      const k = u * u;
      bed.U.heat.value = Math.min(1, u * 1.15);
      bed.heave(k);
      people.forEach((a, i) => {
        a.group.position.y = y0[i] + bed.swell(Math.hypot(a.group.position.x - X, 0));
      });
      c.lift = bed.swell(0) - 0.03;
      T.scale.setScalar(small * (1 + 0.9 * k));
      c.k = 0.2 + 0.12 * Math.sin(g.t * 23) * u;
      if (u * 6 > beat) {
        beat++;
        cam.shake(0.3 + u * 0.5);
        sound.boom(0.35 + u * 0.5);
        fx.hop(spot, 2 + u * 2);
        if (beat === 3) void hop(g, g.W.izba, 0.5);
        if (beat === 4) void hop(g, g.W.barn, 0.3);
        if (beat === 5) sound.crack(1);
        fx.rage(0.25 + u * 0.4);
      }
      if (Math.random() < 0.5) {
        const a = rnd(0, 6.28),
          r = rnd(0.5, 4);
        particles.dust({ x: X + Math.cos(a) * r, y: spot.y + 0.4, z: Z + Math.sin(a) * r }, 2, 0.7);
      }
    },
    (u) => u,
  );

  // what they were pulling was the hair of somebody who sits there with his back to the lens
  c.release();
  T.visible = false;
  const rp = cast.enter("repka", { x: X, z: Z, face: AWAY }),
    crown = g.W.leaves.getWorldPosition(new THREE.Vector3()).y;
  rp.script = true;
  rp.sizeTo(SIZE);
  rp.group.position.y = crown - rp.meta.crown[1] * SIZE;
  rp.strain = 0.6;
  let deep = (spot.y - rp.group.position.y) / SIZE,
    fists = { L: -1.2, R: -1.2 },
    pose = () => P.climb(rp.rig, deep, fists),
    quick = 14;
  rp.snap(pose());
  const R = rp.rig;
  let climbing = false; // then it moves by itself
  const stage = (dt) => {
    deep = (spot.y - rp.group.position.y) / SIZE;
    if (!climbing) rp.to(pose(), quick, dt);
    // earth runs off the shoulders for as long as there is any
    if (rp.strain > 0.3 && Math.random() < 0.8) {
      const s = R.b[Math.random() < 0.5 ? "armL" : "armR"].getWorldPosition(new THREE.Vector3());
      if (s.y > spot.y)
        particles.dust({ x: s.x + rnd(-0.8, 0.8), y: s.y + 0.3, z: s.z + rnd(0, 0.8) }, 2, 0.8);
    }
  };
  g.tick.add(stage);
  const rise = (to, s, shape) => {
    const from = rp.group.position.y;
    return g.tween(
      s,
      (k) => {
        rp.group.position.y = from + (to - from) * k;
      },
      shape,
    );
  };

  bed.burst();
  bed.U.hole.value = 0.4;
  sound.boom(1.5);
  sound.whoosh(1);
  sound.crack(1);
  g.app.cinema.flash = 0.7;
  fx.impact(spot, 1.7, 3.2);
  fx.rage(0.9);
  ui.shout("Пошлааа!", "low");
  for (const a of people) a.fire = 0;
  for (let i = 0; i < 4; i++) particles.dust(spot, 26, 2.2);
  void slowmo(g, 0.38, 3.2);
  cam.move({ turn: 0.5, back: 1.12 }, 3.6); // round all of them while they hang in the air
  cam.shot.roll = -0.06;
  void hop(g, g.W.izba, 0.9);
  const down = scatter(g, people);
  await Promise.all([
    rise(NAPE, 0.8, (u) => 1 - (1 - u) ** 3),
    g.tween(
      0.9,
      (u) => {
        const s = u - 1;
        rp.tuft.scale.setScalar(YOUNG + (1 - YOUNG) * (1 + 2.7 * s ** 3 + 1.7 * s * s)); // springs open a little too far
        bed.U.hole.value = 0.4 + 0.6 * u;
      },
      (u) => u,
    ),
  ]);
  await down;
  g.app.timeScale = 1;
  await g.wait(0.35);

  // it turns round while the shot changes: two eyes over the edge
  rp.group.position.y = PEEP - 1.4;
  rp.group.rotation.y = rp.heading = 0.12;
  fx.rage(0.45);
  tall(g, [X + 1.5, 0.75, Z + 10.5], [X + 0.1, 1.35, Z], 30, {
    upright: [[X + 1.5, 1.1, Z + 15.5], [X + 0.1, 3.3, Z], 40],
    key: 1,
    from: { back: 1.75, vertigo: true }, // the yard behind it comes nearer than it is
    over: 2.8,
    shape: SHAPE.glide,
  });
  sound.fire();
  await rise(PEEP, 1.5);
  rp.fire = 1.05;
  sound.set("workout", 0.7);
  sound.boom(0.8);
  cam.shake(0.4);
  await g.wait(1.0);

  // a fist, and another one
  tall(g, [X + 1.6, 0.8, Z + 12.6], [X + 1.3, 2.9, Z], 44, {
    upright: [[X + 1.2, 1.2, Z + 18], [X + 0.2, 4.3, Z], 58],
    key: 0.9,
  });
  for (const s of ["L", "R"]) {
    await g.tween(0.42, (u) => {
      fists[s] = -1.2 + 2.1 * u;
    });
    await g.tween(
      0.12,
      (u) => {
        fists[s] = 0.9 * (1 - u);
      },
      (u) => u,
    );
    const at = rp.group.localToWorld(R.fist(s));
    at.y = g.h(at.x, at.z);
    fx.impact(at, 1.1, 2.2);
    cam.shot.roll = s === "L" ? 0.06 : -0.06;
    for (const a of people) void kicked(g, a, rnd(0.25, 0.5), { lying: true });
    void hop(g, g.W.izba, 0.3);
    await g.wait(0.22);
  }

  // up
  fx.rage(0.8);
  tall(g, [X + 3.4, 0.6, Z + 13.2], [X + 0.8, 5.9, Z], 52, {
    far: 1.35,
    key: 0.9,
    from: { look: [0, -4.0, 0], up: 4.4, turn: 0.2 }, // up with it, from the edge to the leaves
    over: 5.2,
    shape: SHAPE.glide,
  });
  sound.set("workout", 1);
  const low = deep;
  climbing = true;
  rp.group.position.y = 0; // from now on it is the pose that is deep in the ground
  void g.tween(4, (u) => {
    bed.U.hole.value = 1 - 0.3 * u; // the edges run in after it
  });
  await climbOut(g, rp, low, (at, k) => {
    at.y = g.h(at.x, at.z);
    fx.impact(at, 0.7 + 0.8 * k, 1.6 + 2.4 * k);
    sound.boom(0.5 + 0.9 * k);
    cam.shake(0.25 + 0.45 * k);
    particles.dust(at, Math.round(10 + 26 * k), 1 + 1.2 * k);
    void hop(g, g.W.izba, 0.8 * k);
    for (const a of people) void kicked(g, a, rnd(0.5, 0.8) * k, { lying: true });
  });
  quick = 5;
  pose = () => astride(R, P.lats(R));
  climbing = false;
  await g.wait(0.35);

  // the roar takes the roof off
  tall(g, [X + 4.6, 0.8, Z + 19.5], [X + 4.4, 5.9, Z - 2], 47, {
    upright: [[X + 2.6, 0.9, Z + 16.5], [X + 0.7, 5.8, Z - 1], 62],
    key: 0.9,
    from: { back: 0.7, look: [-2.2, 0.6, 0] }, // the breath of it blows the lens away
    over: 2.4,
  });
  quick = 9;
  pose = () => astride(R, P.lats(R, 0.4));
  await g.wait(0.35);
  pose = () => astride(R, P.roar(R));
  rp.jaw = 1;
  rp.fire = 1.25;
  rp.pecT = 1.6;
  sound.boom(1.5);
  sound.fire();
  sound.whoosh(1);
  g.app.cinema.flash = 0.5;
  fx.rage(1.2);
  ui.shout("Репка!!!", "low");
  ui.weight("Тридцать тонн. Ботва натуральная");
  void hop(g, g.W.izba, 1.1);
  const quake = (s) =>
    g.tween(s, () => {
      cam.shake(0.06);
      fx.hop(spot, 3);
    });
  await quake(1.3);
  const { x: bx, z: bz } = SPOT.barn;
  ui.weight(null);
  tall(g, [bx + 0.6, 0.9, bz + 10.5], [bx - 0.9, 3.5, bz], 42, {
    upright: [[bx + 0.6, 2.4, bz + 13.5], [bx - 0.2, 4.6, bz], 50],
    key: 0.8,
  });
  g.cam.shot.focus = v(bx, 0, bz);
  void hop(g, g.W.barn, 0.5);
  sound.whoosh(1);
  sound.crack(1);
  void bed.unroof();
  await quake(1.75);
  tall(g, [X + 3.4, 0.6, Z + 15.4], [X + 0.8, 5.8, Z], 52, {
    far: 1.3,
    key: 0.9,
    from: { back: 1.2, turn: 0.3 },
    over: 2,
  });
  rp.jaw = 0;
  pose = () => astride(R, P.lats(R));
  fx.rage(0.55);
  await g.wait(0.7);
  return {
    rp,
    bed,
    /** What it does from now on, and how fast. */
    act(f, k = 6) {
      pose = f;
      quick = k;
    },
  };
}
