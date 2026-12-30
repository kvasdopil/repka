// Pancakes on a bar: load it, rip it, press it, drop a hand, sit into the splits.
import * as THREE from "three";
import { clamp, ease } from "../engine/rig.js";
import * as P from "../game/poses.js";
import { SHAPE } from "../game/travel.js";
import { mesh, cyl } from "../kit/shapes.js";
import { MAT } from "../kit/mats.js";
import { v } from "../kit/random.js";
import { bench, blinPlate } from "../world/props.js";
import { balance, mash, picking, timing } from "./minigames.js";
import { slowmo, Stage } from "./stage.js";
import { num, tr } from "../lang/index.js";

// name, radius, thickness, kilograms a pair
const STACK = [
  ["Блин овсяный", 0.5, 0.05, 40],
  ["Блин гречневый", 0.58, 0.06, 80],
  ["Блин на опаре", 0.66, 0.07, 160],
  ["Блин с припёком", 0.74, 0.08, 320],
  ["Жёрнов с мельницы", 0.8, 0.13, 700],
  ["Масленичный, чугунный", 0.95, 0.17, 1500],
];
const HALF = 1.45;
const WIDEST = Math.max(...STACK.map(([, r]) => r));

/** One of a pair from the stack; the fifth is a millstone. */
const plate = (i) => {
  const [, r, t] = STACK[i];
  return i === 4
    ? mesh(new THREE.CylinderGeometry(r, r, t * 2, 36).rotateZ(Math.PI / 2), MAT.stone)
    : blinPlate(r, t);
};

class Bar {
  constructor() {
    this.g = new THREE.Group();
    this.g.add(cyl(v(-2.35, 0, 0), v(2.35, 0, 0), 0.042, MAT.steel));
    for (const s of [1, -1])
      this.g.add(cyl(v(s * (HALF - 0.05), 0, 0), v(s * HALF, 0, 0), 0.09, MAT.iron));
    this.out = HALF;
    this.r = 0.2;
  }
  load(i) {
    const [, r, t] = STACK[i];
    for (const s of [1, -1]) {
      const m = plate(i);
      m.position.x = s * (this.out + t);
      this.g.add(m);
    }
    this.out += t * 2 + 0.012;
    this.r = Math.max(this.r, r);
  }
  /** Lay the bar through a point along a direction. */
  through(p, dir) {
    this.g.position.copy(p);
    this.g.quaternion.setFromUnitVectors(v(1, 0, 0), dir);
  }
}

/** The loaded bar lies by the hut from then on, in place of the empty one. */
export function trophy(g, bar) {
  if (!bar) {
    bar = new Bar();
    STACK.forEach((_, i) => bar.load(i));
  }
  g.W.props.bar.visible = false;
  g.app.scene.add(bar.g);
  bar.g.position.set(-8.2, g.h(-8.2, -1.9) + WIDEST - 0.1, -1.9);
}

