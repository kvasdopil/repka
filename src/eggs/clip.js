// The disco is shot like a music video: the lens never rests, every cut falls on a bar of the track, and the name of the
// show stands over the first pass in iron letters that burn in the colours of the lamps.
import { calm } from "../engine/calm.js";
import { clamp } from "../engine/rig.js";
import { SHAPE } from "../game/travel.js";
import { tr } from "../lang/index.js";
import { el } from "../ui/ui.js";

const GLOW = ["#ff2f8a", "#2f9dff", "#ffa81c", "#3dff5a"],
  /** Shapes of a pass of four beats that never quite rests: a creep, and then most of the way at once. */
  jolt = (u, k) => 0.12 * u + 0.88 * k,
  /** One hit in the middle, when the dance changes too. */
  SMASH = (u) => jolt(u, SHAPE.whip(clamp((u - 0.5) * 3))),
  /** A step on every beat. */
  STEPS = (u) => {
    const b = u * 4,
      n = Math.floor(b);
    return jolt(u, n ? Math.min(3, n - 1 + SHAPE.whip(clamp((b - n) * 2))) / 3 : 0);
  },
  /**
   * How the lens passes whoever dances alone, a pass for every four beats, each its own way. From and to: radians from
   * the front, the distance and the height of the lens and the height it looks at, all in heights of the dancer; then the
   * angle of the lens, and how far the horizon tilts.
   */
  SOLO = {
    // his feet, and then all of him
    gus: [[[0.6, 1.25, 0.12, 0.17, 42, 0.14], [-0.3, 2.3, 0.4, 0.52, 36, 0], SMASH]],
    // nearer on every beat
    vnuchka: [[[0.2, 4.3, 0.6, 0.5, 36, 0], [-0.08, 1.5, 0.75, 0.68, 36, 0], STEPS]],
    // from above, where one sees whom she is after
    zhuchka: [[[-1.1, 2.1, 2.3, 0.35, 38, -0.1], [0.8, 2.5, 1.1, 0.42, 36, 0.05], SHAPE.even]],
    // the chest dances alone, so it is alone in the picture
    myshka: [[[0.14, 1.05, 0.72, 0.71, 36, 0], [-0.25, 2.6, 0.3, 0.55, 36, 0], SMASH]],
    // half way round her, the other way than she turns
    babka: [[[1.35, 2.6, 0.25, 0.5, 38, 0], [-0.9, 2.2, 0.65, 0.54, 36, 0], SHAPE.even]],
    // a mountain, from between the blades of grass
    koshka: [[[-0.5, 1.6, 0.05, 0.6, 58, -0.12], [0.4, 1.3, 0.05, 0.64, 62, 0.1], SHAPE.even]],
    // along the grass, where the boots fly; then down from above, and he jumps over the lens
    ded: [
      [[0.9, 2.5, 0.16, 0.4, 36, 0], [-0.45, 1.8, 0.16, 0.42, 38, 0], SHAPE.even],
      [[0.5, 1.7, 1.5, 0.45, 36, 0.12], [-0.12, 2.5, 0.06, 0.78, 44, 0], SMASH],
    ],
  };

/**
 * The passes one after another; call the result with the beat. Places are metres from the stump: across, up, towards the
 * player. `solos` is who dances alone and when; the ring comes after them, and at beat `pose` everybody poses. `lamps` of a
 * shot is how much of the coloured light it can take: from above or near by, whoever is white burns out.
 */
