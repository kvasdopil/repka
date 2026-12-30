// Whom or what the goal line sends the player to, for whoever looks round the yard.

/** What each of them wants first: the thing, and the flag that says it was asked for. */
const ERRAND = {
  vnuchka: ["chalk", "chalkAsked"],
  zhuchka: ["bone", "boneAsked"],
  koshka: ["cream", "creamAsked"],
  myshka: ["cheese", "cheeseAsked"],
};

/** The id of that hotspot. */
export function aim({ flags, ui }) {
  const q = flags.quest;
  if (!q || q === "final") return "turnip";
  const [thing, asked] = ERRAND[q] ?? [];
  return flags[asked] && !ui.have.includes(thing) ? thing : q;
}