export async function barbell(g) {
  const st = new Stage(g, -6.6, 0.2 - 0.6, 0.12).enter(),
    { d, r } = st,
    ui = g.ui,
    babka = g.cast.babka,
    bar = new Bar();
  st.add(bar.g);
  g.cast.w.babka.place(-9.4, 0.2, 1.1);
  babka.look3 = d.headAt();
  g.W.props.bar.visible = false;
  const S = d.scale;
  bar.g.position.copy(st.world(0, 0, 0.24));
  let radius = 0.2;
  const floor = () => {
    bar.g.position.y = st.y + radius + 0.02;
  };
  floor();
  st.pose = P.lats(r);

  // 1. load the bar
  st.shot([0.6, 1.5, 7.4], [0.2, 1.35, 0.2], 36);
  let kg = 20,
    busy = 0;
  ui.weight(tr("{0} кг", kg));
  const plates = STACK.map(([name, R, , w], i) => {
    const m = plate(i);
    // beside him, or at his feet when the screen is too narrow to show what lies beside him
    const row = Math.floor(i / 3);
    if (g.cam.portrait())
      m.position.set(st.x + 0.6 + ((i % 3) - 1) * 1.15, st.y + R, st.z + 3 - row * 1.1);
    else m.position.set(st.x + 2.3 + (i % 3) * 0.62, st.y + R, st.z + 1.25 - row * 0.75);
    m.rotation.y = 1.25 - i * 0.08;
    m.rotation.z = 0.12;
    st.add(m);
    return { name, R, w, m, on: false };
  });
  g.closeups = true;
  await g.ui.say(
    "babka",
    "Блины мои. На чугуне, на опаре, на совесть. Вешай, пока гриф не заплачет.",
  );
  ui.hush();
  g.closeups = false;
  st.shot([0.7, 1.5, 7.4], [0.6, 1.25, 0.2], 36);
  ui.shout("Блины на гриф!");
  const next = () => plates.findIndex((p) => !p.on);
  await picking(
    g,
    plates.map((p, i) => ({
      id: "blin" + i,
      label: () => tr("{0}, {1} кг", tr(p.name), p.w),
      at: () => p.m.position.clone().setY(p.m.position.y - p.R * 0.6),
      h: p.R * 1.2,
      r: p.R,
      when: () => !p.on,
      kind: "use",
      act: async () => {
        p.on = true;
        busy++;
        const from = p.m.position.clone(),
          to = bar.g.position.clone(),
          q = p.m.quaternion.clone();
        g.sound.whoosh(0.7);
        await g.tween(0.42, (k) => {
          p.m.position.lerpVectors(from, to.clone().add(v(HALF + 0.4, 0, 0)), k);
          p.m.position.y += Math.sin(k * Math.PI) * 1.6;
          p.m.quaternion.slerpQuaternions(q, new THREE.Quaternion(), k);
        });
        st.g.app.scene.remove(p.m);
        bar.load(i);
        radius = Math.max(radius, p.R);
        floor();
        kg += p.w;
        ui.weight(tr("{0} кг", num(kg)));
        g.sound.clank(1, 1.1 - i * 0.12);
        g.sound.thud(1);
        g.cam.shake(0.35 + i * 0.07);
        g.particles.dust(bar.g.position.clone().setY(st.y), 10 + i * 3, 0.8);
        busy--;
      },
    })),
    () => next() < 0 && !busy,
  );
  await g.wait(0.4);

  // 2. rip it off the ground
  const y0 = (radius + 0.02) / S;
  st.hell(1);
  st.shot([1.5, 0.75, 6.2], [0, 1.45, 0], 36);
  let push = 0;
  const holding = () => {
    const h = st.hands();
    bar.through(h.mid, h.dir);
  };
  st.pose = P.deadlift(r, 0, { y0, w: 0.52 });
  await g.wait(0.7);
  st.each = holding;
  st.follow = 16;
  await mash(g, "Дёргай!", "Долби по экрану или пробелу, пока гриф не оторвётся", {
    need: 18,
    tick: (a, b) => {
      push = b;
      d.strain = 0.35 + a * 0.6;
      d.jaw = 0.3 + push * 0.6;
      st.pose = P.deadlift(r, a < 0.35 ? a * 0.15 : 0.05 + ((a - 0.35) / 0.65) * 0.95, {
        y0,
        w: 0.52,
        heave: push,
      });
    },
  });
  g.fx.impact(st.world(0, 0, 0.3), 0.7, 1.1);
  ui.shout("Оторвал!");
  // clean to the chest
  await g.tween(0.35, () => {
    st.pose = P.deadlift(r, 0.8, { y0, w: 0.52, heave: 1 });
  });
  g.sound.whoosh();
  st.follow = 13;
  st.pose = P.press(r, 0, { w: 0.55, dip: 1.6 });
  await g.wait(0.45);
  g.sound.thud(1);
  g.cam.shake(0.6);
  st.pose = P.press(r, 0, { w: 0.55 });
  await g.wait(0.4);

  // 3. press it, inch by inch
  st.hell(2);
  st.shot([-1.7, 0.7, 5.6], [0, 1.95, 0], 38);
  let h = 0,
    want = 0;
  await timing(g, "Жми!", "Жми, когда стрелка входит в раскалённую дугу", {
    hits: 4,
    tick: (n, kick, dt) => {
      want = n;
      h += (want - h) * Math.min(1, dt * 2.6);
      d.strain = 0.6 + kick * 0.4;
      d.jaw = 0.35 + kick * 0.6;
      st.pose = P.press(r, ease(h) - (1 - kick) * 0.03 * Math.sin(g.t * 9), {
        w: 0.55,
        dip: (1 - h) * 0.4,
        tilt: Math.sin(g.t * 5) * 0.05 * (1 - h),
      });
    },
    onMiss: () => {
      h = Math.max(0, h - 0.1);
    },
  });
  await g.tween(0.5, (q) => {
    st.pose = P.press(r, h + (1 - h) * q, { w: 0.55 });
  });
  g.fx.impact(st.world(0, 0, 0), 0.8, 1.5);
  ui.shout("Есть!");
  g.cam.move({ turn: 0.5, back: 0.86 }, 1.2);
  await g.wait(1.0);

  // 4. one finger at a time
  st.hell(3);
  st.shot([0.9, 1.0, 5.6], [-0.4, 2.1, 0], 38); // the bar hangs over the raised arm, not over him
  ui.shout("А теперь одной!");
  await g.tween(0.9, (q) => {
    st.pose = P.oneHand(r, q);
  });
  const single = () => {
    const f = st.fist("R");
    bar.through(f, bar.dir ?? v(1, 0, 0));
  };
  // slide the bar until its middle is over the single fist
  {
    const from = bar.g.position.clone();
    st.each = () => {
      bar.g.position.lerp(st.fist("R"), 0.2);
    };
    await g.wait(0.35);
    void from;
  }
  st.each = single;
  await balance(
    g,
    "Одна рука!",
    "Держи центр: зажимай левую или правую сторону экрана (или стрелки)",
    {
      time: 4.5,
      zone: 0.36,
      tick: (x, q, slip) => {
        bar.dir = v(1, x * 0.3, 0).normalize();
        d.strain = 0.75 + Math.abs(x) * 0.25;
        d.jaw = 0.4 + slip * 0.6;
        st.pose = P.oneHand(r, 1, { tilt: x * 0.18, dip: Math.abs(x) * 0.8 });
      },
    },
  );

  // 5. because legs are bored: the splits
  st.hell(4);
  const by = 0.36,
    leg = P.splitReach(r) * S,
    stools = [1, -1].map((s) => {
      const b = bench(0.62, by, 0.34);
      b.position.set(st.x + s * (leg - 0.02), st.y, st.z);
      b.rotation.y = Math.PI / 2;
      return st.add(b);
    });
  for (const b of stools) g.fx.addLoose(b, 0.3);
  st.shot([-0.3, 0.95, 7.4], [-0.3, 1.5, 0], 37, {
    from: { back: 0.62, look: [0, 1.0, 0], up: 0.6 }, // down with him
    over: 2.4,
    shape: SHAPE.glide,
  });
  ui.shout("На шпагат!");
  g.sound.creak();
  await g.tween(1.7, (q) => {
    st.pose = P.split(r, q, { by: by / S, tilt: 0 });
    d.jaw = 0.4 + 0.6 * q;
  });
  g.fx.impact(st.world(0, 0, 0), 1.0, 2.0);
  g.sound.crack(1);
  await balance(g, "Шпагат!", "Ровно! Две лавки, почти три тонны, один дед", {
    time: 5.3,
    zone: 0.33,
    wild: 1.14,
    tick: (x, q, slip) => {
      bar.dir = v(1, x * 0.26, 0).normalize();
      d.strain = 1;
      d.jaw = 0.5 + slip * 0.5;
      st.pose = P.split(r, 1, { by: by / S, tilt: x * 0.18 });
      if (q > 0.55 && st.level < 5) {
        st.hell(5);
        ui.shout("Масленица!!!");
        st.shot([-1.8, 0.6, 5.0], [-0.3, 1.7, 0], 40, { cut: false, speed: 0.7 });
      }
    },
  });

  // 6. throw it away
  st.shot([0.3, 1.1, 8.2], [0, 1.7, 0], 38, {
    from: { turn: -0.75, back: 0.8, up: -0.6 },
    over: 2.6,
    shape: SHAPE.glide,
  });
  const f0 = bar.g.position.clone();
  st.each = null;
  g.sound.whoosh(1);
  void slowmo(g, 0.35, 1.1);
  await g.tween(
    0.75,
    (q) => {
      bar.g.position.set(f0.x, f0.y + Math.sin(q * Math.PI * 0.86) * 2.6, f0.z - q * 2.6);
      bar.g.quaternion.setFromAxisAngle(v(1, 0, 0), q * 7);
      st.pose = P.press(r, clamp(1 - q * 2), { w: 0.55 });
    },
    (q) => q,
  );
  await g.tween(
    0.25,
    (q) => {
      bar.g.position.y = THREE.MathUtils.lerp(f0.y + 1.1, st.y + radius, q * q);
    },
    (q) => q,
  );
  bar.g.quaternion.identity();
  bar.g.position.y = st.y + radius - 0.12;
  g.fx.impact(bar.g.position.clone().setY(st.y), 1.4, 2.4);
  g.hop?.();
  d.strain = 0.4;
  st.pose = P.roar(r);
  ui.shout("Рааааа!");
  await g.wait(1.7);
  await g.grow(1400);
  bar.g.removeFromParent();
  st.junk = st.junk.filter((o) => o !== bar.g);
  trophy(g, bar);
  await g.cut(() => {
    st.leave();
    d.snap(P.lats(r));
    babka.look3 = null;
    g.cast.w.ded.place(-5.6, 0.0, -2.2);
    g.cast.w.babka.place(-8.0, -0.6, 1.4);
  });
}
