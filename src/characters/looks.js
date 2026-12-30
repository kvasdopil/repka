// Per-character size, sweat, eye colours, share of the film light,
// size of the iris. Scale is what makes the yard look doll-sized.
export const LOOKS = {
  ded: {
    paint: "ded", // pictures in art/src instead of a colour in every vertex
    iris: [0.1, 0.24, 0.4],
    scale: 1.72,
    sweat: 0.45,
    fuzz: 0,
    eye: [1, 0.25, 0.04],
    walk: 1,
    shine: 1,
    heft: true,
    moves: "ded-moves",
    pupil: 1.1,
    nape: 0.4,
    shrugs: { low: 0.5, high: 0.42 },
    spread: 0.45,
    pelts: [
      {
        part: "pelt",
        grows: ({ r, b, rough }) => rough > 0.9 && r - b > 0.03,
        count: 6000,
        long: 0.062,
        wide: 0.018,
        thick: 0.0016,
        lift: 0.3,
        gloss: 0.5,
        mild: 0.2,
      },
      {
        // the head of the bear
        part: "body",
        grows: ({ r, b, rough, p }) => rough > 0.9 && r - b > 0.05 && r > 0.2 && p.y > 1.2,
        count: 1600,
        long: 0.026,
        wide: 0.012,
        thick: 0.0014,
        lift: 0.25,
        gloss: 0.4,
      },
      {
        // his own hair, thrown back; the beard has its hairs on the picture
        part: "head",
        grows: ({ r, b, rough, skin, p, c }) =>
          skin < 0.1 &&
          rough > 0.74 &&
          rough < 0.9 &&
          r > 0.45 &&
          r - b < 0.24 && // the pelt behind it is browner
          (p.z < c.z || p.y > c.y + 0.09),
        way: ({ p, c }) => [(p.x - c.x) * 2.5, -0.25, -0.6],
        count: 2800,
        long: 0.085,
        wide: 0.015,
        thick: 0.0013,
        lift: 0.2,
        gloss: 0.6,
        deep: 0.6,
        mild: 0.5,
      },
    ],
  },
  babka: {
    paint: "babka",
    iris: [0.1, 0.26, 0.1],
    scale: 1.32,
    sweat: 0.4,
    fuzz: 0,
    shine: 0.75,
    eye: [1, 0.25, 0.04],
    pupil: 1.05,
    shrugs: { low: 1, high: 0.35, hang: 0.42 }, // hers were modelled so low that the arms grew out of the ribs
    spread: 0.5,
    chin: 0.1,
  },
  vnuchka: {
    paint: "vnuchka",
    drawnEyes: true, // hers are on the skin; the balls come out when they burn
    iris: [0.22, 0.4, 0.55],
    scale: 1.22,
    sweat: 0.2,
    fuzz: 0,
    shine: 0.6,
    eye: [1, 0.25, 0.04],
    pupil: 1.05,
    spread: 0.4,
    stoop: 0.3, // radians forward, the face stays level
    chin: 0.17, // radians down: her head sits far back, and without this she looks over everybody
  },
  zhuchka: {
    paint: "zhuchka",
    contact: 0.4, // contact occlusion, 1 at most: on a white coat it looks like soot
    iris: [0.3, 0.13, 0.04],
    scale: 1.42,
    sweat: 0.1,
    fuzz: 0,
    shine: 0.35, // white skin needs less of it, and gets white soon
    eye: [1, 0.25, 0.04],
    pupil: 1.15,
    pelts: [
      {
        part: "body",
        grows: ({ p, r, b, rough, skin }) =>
          skin < 0.1 && rough > 0.72 && rough < 0.79 && r < 0.5 && r - b > 0.08 && p.y > 0.76,
        count: 4600,
        long: 0.06,
        wide: 0.016,
        thick: 0.0012,
        lift: 0.32,
        gloss: 0.5,
      },
    ],
  },
  koshka: {
    paint: "koshka",
    iris: [0.42, 0.5, 0.05],
    scale: 1.86,
    sweat: 0.7,
    fuzz: 0,
    eye: [1, 0.86, 0.42],
    ember: 0.3, // her eyes never go out
    shine: 1.1, // black fur in the shade is a hole in the picture
    spread: 0.4,
    // lengths of the fur in her own height of 1.86, by bone, and its colours
    coat: {
      body: 0.012,
      back: 0.018,
      mane: 0.034,
      head: 0.012,
      jaw: 0.008,
      ear: 0.005,
      arm: 0.015,
      fore: 0.02,
      cuff: 0.004,
      hand: 0.012,
      thumb: 0.007,
      index: 0.007,
      middle: 0.007,
      ring: 0.007,
      pinky: 0.007,
      shin: 0.018,
      foot: 0.009,
      tail: 0.034,
      root: [0.004, 0.004, 0.005],
      tip: [0.03, 0.029, 0.036],
    },
    // the locks over that pile; `long` is times the length above
    tufts: {
      count: 14000,
      long: 2,
      below: 0.3,
      wide: 0.012,
      thick: 0.0014,
      lift: 0.5,
      gloss: 1,
      root: [0.005, 0.005, 0.007],
      tip: [0.072, 0.077, 0.098],
    },
  },
  myshka: {
    paint: "myshka",
    contact: 0.6,
    thin: [0.6, 0.06, 0.065], // the light that comes through the ears and the tail
    iris: [0.35, 0.03, 0.03],
    scale: 0.62,
    sweat: 0.35,
    fuzz: 0,
    eye: [0.5, 0.56, 0.62], // white blinds sooner than orange does
    fire: "cold",
    ember: 0.45,
    spread: 0.4,
    mild: 0.55,
    // white down, longest where the low sun gets into it
    down: {
      body: 0.02,
      back: 0.032,
      mane: 0.036,
      head: 0.012,
      jaw: 0.004,
      ear: 0.011, // the crown over the band; nothing grows on what the sun shines through
      arm: 0.026,
      fore: 0.044,
      cuff: 0.03,
      hand: 0.014,
      thumb: 0,
      index: 0,
      middle: 0,
      ring: 0,
      pinky: 0,
      shin: 0.036,
      foot: 0.012,
      tail: 0,
    },
    tufts: {
      count: 16000,
      long: 1.3,
      wide: 0.016,
      thick: 0.0011,
      lift: 0.32,
      gloss: 0.25,
      deep: 0.92,
    },
  },
  krot: { paint: "krot", scale: 2.3, sweat: 1.0, fuzz: 0, eye: [1, 0.25, 0.04] },
  repka: {
    paint: "repka",
    drawnEyes: true,
    neckless: 0.4, // her face is a part of the bulb and turns only this much of what a pose asks
    iris: [0.25, 0.1, 0.02],
    scale: 1.72,
    spread: 0.5,
    sweat: 0.3,
    fuzz: 0,
    shine: 0.6,
    eye: [1, 0.25, 0.04],
  },
  kolobok: {
    paint: "kolobok",
    neckless: 0.2, // his face slides on the ball
    face: 1.7, // times what fits a man of his size: he is all face, and the lens keeps away
    iris: [0.42, 0.18, 0.04],
    scale: 0.8,
    sweat: 0.05,
    fuzz: 0,
    shine: 0.6,
    eye: [1, 0.25, 0.04],
    pupil: 1.45,
  },
  gus: {
    paint: "gus",
    hat: "shlem",
    contact: 0.45,
    mild: 0.4,
    iris: [0.2, 0.07, 0.02],
    scale: 0.75,
    sweat: 0.1,
    fuzz: 0,
    shine: 0.3,
    eye: [1, 0.25, 0.04],
    pupil: 1.3,
    spread: 0.4,
  },
};
