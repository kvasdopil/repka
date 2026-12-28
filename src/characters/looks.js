// Per-character size, sweat, eye colours, share of the film light,
// size of the iris. Scale is what makes the yard look doll-sized.
export const LOOKS = {
  ded: {
    paint: "ded", // pictures in art/src instead of a colour in every vertex
    iris: [0.1, 0.24, 0.4],
    scale: 1.72,
    sweat: 0.45,
    fuzz: 0.55,
    eye: [1, 0.25, 0.04],
    walk: 1,
    shine: 1,
    heft: true,
    moves: "ded-moves",
    pupil: 0.6,
    nape: 0.4,
    shrugs: { low: 0.5, high: 0.42 },
    spread: 0.45,
  },
  babka: { iris: [0.1, 0.26, 0.1], scale: 1.32, sweat: 0.4, fuzz: 0.4, eye: [1, 0.25, 0.04] },
  vnuchka: { iris: [0.22, 0.4, 0.55], scale: 1.22, sweat: 0.2, fuzz: 0.3, eye: [1, 0.25, 0.04] },
  zhuchka: { iris: [0.3, 0.13, 0.04], scale: 1.42, sweat: 0.15, fuzz: 0.8, eye: [1, 0.25, 0.04] },
  koshka: { iris: [0.42, 0.5, 0.05], scale: 1.86, sweat: 0.7, fuzz: 0.45, eye: [1, 0.25, 0.04] },
  myshka: { iris: [0.35, 0.03, 0.03], scale: 0.62, sweat: 0.35, fuzz: 0.9, eye: [1, 0.25, 0.04] },
  krot: { scale: 2.3, sweat: 1.0, fuzz: 0.35, eye: [1, 0.25, 0.04] },
  repka: { iris: [0.25, 0.1, 0.02], scale: 1.9, sweat: 0.5, fuzz: 0.6, eye: [1, 0.25, 0.04] },
  kolobok: { iris: [0.12, 0.06, 0.03], scale: 0.8, sweat: 0.2, fuzz: 0.4, eye: [1, 0.25, 0.04] },
  gus: { iris: [0.05, 0.05, 0.06], scale: 0.75, sweat: 0.1, fuzz: 0.8, eye: [1, 0.25, 0.04] },
};
