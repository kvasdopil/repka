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
  },
  babka: {
    paint: "babka",
    iris: [0.1, 0.26, 0.1],
    scale: 1.32,
    sweat: 0.4,
    fuzz: 0,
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
    eye: [1, 0.25, 0.04],
    pupil: 1.15,
  },
  koshka: {
    paint: "koshka",
    iris: [0.42, 0.5, 0.05],
    scale: 1.86,
    sweat: 0.7,
    fuzz: 0,
    eye: [1, 0.86, 0.42],
    ember: 0.3, // her eyes never go out
    shine: 0.6, // black fur in the shade is a hole in the picture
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
      hand: 0.008,
      thumb: 0.005,
      index: 0.005,
      middle: 0.005,
      ring: 0.005,
      pinky: 0.005,
      shin: 0.018,
      foot: 0.009,
      tail: 0.034,
      root: [0.004, 0.004, 0.005],
      tip: [0.075, 0.073, 0.088],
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
    eye: [1, 0.25, 0.04],
    pupil: 1.45,
  },
  gus: {
    paint: "gus",
    contact: 0.45,
    iris: [0.2, 0.07, 0.02],
    scale: 0.75,
    sweat: 0.1,
    fuzz: 0,
    eye: [1, 0.25, 0.04],
    pupil: 1.3,
    spread: 0.4,
  },
};
