// Poke Ded: his chest answers.
export function flex(g) {
  let n = 0;
  const d = g.ded;
  g.input.add({
    id: "ded",
    label: "Дед",
    kind: "point",
    secret: true,
    back: 0.45,
    at: () => d.group.position,
    h: 1.6 * d.scale,
    r: 0.35 * d.scale,
    act: async () => {
      g.cast.w.ded.faceLens();
      d.pecT = 1.6;
      g.sound.thud(0.7);
      if (++n === 3) g.egg("pecs", "грудь деда танцует калинку");
    },
    keep: true,
  });
}
