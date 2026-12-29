// The disco is shot like a music video: the lens never rests, every cut falls on a bar of the track, and the name of the
// show stands over the first pass in iron letters that burn in the colours of the lamps.
import * as THREE from "three";
import { calm } from "../engine/calm.js";
import { clamp } from "../engine/rig.js";
import { SHAPE } from "../game/travel.js";
import { DROP, TURN } from "./opening.js";
import { tr } from "../lang/index.js";
import { el } from "../ui/ui.js";

const LOOK = { key: 1.2, aperture: 0.1, lamps: 0.8 }, // the boombox from near by
  GLOW = ["#ff2f8a", "#2f9dff", "#ffa81c", "#3dff5a"],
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
  },
  /** How high the opening in the handle of the kettlebell on the stump is. */
  HANDLE = 1.72,
  /** The same for whoever is called by name: a punch at the face, from the right and from the left in turn. */
  CALL = [
    [[0.5, 1.9, 0.5, 0.66, 40, 0.1], [0.24, 1.15, 0.62, 0.8, 38, -0.04], SHAPE.whip],
    [[-0.5, 1.9, 0.5, 0.66, 40, -0.1], [-0.24, 1.15, 0.62, 0.8, 38, 0.04], SHAPE.whip],
  ],
  /** Of the opening, slowly: the goose when he has turned round, and Ded from below when the song calls him. */
  WAKE = [[-0.16, 2.2, 0.66, 0.62, 38, 0], [0.12, 1.5, 0.66, 0.72, 36, 0], SHAPE.glide],
  SWING = [[0.17, 1.14, 0.26, 0.6, 52, -0.06], [0.04, 0.88, 0.36, 0.61, 50, 0.02], SHAPE.even],
  /** She stands behind the others and dances with an arm before her chin: the lens goes in between them, as high as her eyes. */
  CALL_KOSHKA = [[-0.1, 1.35, 0.8, 0.74, 46, -0.1], [-0.2, 0.85, 1, 0.86, 44, 0.04], SHAPE.whip];

/**
 * The passes one after another; call the result with the beat. Places are metres from the stump: across, up, towards the
 * player. `calls` is who is called by name and when, each at his place in the crowd, `row(a)`; `solos` is who dances alone;
 * the ring comes after them, at beat `pose` everybody poses, and at beat `end` the boombox is alone again. `lamps` of a shot is how much of the coloured light
 * it can take: from above or near by, whoever is white burns out.
 */