export function passes(g, mid, second, solos, pose) {
  const { cam } = g,
    upright = cam.portrait(),
    place = ([x, y, z]) => [mid.x + x, mid.y + y, mid.z + z],
    /** From one place to another, each of them [lens, what it looks at, angle of the lens]. */
    fly = (
      beats,
      a,
      b,
      { shape = SHAPE.even, key = 1.6, aperture = 0.12, roll = [0, 0], lamps = 1 } = {},
    ) => {
      cam.frame(place(b[0]), place(b[1]), b[2], {
        cut: true,
        aperture,
        from: { pos: place(a[0]), at: place(a[1]), zoom: a[2] / b[2], roll: roll[0] },
        roll: roll[1],
        over: beats * second,
        shape,
      });
      Object.assign(cam.shot, { shadow: 8, focus: mid, key, lamps });
    },
    alone = (a, [from, to, shape]) => {
      const tall = (a.rig.quad ? 1.35 : 1.72) * a.scale,
        [, y, z] = solos.at.clone().sub(mid).toArray(),
        lens = ([turn, far, up, look, fov]) => [
          [
            Math.sin(turn) * far * tall,
            y + Math.max(0.35, up * tall), // over the grass that lies down
            z + Math.cos(turn) * far * tall,
          ],
          [0, y + look * tall, z],
          upright ? fov * Math.min(1.45, 74 / fov) : fov,
        ];
      fly(4, lens(from), lens(to), {
        shape,
        roll: [from[5], to[5]],
        key: a === g.cast.koshka ? 4 : a.scale > 1.5 ? 2.6 : 1.4, // the two largest are dark
        lamps: 0.48,
      });
    };
  const [crane, grass, above] = upright
      ? [
          [
            [[-5, 10, 7], [0, 1, 0], 52],
            [[1.6, 3.6, 15], [0, 0.6, 0], 48],
          ],
          [
            [[-5, 0.9, 9], [0, 1.9, 0], 58],
            [[3.4, 1.3, 11], [0, 1.9, 0], 56],
          ],
          [
            [[1.9, 14, 0.7], [0, 0.6, -0.2], 52],
            [[-1.4, 12, 1.7], [0, 0.6, -0.2], 52],
          ],
        ]
      : [
          [
            [[-6.5, 8, 5.5], [0, 1, 0], 42],
            [[2, 2.7, 10.4], [0, 0.9, 0], 40],
          ],
          [
            [[-5.6, 0.8, 5.6], [0, 1.9, 0], 48],
            [[3.8, 1.2, 7.4], [0, 2, 0], 46],
          ],
          [
            [[1.9, 11, 0.7], [0, 0.6, -0.2], 46],
            [[-1.4, 9.4, 1.7], [0, 0.6, -0.2], 46],
          ],
        ],
    row = upright
      ? [
          [
            [[-4, 1.9, 7.6], [-2.6, 1.7, 0], 50],
            [[3.6, 1.9, 7], [2.2, 1.7, 0], 50],
          ],
          [
            [[-0.6, 1, 8.5], [0, 1.8, 0], 50],
            [[0, 1.7, 16.5], [0, 2.1, 0], 50],
          ],
        ]
      : [
          [
            [[-5.4, 1.9, 6.2], [-3.6, 1.7, 0], 38],
            [[4.8, 1.9, 5.6], [3, 1.7, 0], 38],
          ],
          [
            [[-0.6, 0.9, 5.4], [0, 1.8, 0], 40],
            [[0, 1.7, 9.6], [0, 2.1, 0], 40],
          ],
        ];
  const list = [
    [0, () => fly(8, ...crane)],
    ...solos.list.flatMap(({ a, from }) =>
      SOLO[a.name].map((pass, k) => [from + k * 4, () => alone(a, pass)]),
    ),
    [solos.end, () => fly(8, ...grass)],
    [solos.end + 8, () => fly(4, ...above, { lamps: 0.4 })],
    [pose, () => fly(4, ...row[0])],
    [pose + 4, () => fly(8, ...row[1], { shape: SHAPE.settle, key: 3.4 })],
  ];
  let next = 0;
  return (beat) => {
    if (beat >= list[next]?.[0]) list[next++][1]();
  };
}

/**
 * The name of the show: it flickers like a cold neon tube until the first `update`, and then comes a word on every beat,
 * over the crane at the start and under the last picture, which ends at beat `end`. Call `update` with the beat and with
 * how hard the drum hits, 0 to 1.
 */
export function title(g, end) {
  const times = [
      [0, 7.4],
      [end - 4, end],
    ],
    box = g.ui.letters("", "sign"),
    words = tr("сельская дискотека")
      .split(" ")
      .map((w) => el("b", "", w));
  box.append(...words);
  box.classList.add("cold");
  return {
    update(beat, kick) {
      box.classList.remove("cold");
      const on = times.find(([a, b]) => beat >= a && beat < b);
      words.forEach((w, i) => {
        const hide = !on || beat < on[0] + i;
        if (w.hidden && !hide) g.sound.accent();
        w.hidden = hide;
      });
      if (!on) return;
      const glow = GLOW[Math.floor(beat) % GLOW.length];
      if (box.dataset.glow !== glow) box.style.setProperty("--glow", (box.dataset.glow = glow));
      box.style.opacity = Math.min(1, (on[1] - beat) * 2.5);
      if (!calm.matches) box.style.scale = 1 + 0.05 * kick;
    },
    remove: () => box.remove(),
  };
}