export function passes(g, mid, second, solos, calls, row, pose, end) {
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
    near = (a, spot, beats, [from, to, shape], dark = 4) => {
      const tall = (a.rig.quad ? 1.35 : 1.72) * a.scale,
        [x, y, z] = spot.clone().sub(mid).toArray(),
        lens = ([turn, far, up, look, fov]) => [
          [
            x + Math.sin(turn) * far * tall,
            y + Math.max(0.35, up * tall), // over the grass that lies down
            z + Math.cos(turn) * far * tall,
          ],
          [x, y + look * tall, z],
          upright ? fov * Math.min(1.45, 74 / fov) : fov,
        ];
      fly(beats, lens(from), lens(to), {
        shape,
        roll: [from[5], to[5]],
        key: a === g.cast.koshka ? dark : a.scale > 1.5 ? 2.6 : 1.4, // the two largest are dark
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
    /** Of the opening: along the first row while they join, all of them, down with them when they sit, and there they jump. */
    early = upright
      ? [
          [
            [[3.4, 1.5, 8.6], [1.6, 1.3, 0], 52],
            [[-3, 1.3, 8.2], [-1.6, 1.3, 0], 52],
          ],
          [
            [[1.4, 2.2, 15], [0, 1.7, 0], 50],
            [[0.3, 1.7, 12], [0, 1.7, 0], 50],
          ],
          [
            [[-0.8, 2.6, 11], [0, 1.6, 0], 50],
            [[0, 0.8, 9], [0, 1.3, 0], 50],
          ],
          [
            [[0, 0.8, 9], [0, 1.3, 0], 50],
            [[0, 0.7, 10], [0, 2.1, 0], 54],
          ],
        ]
      : [
          [
            [[4.4, 1.4, 6.6], [2, 1.3, 0], 40],
            [[-3.6, 1.2, 6.2], [-1.8, 1.3, 0], 40],
          ],
          [
            [[1.6, 2.4, 10.6], [0, 1.6, 0], 40],
            [[0.4, 1.7, 8.6], [0, 1.6, 0], 40],
          ],
          [
            [[-1, 2.6, 8.4], [0, 1.5, 0], 40],
            [[0, 0.8, 7], [0, 1.3, 0], 44],
          ],
          [
            [[0, 0.8, 7], [0, 1.3, 0], 44],
            [[0, 0.7, 7.6], [0, 1.9, 0], 48],
          ],
        ],
    family = upright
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
  const { gus, ded, myshka } = g.cast,
    box = g.W.props.boombox,
    face = box.position
      .clone()
      .sub(mid)
      .setY(box.position.y - mid.y + 0.24), // the cassette
    out = new THREE.Vector3(Math.sin(box.rotation.y), 0, Math.cos(box.rotation.y)),
    /** So far from the boombox, a hand higher than its middle. */
    before = (far) =>
      face
        .clone()
        .addScaledVector(out, far)
        .setY(face.y + 0.05 * far),
    snug = upright ? 0.95 : 0.72, // where one sees the red light as well
    close = () => {
      fly(
        1,
        [before(snug).toArray(), face.toArray(), upright ? 44 : 30],
        [before(snug).toArray(), face.toArray(), upright ? 44 : 30],
        LOOK,
      );
    },
    /**
     * From the boombox to the goose in one take: the lens backs away between the two mountains that stand there in the dark,
     * through the handle of the kettlebell, and past the shoulder of the goose. What it looks at stays in sight all the way. It goes by the beat, so that it arrives with the lamp.
     */
    retreat = () => {
      const at = row(gus).sub(mid),
        tall = 1.72 * gus.scale,
        [turn, far, up, look, fov] = WAKE[0],
        hole = new THREE.Vector3(0, HANDLE, 0),
        gap = (at.x + row(myshka).sub(mid).x) / 2,
        lens = upright ? fov * 1.45 : fov,
        rest = at
          .clone()
          .add(
            new THREE.Vector3(Math.sin(turn) * far * tall, up * tall, Math.cos(turn) * far * tall),
          ),
        way = new THREE.CatmullRomCurve3([
          before(snug + 0.3),
          ...[-3, 0, at.z - 0.6].map((z) =>
            face.clone().lerp(hole, (z - face.z) / (hole.z - face.z)),
          ),
          new THREE.Vector3(gap, 1.75, at.z + 0.4),
          rest,
        ]),
        goose = at.clone().setY(at.y + look * tall);
      close();
      Object.assign(cam.shot, {
        from: null,
        follow: (s) => {
          const gone = SHAPE.glide(clamp((now - 2.2) / (TURN - 2.4)));
          if (gone) way.getPointAt(gone, s.pos);
          else s.pos.copy(before(snug + 0.3 * SHAPE.glide(clamp((now + 2) / 4.2))));
          s.at.copy(face).lerp(goose, SHAPE.glide(clamp((now - 4.6) / (TURN - 4.6))));
          s.pos.add(mid);
          s.at.add(mid);
          s.key = LOOK.key - 1.7 * gone; // whoever stands in the dark stays dark until the lamp comes
          s.fov = (upright ? 44 : 30) + (lens - (upright ? 44 : 30)) * gone;
        },
      });
    },
    list = [
      // the opening gets nearer to nobody in a hurry
      ...(calm.matches
        ? [
            [-9, close],
            [TURN - 1, () => near(gus, row(gus), 5, WAKE)],
          ]
        : [
            [-9, retreat],
            [TURN, () => near(gus, row(gus), 4, WAKE)],
          ]),
      [12, () => fly(12, ...early[0])],
      [24, () => near(ded, row(ded), 8, SWING)],
      [32, () => fly(8, ...early[1])],
      [40, () => fly(8, ...early[2], { shape: SHAPE.settle })],
      [DROP, () => fly(2, ...early[3], { shape: SHAPE.whip })], // the same lens: one sees them jump
      [DROP + 2, () => fly(6, ...crane)],
      [DROP + 8, () => fly(8, ...grass.toReversed())],
      [DROP + 16, () => fly(8, ...above, { lamps: 0.4 })],
      [DROP + 24, () => fly(8, ...family[1].toReversed())],
      ...calls.map(({ a, from, to }, i) => [
        from,
        () => near(a, row(a), to - from, a === g.cast.koshka ? CALL_KOSHKA : CALL[i % 2], 1.8),
      ]),
      [calls.at(-1).to, () => fly(8, ...family[0].toReversed())],
      ...solos.list.flatMap(({ a, from }) =>
        SOLO[a.name].map((pass, k) => [from + k * 4, () => near(a, solos.at, 4, pass)]),
      ),
      [solos.end, () => fly(8, ...grass)],
      [solos.end + 8, () => fly(8, ...above, { lamps: 0.4 })],
      [pose, () => fly(8, ...family[0])],
      [pose + 8, () => fly(8, ...family[1], { shape: SHAPE.settle, key: 3.4 })],
      [end, close],
    ];
  let next = 0,
    now = 0;
  return (beat) => {
    now = beat;
    if (beat >= list[next]?.[0]) list[next++][1]();
  };
}

/**
 * The name of the show: it flickers like a cold neon tube until the first `update`, and then comes a word on every beat,
 * twice: from beat `start` on, over the crane, and under the last picture, which ends at beat `end`. Call `update` with the beat and with
 * how hard the drum hits, 0 to 1.
 */
export function title(g, start, end) {
  const times = [
      [start, start + 7.4],
      [end - 8, end],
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
